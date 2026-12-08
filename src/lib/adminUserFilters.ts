import { useSearchParams } from 'react-router'
import type { Role } from '@/lib/api/types'
import type { UserFilters } from '@/lib/api/users'

export const ALL = 'all'
export const UNASSIGNED = 'unassigned'
export const SYSTEM_ROLES: Role[] = ['USER', 'ORG_ADMIN', 'SYS_ADMIN']

export function useAdminUserFilters() {
  const [params, setParams] = useSearchParams()
  const orgId = params.get('orgId') || undefined
  const role = SYSTEM_ROLES.find(value => value === params.get('role'))
  const enabled = params.get('enabled')
  const filters: UserFilters = {
    q: params.get('q')?.trim() || undefined,
    orgId,
    role,
    enabled: enabled === 'true' ? true : enabled === 'false' ? false : undefined,
    unassigned: !orgId && params.get('unassigned') === 'true' ? true : undefined,
  }
  const requestedPage = Number(params.get('page'))
  const page = Number.isInteger(requestedPage) && requestedPage >= 0 && requestedPage <= 2_147_483_647
    ? requestedPage
    : 0

  function change(changes: Record<string, string | undefined>) {
    const next = new URLSearchParams(params)
    next.delete('page')
    for (const [key, value] of Object.entries(changes)) {
      if (value) next.set(key, value)
      else next.delete(key)
    }
    if (next.toString() !== params.toString()) setParams(next)
  }

  return {
    filters, page, change,
    departmentId: params.get('departmentId') || undefined,
    setPage: (value: number) => change({ page: value ? String(value) : undefined }),
    clear: () => setParams({}),
  }
}

