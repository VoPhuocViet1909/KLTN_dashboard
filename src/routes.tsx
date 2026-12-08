import { MfaPage } from '@/pages/MfaPage'
import { AccountActionPage } from '@/pages/AccountActionPage'
import { Route, Routes } from 'react-router'
import { RequireAuth } from '@/auth/RequireAuth'
import { AppLayout } from '@/layouts/AppLayout'
import { ChatPage } from '@/pages/ChatPage'
import { AdminOrganizationsPage } from '@/pages/AdminOrganizationsPage'
import { AdminUsersPage } from '@/pages/AdminUsersPage'
import { AdminAuditPage } from '@/pages/AdminAuditPage'
import { AdminOperationsPage } from '@/pages/AdminOperationsPage'
import { AdminOverviewPage } from '@/pages/AdminOverviewPage'
import { GuidePage } from '@/pages/GuidePage'
import { HabitsPage } from '@/pages/HabitsPage'
import { HealthRisksPage } from '@/pages/HealthRisksPage'
import { HistoryPage } from '@/pages/HistoryPage'
import { LoginPage } from '@/pages/LoginPage'
import { ForbiddenPage, NotFoundPage } from '@/pages/misc'
import { AdminDepartmentsPage, OrgDepartmentsPage } from '@/pages/OrgDepartmentsPage'
import { OrgHealthRisksPage } from '@/pages/OrgHealthRisksPage'
import { OrgMembersPage } from '@/pages/OrgMembersPage'
import { OrgOverviewPage } from '@/pages/OrgOverviewPage'
import { OrgSettingsPage } from '@/pages/OrgSettingsPage'
import { OrgUsersPage } from '@/pages/OrgUsersPage'
import { OverviewPage } from '@/pages/OverviewPage'
import { SettingsPage } from '@/pages/SettingsPage'
import { ProgressPage } from '@/pages/ProgressPage'
import { WelcomePage } from '@/pages/WelcomePage'
import { WorkspacesPage } from '@/pages/WorkspacesPage'
import { DiagnosticsPage } from '@/pages/DiagnosticsPage'

export function AppRoutes() {
  return (
    <Routes>
      <Route path="/welcome" element={<WelcomePage />} />
      <Route path="/huong-dan" element={<GuidePage />} />
      <Route path="/login" element={<LoginPage />} />
      <Route path="/auth/register" element={<AccountActionPage key="register" action="register" />} />
      <Route path="/auth/forgot" element={<AccountActionPage key="forgot" action="forgot" />} />
      <Route path="/auth/activate" element={<AccountActionPage key="activate" action="activate" />} />
      <Route path="/auth/new-password" element={<AccountActionPage key="reset" action="reset" />} />
      <Route path="/auth/security" element={<MfaPage />} />
      <Route path="/auth/join" element={<AccountActionPage key="join" action="join" />} />

      <Route element={<RequireAuth />}>
        <Route element={<AppLayout />}>
          {/* Cá nhân – mọi role */}
          <Route index element={<OverviewPage />} />
          <Route path="habits" element={<HabitsPage />} />
          <Route path="history" element={<HistoryPage />} />
          <Route path="settings" element={<SettingsPage />} />
          <Route path="progress" element={<ProgressPage />} />
          <Route path="health-risks" element={<HealthRisksPage />} />
          <Route path="chat" element={<ChatPage />} />
          <Route path="workspaces" element={<WorkspacesPage />} />
          <Route path="diagnostics" element={<DiagnosticsPage />} />

          {/* Tổ chức – ORG_ADMIN */}
          <Route element={<RequireAuth roles={['ORG_ADMIN']} />}>
            <Route path="org" element={<OrgOverviewPage />} />
            <Route path="org/users" element={<OrgUsersPage />} />
            <Route path="org/members" element={<OrgMembersPage />} />
            <Route path="org/health-risks" element={<OrgHealthRisksPage />} />
            <Route path="org/departments" element={<OrgDepartmentsPage />} />
            <Route path="org/settings" element={<OrgSettingsPage />} />
          </Route>

          {/* Quản trị hệ thống – SYS_ADMIN */}
          <Route element={<RequireAuth roles={['SYS_ADMIN']} />}>
            <Route path="admin" element={<AdminOverviewPage />} />
            <Route path="admin/organizations" element={<AdminOrganizationsPage />} />
            <Route path="admin/organizations/:orgId/departments" element={<AdminDepartmentsPage />} />
            <Route path="admin/users" element={<AdminUsersPage />} />
            <Route path="admin/audit" element={<AdminAuditPage />} />
            <Route path="admin/operations" element={<AdminOperationsPage />} />
          </Route>

          <Route path="403" element={<ForbiddenPage />} />
          <Route path="*" element={<NotFoundPage />} />
        </Route>
      </Route>
    </Routes>
  )
}
