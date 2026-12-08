import { useState, type FormEvent } from 'react'
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import { request } from '@/lib/api/client'
import { toApiError } from '@/lib/api/errors'
import { formatDateTime } from '@/lib/time'

interface Invitation {
  id: string
  email: string
  expiresAt: string
}

export function OrganizationInvitations({ orgId }: { orgId: string }) {
  const client = useQueryClient()
  const [email, setEmail] = useState('')
  const [page, setPage] = useState(0)
  const key = ['organization-invitations', orgId]
  const size = 10
  const invitations = useQuery({
    queryKey: [...key, page],
    queryFn: () => request<Invitation[]>({ url: '/auth/invitations', params: { page, size } }),
    refetchInterval: 5_000,
  })
  const issue = useMutation({
    mutationFn: () => request<void>({ method: 'POST', url: '/auth/invitations', data: { email: email.trim() } }),
    onSuccess: () => { setEmail(''); setPage(0); return client.invalidateQueries({ queryKey: key }) },
  })
  const revoke = useMutation({
    mutationFn: (id: string) => request<void>({ method: 'DELETE', url: '/auth/invitations/' + id }),
    onSuccess: () => client.invalidateQueries({ queryKey: key }),
  })
  const failure = issue.error ? toApiError(issue.error) : null

  function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    if (!issue.isPending) issue.mutate()
  }

  return (
    <section aria-labelledby="invitations-title" className="space-y-3 rounded-xl border bg-card p-5">
      <h2 id="invitations-title" className="font-semibold">Lời mời vào tổ chức</h2>
      <form className="flex flex-wrap items-end gap-3" onSubmit={submit}>
        <div className="min-w-52 grow space-y-1.5">
          <Label htmlFor="invite-email">Email người được mời</Label>
          <Input id="invite-email" type="email" required maxLength={254} value={email} onChange={e => setEmail(e.target.value)} className="h-11" />
        </div>
        <Button className="min-h-11" disabled={issue.isPending}>{issue.isPending ? 'Đang yêu cầu gửi…' : 'Gửi lời mời'}</Button>
      </form>
      {failure && <p role="alert" className="text-sm text-destructive">{failure.code === 'AUTH_EMAIL_UNAVAILABLE'
        ? 'Tính năng gửi email đang tạm thời không khả dụng.'
        : failure.status === 429 ? 'Bạn đã gửi quá nhiều yêu cầu. Vui lòng đợi rồi thử lại.' : 'Không tạo được lời mời. Vui lòng thử lại.'}</p>}
      {issue.isSuccess && <p role="status" className="text-sm">Đã tiếp nhận yêu cầu gửi lời mời.</p>}
      {invitations.isPending && <p role="status" className="text-sm">Đang tải lời mời…</p>}
      {invitations.isError && <p role="alert" className="text-sm">Không tải được danh sách lời mời.</p>}
      {invitations.data?.length === 0 && <p className="text-sm text-muted-foreground">Không có lời mời còn hiệu lực trên trang này.</p>}
      <ul className="divide-y">
        {invitations.data?.map(item => <li key={item.id} className="flex flex-wrap items-center justify-between gap-3 py-2">
          <div className="min-w-0 break-all">
            <p>{item.email}</p>
            <p className="text-sm text-muted-foreground">Hết hạn {formatDateTime(item.expiresAt)}</p>
          </div>
          <Button variant="outline" className="min-h-11" disabled={revoke.isPending} onClick={() => {
            if (window.confirm('Thu hồi lời mời gửi đến ' + item.email + '?')) revoke.mutate(item.id)
          }}>Thu hồi lời mời</Button>
        </li>)}
      </ul>
      {revoke.isError && <p role="alert" className="text-sm text-destructive">Không thu hồi được lời mời.</p>}
      {revoke.isSuccess && <p role="status" className="text-sm">Đã thu hồi lời mời.</p>}
      {(page > 0 || invitations.data?.length === size) && <div className="flex gap-2">
        <Button variant="outline" disabled={!page} onClick={() => setPage(page - 1)}>Trang trước</Button>
        <Button variant="outline" disabled={invitations.data?.length !== size} onClick={() => setPage(page + 1)}>Trang sau</Button>
      </div>}
    </section>
  )
}
