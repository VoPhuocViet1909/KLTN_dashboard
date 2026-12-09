import { useState } from 'react'
import { useAuth } from '@/auth/context'
import { ConfigAudit } from '@/components/OrganizationAudit'
import { ConfigEditor } from '@/components/ConfigEditor'
import { NoOrgNotice } from '@/components/NoOrgNotice'
import { Skeleton } from '@/components/ui/skeleton'
import { useOrgConfig, useSaveOrgConfig, type OrgConfig } from '@/lib/api/config'

export function OrgSettingsPage() {
  const { user } = useAuth()
  if (!user?.orgId) return <NoOrgNotice title="Cấu hình tổ chức" />
  return <div className="space-y-8"><OrgSettings key={`settings-${user.orgId}`} orgId={user.orgId} /><ConfigAudit key={`audit-${user.orgId}`} org={user.orgId} /></div>
}

function OrgSettings({ orgId }: { orgId: string }) {
  const query = useOrgConfig(orgId)
  if (!query.isFetchedAfterMount || !query.data) {
    return query.error
      ? <p role="alert" className="text-sm text-destructive">Không tải được cấu hình: {query.error.message}</p>
      : <Skeleton className="h-40 w-full max-w-5xl rounded-xl" />
  }
  return <OrgConfigForm orgId={orgId} initial={query.data} reload={async () => {
    const latest = await query.refetch({ throwOnError: true })
    if (!latest.data) throw new Error('Không tải được cấu hình tổ chức.')
    return latest.data
  }} />
}

function OrgConfigForm({ orgId, initial, reload }: { orgId: string; initial: OrgConfig; reload: () => Promise<OrgConfig> }) {
  // A background refetch must not change the version of an open form.
  const [base, setBase] = useState(initial)
  const save = useSaveOrgConfig(orgId)
  return (
    <ConfigEditor
      title="Cấu hình tổ chức"
      subtitle="Áp dụng cho mọi nhân viên trong tổ chức. Nhân viên vẫn có thể tự đổi trong Cấu hình cá nhân."
      query={{ data: base.settings, error: null, isPending: false }}
      version={base.version}
      reloadLatest={async () => setBase(await reload())}
      save={{
        isPending: save.isPending,
        mutate: (body, { onSuccess, onError }) => save.mutate({ body, expectedVersion: base.version }, {
          onSuccess: (saved) => {
            setBase(saved)
            onSuccess()
          },
          onError,
        }),
      }}
      preserveKeys={[]}
      savedMessage="Đã lưu cấu hình tổ chức. Nhân viên đang mở Desktop App sẽ nhận trong vài giây."
      clearedMessage="Đã xóa mọi tùy chỉnh của tổ chức."
      clearDescription="Mọi giá trị tổ chức đã đặt sẽ quay về mặc định của App. Tùy chỉnh riêng của từng nhân viên vẫn được giữ."
      validationHint="cấu hình này xung đột với tùy chỉnh của ít nhất một nhân viên."
    />
  )
}
