import { ApiError } from '@/lib/api/errors'
import { useMutation, useQuery, useQueryClient, type QueryClient } from '@tanstack/react-query'
import { mergeSetting } from '@/lib/chat'
import { useRealtimeEvent } from '@/realtime/hooks'
import { request } from './client'

// config-service – team-sync mục 4.4; sự kiện Socket.IO `config` – mục 4.7

/** Cấu hình hiệu lực: khóa tổ chức, rồi khóa cá nhân ghi đè. Chưa có gì thì {}. Mặc định hệ thống do App tự có. */
export type ConfigValues = Record<string, number | boolean | string | null>

export const CONFIG_QUERY_KEY = ['config', 'me'] as const
const DETAILS_QUERY_KEY = [...CONFIG_QUERY_KEY, 'details'] as const
const SNAPSHOT_QUERY_KEY = [...CONFIG_QUERY_KEY, 'snapshot'] as const
export type ConfigSnapshot = { version: number; revision: string; effective: ConfigValues; servedAt: string }
export function useMyConfigSnapshot() {
  return useQuery({ queryKey: SNAPSHOT_QUERY_KEY, queryFn: () => request<ConfigSnapshot>({ url: '/config/me/snapshot' }), refetchInterval: 30_000 })
}
export type ConfigDetails = { version?: number; personal: ConfigValues; organization: ConfigValues; effective: ConfigValues }

export type ConfigRecommendation = {
  key: string
  unit: string
  suggestedValue: number | null
  classification: 'SOURCE_GUIDANCE' | 'PRODUCT_DEFAULT' | 'NEEDS_REVIEW'
  explanation: string
  suggestedAction: string
  sources: { title: string; url: string; verifiedOn: string }[]
}
export type ConfigRecommendations = { recommendationVersion: string; items: ConfigRecommendation[] }

export function useConfigRecommendations() {
  return useQuery({
    queryKey: ['config', 'recommendations'],
    queryFn: () => request<ConfigRecommendations>({ url: '/config/me/recommendations' }),
    staleTime: 30 * 60_000,
    retry: false,
  })
}

const getMyConfigDetails = () => request<ConfigDetails>({ url: '/config/me/details' })
const putMyConfig = (body: ConfigValues, expectedVersion?: number) =>
  request<ConfigValues>({ method: 'PUT', url: '/config/me', params: { expectedVersion }, data: body })

export function useMyConfigDetails() {
  return useQuery({
    queryKey: DETAILS_QUERY_KEY,
    queryFn: getMyConfigDetails,
  })
}

export function useMyConfig() {
  return useQuery({
    queryKey: CONFIG_QUERY_KEY,
    queryFn: () => request<ConfigValues>({ url: '/config/me' }),
  })
}

/** PUT thay TOÀN BỘ phần cá nhân: khóa không gửi = về mặc định, {} = xóa hết. Trả cấu hình hiệu lực mới. */
export function useSaveMyConfig(expectedVersion?: number) {
  const qc = useQueryClient()
  return useMutation({
    mutationFn: (body: ConfigValues) => putMyConfig(body, expectedVersion),
    onError: (error) => {
      if (error instanceof ApiError && error.code === 'RESOURCE_VERSION_CONFLICT') {
        void qc.invalidateQueries({ queryKey: DETAILS_QUERY_KEY })
      }
    },
    onSuccess: (effective) => refreshMyConfig(qc, effective),
  })
}

async function refreshMyConfig(qc: QueryClient, effective: ConfigValues) {
  qc.setQueryData(CONFIG_QUERY_KEY, effective)
  await qc.invalidateQueries({ queryKey: DETAILS_QUERY_KEY })
  await qc.invalidateQueries({ queryKey: SNAPSHOT_QUERY_KEY })
}

/** Người dùng đồng ý đề xuất của trợ lý: đọc bản mới nhất, gộp đúng một khóa, ghi lại (làm lại khi 409). */
export function useApplyProposal() {
  const qc = useQueryClient()
  return useMutation({
    mutationFn: (proposal: { setting: string; value: number | boolean }) =>
      mergeSetting(proposal, { details: getMyConfigDetails, put: putMyConfig }),
    onSuccess: (effective) => refreshMyConfig(qc, effective),
  })
}

/** Máy khác (hoặc tổ chức) vừa đổi cấu hình: server đẩy cả cấu hình hiệu lực, ghi thẳng vào cache. */
export function useConfigRealtime() {
  const qc = useQueryClient()
  useRealtimeEvent<ConfigValues>('config', (cfg) => {
    if (cfg && typeof cfg === 'object') {
      qc.setQueryData(CONFIG_QUERY_KEY, cfg)
      void qc.invalidateQueries({ queryKey: DETAILS_QUERY_KEY })
      void qc.invalidateQueries({ queryKey: SNAPSHOT_QUERY_KEY })
    }
  })
}

// ---------- Cấu hình tổ chức (ORG_ADMIN có orgId) – team-sync mục 4.4 ----------

export const ORG_CONFIG_QUERY_KEY = ['config', 'org'] as const

export type OrgConfig = { version: number; settings: ConfigValues }

export function useOrgConfig(orgId: string) {
  return useQuery({
    queryKey: [...ORG_CONFIG_QUERY_KEY, orgId],
    queryFn: () => request<OrgConfig>({ url: '/config/org/details' }),
    staleTime: 0,
  })
}

/** PUT thay toàn bộ khóa tổ chức; expectedVersion là phiên bản của bản đang chỉnh. */
export function useSaveOrgConfig(orgId: string) {
  const qc = useQueryClient()
  return useMutation({
    mutationFn: ({ body, expectedVersion }: { body: ConfigValues; expectedVersion: number }) =>
      request<OrgConfig>({ method: 'PUT', url: '/config/org', params: { expectedVersion }, data: body }),
    onSuccess: (saved) => {
      qc.setQueryData([...ORG_CONFIG_QUERY_KEY, orgId], saved)
      void qc.invalidateQueries({ queryKey: [...ORG_CONFIG_QUERY_KEY, 'audit'] })
      void qc.invalidateQueries({ queryKey: CONFIG_QUERY_KEY })
    },
  })
}
