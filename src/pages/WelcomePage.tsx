import { ThemeSelect } from '@/components/ThemeSelect'
import { ArrowDown, ArrowRight, Building2, Plus, UserRound } from 'lucide-react'
import { Link } from 'react-router'
import { BrandMark } from '@/components/BrandMark'
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs'
import './welcome.css'

const imageBase = `${import.meta.env.BASE_URL}welcome/`

const experiences = [
  {
    id: 'personal',
    label: 'Cá nhân',
    icon: UserRound,
    title: 'Lịch sử của bạn',
    description: 'Xem thời lượng từng phiên làm việc và số lần bạn được nhắc chỉnh tư thế.',
    image: 'phien-lam-viec',
    alt: 'Tab Phiên làm việc trên Dashboard cá nhân, có thời lượng và số cảnh báo của từng phiên.',
    action: 'Vào demo cá nhân',
    destination: '/',
  },
  {
    id: 'organization',
    label: 'Doanh nghiệp',
    icon: Building2,
    title: 'Tổng quan tổ chức',
    description: 'Xem số liệu tư thế tổng hợp và theo dõi xu hướng của các phòng ban.',
    image: 'tong-quan-to-chuc',
    alt: 'Dashboard tổ chức với điểm tư thế trung bình, thời gian ngồi sai và số cảnh báo.',
    action: 'Vào demo doanh nghiệp',
    destination: '/org',
  },
]

const privacy = [
  {
    question: 'Camera hoạt động khi nào?',
    answer: 'Ứng dụng desktop mở camera đã chọn khi bạn kiểm tra hình hoặc khi ứng dụng đang hiệu chỉnh và theo dõi tư thế. Thu ứng dụng xuống khay vẫn tiếp tục theo dõi. Thoát ứng dụng sẽ dừng camera.',
  },
  {
    question: 'Dữ liệu nào được lưu?',
    answer: 'Ứng dụng phân tích hình ảnh trên máy. Khi đăng nhập, ứng dụng đồng bộ các số đo tư thế, phiên làm việc và cảnh báo để bạn xem lại trên Dashboard. Lịch sử trên Dashboard không lưu ảnh hay video camera. Chế độ dùng không đăng nhập không gửi số liệu lên máy chủ.',
  },
  {
    question: 'Ai có thể xem trực tiếp?',
    answer: 'Bạn phải bật chia sẻ trên ứng dụng desktop cho mỗi phiên. Mặc định, chỉ tài khoản của bạn có thể xem. Nếu bạn chọn chia sẻ với tổ chức, quản trị viên cùng tổ chức cũng có thể xem. Bạn có thể dừng chia sẻ mà vẫn tiếp tục theo dõi tư thế.',
  },
]

export function WelcomePage() {
  return (
    <div className="welcome" id="dau-trang">
      <a href="#noi-dung" className="welcome-skip">Đến nội dung chính</a>
      <header className="welcome-header">
        <div className="welcome-container welcome-header-inner">
          <a className="welcome-brand" href="#dau-trang">
            <BrandMark size={32} />
            Giám sát tư thế
          </a>
          <nav aria-label="Điều hướng giới thiệu">
            <a className="welcome-section-link" href="#cach-hoat-dong">Cách hoạt động</a>
            <a className="welcome-section-link" href="#trai-nghiem">Trải nghiệm</a>
            <ThemeSelect />
            <Link className="welcome-login" to="/login">Đăng nhập</Link>
          </nav>
        </div>
      </header>

      <main id="noi-dung" tabIndex={-1}>
        <section className="welcome-hero" aria-labelledby="welcome-title">
          <img
            className="welcome-hero-image"
            src={`${imageBase}goc-lam-viec.webp`}
            alt="Minh họa camera hông trên chân đế, đặt cạnh bàn và hướng về phía người đang ngồi làm việc."
            fetchPriority="high"
            width="1774"
            height="887"
          />
          <div className="welcome-container welcome-hero-inner">
            <div className="welcome-hero-copy">
              <h1 id="welcome-title">Hiểu thói quen<br className="welcome-desktop-break" /> ngồi của bạn.</h1>
              <p>Nhận lời nhắc chỉnh tư thế khi làm việc và xem lại từng phiên trên Dashboard.</p>
              <div className="flex flex-wrap items-center gap-x-5 gap-y-2">
                <a className="welcome-action" href="#trai-nghiem">Khám phá bản demo <ArrowDown aria-hidden /></a>
                <Link to="/huong-dan" className="inline-flex min-h-11 items-center text-sm font-semibold underline underline-offset-4">Hướng dẫn sử dụng</Link>
              </div>
            </div>
          </div>
        </section>

        <section id="cach-hoat-dong" className="welcome-section welcome-container" aria-labelledby="welcome-story">
          <div className="welcome-intro">
            <h2 id="welcome-story">Từ lời nhắc đến lịch sử.</h2>
            <p>Cùng một phiên làm việc mẫu, từ ứng dụng desktop đến Dashboard.</p>
          </div>
          <div className="welcome-story-grid">
            <figure>
              <div className="welcome-story-image welcome-story-desktop">
                <img src={`${imageBase}loi-nhac-desktop.webp`} alt="Ứng dụng desktop đang nhắc cúi cổ, gù lưng." loading="lazy" />
              </div>
              <figcaption>Ứng dụng desktop nhắc bạn chỉnh lại tư thế.</figcaption>
            </figure>
            <figure>
              <div className="welcome-story-image welcome-story-history">
                <picture>
                  <source media="(max-width: 600px)" srcSet={`${imageBase}lich-su-canh-bao-hep.webp`} />
                  <img src={`${imageBase}lich-su-canh-bao.webp`} alt="Cảnh báo cúi cổ, gù lưng của phiên mẫu trong lịch sử Dashboard." loading="lazy" />
                </picture>
              </div>
              <figcaption>Dashboard ghi lại lời nhắc lúc 18:28, kéo dài 30 giây.</figcaption>
            </figure>
          </div>
        </section>

        <section id="trai-nghiem" className="welcome-section welcome-experiences" aria-labelledby="welcome-experiences">
          <div className="welcome-container">
            <div className="welcome-intro">
              <h2 id="welcome-experiences">Chọn trải nghiệm của bạn.</h2>
              <p>Xem trước Dashboard với dữ liệu mẫu. Các nút vào demo mở trang đăng nhập.</p>
            </div>
            <Tabs defaultValue="personal" className="welcome-tabs">
              <TabsList className="welcome-tab-list" aria-label="Vai trò xem trước">
                {experiences.map(({ id, label, icon: Icon }) => (
                  <TabsTrigger key={id} value={id} className="welcome-tab">
                    <Icon aria-hidden /> {label}
                  </TabsTrigger>
                ))}
              </TabsList>
              {experiences.map((experience) => (
                <TabsContent key={experience.id} value={experience.id} className="welcome-preview">
                  <div className="welcome-preview-copy">
                    <h3>{experience.title}</h3>
                    <p>{experience.description}</p>
                    <Link className="welcome-action" to="/login" state={{ from: experience.destination }}>
                      {experience.action} <ArrowRight aria-hidden />
                    </Link>
                  </div>
                  <picture>
                    <source media="(max-width: 600px)" srcSet={`${imageBase}${experience.image}-hep.webp`} />
                    <img src={`${imageBase}${experience.image}.webp`} alt={experience.alt} loading="lazy" />
                  </picture>
                </TabsContent>
              ))}
            </Tabs>
          </div>
        </section>

        <section className="welcome-section welcome-privacy welcome-container" aria-labelledby="welcome-privacy">
          <h2 id="welcome-privacy">Camera và quyền riêng tư.</h2>
          <div>
            {privacy.map(({ question, answer }) => (
              <details key={question}>
                <summary>{question}<Plus aria-hidden /></summary>
                <p>{answer}</p>
              </details>
            ))}
          </div>
        </section>
      </main>
    </div>
  )
}
