import { request } from './client'
import type { LoginResponse, SessionUser } from './types'

export const authApi = {
  login: (email: string, password: string, code?: string) =>
    request<LoginResponse>({
      method: 'POST',
      url: '/auth/login',
      data: { email, password, code, deviceName: 'Web Dashboard' },
    }),

  me: () => request<SessionUser>({ method: 'GET', url: '/auth/me' }),
}
