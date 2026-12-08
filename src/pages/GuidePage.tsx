import { ThemeSelect } from '@/components/ThemeSelect'
import { useEffect, useRef } from 'react'
import { ArrowDown, ArrowRight } from 'lucide-react'
import { Link, useLocation } from 'react-router'
import { useAuth } from '@/auth/context'
import { BrandMark } from '@/components/BrandMark'
import { Button } from '@/components/ui/button'

const topics = [
  { id: 'bat-dau', label: 'Bắt đầu phiên làm việc' },
  { id: 'ca-nhan', label: 'Xem dữ liệu cá nhân' },
  { id: 'to-chuc', label: 'Quản lý tổ chức' },
  { id: 'chia-se-camera', label: 'Chia sẻ camera' },
  { id: 'xu-ly-su-co', label: 'Xử lý sự cố' },
] as const

const sectionClass = 'scroll-mt-6 space-y-4 border-t py-7 first:border-t-0 first:pt-0'
const headingClass = 'scroll-mt-6 text-xl font-semibold text-foreground'
const stepsClass = 'list-decimal space-y-3 pl-6 marker:font-semibold marker:text-primary'
const linkClass = 'font-medium text-primary underline decoration-primary/40 underline-offset-4 hover:decoration-primary'

export function GuidePage() {
  const { status, user } = useAuth()
  const { hash } = useLocation()
  const headingRef = useRef<HTMLHeadingElement>(null)
  const authenticated = status === 'authenticated'

  useEffect(() => {
    const topic = topics.find(({ id }) => hash === `#${id}`)
    const target = topic ? document.getElementById(topic.id) : headingRef.current
    target?.focus()
  }, [hash])

  return (
    <div className="min-h-screen bg-surface text-foreground">
      <a href="#guide-content" className="sr-only z-50 rounded-md bg-background p-3 focus:not-sr-only focus:fixed focus:top-4 focus:left-4">Đến nội dung chính</a>
      <header className="border-b bg-background">
        <div className="mx-auto flex min-h-16 max-w-6xl items-center justify-between gap-3 px-4 sm:px-8">
          <Link to="/welcome" className="inline-flex min-h-11 items-center gap-2 font-semibold leading-tight">
            <BrandMark size={32} />
            Giám sát tư thế
          </Link>
          <div className="flex shrink-0 items-center gap-2">
            <ThemeSelect />
            <Button asChild variant="outline" className="min-h-11">
              <Link to={authenticated ? '/' : '/login'}>{authenticated ? 'Về Tổng quan' : 'Đăng nhập'}</Link>
            </Button>
          </div>
        </div>
      </header>

      <main id="guide-content" tabIndex={-1} className="mx-auto max-w-6xl space-y-8 px-4 py-9 sm:px-8 sm:py-14">
        <div className="space-y-3">
          <h1 ref={headingRef} tabIndex={-1} className="text-3xl font-semibold tracking-tight focus:outline-none sm:text-4xl">Hướng dẫn sử dụng</h1>
          <p className="max-w-xl text-sm leading-relaxed text-muted-foreground sm:text-base">
            Thiết lập camera trên ứng dụng desktop, bắt đầu nhận lời nhắc và xem lại phiên làm việc trên Dashboard.
          </p>
        </div>

        <div className="grid items-start gap-6 lg:grid-cols-[14rem_minmax(0,1fr)]">
          <nav aria-label="Mục lục hướng dẫn" className="rounded-xl border bg-background p-4 lg:sticky lg:top-6">
            <p className="mb-1 font-semibold">Mục lục</p>
            <ul className="grid gap-1 sm:grid-cols-2 lg:grid-cols-1">
              {topics.map(({ id, label }) => (
                <li key={id}>
                  <a href={`#${id}`} className="flex min-h-11 items-center justify-between gap-2 rounded-md px-2 py-2 text-sm font-medium hover:bg-accent">
                    {label}<ArrowDown className="size-4 shrink-0 text-primary" aria-hidden />
                  </a>
                </li>
              ))}
            </ul>
          </nav>

          <article className="rounded-xl border bg-background p-4 text-sm leading-relaxed text-muted-foreground sm:p-8 [&_strong]:font-semibold [&_strong]:text-foreground">
            <section className={sectionClass} aria-labelledby="bat-dau">
              <h2 id="bat-dau" tabIndex={-1} className={headingClass}>Bắt đầu phiên làm việc</h2>
              <ol className={stepsClass}>
                <li><strong>Đặt camera.</strong> Đặt camera hông ngang bên cạnh ghế để thấy tai, vai và hông. Nếu dùng camera trước, chỉnh để thấy mặt và cả hai vai.</li>
                <li><strong>Kiểm tra hình.</strong> Mở <strong>Thiết lập camera và máy chủ</strong> trên Desktop, chọn đúng thiết bị rồi bấm <strong>Kiểm tra hình</strong>. Nếu chỉ có một camera, chọn <strong>Không dùng camera trước</strong>. Bấm <strong>Lưu và tiếp tục</strong>.</li>
                <li><strong>Đăng nhập và hiệu chỉnh.</strong> Dùng cùng tài khoản trên Desktop và Dashboard nếu muốn xem lại dữ liệu. Ngồi thẳng, giữ yên và làm theo hướng dẫn trên màn hình cho đến khi hiệu chỉnh xong. Chọn <strong>Dùng không đăng nhập</strong> nếu chỉ muốn nhận lời nhắc tại máy.</li>
                <li><strong>Kết thúc phiên.</strong> Chọn <strong>Thoát</strong> từ biểu tượng ứng dụng ở khay hệ thống. Đóng cửa sổ chỉ thu ứng dụng xuống khay và camera vẫn theo dõi.</li>
              </ol>
              <figure className="max-w-xl">
                <img
                  src={`${import.meta.env.BASE_URL}welcome/goc-lam-viec.webp`}
                  width="1774"
                  height="887"
                  alt="Người làm việc nhìn từ bên cạnh, với camera trên chân đế hướng về phía vai và hông."
                  className="h-auto w-full rounded-lg"
                  loading="lazy"
                />
                <figcaption className="mt-2 text-xs">Minh họa cách đặt camera hông trên bàn làm việc.</figcaption>
              </figure>
            </section>

            <section className={sectionClass} aria-labelledby="ca-nhan">
              <h2 id="ca-nhan" tabIndex={-1} className={headingClass}>Xem dữ liệu cá nhân</h2>
              <ul className="list-disc space-y-2 pl-5">
                <li><strong>Tổng quan</strong> hiển thị tư thế lúc này và số liệu trong khoảng thời gian đã chọn.</li>
                <li>Mở <strong>Lịch sử cảnh báo</strong>, chọn <strong>Các lần cảnh báo</strong> để xem lời nhắc hoặc <strong>Phiên làm việc</strong> để xem thời gian và số cảnh báo từng phiên.</li>
                <li>Dùng <strong>Thói quen</strong> để xem số liệu theo thời gian. Mở <strong>Cấu hình</strong> để đổi thiết lập nhắc cá nhân rồi bấm <strong>Lưu cấu hình</strong>.</li>
              </ul>
              {authenticated && <Link className={linkClass} to="/history">Mở lịch sử cảnh báo <ArrowRight className="inline size-4" aria-hidden /></Link>}
            </section>

            <section className={sectionClass} aria-labelledby="to-chuc">
              <h2 id="to-chuc" tabIndex={-1} className={headingClass}>Quản lý tổ chức</h2>
              <p>Đăng nhập bằng tài khoản <strong>quản trị viên tổ chức</strong> để thấy nhóm menu <strong>Tổ chức</strong>.</p>
              <ul className="list-disc space-y-2 pl-5">
                <li>Vào <strong>Tổng quan tổ chức</strong> và chọn khoảng thời gian để xem số liệu tư thế, thời gian có mặt và số cảnh báo.</li>
                <li>Dùng <strong>Nhân viên</strong> và <strong>Phòng ban</strong> để quản lý tài khoản và sắp xếp thành viên. Mở <strong>Cấu hình tổ chức</strong> để đặt thiết lập nhắc mặc định cho nhân viên.</li>
              </ul>
              {user?.role === 'ORG_ADMIN' && <Link className={linkClass} to="/org">Mở Tổng quan tổ chức <ArrowRight className="inline size-4" aria-hidden /></Link>}
            </section>

            <section className={sectionClass} aria-labelledby="chia-se-camera">
              <h2 id="chia-se-camera" tabIndex={-1} className={headingClass}>Chia sẻ camera</h2>
              <ol className={stepsClass}>
                <li>Sau khi đăng nhập và hiệu chỉnh trên Desktop, chọn góc muốn chia sẻ rồi bấm <strong>Bật chia sẻ</strong>. Nếu ứng dụng yêu cầu FFmpeg, chọn tệp thực thi FFmpeg đã cài trên máy.</li>
                <li>Trên Dashboard, đăng nhập cùng tài khoản, mở <strong>Tổng quan</strong>, chọn đúng thiết bị và bấm <strong>Xem camera</strong>. Để quản trị viên cùng tổ chức xem được, bật tùy chọn <strong>Chia sẻ với quản trị viên tổ chức</strong> trên Desktop trước khi chia sẻ. Quản trị viên chọn nhân viên ở <strong>Tổng quan tổ chức</strong>.</li>
                <li>Chọn <strong>Dừng chia sẻ</strong> trên Desktop để dừng phát. Ứng dụng desktop vẫn tiếp tục theo dõi tư thế.</li>
              </ol>
            </section>

            <section className={sectionClass} aria-labelledby="xu-ly-su-co">
              <h2 id="xu-ly-su-co" tabIndex={-1} className={headingClass}>Xử lý sự cố</h2>
              <dl className="space-y-4">
                <div>
                  <dt className="font-semibold text-foreground">Camera không lên hình</dt>
                  <dd>Đóng ứng dụng khác đang dùng camera, chọn lại thiết bị và bấm <strong>Kiểm tra hình</strong>.</dd>
                </div>
                <div>
                  <dt className="font-semibold text-foreground">Hiệu chỉnh chưa đạt</dt>
                  <dd>Chỉnh ánh sáng và góc camera, ngồi thẳng, giữ yên rồi bấm <strong>Hiệu chỉnh lại</strong>.</dd>
                </div>
                <div>
                  <dt className="font-semibold text-foreground">Dashboard chưa có dữ liệu</dt>
                  <dd>Kiểm tra hai ứng dụng đăng nhập cùng tài khoản. Trên Dashboard, chọn khoảng thời gian chứa phiên vừa chạy và mở <strong>Chẩn đoán</strong> để xem tình trạng kết nối và đồng bộ.</dd>
                </div>
              </dl>
              {authenticated && <Link className={linkClass} to="/diagnostics">Mở Chẩn đoán <ArrowRight className="inline size-4" aria-hidden /></Link>}
            </section>
          </article>
        </div>
      </main>
    </div>
  )
}
