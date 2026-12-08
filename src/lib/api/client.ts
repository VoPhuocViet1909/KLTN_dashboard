import axios, { CanceledError, type AxiosRequestConfig, type InternalAxiosRequestConfig } from 'axios'
import { MSG_ORG_INACTIVE, MSG_SESSION_ENDED, ORGANIZATION_INACTIVE, toApiError } from './errors'
import { tokenStore } from './tokenStore'
import type { TokenPair } from './types'

/**
 * Mọi request đi qua cùng origin (/api/...): lúc dev Vite proxy chuyển tới Gateway,
 * lúc deploy nginx/Gateway phục vụ cùng domain.
 */
export const api = axios.create({ baseURL: '/api/v1', timeout: 15_000 })

// Các endpoint không cần token và không được kích hoạt refresh.
const OPEN_PATHS = ['/auth/login', '/auth/refresh', '/auth/.well-known/jwks.json', '/health',
  '/auth/register', '/auth/register/verify', '/auth/password/forgot', '/auth/password/reset']
const isOpen = (url = '') => OPEN_PATHS.includes(url.split('?')[0])
const LOGOUT_PATH = '/auth/logout'
type RetriableConfig = InternalAxiosRequestConfig & { _retried?: boolean; _session?: number }

api.interceptors.request.use((config: RetriableConfig) => {
  config._session ??= tokenStore.getSessionGeneration()
  if (config._session !== tokenStore.getSessionGeneration()) throw new CanceledError('Session changed')
  const token = tokenStore.getAccessToken()
  if (token && !isOpen(config.url)) {
    config.headers.Authorization = `Bearer ${token}`
  }
  return config
})

// ---------- Refresh token dùng một lần: chỉ cho MỘT request refresh chạy tại một thời điểm ----------

let refreshing: Promise<string> | null = null
let signingOut: Promise<void> | null = null
/** `notice`: lý do cần hiện ở trang đăng nhập (tổ chức tạm ngưng); không có thì chỉ là hết phiên thường. */
type SessionEnd = { notice?: string }
const sessionExpiredListeners = new Set<(end: SessionEnd) => void>()

export function endSession(end: SessionEnd = {}) {
  tokenStore.clear()
  sessionExpiredListeners.forEach((fn) => fn(end))
}

/** Đăng ký hàm gọi khi phiên hết hạn hẳn (refresh thất bại, tổ chức tạm ngưng) – AuthProvider dùng để đưa về trang đăng nhập. */
export function onSessionExpired(fn: (end: SessionEnd) => void) {
  sessionExpiredListeners.add(fn)
  return () => {
    sessionExpiredListeners.delete(fn)
  }
}

/**
 * Lấy access token mới. Nhiều nơi gọi cùng lúc thì dùng chung một lần gọi /auth/refresh,
 * vì refresh token cũ bị thu hồi ngay sau lần dùng đầu tiên.
 */
export function refreshAccessToken(): Promise<string> {
  if (signingOut) return Promise.reject(new CanceledError('Signing out'))
  return rotateAccessToken()
}

function rotateAccessToken(): Promise<string> {
  if (!refreshing) {
    const session = tokenStore.getSessionGeneration()
    refreshing = (async () => {
      const refreshToken = tokenStore.getRefreshToken()
      if (!refreshToken) throw new Error('NO_REFRESH_TOKEN')
      const { data } = await axios.post<TokenPair>('/api/v1/auth/refresh', { refreshToken }, { timeout: api.defaults.timeout })
      if (session !== tokenStore.getSessionGeneration()) throw new CanceledError('Session changed')
      tokenStore.setTokens(data)
      return data.accessToken
    })()
      .catch((err) => {
        if (signingOut || session !== tokenStore.getSessionGeneration()) throw err
        // Lỗi mạng và 5xx (kể cả 503 ORGANIZATION_UNAVAILABLE): giữ phiên, để lần sau thử lại.
        // 400/401/403: phiên đã hết. Backend trả 401 cả khi tổ chức tạm ngưng (không tiết lộ), nên không phân biệt được.
        const status = axios.isAxiosError(err) ? err.response?.status : undefined
        if (status !== undefined && status < 500) {
          const code = (err.response?.data as { code?: string } | undefined)?.code
          endSession({ notice: code === ORGANIZATION_INACTIVE ? MSG_ORG_INACTIVE : MSG_SESSION_ENDED })
        } else if (err instanceof Error && err.message === 'NO_REFRESH_TOKEN') {
          endSession()
        }
        throw err
      })
      .finally(() => {
        refreshing = null
      })
  }
  return refreshing
}

export function revokeCurrentSession(): Promise<void> {
  if (signingOut) return signingOut
  const session = tokenStore.getSessionGeneration()
  signingOut = (async () => {
    try {
      await refreshing
    } catch {
      // Có thể vẫn còn token để thu hồi sau lỗi tạm thời.
    }
    if (session !== tokenStore.getSessionGeneration()) return
    const refreshToken = tokenStore.getRefreshToken()
    if (refreshToken) await request<void>({ method: 'POST', url: LOGOUT_PATH, data: { refreshToken } })
  })().finally(() => {
    if (session === tokenStore.getSessionGeneration()) tokenStore.clear()
    signingOut = null
  })
  return signingOut
}

api.interceptors.response.use(
  (res) => res,
  async (error) => {
    const config = error.config as RetriableConfig | undefined
    const status = error.response?.status
    const sameSession = config?._session === tokenStore.getSessionGeneration()
    const code = error.response?.data?.code
    const credentialFailure = code === 'AUTH_INVALID_CREDENTIALS' || code === 'AUTH_MFA_INVALID' || code === 'AUTH_MFA_REQUIRED'
    if (status === 401 && !credentialFailure && config && sameSession && !config._retried && !isOpen(config.url)) {
      config._retried = true
      try {
        if (config.url === LOGOUT_PATH) {
          await rotateAccessToken()
          config.data = { refreshToken: tokenStore.getRefreshToken() }
        } else {
          const current = tokenStore.getAccessToken()
          if (signingOut || !current || config.headers.Authorization === 'Bearer ' + current) await refreshAccessToken()
        }
        return api(config)
      } catch {
        /* rơi xuống trả lỗi gốc */
      }
    }
    const apiError = toApiError(error)
    // Tổ chức bị SYS_ADMIN tạm ngưng: token còn hạn nhưng Gateway không cho đi tiếp, refresh cũng vô ích -> về trang đăng nhập.
    if (!signingOut && sameSession && apiError.status === 403 && apiError.code === ORGANIZATION_INACTIVE && tokenStore.getRefreshToken()) {
      endSession({ notice: MSG_ORG_INACTIVE })
    }
    return Promise.reject(apiError)
  },
)

/** Tiện ích: gọi API và trả thẳng data. */
export async function request<T>(config: AxiosRequestConfig): Promise<T> {
  const { data } = await api.request<T>(config)
  return data
}

/** WHEP dùng media grant riêng; không gắn API token/cookie hoặc đi theo redirect. */
export function requestMedia(url: URL, init: RequestInit): Promise<Response> {
  return fetch(url, { ...init, credentials: 'omit', redirect: 'error', cache: 'no-store', referrerPolicy: 'no-referrer' })
}
