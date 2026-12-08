import { useAuth } from '@/auth/context'
import { AccountAuditPanel } from '@/components/AccountAuditPanel'
import { CatalogAudit } from '@/components/OrganizationAudit'
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs'

export function AdminAuditPage() {
  const { user } = useAuth()
  if (!user) return null

  return (
    <div className="max-w-5xl space-y-8">
      <h1 className="text-2xl font-semibold">Nhật ký hệ thống</h1>
      <Tabs defaultValue="accounts" className="space-y-2">
        <TabsList className="min-h-12 max-w-full" aria-label="Loại nhật ký">
          <TabsTrigger className="min-h-11" value="accounts">Tài khoản</TabsTrigger>
          <TabsTrigger className="min-h-11" value="catalog">Tổ chức và phòng ban</TabsTrigger>
        </TabsList>
        <TabsContent value="accounts"><AccountAuditPanel viewerId={user.id} system /></TabsContent>
        <TabsContent value="catalog"><CatalogAudit viewer={user.id} /></TabsContent>
      </Tabs>
    </div>
  )
}
