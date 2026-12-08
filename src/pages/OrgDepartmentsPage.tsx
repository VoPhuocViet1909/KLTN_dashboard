import { useMemo, useState } from 'react'
import { Link, useParams } from 'react-router'
import { toast } from 'sonner'
import { useAuth } from '@/auth/context'
import { NameCreateForm } from '@/components/NameCreateForm'
import { NoOrgNotice } from '@/components/NoOrgNotice'
import { RenameCatalogDialog } from '@/components/RenameCatalogDialog'
import { Badge } from '@/components/ui/badge'
import { Button } from '@/components/ui/button'
import { Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle } from '@/components/ui/dialog'
import { Skeleton } from '@/components/ui/skeleton'
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '@/components/ui/table'
import { toApiError } from '@/lib/api/errors'
import { useDepartmentMemberCounts } from '@/lib/api/users'
import {
  useCreateDepartment,
  useDepartments,
  useOrganization,
  useRenameDepartment,
  useSetDepartmentStatus,
  type Department,
} from '@/lib/api/org'

export function OrgDepartmentsPage() {
  const { user } = useAuth()
  if (!user?.orgId) return <NoOrgNotice title="Phòng ban" />
  return <OrgDepartments orgId={user.orgId} />
}

export function AdminDepartmentsPage() {
  const { orgId } = useParams()
  return orgId ? <OrgDepartments key={orgId} orgId={orgId} system /> : null
}

function OrgDepartments({ orgId, system = false }: { orgId: string; system?: boolean }) {
  const org = useOrganization(orgId)
  const departments = useDepartments(orgId)
  const create = useCreateDepartment(orgId)
  const setStatus = useSetDepartmentStatus(orgId)
  const rename = useRenameDepartment(orgId)

  const [stopTarget, setStopTarget] = useState<Department | null>(null)

  // Đang dùng trước, sau đó theo tên (có dấu tiếng Việt).
  const rows = useMemo(
    () =>
      [...(departments.data ?? [])].sort(
        (a, b) => Number(b.active) - Number(a.active) || a.name.localeCompare(b.name, 'vi'),
      ),
    [departments.data],
  )
  const counts = useDepartmentMemberCounts(rows.map((d) => d.id))

  async function addDepartment(name: string): Promise<string | null> {
    try {
      await create.mutateAsync(name)
      toast.success('Đã thêm phòng ban.')
      return null
    } catch (e) {
      const err = toApiError(e)
      if (err.code === 'NAME_TAKEN') return 'Đã có phòng ban tên này.'
      if (err.code === 'ORGANIZATION_INACTIVE') return 'Tổ chức đang tạm ngưng, không thêm được phòng ban.'
      if (err.code === 'VALIDATION_FAILED' && err.fieldErrors.name) {
        return `Tên phòng ban không hợp lệ (${err.fieldErrors.name}).`
      }
      return err.message
    }
  }

  function changeStatus(d: Department, active: boolean) {
    setStatus.mutate(
      { id: d.id, active },
      {
        onSuccess: () => toast.success(active ? 'Đã dùng lại phòng ban.' : 'Đã ngừng dùng phòng ban.'),
        onError: (e) => {
          const err = toApiError(e)
          toast.error(`Không đổi được trạng thái: ${err.message}`)
          void departments.refetch()
        },
        onSettled: () => setStopTarget(null),
      },
    )
  }

  return (
    <div className="max-w-5xl space-y-8">
      <div className="space-y-1">
        <h1 className="text-2xl font-semibold">Phòng ban</h1>
        <p className="text-sm text-muted-foreground">
          {org.isPending ? 'Đang tải…' : (org.data?.name ?? 'Không tải được tên tổ chức')}
          {org.data && !org.data.active && ' · đang tạm ngưng'}
        </p>
        <p className="text-xs text-muted-foreground">
          {system ? <Link to="/admin/organizations" className="text-primary underline underline-offset-2">Về danh sách tổ chức</Link>
            : <>Gán nhân viên vào phòng ban ở trang <Link to="/org/users" className="text-primary underline underline-offset-2">Nhân viên</Link>.</>}
        </p>
      </div>

      <section className="rounded-xl border bg-background">
        {!system && <NameCreateForm
          id="new-department"
          label="Tên phòng ban mới"
          noun="phòng ban"
          submitLabel="Thêm phòng ban"
          onSubmit={addDepartment}
        />}

        {departments.isPending ? (
          <div className="space-y-2 p-4">
            {Array.from({ length: 3 }, (_, i) => (
              <Skeleton key={i} className="h-9 w-full" />
            ))}
          </div>
        ) : departments.error ? (
          <p role="alert" className="p-6 text-sm text-destructive">
            Không tải được danh sách phòng ban: {departments.error.message}
          </p>
        ) : rows.length === 0 ? (
          <p className="p-6 py-10 text-center text-sm text-muted-foreground">Chưa có phòng ban nào.</p>
        ) : (
          <Table className="[&_tr>*:first-child]:pl-4 [&_tr>*:last-child]:pr-4">
            <TableHeader>
              <TableRow>
                <TableHead>Tên</TableHead>
                <TableHead>Trạng thái</TableHead>
                <TableHead className="text-right">Nhân viên</TableHead>
                <TableHead>Thao tác</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {rows.map((d, i) => (
                <TableRow key={d.id}>
                  <TableCell className={d.active ? '' : 'text-muted-foreground'}>{d.name}</TableCell>
                  <TableCell>
                    <Badge variant="outline">{d.active ? 'Đang dùng' : 'Ngừng dùng'}</Badge>
                  </TableCell>
                  <TableCell className="tabular text-right" aria-label={`${d.name}: số nhân viên`}>
                    {system && counts[i]?.isError ? (
                      <Button variant="ghost" size="sm" onClick={() => void counts[i].refetch()}
                        aria-label={`Tải lại số thành viên của ${d.name}`}>Lỗi tải · thử lại</Button>
                    ) : counts[i]?.isError ? '—' : (counts[i]?.data ?? '…')}
                  </TableCell>
                  <TableCell>
                    {system ? <div className="flex flex-wrap items-center gap-2">
                      <Button variant="ghost" size="sm" className="min-h-11" asChild>
                        <Link to={`/admin/users?${new URLSearchParams({ orgId, departmentId: d.id })}`}
                          aria-label={`Xem thành viên của phòng ban ${d.name}`}>Thành viên</Link>
                      </Button>
                      <RenameCatalogDialog name={d.name} noun="phòng ban" pending={rename.isPending}
                        save={name => rename.mutateAsync({ id: d.id, name })} />
                    </div> : d.active ? (
                      <Button variant="outline" size="sm" disabled={setStatus.isPending} onClick={() => setStopTarget(d)}>
                        Ngừng dùng
                      </Button>
                    ) : (
                      <Button
                        variant="outline"
                        size="sm"
                        disabled={setStatus.isPending}
                        onClick={() => changeStatus(d, true)}
                      >
                        Dùng lại
                      </Button>
                    )}
                  </TableCell>
                </TableRow>
              ))}
            </TableBody>
          </Table>
        )}
      </section>

      <Dialog open={stopTarget !== null} onOpenChange={(o) => !o && !setStatus.isPending && setStopTarget(null)}>
        <DialogContent showCloseButton={false}>
          <DialogHeader>
            <DialogTitle>Ngừng dùng phòng ban?</DialogTitle>
            <DialogDescription>
              {stopTarget?.name} sẽ chuyển sang "Ngừng dùng". Bạn có thể dùng lại bất cứ lúc nào.
            </DialogDescription>
          </DialogHeader>
          <DialogFooter>
            <Button variant="outline" onClick={() => setStopTarget(null)} disabled={setStatus.isPending}>
              Giữ nguyên
            </Button>
            <Button
              variant="destructive"
              onClick={() => stopTarget && changeStatus(stopTarget, false)}
              disabled={setStatus.isPending}
            >
              {setStatus.isPending ? 'Đang xử lý…' : 'Ngừng dùng'}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </div>
  )
}
