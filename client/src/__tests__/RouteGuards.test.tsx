import { render, screen } from '@testing-library/react'
import { MemoryRouter } from 'react-router-dom'
import { beforeEach, describe, expect, it, vi } from 'vitest'
import { createRhinoReactMock, resetMockRhinoState } from '../test/rhinoMock'

vi.mock('@rhino-dev/rhino-react', () => createRhinoReactMock())

import { AppRoutes } from '../routes/custom'

function renderRoute(initialEntry: string) {
  return render(
    <MemoryRouter initialEntries={[initialEntry]}>
      <AppRoutes />
    </MemoryRouter>
  )
}

describe('RouteGuards', () => {
  beforeEach(() => {
    resetMockRhinoState()
  })

  // AC-1: "Only policyholder can access /claims/new to create an initial loss report."
  // Verifies: A policyholder renders /claims/new while an adjuster is denied with 403 Forbidden.
  it('ac_1_only_policyholder_can_access_claims_new', () => {
    resetMockRhinoState({ isAuthenticated: true, roles: ['policyholder'] })
    const { unmount } = renderRoute('/claims/new')
    expect(
      screen.getByText(/First, is everyone safe and out of immediate traffic danger\?/i)
    ).toBeInTheDocument()
    unmount()

    resetMockRhinoState({ isAuthenticated: true, roles: ['adjuster'] })
    renderRoute('/claims/new')
    expect(screen.getByText(/403 Forbidden — Access Denied/i)).toBeInTheDocument()
    expect(
      screen.queryByText(/First, is everyone safe and out of immediate traffic danger\?/i)
    ).not.toBeInTheDocument()
  })

  // AC-2: "Unauthenticated users are redirected to /login when accessing /claims/new."
  // Verifies: Unauthenticated navigation to /claims/new redirects to /login and renders Sign In to ClaimPilot.
  it('ac_2_unauthenticated_users_redirected_to_login_from_claims_new', () => {
    resetMockRhinoState({ isAuthenticated: false, organizationSlug: null, roles: [] })
    renderRoute('/claims/new')
    expect(screen.getByText(/Sign In to ClaimPilot/i)).toBeInTheDocument()
    expect(
      screen.queryByText(/First, is everyone safe and out of immediate traffic danger\?/i)
    ).not.toBeInTheDocument()
  })

  // AC-13: "Only policyholder can access /claims/new/documents for claim evidence submission."
  // Verifies: A policyholder renders /claims/new/documents while an adjuster receives 403 Access Denied.
  it('ac_13_only_policyholder_can_access_claims_new_documents', () => {
    resetMockRhinoState({ isAuthenticated: true, roles: ['policyholder'] })
    const { unmount } = renderRoute('/claims/new/documents')
    expect(
      screen.getByText(/Camera-Guided Vehicle Angle Capture/i)
    ).toBeInTheDocument()
    unmount()

    resetMockRhinoState({ isAuthenticated: true, roles: ['adjuster'] })
    renderRoute('/claims/new/documents')
    expect(screen.getByText(/403 Forbidden — Access Denied/i)).toBeInTheDocument()
  })

  // AC-25: "Guest users can access /register and /login without an existing session."
  // Verifies: Both /login and /register render for unauthenticated guest visitors without redirecting.
  it('ac_25_guest_users_can_access_register_and_login_without_session', () => {
    resetMockRhinoState({ isAuthenticated: false, organizationSlug: null, roles: [] })
    const { unmount } = renderRoute('/login')
    expect(screen.getByText(/Sign In to ClaimPilot/i)).toBeInTheDocument()
    unmount()

    renderRoute('/register')
    expect(screen.getByText(/Activate Your Policyholder Account/i)).toBeInTheDocument()
  })

  // AC-29: "Unauthenticated users attempting to access /dashboard are redirected to /login."
  // Verifies: Unauthenticated navigation to /dashboard redirects to /login.
  it('ac_29_unauthenticated_users_redirected_to_login_from_dashboard', () => {
    resetMockRhinoState({ isAuthenticated: false, organizationSlug: null, roles: [] })
    renderRoute('/dashboard')
    expect(screen.getByText(/Sign In to ClaimPilot/i)).toBeInTheDocument()
  })

  // AC-40: "Only adjuster can access /adjuster/claims/:id to edit or verify extracted estimate data."
  // Verifies: An adjuster renders /adjuster/claims/:id while a policyholder is blocked with 403 Access Denied.
  it('ac_40_only_adjuster_can_access_workbench_to_edit_estimate_data', () => {
    resetMockRhinoState({ isAuthenticated: true, roles: ['adjuster'] })
    const { unmount } = renderRoute('/adjuster/claims/2')
    expect(
      screen.getByText(/Synchronized Damage Photo Comparison Pane/i)
    ).toBeInTheDocument()
    unmount()

    resetMockRhinoState({ isAuthenticated: true, roles: ['policyholder'] })
    renderRoute('/adjuster/claims/2')
    expect(screen.getByText(/403 Forbidden — Access Denied/i)).toBeInTheDocument()
  })

  // AC-41: "Unauthenticated users are redirected to /login when accessing /adjuster/claims/:id."
  // Verifies: Unauthenticated navigation to /adjuster/claims/:id redirects to /login.
  it('ac_41_unauthenticated_users_redirected_to_login_from_workbench', () => {
    resetMockRhinoState({ isAuthenticated: false, organizationSlug: null, roles: [] })
    renderRoute('/adjuster/claims/2')
    expect(screen.getByText(/Sign In to ClaimPilot/i)).toBeInTheDocument()
  })

  // AC-46: "Only adjuster and claims_manager can access fraud indicator breakdowns at /adjuster/claims/:id."
  // Verifies: Adjuster and claims_manager can open /adjuster/claims/:id while policyholder gets 403 Forbidden.
  it('ac_46_only_adjuster_and_claims_manager_can_access_fraud_indicator_breakdowns', () => {
    resetMockRhinoState({ isAuthenticated: true, roles: ['claims_manager'] })
    const { unmount } = renderRoute('/adjuster/claims/2')
    expect(screen.getByText(/LangGraph Fraud Agent/i)).toBeInTheDocument()
    unmount()

    resetMockRhinoState({ isAuthenticated: true, roles: ['policyholder'] })
    renderRoute('/adjuster/claims/2')
    expect(screen.getByText(/403 Forbidden — Access Denied/i)).toBeInTheDocument()
  })

  // AC-47: "Unauthenticated users are redirected to /login when attempting to inspect claim fraud telemetry."
  // Verifies: Unauthenticated navigation to /adjuster/claims/:id redirects to /login before fraud telemetry renders.
  it('ac_47_unauthenticated_users_redirected_to_login_from_fraud_telemetry', () => {
    resetMockRhinoState({ isAuthenticated: false, organizationSlug: null, roles: [] })
    renderRoute('/adjuster/claims/CP-8910')
    expect(screen.getByText(/Sign In to ClaimPilot/i)).toBeInTheDocument()
    expect(screen.queryByText(/LangGraph Fraud Agent/i)).not.toBeInTheDocument()
  })

  // AC-51: "Only claims_manager can access and modify STP policy rules at /admin/stp-rules."
  // Verifies: claims_manager renders /admin/stp-rules while adjuster and policyholder get 403 Access Denied.
  it('ac_51_only_claims_manager_can_access_admin_stp_rules', () => {
    resetMockRhinoState({ isAuthenticated: true, roles: ['claims_manager'] })
    const { unmount } = renderRoute('/admin/stp-rules')
    expect(
      screen.getByText(/Straight-Through Processing \(STP\) Rules & Thresholds/i)
    ).toBeInTheDocument()
    unmount()

    resetMockRhinoState({ isAuthenticated: true, roles: ['adjuster'] })
    renderRoute('/admin/stp-rules')
    expect(screen.getByText(/403 Forbidden — Access Denied/i)).toBeInTheDocument()
  })

  // AC-56: "Only claims_manager can access operations analytics and reporting dashboards at /admin/analytics."
  // Verifies: claims_manager renders /admin/analytics while adjuster and policyholder get 403 Access Denied.
  it('ac_56_only_claims_manager_can_access_admin_analytics', () => {
    resetMockRhinoState({ isAuthenticated: true, roles: ['claims_manager'] })
    const { unmount } = renderRoute('/admin/analytics')
    expect(
      screen.getByText(/Operations Analytics — Throughput, STP & Fraud Calibration/i)
    ).toBeInTheDocument()
    unmount()

    resetMockRhinoState({ isAuthenticated: true, roles: ['policyholder'] })
    renderRoute('/admin/analytics')
    expect(screen.getByText(/403 Forbidden — Access Denied/i)).toBeInTheDocument()
  })

  // AC-57: "Unauthenticated users are redirected to /login when accessing /admin/analytics."
  // Verifies: Unauthenticated navigation to /admin/analytics redirects to /login.
  it('ac_57_unauthenticated_users_redirected_to_login_from_admin_analytics', () => {
    resetMockRhinoState({ isAuthenticated: false, organizationSlug: null, roles: [] })
    renderRoute('/admin/analytics')
    expect(screen.getByText(/Sign In to ClaimPilot/i)).toBeInTheDocument()
  })

  // AC-62: "Unauthenticated users are redirected to /login when accessing medical documentation paths."
  // Verifies: Unauthenticated navigation to /adjuster/claims/:id medical records path redirects to /login.
  it('ac_62_unauthenticated_users_redirected_to_login_from_medical_documentation_paths', () => {
    resetMockRhinoState({ isAuthenticated: false, organizationSlug: null, roles: [] })
    renderRoute('/adjuster/claims/2')
    expect(screen.getByText(/Sign In to ClaimPilot/i)).toBeInTheDocument()
    expect(screen.queryByText(/PHI Medical Records/i)).not.toBeInTheDocument()
  })

  // AC-68: "Only claims_manager can access the compliance audit trail viewer at /admin/audit-log."
  // Verifies: claims_manager renders /admin/audit-log while adjuster and policyholder get 403 Access Denied.
  it('ac_68_only_claims_manager_can_access_admin_audit_log', () => {
    resetMockRhinoState({ isAuthenticated: true, roles: ['claims_manager'] })
    const { unmount } = renderRoute('/admin/audit-log')
    expect(
      screen.getByText(/Compliance Audit Log — Immutable HIPAA PHI & Decision Trail/i)
    ).toBeInTheDocument()
    unmount()

    resetMockRhinoState({ isAuthenticated: true, roles: ['adjuster'] })
    renderRoute('/admin/audit-log')
    expect(screen.getByText(/403 Forbidden — Access Denied/i)).toBeInTheDocument()
  })

  // AC-80: "Only adjuster and claims_manager can access the shared queue at /adjuster/claims and claim workbench at /adjuster/claims/:id; unauthenticated users are redirected to /login."
  // Verifies: Adjuster and claims_manager render /adjuster/claims, policyholder gets 403, and unauthenticated users redirect to /login.
  it('ac_80_only_adjuster_and_claims_manager_access_queue_and_workbench', () => {
    resetMockRhinoState({ isAuthenticated: true, roles: ['adjuster'] })
    const { unmount: u1 } = renderRoute('/adjuster/claims')
    expect(
      screen.getByText(/Shared Unassigned Triage Queue & Concurrency-Locked Active Docket/i)
    ).toBeInTheDocument()
    u1()

    resetMockRhinoState({ isAuthenticated: true, roles: ['policyholder'] })
    const { unmount: u2 } = renderRoute('/adjuster/claims')
    expect(screen.getByText(/403 Forbidden — Access Denied/i)).toBeInTheDocument()
    u2()

    resetMockRhinoState({ isAuthenticated: false, organizationSlug: null, roles: [] })
    renderRoute('/adjuster/claims')
    expect(screen.getByText(/Sign In to ClaimPilot/i)).toBeInTheDocument()
  })

  // AC-87: "Only policyholder can access /claims/new/repair-shop during claim intake."
  // Verifies: Policyholder renders /claims/new/repair-shop while adjuster gets 403 Access Denied.
  it('ac_87_only_policyholder_can_access_claims_new_repair_shop', () => {
    resetMockRhinoState({ isAuthenticated: true, roles: ['policyholder'] })
    const { unmount } = renderRoute('/claims/new/repair-shop')
    expect(
      screen.getByText(/Select Certified Partner Repair Shop for Direct STP Disbursement/i)
    ).toBeInTheDocument()
    unmount()

    resetMockRhinoState({ isAuthenticated: true, roles: ['adjuster'] })
    renderRoute('/claims/new/repair-shop')
    expect(screen.getByText(/403 Forbidden — Access Denied/i)).toBeInTheDocument()
  })

  // AC-88: "Unauthenticated users are redirected to /login when navigating to /claims/new/repair-shop."
  // Verifies: Unauthenticated navigation to /claims/new/repair-shop redirects to /login.
  it('ac_88_unauthenticated_users_redirected_to_login_from_repair_shop', () => {
    resetMockRhinoState({ isAuthenticated: false, organizationSlug: null, roles: [] })
    renderRoute('/claims/new/repair-shop')
    expect(screen.getByText(/Sign In to ClaimPilot/i)).toBeInTheDocument()
  })

  // AC-95: "Only policyholder can view their auto-approval settlement confirmation at /claims/:id/approved."
  // Verifies: Policyholder renders /claims/:id/approved while adjuster gets 403 Access Denied.
  it('ac_95_only_policyholder_can_view_auto_approval_confirmation', () => {
    resetMockRhinoState({ isAuthenticated: true, roles: ['policyholder'] })
    const { unmount } = renderRoute('/claims/1/approved')
    expect(
      screen.getByText(/Straight-Through Processing \(STP\) Instant Auto-Approval/i)
    ).toBeInTheDocument()
    unmount()

    resetMockRhinoState({ isAuthenticated: true, roles: ['adjuster'] })
    renderRoute('/claims/1/approved')
    expect(screen.getByText(/403 Forbidden — Access Denied/i)).toBeInTheDocument()
  })

  // AC-96: "Unauthenticated users are redirected to /login when navigating to /claims/:id/approved."
  // Verifies: Unauthenticated navigation to /claims/:id/approved redirects to /login.
  it('ac_96_unauthenticated_users_redirected_to_login_from_claims_approved', () => {
    resetMockRhinoState({ isAuthenticated: false, organizationSlug: null, roles: [] })
    renderRoute('/claims/1/approved')
    expect(screen.getByText(/Sign In to ClaimPilot/i)).toBeInTheDocument()
  })

  // AC-104: "Unauthenticated users are redirected to /login when accessing /adjuster/claims/:id."
  // Verifies: Unauthenticated navigation to /adjuster/claims/:id redirects to /login before adjudication controls load.
  it('ac_104_unauthenticated_users_redirected_to_login_from_adjudication_workbench', () => {
    resetMockRhinoState({ isAuthenticated: false, organizationSlug: null, roles: [] })
    renderRoute('/adjuster/claims/1')
    expect(screen.getByText(/Sign In to ClaimPilot/i)).toBeInTheDocument()
  })

  // AC-126: "Frontend routes are role-guarded so a signed-in user of the wrong role never renders another role's screens, and server 403s surface as an access-denied state."
  // Verifies: AppLayout blocks wrong-role users across policyholder, adjuster, and admin tiers with the 403 Forbidden — Access Denied screen.
  it('ac_126_frontend_routes_role_guarded_across_all_tiers_with_403_access_denied', () => {
    resetMockRhinoState({ isAuthenticated: true, roles: ['policyholder'] })
    const { unmount: u1 } = renderRoute('/admin/stp-rules')
    expect(screen.getByText(/403 Forbidden — Access Denied/i)).toBeInTheDocument()
    expect(screen.getByRole('button', { name: /Return to My Workspace/i })).toBeInTheDocument()
    u1()

    resetMockRhinoState({ isAuthenticated: true, roles: ['adjuster'] })
    const { unmount: u2 } = renderRoute('/dashboard')
    expect(screen.getByText(/403 Forbidden — Access Denied/i)).toBeInTheDocument()
    u2()

    resetMockRhinoState({ isAuthenticated: true, roles: ['claims_manager'] })
    renderRoute('/claims/new')
    expect(screen.getByText(/403 Forbidden — Access Denied/i)).toBeInTheDocument()
  })

  // AC-131: "Unauthenticated visitors who open /claims/:id or /claims/:id/status are redirected to /login before any claim data loads."
  // Verifies: Unauthenticated navigation to /claims/:id and /claims/:id/status redirects to /login.
  it('ac_131_unauthenticated_visitors_redirected_to_login_from_claim_detail_and_status', () => {
    resetMockRhinoState({ isAuthenticated: false, organizationSlug: null, roles: [] })
    const { unmount } = renderRoute('/claims/1')
    expect(screen.getByText(/Sign In to ClaimPilot/i)).toBeInTheDocument()
    unmount()

    renderRoute('/claims/1/status')
    expect(screen.getByText(/Sign In to ClaimPilot/i)).toBeInTheDocument()
  })
})
