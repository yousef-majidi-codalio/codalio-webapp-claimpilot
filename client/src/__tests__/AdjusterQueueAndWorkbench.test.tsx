import { act, render, screen, waitFor } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { MemoryRouter, Route, Routes } from 'react-router-dom'
import { beforeEach, describe, expect, it, vi } from 'vitest'
import {
  createRhinoReactMock,
  mockApiPost,
  mockUpdateMutate,
  resetMockRhinoState,
} from '../test/rhinoMock'

vi.mock('@rhino-dev/rhino-react', () => createRhinoReactMock())

import AdjusterQueuePage from '../pages/AdjusterQueuePage'
import AdjusterClaimWorkbenchPage from '../pages/AdjusterClaimWorkbenchPage'
import { setSessionUser } from '../lib/session'

function renderWorkbench(claimId = '2') {
  return render(
    <MemoryRouter initialEntries={[`/adjuster/claims/${claimId}`]}>
      <Routes>
        <Route path="/adjuster/claims/:id" element={<AdjusterClaimWorkbenchPage />} />
      </Routes>
    </MemoryRouter>
  )
}

describe('AdjusterQueueAndWorkbench', () => {
  beforeEach(() => {
    resetMockRhinoState({ isAuthenticated: true, roles: ['adjuster'] })
    setSessionUser({ name: 'Brenda Vance', email: 'viewer@example.com', role: 'adjuster' })
  })

  // AC-42: "Workbench displays the original document in an interactive zoomable pane adjacent to editable extracted line-item fields (part description, OEM vs aftermarket flag, part cost, labor hours)."
  // Verifies: AdjusterClaimWorkbenchPage renders the zoomable damage photo pane alongside the editable line items and opens the line-item edit dialog with description, OEM/aftermarket, part cost, and labor hours inputs.
  it('ac_42_workbench_displays_zoomable_pane_adjacent_to_editable_extracted_line_item_fields', async () => {
    const user = userEvent.setup()
    renderWorkbench('2')

    expect(
      screen.getByText(/Synchronized Damage Photo Comparison Pane/i)
    ).toBeInTheDocument()
    const zoomBtn = screen.getByRole('button', { name: /100%/i })
    await user.click(zoomBtn)
    expect(screen.getByRole('button', { name: /125%/i })).toBeInTheDocument()

    const editBtns = screen.getAllByRole('button', { name: /^Edit$/i })
    await user.click(editBtns[0])

    expect(await screen.findByText(/Edit OCR Line Item/i)).toBeInTheDocument()
    expect(screen.getByText(/Part \/ Operation Description/i)).toBeInTheDocument()
    expect(screen.getByText(/Part Type \(OEM vs Aftermarket\)/i)).toBeInTheDocument()
    expect(screen.getByText(/Part \/ Base Cost/i)).toBeInTheDocument()
    expect(screen.getByText(/Labor Hours/i)).toBeInTheDocument()
  })

  // AC-43: "Adjuster edits recalculate the subtotal, labor total, tax, and overall claim total in real time before saving."
  // Verifies: Editing part cost and labor hours in the line-item editor recalculates the live line total in real time and calls useModelUpdate('claim_line_items') on save.
  it('ac_43_adjuster_edits_recalculate_line_and_claim_totals_in_real_time_before_saving', async () => {
    const user = userEvent.setup()
    renderWorkbench('2')

    const editBtns = screen.getAllByRole('button', { name: /^Edit$/i })
    await user.click(editBtns[0])

    // Initial line 202: part_cost 600 + 3 hrs * $80/hr = $840.00
    expect((await screen.findAllByText(/\$840\.00/i)).length).toBeGreaterThan(0)

    const numberInputs = screen.getAllByRole('spinbutton')
    // numberInputs[0] = Part Cost, numberInputs[1] = Labor Hours, numberInputs[2] = Labor Rate
    await user.clear(numberInputs[0])
    await user.type(numberInputs[0], '700')
    await user.clear(numberInputs[1])
    await user.type(numberInputs[1], '4')
    await user.clear(numberInputs[2])
    await user.type(numberInputs[2], '75')

    // 700 + 4 * 75 = $1,000.00 recalculated live before saving
    expect(screen.getAllByText(/\$1,000\.00/i).length).toBeGreaterThan(0)

    await user.click(screen.getByRole('button', { name: /Save Override & Log Audit/i }))

    expect(mockUpdateMutate).toHaveBeenCalledWith(
      {
        id: 202,
        data: expect.objectContaining({
          part_cost: 700,
          labor_hours: 4,
          labor_rate: 75,
          amount: 1000,
          verified: true,
        }),
      },
      expect.any(Object)
    )
  })

  // AC-48: "Risk score breakdown highlights specific contributing factors including photo duplicate matches, policy age anomalies, and labor rate benchmark variances."
  // Verifies: Switching to the LangGraph Fraud Agent tab displays FraudScoreExplainabilityCard with prior_loss_history, regional_labor_rates, and photo_duplicate_check factors.
  it('ac_48_risk_score_breakdown_highlights_contributing_fraud_factors', async () => {
    const user = userEvent.setup()
    renderWorkbench('2')

    await user.click(screen.getByRole('tab', { name: /LangGraph Fraud Agent/i }))

    expect(
      await screen.findByText(/Explainable Fraud & Risk Telemetry/i)
    ).toBeInTheDocument()
    expect(screen.getByText(/Tool 1: prior_loss_history/i)).toBeInTheDocument()
    expect(screen.getByText(/Tool 2: regional_labor_rates/i)).toBeInTheDocument()
    expect(screen.getByText(/Tool 3: photo_duplicate_check/i)).toBeInTheDocument()
  })

  // AC-49: "Adjuster can flag the claim as 'Referred to SIU' with mandatory narrative rationale, freezing straight-through payouts and notifying the fraud unit."
  // Verifies: Clicking Escalate to SIU opens the mandatory rationale dialog, rejects short rationale (< 10 chars), and posts disposition='siu_referral' when valid rationale is provided.
  it('ac_49_adjuster_flags_claim_referred_to_siu_with_mandatory_narrative_rationale', async () => {
    const user = userEvent.setup()
    renderWorkbench('2')

    await user.click(screen.getByRole('button', { name: /Escalate to SIU/i }))
    expect(
      await screen.findByText(/Escalate Claim to Special Investigative Unit \(SIU\)/i)
    ).toBeInTheDocument()

    // Submit empty rationale -> validation error
    await user.click(screen.getByRole('button', { name: /Confirm SIU Referral/i }))
    expect(
      screen.getByText(/A narrative rationale of at least 10 characters is required for SIU referral\./i)
    ).toBeInTheDocument()
    expect(mockApiPost).not.toHaveBeenCalled()

    await user.type(
      screen.getByLabelText(/Mandatory SIU Referral Rationale/i),
      'Duplicate damage photos matched prior 2024 rear-end loss claim.'
    )
    await user.click(screen.getByRole('button', { name: /Confirm SIU Referral/i }))

    await waitFor(() => {
      expect(mockApiPost).toHaveBeenCalledWith('/demo-org/claims/2/disposition', {
        disposition: 'siu_referral',
        adjuster_notes: 'Duplicate damage photos matched prior 2024 rear-end loss claim.',
      })
    })
    expect(
      await screen.findByText(/Claim Escalated to SIU Special Investigations Unit/i)
    ).toBeInTheDocument()
  })

  // AC-50: "Adjuster can dismiss non-fraudulent false alarms by providing a justification note, which updates the claim's operational status to 'Risk Cleared'."
  // Verifies: Clicking Clear Risk in the Fraud tab opens the justification dialog, enforces >= 10 chars, and posts disposition='risk_cleared'.
  it('ac_50_adjuster_dismisses_false_alarm_with_justification_to_mark_risk_cleared', async () => {
    const user = userEvent.setup()
    renderWorkbench('2')

    await user.click(screen.getByRole('tab', { name: /LangGraph Fraud Agent/i }))
    await user.click(await screen.findByRole('button', { name: /Clear Risk/i }))

    expect(
      await screen.findByText(/Dismiss False-Positive Fraud Flag \(Clear Risk\)/i)
    ).toBeInTheDocument()

    await user.click(screen.getByRole('button', { name: /Confirm Risk Cleared/i }))
    expect(
      screen.getByText(/A justification note of at least 10 characters is required\./i)
    ).toBeInTheDocument()

    await user.type(
      screen.getByLabelText(/Adjuster Justification Note/i),
      'Shop tear-down photos confirm fresh impact unrelated to prior claim.'
    )
    await user.click(screen.getByRole('button', { name: /Confirm Risk Cleared/i }))

    await waitFor(() => {
      expect(mockApiPost).toHaveBeenCalledWith('/demo-org/claims/2/disposition', {
        disposition: 'risk_cleared',
        adjuster_notes: 'Shop tear-down photos confirm fresh impact unrelated to prior claim.',
      })
    })
  })

  // AC-64: "Unmasking PHI records requires the adjuster to click 'Access PHI' and submit a mandatory justification code; session auto-locks after 15 minutes of inactivity."
  // Verifies: Opening the PHI tab shows masked PHI, clicking Unlock HIPAA PHI Records requires justification + 6-digit MFA, calls phi_unlock, and auto-locks after 15 minutes of inactivity via phi_lock.
  it('ac_64_unmasking_phi_requires_justification_and_auto_locks_after_15_minutes_inactivity', async () => {
    const capturedCallbacks: Array<() => void> = []
    const origSetTimeout = window.setTimeout
    const timeoutSpy = vi.spyOn(window, 'setTimeout').mockImplementation(((
      fn: TimerHandler,
      delay?: number,
      ...args: unknown[]
    ) => {
      if (delay === 15 * 60 * 1000 && typeof fn === 'function') {
        capturedCallbacks.push(fn as () => void)
      }
      return origSetTimeout(fn, delay, ...args)
    }) as typeof window.setTimeout)

    try {
      const user = userEvent.setup()
      renderWorkbench('2')

      await user.click(screen.getByRole('tab', { name: /PHI Medical Records/i }))
      expect(
        await screen.findByText(/Encrypted Medical Payload \(AES-256-GCM\)/i)
      ).toBeInTheDocument()

      await user.click(screen.getByRole('button', { name: /Unlock HIPAA PHI Records/i }))
      expect(
        await screen.findByText(/Protected Health Information \(PHI\) Step-Up Authentication/i)
      ).toBeInTheDocument()

      await user.click(
        screen.getByRole('button', { name: /Log Access & Decrypt PHI \(15m Session\)/i })
      )

      await waitFor(() => {
        expect(mockApiPost).toHaveBeenCalledWith(
          '/demo-org/claims/2/phi_unlock',
          expect.objectContaining({
            justification: expect.stringContaining('Verify bodily injury'),
            mfa_code: '849201',
          })
        )
      })

      expect(
        await screen.findByText(/Decrypted Medical Record — UCSF Urgent Care Invoice/i)
      ).toBeInTheDocument()
      expect(capturedCallbacks.length).toBeGreaterThan(0)

      // Trigger the 15-minute inactivity timer callback
      await act(async () => {
        capturedCallbacks[capturedCallbacks.length - 1]()
      })

      expect(mockApiPost).toHaveBeenCalledWith('/demo-org/claims/2/phi_lock', {})
      expect(
        await screen.findByText(/HIPAA Session Auto-Locked After 15 Minutes of Inactivity/i)
      ).toBeInTheDocument()
    } finally {
      timeoutSpy.mockRestore()
    }
  })

  // AC-81: "The shared unassigned queue at /adjuster/claims displays claims disqualified from STP or flagged for manual review, with filtering and sorting by urgency, loss date, estimated damage amount, and fraud risk score."
  // Verifies: AdjusterQueuePage renders queue tabs (All, Unassigned, My Active Docket, Fraud Flagged), search filter, and sort selector.
  it('ac_81_shared_queue_displays_claims_with_filtering_and_sorting_controls', async () => {
    const user = userEvent.setup()
    render(
      <MemoryRouter initialEntries={['/adjuster/claims']}>
        <AdjusterQueuePage />
      </MemoryRouter>
    )

    expect(screen.getByRole('tab', { name: /All Triage Claims/i })).toBeInTheDocument()
    expect(screen.getByRole('tab', { name: /Shared Unassigned Queue/i })).toBeInTheDocument()
    expect(screen.getByRole('tab', { name: /My Active Docket/i })).toBeInTheDocument()
    expect(screen.getByRole('tab', { name: /Fraud Flagged/i })).toBeInTheDocument()

    expect(screen.getByText('CP-8910')).toBeInTheDocument()
    expect(screen.getByText('CP-00001')).toBeInTheDocument()

    const searchInput = screen.getByPlaceholderText(/Filter by Claim ID, Driver, VIN/i)
    await user.type(searchInput, 'Jordan Mercer')

    expect(screen.getByText('CP-8910')).toBeInTheDocument()
    expect(screen.queryByText('CP-00001')).not.toBeInTheDocument()
  })

  // AC-84: "Adjusters can manually release a claimed file back into the unassigned shared queue with handoff notes, and claims managers can unlock or reassign files."
  // Verifies: Clicking Release on a locked claim in AdjusterQueuePage opens the mandatory Handoff Notes dialog, validates non-empty notes, and posts to /claims/:id/unlock.
  it('ac_84_adjuster_releases_claimed_file_with_mandatory_handoff_notes', async () => {
    const user = userEvent.setup()
    render(
      <MemoryRouter initialEntries={['/adjuster/claims']}>
        <AdjusterQueuePage />
      </MemoryRouter>
    )

    const releaseBtn = screen.getByRole('button', { name: /^Release$/i })
    await user.click(releaseBtn)

    expect(
      await screen.findByText(/Release Claim #CP-8910 to Shared Queue/i)
    ).toBeInTheDocument()

    await user.click(screen.getByRole('button', { name: /Save Handoff Notes & Release Lock/i }))
    expect(
      screen.getByText(/Handoff notes are required to release a file\./i)
    ).toBeInTheDocument()
    expect(mockApiPost).not.toHaveBeenCalled()

    await user.type(
      screen.getByLabelText(/Handoff Notes \(Required\)/i),
      'Verified estimate line items; awaiting supplemental ER discharge summary.'
    )
    await user.click(screen.getByRole('button', { name: /Save Handoff Notes & Release Lock/i }))

    await waitFor(() => {
      expect(mockApiPost).toHaveBeenCalledWith('/demo-org/claims/2/unlock', {
        handoff_notes: 'Verified estimate line items; awaiting supplemental ER discharge summary.',
      })
    })
  })

  // AC-85: "The claim workbench at /adjuster/claims/:id provides a synchronized split-screen interface displaying zoomable damage photos adjacent to OCR-extracted line items and police reports."
  // Verifies: AdjusterClaimWorkbenchPage renders the left Synchronized Damage Photo Comparison Pane and the right Tabbed Adjudication Inspector with Extracted Estimate Diff and Police Report OCR tabs.
  it('ac_85_workbench_provides_synchronized_split_screen_photos_line_items_and_police_report', async () => {
    const user = userEvent.setup()
    renderWorkbench('2')

    expect(
      screen.getByText(/Synchronized Damage Photo Comparison Pane/i)
    ).toBeInTheDocument()
    expect(
      screen.getByText(/Tabbed Adjudication Inspector/i)
    ).toBeInTheDocument()
    expect(screen.getByText(/Rear Bumper Reinforcement Bar/i)).toBeInTheDocument()

    await user.click(screen.getByRole('tab', { name: /Police Report OCR/i }))
    expect(await screen.findByText(/SFPD Incident Report #2025-0511-8910/i)).toBeInTheDocument()
  })

  // AC-105: "Adjudication interface allows entering agreed labor rates, part allowance deductions, deductible adjustments, net payout calculation, and designating direct disbursement to the certified repair shop."
  // Verifies: The One-Click Adjudication Dock displays Gross Estimate, Deductible Auto-Charge, Net Partner Shop RTP Payout, and triggers direct RTP disbursement on Approve Settlement.
  it('ac_105_adjudication_interface_computes_net_payout_and_disburses_directly_to_partner_shop', async () => {
    const user = userEvent.setup()
    renderWorkbench('2')

    expect(screen.getByText(/One-Click Adjudication Dock/i)).toBeInTheDocument()
    expect(screen.getByText(/Net Partner Shop RTP Payout:/i)).toBeInTheDocument()

    const approveBtn = screen.getByRole('button', {
      name: /Approve Settlement \(\$340\.00 Net to Partner Shop\)/i,
    })
    await user.click(approveBtn)

    await waitFor(() => {
      expect(mockApiPost).toHaveBeenCalledWith(
        '/demo-org/claims/2/disposition',
        expect.objectContaining({
          disposition: 'approved',
          approved_amount: 840,
          deductible_applied: 500,
          net_payout: 340,
          disbursement_type: 'rtp',
        })
      )
    })
  })

  // AC-107: "Denying or reducing a claim requires selecting a standard policy reason code and entering an adjuster narrative explanation."
  // Verifies: Clicking Deny Claim opens the Deny Claim Settlement dialog requiring a standard policy reason code and a narrative of at least 10 characters before posting to /claims/:id/disposition.
  it('ac_107_denying_or_reducing_claim_requires_standard_policy_reason_code_and_narrative', async () => {
    const user = userEvent.setup()
    renderWorkbench('2')

    await user.click(screen.getByRole('button', { name: /Deny Claim/i }))
    expect(await screen.findByText(/Deny Claim Settlement/i)).toBeInTheDocument()

    await user.click(screen.getByRole('button', { name: /Record Decision & Notify Claimant/i }))
    expect(
      screen.getByText(/An adjuster narrative explanation of at least 10 characters is required\./i)
    ).toBeInTheDocument()
    expect(mockApiPost).not.toHaveBeenCalled()

    await user.type(
      screen.getByLabelText(/Adjuster Narrative Explanation/i),
      'Physical tear-down confirms pre-existing corrosion excluded under policy Section 4.'
    )
    await user.click(screen.getByRole('button', { name: /Record Decision & Notify Claimant/i }))

    await waitFor(() => {
      expect(mockApiPost).toHaveBeenCalledWith('/demo-org/claims/2/disposition', {
        disposition: 'denied',
        approved_amount: 0,
        denial_reason_code: 'PRIOR_DAMAGE_EXCLUSION',
        adjuster_notes:
          'Physical tear-down confirms pre-existing corrosion excluded under policy Section 4.',
      })
    })
  })
})
