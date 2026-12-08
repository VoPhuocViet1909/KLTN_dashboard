import { useState, type FormEvent } from 'react'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import { endSession, request } from '@/lib/api/client'
import { toApiError } from '@/lib/api/errors'

export function ChangePassword() {
  const [validationError, setValidationError] = useState('')
  const [error, setError] = useState('')
  const [submitting, setSubmitting] = useState(false)

  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    const data = new FormData(event.currentTarget)
    const currentPassword = String(data.get('current'))
    const newPassword = String(data.get('next'))
    setError('')
    if (newPassword !== data.get('confirm')) {
      setValidationError('Hai lần nhập mật khẩu mới cần giống nhau.')
    } else if (newPassword === currentPassword) {
      setValidationError('Hãy chọn mật khẩu khác với mật khẩu hiện tại.')
    } else if (new TextEncoder().encode(newPassword).length > 72) {
      setValidationError('Mật khẩu mới phải có tối đa 72 byte khi mã hóa UTF-8.')
    } else {
      setValidationError('')
      setSubmitting(true)
      try {
        await request<void>({ method: 'POST', url: '/auth/password/change', data: { currentPassword, newPassword } })
        endSession({ notice: 'Đã đổi mật khẩu. Hãy đăng nhập lại bằng mật khẩu mới.' })
      } catch (cause) {
        const failure = toApiError(cause)
        setError(failure.code === 'AUTH_INVALID_CREDENTIALS'
          ? 'Mật khẩu hiện tại không đúng.'
          : failure.status === 429 ? 'Bạn đã thử quá nhiều lần. Vui lòng đợi rồi thử lại.' : 'Không đổi được mật khẩu. Vui lòng thử lại.')
      } finally {
        setSubmitting(false)
      }
    }
  }

  return (
    <section aria-labelledby="change-password-title" className="max-w-3xl space-y-3 rounded-xl border bg-card p-5">
      <h2 id="change-password-title" className="font-semibold">Đổi mật khẩu</h2>
      <p className="text-sm text-muted-foreground">Mật khẩu mới cần ít nhất 15 ký tự. Sau khi đổi, bạn sẽ được đăng xuất trên tất cả thiết bị.</p>
      <form className="max-w-sm space-y-3" onSubmit={submit}>
        <div className="space-y-1.5"><Label htmlFor="current-password">Mật khẩu hiện tại</Label>
          <Input id="current-password" name="current" type="password" autoComplete="current-password" maxLength={200} required className="h-11" /></div>
        <div className="space-y-1.5"><Label htmlFor="new-password">Mật khẩu mới</Label>
          <Input id="new-password" name="next" type="password" autoComplete="new-password" minLength={15} maxLength={72} required className="h-11" /></div>
        <div className="space-y-1.5"><Label htmlFor="confirm-password">Nhập lại mật khẩu mới</Label>
          <Input id="confirm-password" name="confirm" type="password" autoComplete="new-password" maxLength={72} required className="h-11" /></div>
        {(validationError || error) && <p role="alert" className="text-sm text-destructive">{validationError || error}</p>}
        <Button disabled={submitting} className="min-h-11">{submitting ? 'Đang đổi mật khẩu…' : 'Đổi mật khẩu'}</Button>
      </form>
    </section>
  )
}
