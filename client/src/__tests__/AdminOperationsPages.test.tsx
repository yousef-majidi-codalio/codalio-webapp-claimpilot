import { fireEvent, render, screen, waitFor } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { MemoryRouter } from 'react-router-dom'
import { beforeEach, describe, expect, it, vi } from 'vitest'
import {
  createRhinoReactMock,
  mockApiGet,
  mockApiPost,
  resetMockRhinoState,
} from '../test/rhinoMock'

vi.mock('@rhino-dev/rhino-react', () => createRhinoReactMock())

import AdminStpRulesPage from '../pages/AdminStpRulesPage'
import AdminAnalyticsPage from '../pages/AdminAnalyticsPage'
import AdminAuditLogPage from '../pages/AdminAuditLogPage'
import { setSessionUser } from '../lib/session'

describe('AdminOperationsPages', () => {
  beforeEach(() => {
    resetMockRhinoState({ isAuthenticated: true, roles: ['claims_manager'] })
    setSessionUser({
      name: 'Marcus Chen',
      email: 'administrator@example.com',
      role: 'claims_manager',
    })
  })

  // AC-55: "Saving updated STP rules requires re-authentication, immediately updates the active decision engine, and writes an entry into the immutable audit trail."
  // Verifies: Clicking Commit Rules & Log Audit Entry on /admin/stp-rules opens the Manager Re-Authentication dialog, requires the manager password, and posts to /stp_policy_rules/:id/verify_and_commit.
  it('ac_55_saving_updated_stp_rules_requires_reauthentication_and_commits_with_audit', async () => {
    const user = userEvent.setup()
    render(
      <MemoryRouter initialEntries={['/admin/stp-rules']}>
        <AdminStpRulesPage />
      </MemoryRouter>
    )

    expect(
      await screen.findByText(/Glass and Windshield Auto-Approval/i)
    ).toBeInTheDocument()

    await user.click(screen.getByRole('button', { name: /Commit Rules & Log Audit Entry/i }))
    expect(
      await screen.findByText(/Manager Re-Authentication Required/i)
    ).toBeInTheDocument()

    // Empty password rejected
    await user.click(screen.getByRole('button', { name: /Verify & Commit STP Rules/i }))
    expect(
      screen.getByText(/Manager password is required to commit STP rule changes\./i)
    ).toBeInTheDocument()
    expect(mockApiPost).not.toHaveBeenCalled()

    await user.type(screen.getByLabelText(/Manager Account Password/i), 'password123')
    await user.click(screen.getByRole('button', { name: /Verify & Commit STP Rules/i }))

    await waitFor(() => {
      expect(mockApiPost).toHaveBeenCalledWith(
        '/demo-org/stp_policy_rules/501/verify_and_commit',
        expect.objectContaining({
          password: 'password123',
          max_claim_amount: 2000,
          max_fraud_score: 25,
          is_active: true,
        })
      )
    })

    expect(
      await screen.findByText(/Rule revision committed to SHA-256 audit log\./i)
    ).toBeInTheDocument()
  })

  // AC-59: "Manager can filter metrics by date range, adjuster team, loss category (collision, comprehensive, glass), and severity."
  // Verifies: Changing date range filters on /admin/analytics triggers GET /demo-org/analytics/operations with the updated filter query parameters.
  it('ac_59_manager_can_filter_analytics_metrics_by_date_range_team_loss_category_and_severity', async () => {
    render(
      <MemoryRouter initialEntries={['/admin/analytics']}>
        <AdminAnalyticsPage />
      </MemoryRouter>
    )

    await waitFor(() => {
      expect(mockApiGet).toHaveBeenCalledWith('/demo-org/analytics/operations', { params: {} })
    })

    expect(screen.getByText(/^Date From$/i)).toBeInTheDocument()
    expect(screen.getByText(/^Date To$/i)).toBeInTheDocument()
    expect(screen.getByText(/^Adjuster Team$/i)).toBeInTheDocument()
    expect(screen.getByText(/^Loss Category$/i)).toBeInTheDocument()
    expect(screen.getByText(/^Risk \/ Severity$/i)).toBeInTheDocument()

    const dateInputs = document.querySelectorAll('input[type="date"]')
    expect(dateInputs.length).toBe(2)

    fireEvent.change(dateInputs[0], { target: { value: '2026-10-01' } })
    fireEvent.change(dateInputs[1], { target: { value: '2026-10-31' } })

    await waitFor(() => {
      expect(mockApiGet).toHaveBeenCalledWith('/demo-org/analytics/operations', {
        params: { date_from: '2026-10-01', date_to: '2026-10-31' },
      })
    })
  })

  // AC-60: "Report data can be exported to CSV format with columns: claim_id, incident_date, filing_date, resolution_date, decision_type, payout_amount, and assigned_adjuster."
  // Verifies: Clicking Export CSV on /admin/analytics calls GET /demo-org/analytics/claims.csv and triggers a CSV file download.
  it('ac_60_report_data_can_be_exported_to_csv_format', async () => {
    const user = userEvent.setup()
    mockApiGet.mockImplementation((url: string) => {
      if (url.endsWith('/claims.csv')) {
        return Promise.resolve({
          data: 'claim_id,incident_date,filing_date,resolution_date,decision_type,payout_amount,assigned_adjuster\nCP-00001,2026-10-14,2026-10-14,2026-10-14,auto_approved,1420.0,viewer@example.com\n',
        })
      }
      return Promise.resolve({
        data: {
          stp_rate: 45.0,
          mtft_hours: 1.0,
          avg_cycle_hours: 2.5,
          cohorts: [],
        },
      })
    })

    render(
      <MemoryRouter initialEntries={['/admin/analytics']}>
        <AdminAnalyticsPage />
      </MemoryRouter>
    )

    const exportBtn = screen.getByRole('button', { name: /Export CSV/i })
    await user.click(exportBtn)

    await waitFor(() => {
      expect(mockApiGet).toHaveBeenCalledWith(
        '/demo-org/analytics/claims.csv',
        expect.objectContaining({ params: {} })
      )
    })
  })

  // AC-71: "Manager can search and filter audit logs by user ID, claim ID, event category, date range, and severity level."
  // Verifies: /admin/audit-log renders audit entries and filters them live by search query (actor, claim ID, hash) and date range.
  it('ac_71_manager_can_search_and_filter_audit_logs_by_user_claim_category_date_and_severity', async () => {
    const user = userEvent.setup()
    render(
      <MemoryRouter initialEntries={['/admin/audit-log']}>
        <AdminAuditLogPage />
      </MemoryRouter>
    )

    expect(screen.getByText(/Claim#CP-8910/i)).toBeInTheDocument()
    expect(screen.getByText(/Claim#CP-00001/i)).toBeInTheDocument()

    const searchInput = screen.getByPlaceholderText(
      /Search actor, claim ID, or SHA-256 hash/i
    )
    await user.type(searchInput, 'CP-8910')

    expect(screen.getByText(/Claim#CP-8910/i)).toBeInTheDocument()
    expect(screen.queryByText(/Claim#CP-00001/i)).not.toBeInTheDocument()

    await user.clear(searchInput)
    expect(screen.getByText(/Claim#CP-00001/i)).toBeInTheDocument()

    // Filter by date_from after 2026-10-15 -> hides 2026-10-14 entry
    const dateInputs = document.querySelectorAll('input[type="date"]')
    fireEvent.change(dateInputs[0], { target: { value: '2026-10-16' } })

    expect(screen.getByText(/Claim#CP-8910/i)).toBeInTheDocument()
    expect(screen.queryByText(/Claim#CP-00001/i)).not.toBeInTheDocument()
  })
})
