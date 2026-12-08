import { Navigate, Route, Routes } from 'react-router-dom'
import { useUserRole } from '@rhino-dev/rhino-react'
import { AppLayout, Footer } from '../components/layout/AppLayout'
import Landing from '../pages/Landing'
import Login from '../pages/Login'
import Register from '../pages/Register'
import Dashboard from '../pages/Dashboard'
import ClaimsNew from '../pages/ClaimsNew'
import ClaimsNewDocuments from '../pages/ClaimsNewDocuments'
import ClaimsNewRepairShop from '../pages/ClaimsNewRepairShop'
import ClaimDetail from '../pages/ClaimDetail'
import ClaimStatus from '../pages/ClaimStatus'
import ClaimApproved from '../pages/ClaimApproved'
import AdjusterClaimsQueue from '../pages/AdjusterClaimsQueue'
import AdjusterClaimWorkbench from '../pages/AdjusterClaimWorkbench'
import AdminAnalytics from '../pages/AdminAnalytics'
import AdminStpRules from '../pages/AdminStpRules'
import AdminAuditLog from '../pages/AdminAuditLog'
import LandingPage from '../pages/LandingPage'
import LoginPage from '../pages/LoginPage'
import RegisterPage from '../pages/RegisterPage'
import ResetPasswordPage from '../pages/ResetPasswordPage'
import DashboardPage from '../pages/DashboardPage'
import ClaimNewPage from '../pages/ClaimNewPage'
import ClaimDocumentsPage from '../pages/ClaimDocumentsPage'
import ClaimRepairShopPage from '../pages/ClaimRepairShopPage'
import ClaimDetailPage from '../pages/ClaimDetailPage'
import ClaimStatusPage from '../pages/ClaimStatusPage'
import ClaimApprovedPage from '../pages/ClaimApprovedPage'
import AdjusterQueuePage from '../pages/AdjusterQueuePage'
import AdjusterClaimWorkbenchPage from '../pages/AdjusterClaimWorkbenchPage'
import AdminAnalyticsPage from '../pages/AdminAnalyticsPage'
import AdminStpRulesPage from '../pages/AdminStpRulesPage'
import AdminAuditLogPage from '../pages/AdminAuditLogPage'

export const PAGE_REGISTRY = {
  Landing,
  Login,
  Register,
  Dashboard,
  ClaimsNew,
  ClaimsNewDocuments,
  ClaimsNewRepairShop,
  ClaimDetail,
  ClaimStatus,
  ClaimApproved,
  AdjusterClaimsQueue,
  AdjusterClaimWorkbench,
  AdminAnalytics,
  AdminStpRules,
  AdminAuditLog,
  LandingPage,
  LoginPage,
  RegisterPage,
  ResetPasswordPage,
  DashboardPage,
  ClaimNewPage,
  ClaimDocumentsPage,
  ClaimRepairShopPage,
  ClaimDetailPage,
  ClaimStatusPage,
  ClaimApprovedPage,
  AdjusterQueuePage,
  AdjusterClaimWorkbenchPage,
  AdminAnalyticsPage,
  AdminStpRulesPage,
  AdminAuditLogPage,
}

const ROLE_HOME = [
  { role: 'claims_manager', path: '/admin/analytics' },
  { role: 'adjuster', path: '/adjuster/claims' },
  { role: 'policyholder', path: '/dashboard' },
]

/**
 * Sends a freshly signed-in user to their role's home page.
 *
 * The role list is reported by the server for the membership in the resolved
 * organization, so the landing page is derived from real data rather than from
 * anything the login response guesses.
 */
function RoleHomeRedirect() {
  const { hasRole, isLoading } = useUserRole()

  if (isLoading) {
    return <p>Loading your workspace…</p>
  }

  const home = ROLE_HOME.find((entry) => hasRole(entry.role))
  return <Navigate to={home ? home.path : '/'} replace />
}

/**
 * Flat browser routes — exactly the prototype paths, with no organization
 * segment. The org slug travels in the API URL only.
 *
 * Public: `/`, `/login`, `/register`, `/auth/*` (registered outside the
 * authenticated layout). Everything else is inside a guarded layout whose
 * `roles` prop holds the access tier from .codalio/ui-handoff.json.
 */
export function AppRoutes() {
  return (
    <Routes>
      <Route path="/" element={<LandingPage />} />
      <Route path="/login" element={<LoginPage />} />
      <Route path="/register" element={<RegisterPage />} />
      <Route path="/auth/signin" element={<LoginPage />} />
      <Route path="/auth/signup" element={<RegisterPage />} />
      <Route path="/auth/reset-password" element={<ResetPasswordPage />} />

      <Route element={<AppLayout />}>
        <Route path="/post-login" element={<RoleHomeRedirect />} />
      </Route>

      <Route element={<AppLayout roles={['policyholder']} />}>
        <Route path="/dashboard" element={<DashboardPage />} />
        <Route path="/claims/new" element={<ClaimNewPage />} />
        <Route path="/claims/new/documents" element={<ClaimDocumentsPage />} />
        <Route path="/claims/new/repair-shop" element={<ClaimRepairShopPage />} />
        <Route path="/claims/:id" element={<ClaimDetailPage />} />
        <Route path="/claims/:id/status" element={<ClaimStatusPage />} />
        <Route path="/claims/:id/approved" element={<ClaimApprovedPage />} />
      </Route>

      <Route element={<AppLayout roles={['adjuster', 'claims_manager']} />}>
        <Route path="/adjuster/claims" element={<AdjusterQueuePage />} />
        <Route path="/adjuster/claims/:id" element={<AdjusterClaimWorkbenchPage />} />
      </Route>

      <Route element={<AppLayout roles={['claims_manager']} />}>
        <Route path="/admin/analytics" element={<AdminAnalyticsPage />} />
        <Route path="/admin/stp-rules" element={<AdminStpRulesPage />} />
        <Route path="/admin/audit-log" element={<AdminAuditLogPage />} />
      </Route>

      <Route path="*" element={<Navigate to="/" replace />} />
    </Routes>
  )
}

export { Footer }

export default AppRoutes
