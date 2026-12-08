import { Badge } from '@/components/ui/badge'
import { Button } from '@/components/ui/button'
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '@/components/ui/table'
import { useOperations } from '@/lib/api/operations'
import { formatDateTime } from '@/lib/time'

const STATUS_LABEL = {
  UP: 'Hoạt động',
  DEGRADED: 'Suy giảm',
  DOWN: 'Ngừng hoạt động',
  UNKNOWN: 'Chưa rõ',
}

export function AdminOperationsPage() {
  const operations = useOperations()
  const rows = operations.data?.services ?? []

  return (
    <div className="max-w-5xl space-y-8">
      <header className="flex flex-wrap items-end justify-between gap-4">
        <h1 className="text-2xl font-semibold">Vận hành hệ thống</h1>
        <Button variant="outline" className="min-h-11" disabled={operations.isFetching}
          onClick={() => void operations.refetch()}>
          {operations.isFetching ? 'Đang tải…' : 'Cập nhật trạng thái'}
        </Button>
      </header>
      <section className="rounded-xl border bg-background">
        {operations.isPending ? <p role="status" className="p-4 text-sm text-muted-foreground">Đang tải trạng thái dịch vụ…</p>
          : operations.error ? <p role="alert" className="p-4 text-sm text-destructive">
            Không tải được trạng thái dịch vụ: {operations.error.message}
          </p> : rows.length === 0 ? <p className="p-4 text-sm text-muted-foreground">Chưa có dịch vụ được theo dõi.</p>
          : <Table className="[&_tr>*:first-child]:pl-4 [&_tr>*:last-child]:pr-4">
            <TableHeader><TableRow>
              <TableHead>Dịch vụ</TableHead>
              <TableHead>Trạng thái</TableHead>
              <TableHead>Bản chạy khỏe / đã quan sát</TableHead>
              <TableHead>Quan sát lúc (giờ Việt Nam)</TableHead>
            </TableRow></TableHeader>
            <TableBody>{rows.map(service => <TableRow key={service.name}>
              <TableCell className="font-medium">{service.name}</TableCell>
              <TableCell><Badge variant="outline">{STATUS_LABEL[service.status] ?? STATUS_LABEL.UNKNOWN}</Badge></TableCell>
              <TableCell className="tabular">{service.healthyReplicas} / {service.observedReplicas}</TableCell>
              <TableCell className="tabular">
                {service.observedAt ? <time dateTime={service.observedAt}>{formatDateTime(service.observedAt)}</time> : 'Chưa quan sát'}
              </TableCell>
            </TableRow>)}</TableBody>
          </Table>}
      </section>
    </div>
  )
}
