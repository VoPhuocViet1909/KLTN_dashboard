import { useState } from 'react'
import { Tabs, TabsList, TabsTrigger } from '@/components/ui/tabs'
import { CLASS_LABEL, type PostureClass } from '@/lib/postureClass'
import { CLASS_TIP, FIGURE_VIEWBOX, postureFigure, type FigureRole, type FigureShape } from '@/lib/postureFigure'

/** Màu theo token design system; phần cơ thể bị lỗi dùng destructive như hình của Desktop. */
const ROLE_COLOR: Record<FigureRole, string> = {
  floor: 'var(--muted)',
  seat: 'var(--input)',
  frame: 'var(--muted-foreground)',
  screen: 'var(--chart-2)',
  plumb: 'var(--muted-foreground)',
  shirt: 'var(--primary)',
  sleeve: 'var(--chart-3)',
  pants: 'var(--chart-5)',
  skin: 'var(--chart-4)',
  hair: 'var(--chart-5)',
  shoe: 'var(--foreground)',
  eye: 'var(--foreground)',
  warn: 'var(--destructive)',
}

function Shape({ s }: { s: FigureShape }) {
  const color = ROLE_COLOR[s.role]
  switch (s.kind) {
    case 'line':
      return <line x1={s.x1} y1={s.y1} x2={s.x2} y2={s.y2} stroke={color} strokeWidth={s.width} strokeLinecap="round" strokeDasharray={s.dash} />
    case 'circle':
      return <circle cx={s.cx} cy={s.cy} r={s.r} fill={color} />
    case 'ellipse':
      return <ellipse cx={s.cx} cy={s.cy} rx={s.rx} ry={s.ry} fill={color} />
    case 'rect':
      return <rect x={s.x} y={s.y} width={s.w} height={s.h} rx={s.rx} fill={color} />
    case 'path':
      return s.width
        ? <path d={s.d} fill="none" stroke={color} strokeWidth={s.width} strokeLinecap="round" />
        : <path d={s.d} fill={color} />
  }
}

/** Người nộm nhìn ngang cho một lớp tư thế. */
export function PostureFigure({ posture, label }: { posture: PostureClass; label: string }) {
  return (
    <svg viewBox={`0 0 ${FIGURE_VIEWBOX.width} ${FIGURE_VIEWBOX.height}`} className="h-auto w-full" role="img" aria-label={label}>
      {postureFigure(posture).map((s, i) => <Shape key={i} s={s} />)}
    </svg>
  )
}

/**
 * Cặp hình "tư thế của bạn / cách chỉnh" cho các lớp xấu đã gặp (nhiều nhất trước).
 * Chưa có lớp xấu thì chỉ hiện tư thế tham khảo.
 */
export function PostureGuide({ bad }: { bad: PostureClass[] }) {
  const [picked, setPicked] = useState<PostureClass | null>(null)
  const current = picked && bad.includes(picked) ? picked : bad[0] ?? null

  return (
    <div className="space-y-3">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <h3 className="text-sm font-medium">Minh họa tư thế</h3>
        {bad.length > 1 && current && (
          <Tabs value={current} onValueChange={(v) => setPicked(v as PostureClass)}>
            <TabsList aria-label="Chọn tư thế cần xem minh họa" className="h-auto flex-wrap">
              {bad.map((c) => <TabsTrigger key={c} value={c}>{CLASS_LABEL[c]}</TabsTrigger>)}
            </TabsList>
          </Tabs>
        )}
      </div>
      <div className={current ? 'grid gap-4 sm:grid-cols-2' : 'max-w-sm'}>
        {current && (
          <figure className="space-y-1">
            <div className="rounded-lg border bg-background p-2">
              <PostureFigure posture={current} label={`Minh họa lỗi: ${CLASS_LABEL[current]}`} />
            </div>
            <figcaption className="text-sm">
              <span className="font-medium">Tư thế của bạn: {CLASS_LABEL[current]}</span>
              <span className="block text-muted-foreground">Phần tô đỏ lệch khỏi đường dọi.</span>
            </figcaption>
          </figure>
        )}
        <figure className="space-y-1">
          <div className="rounded-lg border bg-background p-2">
            <PostureFigure posture="GOOD" label="Tư thế ngồi đúng: tai, vai và hông thẳng một đường" />
          </div>
          <figcaption className="text-sm">
            <span className="font-medium">{current ? 'Cách chỉnh' : 'Tư thế tham khảo'}</span>
            <span className="block text-muted-foreground">{CLASS_TIP[current ?? 'GOOD']}</span>
          </figcaption>
        </figure>
      </div>
    </div>
  )
}
