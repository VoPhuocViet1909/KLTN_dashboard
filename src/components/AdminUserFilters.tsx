import { useState } from 'react'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select'
import { useDepartments, type Organization } from '@/lib/api/org'
import { ROLE_LABEL } from '@/lib/labels'

import { ALL, UNASSIGNED, SYSTEM_ROLES, type useAdminUserFilters } from '@/lib/adminUserFilters'

export function AdminUserFilters({
  controls, organizations,
}: {
  controls: ReturnType<typeof useAdminUserFilters>
  organizations: Organization[]
}) {
  const { filters, departmentId, change, clear } = controls
  const selectedOrg = organizations.find(org => org.id === filters.orgId)
  const departments = useDepartments(filters.orgId ?? '', !!filters.orgId)
  return (
    <section aria-label="Bộ lọc người dùng" className="flex flex-wrap items-end gap-3">
      <SearchForm key={filters.q ?? ''} initialQuery={filters.q ?? ''} onSearch={q => change({ q })} />
      <div className="space-y-1.5">
        <Label htmlFor="filter-org">Tổ chức</Label>
        <Select
          value={filters.orgId ?? (filters.unassigned ? UNASSIGNED : ALL)}
          onValueChange={value => change({
            orgId: value === ALL || value === UNASSIGNED ? undefined : value,
            unassigned: value === UNASSIGNED ? 'true' : undefined,
            departmentId: undefined,
          })}
        >
          <SelectTrigger id="filter-org" className="min-h-11 w-48"><SelectValue /></SelectTrigger>
          <SelectContent>
            <SelectItem value={ALL}>Tất cả tổ chức</SelectItem>
            <SelectItem value={UNASSIGNED}>Không thuộc tổ chức</SelectItem>
            {filters.orgId && !selectedOrg && <SelectItem value={filters.orgId}>Tổ chức đã chọn</SelectItem>}
            {organizations.map(org => <SelectItem key={org.id} value={org.id}>{org.name}</SelectItem>)}
          </SelectContent>
        </Select>
      </div>
      {(filters.orgId || departmentId) && <div className="space-y-1.5">
        <Label htmlFor="filter-department">Phòng ban</Label>
        <Select value={departmentId ?? ALL}
          onValueChange={value => change({ departmentId: value === ALL ? undefined : value })}>
          <SelectTrigger id="filter-department" className="min-h-11 w-48"><SelectValue /></SelectTrigger>
          <SelectContent>
            <SelectItem value={ALL}>Tất cả phòng ban</SelectItem>
            {departmentId && !departments.data?.some(dept => dept.id === departmentId) &&
              <SelectItem value={departmentId}>Phòng ban đã chọn</SelectItem>}
            {departments.data?.map(dept => <SelectItem key={dept.id} value={dept.id}>{dept.name}</SelectItem>)}
          </SelectContent>
        </Select>
        {departments.isError && <p role="alert" className="text-sm text-destructive">Không tải được phòng ban.</p>}
      </div>}
      <div className="space-y-1.5">
        <Label htmlFor="filter-role">Vai trò</Label>
        <Select value={filters.role ?? ALL} onValueChange={value => change({ role: value === ALL ? undefined : value })}>
          <SelectTrigger id="filter-role" className="min-h-11 w-48"><SelectValue /></SelectTrigger>
          <SelectContent>
            <SelectItem value={ALL}>Tất cả vai trò</SelectItem>
            {SYSTEM_ROLES.map(role => <SelectItem key={role} value={role}>{ROLE_LABEL[role]}</SelectItem>)}
          </SelectContent>
        </Select>
      </div>
      <div className="space-y-1.5">
        <Label htmlFor="filter-status">Trạng thái tài khoản</Label>
        <Select value={filters.enabled === undefined ? ALL : String(filters.enabled)}
          onValueChange={value => change({ enabled: value === ALL ? undefined : value })}>
          <SelectTrigger id="filter-status" className="min-h-11 w-48"><SelectValue /></SelectTrigger>
          <SelectContent>
            <SelectItem value={ALL}>Tất cả trạng thái</SelectItem>
            <SelectItem value="true">Đang hoạt động</SelectItem>
            <SelectItem value="false">Đã khóa</SelectItem>
          </SelectContent>
        </Select>
      </div>
      {(departmentId || Object.values(filters).some(value => value !== undefined)) &&
        <Button type="button" variant="ghost" className="min-h-11" onClick={clear}>Xóa bộ lọc</Button>}
    </section>
  )
}

function SearchForm({ initialQuery, onSearch }: { initialQuery: string; onSearch: (q: string) => void }) {
  const [draft, setDraft] = useState(initialQuery)
  return (
    <form className="min-w-0 space-y-1.5" onSubmit={event => {
      event.preventDefault()
      const value = draft.trim()
      setDraft(value)
      onSearch(value)
    }}>
      <Label htmlFor="filter-user-query">Tên hoặc email</Label>
      <div className="flex gap-2">
        <Input id="filter-user-query" type="search" className="h-11 min-w-0" value={draft}
          onChange={event => setDraft(event.target.value)} />
        <Button type="submit" className="min-h-11">Tìm</Button>
      </div>
    </form>
  )
}
