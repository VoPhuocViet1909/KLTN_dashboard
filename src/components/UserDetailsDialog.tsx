import { Button } from '@/components/ui/button'
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogTrigger } from '@/components/ui/dialog'
import { toApiError } from '@/lib/api/errors'
import { useDepartments, useOrganizations } from '@/lib/api/org'
import { useUserDetails, type UserAccount } from '@/lib/api/users'
import { roleLabel } from '@/lib/labels'
import { NO_DEPARTMENT_LABEL } from '@/lib/orgHealth'

export function UserDetailsDialog({ userId, label }: { userId: string; label: string }) {
  return (
    <Dialog>
      <DialogTrigger asChild>
        <Button type="button" variant="ghost" size="sm" className="mt-1 min-h-11" aria-label={`Xem chi tiết ${label}`}>
          Xem chi tiết
        </Button>
      </DialogTrigger>
      <DialogContent aria-describedby={undefined} className="max-h-[90dvh] overflow-y-auto sm:max-w-md">
        <DialogHeader className="pr-10">
          <DialogTitle>Chi tiết tài khoản</DialogTitle>
        </DialogHeader>
        <UserDetails userId={userId} />
      </DialogContent>
    </Dialog>
  )
}

function UserDetails({ userId }: { userId: string }) {
  const user = useUserDetails(userId)
  if (user.isFetching || user.isPending) return <p role="status">Đang tải chi tiết tài khoản…</p>
  if (user.error) {
    const error = toApiError(user.error)
    return <>
      <p role="alert" className="text-destructive">
        {error.code === 'USER_NOT_FOUND' ? 'Không tìm thấy tài khoản này.' : `Không tải được chi tiết tài khoản: ${error.message}`}
      </p>
      <Button type="button" variant="outline" className="min-h-11 justify-self-start"
        onClick={() => void user.refetch()}>Tải lại chi tiết</Button>
    </>
  }
  return <AccountFields user={user.data} />
}

function AccountFields({ user }: { user: UserAccount }) {
  const organizations = useOrganizations(!!user.orgId)
  const departments = useDepartments(user.orgId ?? '', !!user.orgId && !!user.departmentId)
  const organization = organizations.data?.find(org => org.id === user.orgId)
  const department = departments.data?.find(dept => dept.id === user.departmentId)
  const fields = [
    ['Họ tên', user.name || '—'],
    ['Email', user.email],
    ['Mã tài khoản', user.id],
    ['Tổ chức', user.orgId ? organization?.name ?? user.orgId : 'Không thuộc tổ chức'],
    ['Phòng ban', user.departmentId ? department?.name ?? user.departmentId : NO_DEPARTMENT_LABEL],
    ['Vai trò', roleLabel(user.role)],
    ['Trạng thái', user.enabled ? 'Đang hoạt động' : 'Đã khóa'],
  ]

  return <dl className="grid grid-cols-[auto_minmax(0,1fr)] gap-x-4 gap-y-2">
    {fields.map(([label, value]) => (
      <div key={label} className="contents">
        <dt className="text-muted-foreground">{label}</dt>
        <dd className="[overflow-wrap:anywhere]">{value}</dd>
      </div>
    ))}
  </dl>
}
