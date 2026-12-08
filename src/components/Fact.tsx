import { Link } from 'react-router'

/** Một chỉ số nhỏ trong danh sách `dl`, có thể mở danh sách tương ứng. */
export function Fact({ label, value, hint, to }: { label: string; value: string; hint?: string; to?: string }) {
  return (
    <div className="min-w-0">
      <dt className="text-muted-foreground">{label}</dt>
      <dd className="tabular mt-1 text-xl font-semibold">
        {to ? (
          <Link to={to} aria-label={`${label} (${value})`}
            className="inline-flex min-h-11 min-w-11 items-center rounded-md text-primary underline underline-offset-4 focus-visible:ring-2 focus-visible:ring-ring">
            {value}
          </Link>
        ) : value}
      </dd>
      {hint && (
        <dd className="text-xs text-muted-foreground [overflow-wrap:anywhere]">
          {hint}
        </dd>
      )}
    </div>
  )
}
