import { useState, type FormEvent } from 'react'
import { useQuery } from '@tanstack/react-query'
import { Link } from 'react-router'
import { useAuth } from '@/auth/context'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import { endSession, request } from '@/lib/api/client'
import { toApiError } from '@/lib/api/errors'

const messages: Record<string, string> = {
  AUTH_INVALID_CREDENTIALS: 'Mật khẩu hiện tại không đúng.',
  AUTH_MFA_INVALID: 'Mã xác thực sai, hết hạn hoặc đã được dùng.',
  AUTH_MFA_RATE_LIMITED: 'Bạn đã thử nhiều lần. Hãy đợi 5 phút.',
  AUTH_MFA_SETUP_EXPIRED: 'Phiên thiết lập đã hết hạn. Hãy tạo khóa thiết lập mới.',
  AUTH_ACCOUNT_ACTION_RATE_LIMITED: 'Bạn đã gửi quá nhiều yêu cầu. Vui lòng đợi rồi thử lại.',
}

export function MfaPage() {
  const auth = useAuth()
  const status = useQuery({
    queryKey: ['mfa-status', auth.user?.id],
    queryFn: () => request<{ available: boolean; enabled: boolean }>({ url: '/auth/mfa' }),
    enabled: auth.status === 'authenticated',
  })
  const [setupKey, setSetupKey] = useState('')
  const [recovery, setRecovery] = useState<string[]>([])
  const [disabled, setDisabled] = useState(false)
  const [error, setError] = useState('')
  const [busy, setBusy] = useState(false)
  const enabled = status.data?.enabled === true

  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    const form = event.currentTarget
    const values = new FormData(form)
    const data = { currentPassword: String(values.get('password') ?? ''), code: String(values.get('code') ?? '').trim() || undefined }
    setBusy(true)
    setError('')
    try {
      if (enabled) {
        await request<void>({ method: 'POST', url: '/auth/mfa/disable', data })
        setDisabled(true)
        endSession({ notice: 'Đã tắt xác thực hai bước. Hãy đăng nhập lại.' })
      } else if (!setupKey) {
        const setup = await request<{ setupKey: string }>({ method: 'POST', url: '/auth/mfa/setup', data })
        setSetupKey(setup.setupKey)
        form.reset()
      } else {
        const result = await request<{ recoveryCodes: string[] }>({ method: 'POST', url: '/auth/mfa/enable', data })
        setSetupKey('')
        setRecovery(result.recoveryCodes)
        endSession({ notice: 'Xác thực hai bước đã bật. Hãy đăng nhập lại.' })
      }
    } catch (cause) {
      const failure = toApiError(cause)
      if (failure.code === 'AUTH_MFA_SETUP_EXPIRED') setSetupKey('')
      setError(messages[failure.code] ?? 'Không cập nhật được xác thực hai bước. Vui lòng thử lại.')
    } finally {
      setBusy(false)
    }
  }

  return (
    <main className="grid min-h-screen place-items-center bg-surface px-4 py-10">
      <section aria-labelledby="mfa-title" className="w-full max-w-lg space-y-4 rounded-xl border bg-card p-5 sm:p-8">
        <h1 id="mfa-title" className="text-2xl font-semibold">Xác thực hai bước</h1>
        {recovery.length > 0 ? (
          <>
            <p role="status">Đã bật xác thực hai bước. Lưu các mã dự phòng bên dưới trước khi rời trang. Mỗi mã dùng được một lần.</p>
            <ul className="space-y-2 rounded-md bg-accent p-3 text-sm">
              {recovery.map(code => <li key={code}><code className="break-all">{code}</code></li>)}
            </ul>
            <p className="text-sm text-muted-foreground">Khi đăng nhập bằng ứng dụng xác thực, hãy chờ mã mới sau mã vừa dùng để bật tính năng.</p>
          </>
        ) : disabled ? <p role="status">Đã tắt xác thực hai bước và thu hồi mọi phiên.</p>
          : auth.status === 'loading' ? <p role="status">Đang kiểm tra phiên…</p>
          : auth.status !== 'authenticated' ? <p>Đăng nhập để quản lý xác thực hai bước.</p>
          : status.isPending ? <p role="status">Đang tải trạng thái…</p>
          : status.isError ? <p role="alert">Không đọc được trạng thái xác thực hai bước.</p>
          : !status.data?.available && !enabled ? <p>Máy chủ chưa bật xác thực bằng ứng dụng tạo mã.</p>
          : (
            <form className="space-y-4" onSubmit={submit}>
              {enabled ? <p>Đang bật. Tắt xác thực hai bước sẽ đăng xuất mọi thiết bị.</p>
                : setupKey ? (
                  <div className="space-y-2">
                    <p>Trong ứng dụng xác thực, thêm tài khoản theo thời gian rồi nhập khóa này. Chọn 6 chữ số và chu kỳ 30 giây nếu ứng dụng hỏi.</p>
                    <code className="block break-all rounded bg-accent p-3">{setupKey}</code>
                  </div>
                ) : <p>Thêm ứng dụng tạo mã để bảo vệ tài khoản khi đăng nhập.</p>}
              <div className="space-y-1.5">
                <Label htmlFor="mfa-password">Mật khẩu hiện tại</Label>
                <Input id="mfa-password" className="h-11" name="password" type="password" autoComplete="current-password" required maxLength={200} />
              </div>
              {(setupKey || enabled) && <div className="space-y-1.5">
                <Label htmlFor="mfa-code">{enabled ? 'Mã xác thực hoặc mã dự phòng' : 'Mã xác thực 6 chữ số'}</Label>
                <Input id="mfa-code" className="h-11" name="code" autoComplete="one-time-code" autoCapitalize="none"
                  spellCheck={false} inputMode={enabled ? 'text' : 'numeric'} required
                  pattern={enabled ? '[0-9]{6}|[A-Za-z0-9_\\-]{43}' : '[0-9]{6}'} maxLength={enabled ? 43 : 6} />
              </div>}
              {error && <p role="alert" className="text-sm text-destructive">{error}</p>}
              <Button type="submit" disabled={busy} className="min-h-11">
                {busy ? 'Đang xử lý…' : enabled ? 'Tắt xác thực hai bước' : setupKey ? 'Bật xác thực hai bước' : 'Tạo khóa thiết lập'}
              </Button>
            </form>
          )}
        <Button asChild variant="link" className="min-h-11 px-0">
          {auth.status === 'authenticated' ? <Link to="/settings">Về Cấu hình</Link> : <Link to="/login">Về trang đăng nhập</Link>}
        </Button>
      </section>
    </main>
  )
}
