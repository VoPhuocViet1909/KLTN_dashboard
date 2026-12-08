import { alertLabel } from '@/lib/labels'

/**
 * Số lần cảnh báo theo loại: thanh ngang một màu, xếp giảm dần, số ghi ngay cuối thanh.
 * Làm bằng HTML thường (không cần thư viện) – mỗi hàng có title làm tooltip.
 */
export function AlertBreakdown({ alerts }: { alerts: Record<string, number> }) {
  const rows = Object.entries(alerts)
    .filter(([, n]) => n > 0)
    .sort((a, b) => b[1] - a[1])
  const max = Math.max(1, ...rows.map(([, n]) => n))
  const countWidth = String(max).length
  const total = rows.reduce((a, [, n]) => a + n, 0)

  if (rows.length === 0) {
    return <p className="text-sm text-muted-foreground">Không có cảnh báo nào trong khoảng này.</p>
  }

  return (
    <ul className="space-y-3">
      {rows.map(([type, n]) => (
        <li
          key={type}
          className="grid grid-cols-[minmax(0,2fr)_minmax(0,3fr)] items-center gap-3 text-sm"
          title={`${alertLabel(type)}: ${n} lần (${Math.round((n / total) * 100)}%)`}
        >
          <span className="text-muted-foreground [overflow-wrap:anywhere]">{alertLabel(type)}</span>
          <span className="tabular flex min-w-0 items-center gap-2 font-medium">
            <span
              className="h-3 rounded-r-[4px] bg-chart-1"
              style={{ width: `calc((100% - ${countWidth}ch - 0.5rem) * ${n / max})`, minWidth: 4 }}
              aria-hidden
            />
            <span className="shrink-0">{n}</span>
          </span>
        </li>
      ))}
    </ul>
  )
}
