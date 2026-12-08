import { useEffect, useRef, useState, type FormEvent } from 'react'
import { Link, useLocation, useNavigate } from 'react-router'
import { useAuth } from '@/auth/context'
import { BrandMark } from '@/components/BrandMark'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import { endSession, request } from '@/lib/api/client'
import { toApiError } from '@/lib/api/errors'

const actions = {
  register: { title: 'Tạo tài khoản cá nhân', button: 'Gửi email xác minh', url: '/auth/register' },
  forgot: { title: 'Quên mật khẩu', button: 'Gửi email đặt lại', url: '/auth/password/forgot' },
  activate: { title: 'Xác minh email và tạo tài khoản', button: 'Tạo tài khoản', url: '/auth/register/verify' },
  reset: { title: 'Đặt lại mật khẩu', button: 'Đặt lại mật khẩu', url: '/auth/password/reset' },
  join: { title: 'Tham gia tổ chức', button: 'Chấp nhận lời mời', url: '/auth/invitations/accept' },
}

type Action = keyof typeof actions

function readToken(hash: string) {
  const value = new URLSearchParams(hash.slice(1)).get('token')
  return value && /^[A-Za-z0-9_-]{43}$/.test(value) ? value : null
}

export function AccountActionPage({ action }: { action: Action }) {
  const { pathname, search, hash } = useLocation()
  const navigate = useNavigate()
  const [token, setToken] = useState(() => readToken(hash))
  const [factor, setFactor] = useState(false)
  const [error, setError] = useState('')
  const [done, setDone] = useState(false)
  const [busy, setBusy] = useState(false)
  const problem = useRef<HTMLParagraphElement>(null)
  const auth = useAuth()
  const spec = actions[action]
  const emailOnly = action === 'register' || action === 'forgot'
  const passwordForm = action === 'activate' || action === 'reset'
  const needsLogin = action === 'join' && auth.status === 'anonymous'

  useEffect(() => {
    if (hash) void navigate({ pathname, search, hash: '' }, { replace: true })
  }, [hash, navigate, pathname, search])

  useEffect(() => {
    if (error) problem.current?.focus()
  }, [error])

  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    const data = new FormData(event.currentTarget)
    const email = String(data.get('email') ?? '').trim()
    const password = String(data.get('password') ?? '')
    if (passwordForm && (password !== data.get('confirmation') || new TextEncoder().encode(password).length > 72)) {
      setError(password !== data.get('confirmation')
        ? 'Hai lần nhập mật khẩu cần giống nhau.'
        : 'Mật khẩu phải có tối đa 72 byte khi mã hóa UTF-8.')
      return
    }

    setError('')
    setBusy(true)
    try {
      if (needsLogin) {
        await auth.login(email, password, factor ? String(data.get('code') ?? '').trim() : undefined)
        return
      }
      const body = emailOnly ? { email } : passwordForm ? { token, password, name: data.get('name') ?? undefined } : { token }
      await request({ method: 'POST', url: spec.url, data: body })
      setToken(null)
      setDone(true)
      if (action === 'join') endSession({ notice: 'Đã tham gia tổ chức. Hãy đăng nhập lại để cập nhật quyền.' })
    } catch (cause) {
      const failure = toApiError(cause)
      if (failure.code === 'AUTH_MFA_REQUIRED' || failure.code === 'AUTH_MFA_INVALID') {
        setFactor(true)
        setError(failure.code === 'AUTH_MFA_REQUIRED'
          ? 'Nhập mã từ ứng dụng xác thực hoặc mã dự phòng.'
          : 'Mã xác thực sai, hết hạn hoặc đã được dùng.')
      } else if (failure.code === 'AUTH_MFA_RATE_LIMITED') {
        setError('Bạn đã thử nhiều lần. Hãy đợi 5 phút.')
      } else if (failure.code === 'AUTH_INVALID_EMAIL_ACTION') {
        setError(action === 'join'
          ? 'Link đã hết hiệu lực hoặc tài khoản không khớp với lời mời. Kiểm tra email nhận lời mời.'
          : 'Link không hợp lệ, đã hết hạn hoặc đã được dùng. Bạn có thể yêu cầu link mới.')
      } else if (failure.code === 'AUTH_INVALID_CREDENTIALS') {
        setError('Email hoặc mật khẩu không đúng, hoặc tài khoản đã bị khóa.')
      } else if (failure.status === 429) {
        setError('Bạn đã gửi quá nhiều yêu cầu. Vui lòng đợi rồi thử lại.')
      } else if (failure.code === 'AUTH_EMAIL_UNAVAILABLE') {
        setError('Tính năng gửi email đang tạm thời không khả dụng.')
      } else {
        setError('Không xử lý được yêu cầu. Kiểm tra thông tin và thử lại.')
      }
    } finally {
      setBusy(false)
    }
  }

  let success = 'Nếu địa chỉ đủ điều kiện, bạn sẽ nhận được email hướng dẫn. Hãy kiểm tra cả hộp thư rác.'
  if (action === 'activate') success = 'Đã xác minh email và tạo tài khoản. Bạn có thể đăng nhập.'
  if (action === 'reset') success = 'Đã đặt lại mật khẩu và thu hồi các phiên cũ. Hãy đăng nhập bằng mật khẩu mới.'
  if (action === 'join') success = 'Đã tham gia tổ chức. Đăng nhập lại để sử dụng quyền mới.'
  const retryPath = action === 'activate' ? '/auth/register' : action === 'reset' ? '/auth/forgot' : null

  return (
    <main className="grid min-h-screen place-items-center bg-surface px-4 py-10">
      <section aria-labelledby="account-action-title" className="w-full max-w-md space-y-5 rounded-xl border bg-background p-5 sm:p-8">
        <BrandMark size={40} />
        <h1 id="account-action-title" className="text-2xl font-semibold">{spec.title}</h1>
        {done ? <p role="status">{success}</p> : !emailOnly && !token ? (
          <div className="space-y-2">
            <p role="alert">Hãy mở link đầy đủ từ email của bạn.</p>
            {retryPath && <Link className="text-primary underline" to={retryPath}>Yêu cầu link mới</Link>}
          </div>
        ) : action === 'join' && auth.status === 'loading' ? <p role="status">Đang kiểm tra phiên…</p> : (
          <form className="space-y-4" onSubmit={submit}>
            {(emailOnly || needsLogin) && <div className="space-y-1.5">
              <Label htmlFor="account-email">Email</Label>
              <Input id="account-email" name="email" type="email" autoComplete="email" maxLength={254} required className="h-11" />
            </div>}
            {action === 'activate' && <div className="space-y-1.5">
              <Label htmlFor="account-name">Tên hiển thị (không bắt buộc)</Label>
              <Input id="account-name" name="name" autoComplete="name" maxLength={200} className="h-11" />
            </div>}
            {(passwordForm || needsLogin) && <div className="space-y-1.5">
              <Label htmlFor="account-password">{passwordForm ? 'Mật khẩu mới' : 'Mật khẩu'}</Label>
              <Input id="account-password" name="password" type="password" className="h-11" required
                minLength={passwordForm ? 15 : undefined} maxLength={passwordForm ? 72 : 200}
                autoComplete={passwordForm ? 'new-password' : 'current-password'}
                aria-describedby={passwordForm ? 'account-password-rule' : undefined} />
              {passwordForm && <p id="account-password-rule" className="text-sm text-muted-foreground">Dùng ít nhất 15 ký tự.</p>}
            </div>}
            {passwordForm && <div className="space-y-1.5">
              <Label htmlFor="account-confirmation">Nhập lại mật khẩu mới</Label>
              <Input id="account-confirmation" name="confirmation" type="password" className="h-11" required autoComplete="new-password" />
            </div>}
            {needsLogin && factor && <div className="space-y-1.5">
              <Label htmlFor="join-code">Mã xác thực hoặc mã dự phòng</Label>
              <Input id="join-code" name="code" className="h-11" autoComplete="one-time-code"
                autoCapitalize="none" spellCheck={false} maxLength={43} required />
            </div>}
            {action === 'join' && (needsLogin
              ? <p className="text-sm text-muted-foreground">Dùng tài khoản mang email nhận lời mời. Nếu chưa có, hãy tạo tài khoản rồi mở lại link.</p>
              : <p className="text-sm text-muted-foreground">Bạn đang dùng {auth.user?.email ?? 'tài khoản hiện tại'}. Sau khi chấp nhận, bạn sẽ cần đăng nhập lại.</p>)}
            {error && <p ref={problem} tabIndex={-1} role="alert" className="text-sm text-destructive">{error}</p>}
            <Button type="submit" disabled={busy} className="min-h-11 w-full">
              {busy ? 'Đang xử lý…' : needsLogin ? 'Đăng nhập để tiếp tục' : spec.button}
            </Button>
            {action === 'join' && !needsLogin && <Button type="button" variant="outline" disabled={busy}
              className="min-h-11 w-full" onClick={() => void auth.logout()}>Dùng tài khoản khác</Button>}
            {needsLogin && <Link className="block py-2 text-primary underline" to="/auth/register">Tạo tài khoản</Link>}
          </form>
        )}
        <Button asChild variant="link" className="min-h-11 px-0"><Link to="/login">Về trang đăng nhập</Link></Button>
      </section>
    </main>
  )
}
