import { Link } from 'react-router'
import { Fact } from '@/components/Fact'
import { Button } from '@/components/ui/button'
import { useOrganizations } from '@/lib/api/org'
import { useUserSummary } from '@/lib/api/users'

export function AdminOverviewPage() {
  const users = useUserSummary()
  const organizations = useOrganizations()
  const count = (value: number) => value.toLocaleString('vi-VN')

  return (
    <div className="@container max-w-5xl space-y-8">
      <h1 className="text-2xl font-semibold">Tổng quan hệ thống</h1>
      <div className="grid gap-4 @min-[54rem]:grid-cols-2">
        <section className="space-y-4 rounded-xl border bg-background p-4 sm:p-6">
          <h2 className="text-base font-semibold">Tài khoản</h2>
          {users.isPending ? <p role="status" className="text-sm text-muted-foreground">Đang tải số liệu tài khoản…</p>
            : users.error ? <>
              <p role="alert" className="text-sm text-destructive">Không tải được số liệu tài khoản: {users.error.message}</p>
              <Button variant="outline" onClick={() => void users.refetch()}>Tải lại số liệu tài khoản</Button>
            </> : <dl className="grid grid-cols-2 gap-4 text-sm sm:grid-cols-4">
              <Fact label="Tổng tài khoản" value={count(users.data.total)} to="/admin/users" />
              <Fact label="Tài khoản đang hoạt động" value={count(users.data.enabled)} to="/admin/users?enabled=true" />
              <Fact label="Tài khoản đã khóa" value={count(users.data.disabled)} to="/admin/users?enabled=false" />
              <Fact label="Không thuộc tổ chức" value={count(users.data.withoutOrganization)} to="/admin/users?unassigned=true" />
            </dl>}
          <Button asChild variant="outline" className="min-h-11"><Link to="/admin/users">Quản lý người dùng</Link></Button>
        </section>
        <section className="space-y-4 rounded-xl border bg-background p-4 sm:p-6">
          <h2 className="text-base font-semibold">Tổ chức</h2>
          {organizations.isPending ? <p role="status" className="text-sm text-muted-foreground">Đang tải số liệu tổ chức…</p>
            : organizations.error ? <>
              <p role="alert" className="text-sm text-destructive">Không tải được số liệu tổ chức: {organizations.error.message}</p>
              <Button variant="outline" onClick={() => void organizations.refetch()}>Tải lại số liệu tổ chức</Button>
            </> : <dl className="grid grid-cols-2 gap-4 text-sm sm:grid-cols-4">
              <Fact label="Tổng tổ chức" value={count(organizations.data.length)} to="/admin/organizations" />
              <Fact label="Tổ chức đang hoạt động" value={count(organizations.data.filter(org => org.active).length)}
                to="/admin/organizations?active=true" />
              <Fact label="Tổ chức tạm ngưng" value={count(organizations.data.filter(org => !org.active).length)}
                to="/admin/organizations?active=false" />
            </dl>}
          <Button asChild variant="outline" className="min-h-11"><Link to="/admin/organizations">Quản lý tổ chức</Link></Button>
        </section>
      </div>
    </div>
  )
}
