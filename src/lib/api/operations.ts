import { useQuery } from '@tanstack/react-query'
import { request } from './client'

type ServiceStatus = 'UP' | 'DEGRADED' | 'DOWN' | 'UNKNOWN'

interface ServiceHealth {
  name: string
  status: ServiceStatus
  observedReplicas: number
  healthyReplicas: number
  observedAt: string | null
}

export function useOperations() {
  return useQuery({
    queryKey: ['admin', 'operations'],
    queryFn: () => request<{ services: ServiceHealth[] }>({ url: '/admin/operations' }),
  })
}
