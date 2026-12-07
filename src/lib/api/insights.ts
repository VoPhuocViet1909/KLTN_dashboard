import { useQuery, useQueries } from '@tanstack/react-query'
import { request } from './client'

// health-insight-service – team-sync mục 4.11 (cảnh báo nguy cơ sức khỏe). Mức nguy cơ do LUẬT tính từ bảng tri thức có
// nguồn; AI (Gemini) chỉ viết lời giải thích. Đây không phải chẩn đoán y khoa.

export type Period = '7d' | '30d'
export type RiskLevel = 'LOW' | 'MEDIUM' | 'HIGH' | 'INSUFFICIENT_DATA'
export type Evidence = 'strong' | 'moderate' | 'weak'

export interface Indicator {
  key: string
  label: string
  /** null = chưa đo được */
  value: number | null
  mediumGte: number | null
  highGte: number | null
}

export interface Source {
  authors: string
  year: number | null
  journal: string | null
  title: string
  doi: string | null
  url: string | null
  type: string
  claim: string
}

/** Một lớp tư thế và phần thời gian có mặt (0..1); `usedInRules` = có nguồn riêng nên được dùng để tính mức nguy cơ. */
export interface ClassShare {
  posture: string
  label: string
  share: number
  usedInRules: boolean
}

/** `available` = false khi kỳ này chưa đủ dữ liệu lớp (Desktop / model cũ); `top` = lớp xấu nhiều nhất hoặc null. */
export interface ClassBreakdown {
  available: boolean
  coverage: number | null
  classes: ClassShare[]
  top: ClassShare | null
}

export interface HealthRisk {
  kbId: string
  factor: string
  factorLabel: string
  risk: { vi: string; en: string }
  level: RiskLevel
  cappedByEvidence: boolean
  evidence: Evidence
  evidenceNote: string
  thresholdBasis: string
  indicators: Indicator[]
  explanation: string | null
  advice: string[]
  sources: Source[]
  /** null với mục không liên quan tới lớp tư thế */
  postureClasses: ClassBreakdown | null
}

export interface MyHealthRisks {
  period: Period
  from: string
  to: string
  generatedAt: string
  kbVersion: string
  disclaimer: string
  status: 'OK' | 'INSUFFICIENT_DATA'
  inputs: Record<string, number | null>
  risks: HealthRisk[]
  summary: string
  /** "gemini": lời giải thích do AI viết và đã qua kiểm tra; "template": câu mẫu soạn sẵn */
  explanationSource: 'gemini' | 'template'
  /** vì sao dùng câu mẫu (no_api_key, quota, timeout, invalid_output: ...) hoặc null */
  explanationNote: string | null
}

export interface GroupRisk {
  kbId: string
  risk: { vi: string; en: string }
  evidence: Evidence
  low: number
  medium: number
  high: number
}

export interface OrgHealthRisks {
  period: Period
  kbVersion: string
  disclaimer: string
  status: 'OK' | 'SUPPRESSED'
  /** null khi nhóm quá nhỏ (không lộ cả số người) */
  groupSize: number | null
  minGroupSize: number
  departmentId: string | null
  risks: GroupRisk[]
  note: string | null
}

export function useMyHealthRisks(period: Period) {
  return useQuery({
    queryKey: ['insights', 'me', period],
    queryFn: () => request<MyHealthRisks>({ url: '/insights/me/health-risks', params: { period } }),
    staleTime: 60_000,
  })
}

/** departmentId undefined = cả tổ chức. */
export function orgHealthRisksQuery(period: Period, departmentId?: string) {
  return {
    queryKey: ['insights', 'org', period, departmentId ?? 'all'],
    queryFn: () =>
      request<OrgHealthRisks>({
        url: '/insights/org/health-risks',
        params: departmentId ? { period, departmentId } : { period },
      }),
    staleTime: 60_000,
  }
}

export function useOrgHealthRisks(period: Period, departmentIds: string[]) {
  return useQueries({
    queries: [undefined, ...departmentIds].map((id) => orgHealthRisksQuery(period, id)),
  })
}

// ---------- Chat "Trợ lý sức khỏe" – backend docs/health-insight-chat.md mục 6.1 ----------

export type ChatKind = 'answer' | 'personal_data' | 'refusal_out_of_scope' | 'red_flag' | 'fallback'

export interface ChatTurn {
  role: 'user' | 'model'
  text: string
}

export interface ChatRequest {
  /** tối đa 1000 ký tự */
  message: string
  history?: ChatTurn[]
}

export interface ChatCitation {
  cardId: string
  citation: string
  doi?: string
  url?: string
}

/** Đề xuất đổi cài đặt; chưa ghi gì cho tới khi người dùng đồng ý (mục 6.3). */
export interface ChatProposal {
  setting: string
  value: number | boolean
  /** null với cài đặt bật/tắt */
  unit: string | null
  label: string
}

export interface ChatResponse {
  answer: string
  citations: ChatCitation[]
  toolsUsed: string[]
  kind: ChatKind
  cardsStatus: 'verified' | 'draft'
  retrievalMode: 'embedding' | 'hybrid' | 'bm25' | null
  proposal?: ChatProposal
}

/** `DEV` đứng trước để bản build production loại hẳn dữ liệu giả, kể cả khi biến môi trường còn bật. */
export const CHAT_MOCK = import.meta.env.DEV && import.meta.env.VITE_CHAT_MOCK === 'true'

export async function sendChat(body: ChatRequest): Promise<ChatResponse> {
  if (import.meta.env.DEV && CHAT_MOCK) return (await import('./chatMock')).mockChat(body)
  // Server tự dừng gọi mô hình sau 45 giây rồi trả fallback, nên chờ lâu hơn mặc định 15 giây.
  return request<ChatResponse>({ method: 'POST', url: '/insights/chat', data: body, timeout: 75_000 })
}
