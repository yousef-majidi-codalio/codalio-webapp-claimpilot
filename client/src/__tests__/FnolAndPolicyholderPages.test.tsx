import { render, screen, waitFor } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { MemoryRouter, Route, Routes } from 'react-router-dom'
import { beforeEach, describe, expect, it, vi } from 'vitest'
import {
  createRhinoReactMock,
  defaultMockModels,
  mockApiPost,
  mockStoreMutate,
  mockUpdateMutate,
  resetMockRhinoState,
} from '../test/rhinoMock'

vi.mock('@rhino-dev/rhino-react', () => createRhinoReactMock())

import FnolProgressStepper from '../components/FnolProgressStepper'
import ClaimNewPage from '../pages/ClaimNewPage'
import ClaimDocumentsPage from '../pages/ClaimDocumentsPage'
import ClaimRepairShopPage from '../pages/ClaimRepairShopPage'
import ClaimApprovedPage from '../pages/ClaimApprovedPage'
import ClaimDetailPage from '../pages/ClaimDetailPage'

describe('FnolAndPolicyholderPages', () => {
  beforeEach(() => {
    resetMockRhinoState({ isAuthenticated: true, roles: ['policyholder'] })
  })

  // AC-3: "The form requires incident date/time, location coordinates or street address, policy vehicle selector, and incident narrative before progressing to document upload."
  // Verifies: Clearing required fields on /claims/new displays the required-fields validation banner and blocks progression; valid input calls useModelStore('claims').
  it('ac_3_requires_incident_date_location_vehicle_and_narrative_before_progressing', async () => {
    const user = userEvent.setup()
    render(
      <MemoryRouter initialEntries={['/claims/new']}>
        <Routes>
          <Route path="/claims/new" element={<ClaimNewPage />} />
          <Route path="/claims/new/documents" element={<div>Step 2 Loaded</div>} />
        </Routes>
      </MemoryRouter>
    )

    const locationInput = screen.getByPlaceholderText(/Street intersection or ZIP code/i)
    await user.clear(locationInput)

    const saveButton = screen.getByRole('button', {
      name: /Save & Continue to Step 2: Photos & Documents/i,
    })
    await user.click(saveButton)

    expect(
      screen.getByText(/Incident date\/time, location, covered vehicle, and description are required\./i)
    ).toBeInTheDocument()
    expect(mockStoreMutate).not.toHaveBeenCalled()

    await user.type(locationInput, '1 Market St, San Francisco, CA')
    await user.click(saveButton)

    expect(mockStoreMutate).toHaveBeenCalledTimes(1)
    expect(await screen.findByText('Step 2 Loaded')).toBeInTheDocument()
  })

  // AC-4: "Entering an incident date prior to policy inception or after policy cancellation displays an error banner and halts progression."
  // Verifies: When the server rejects an out-of-policy incident date with 422, /claims/new renders the error banner and halts navigation.
  it('ac_4_incident_date_outside_policy_period_displays_error_banner_and_halts_progression', async () => {
    const user = userEvent.setup()
    mockStoreMutate.mockImplementationOnce(
      (_payload: unknown, opts?: { onError?: (err: unknown) => void }) => {
        opts?.onError?.({
          response: {
            data: {
              errors: {
                incident_date: ['Incident date must fall inside the active policy period.'],
              },
            },
          },
        })
      }
    )

    render(
      <MemoryRouter initialEntries={['/claims/new']}>
        <Routes>
          <Route path="/claims/new" element={<ClaimNewPage />} />
          <Route path="/claims/new/documents" element={<div>Step 2 Loaded</div>} />
        </Routes>
      </MemoryRouter>
    )

    const dateInput = screen.getByPlaceholderText(/Today at 2:15 PM/i)
    await user.clear(dateInput)
    await user.type(dateInput, '2020-01-01 • 10:00 PST')

    await user.click(
      screen.getByRole('button', { name: /Save & Continue to Step 2: Photos & Documents/i })
    )

    expect(
      await screen.findByText(/Incident date must fall inside the active policy period\./i)
    ).toBeInTheDocument()
    expect(screen.queryByText('Step 2 Loaded')).not.toBeInTheDocument()
  })

  // AC-14: "The app provides an upload UI for claim documentation data, accepting JPG, PNG, and PDF formats, and visibly confirms a successful import."
  // Verifies: Clicking Retake Photo / Attach PDF on /claims/new/documents calls useModelStore('claim_documents') and visibly confirms the upload.
  it('ac_14_upload_ui_accepts_jpg_png_and_pdf_and_visibly_confirms_import', async () => {
    const user = userEvent.setup()
    render(
      <MemoryRouter initialEntries={['/claims/new/documents']}>
        <ClaimDocumentsPage />
      </MemoryRouter>
    )

    const attachBtn = screen.getByRole('button', { name: /Attach PDF/i })
    await user.click(attachBtn)

    expect(mockStoreMutate).toHaveBeenCalledWith(
      expect.objectContaining({
        claim_id: 1,
        document_type: 'police_report',
        mime_type: 'application/pdf',
      }),
      expect.any(Object)
    )
    expect(await screen.findByRole('button', { name: /Attached/i })).toBeInTheDocument()
  })

  // AC-15: "Uploaded damage photos must meet minimum resolution requirements (1024x768) and maximum file size (25MB per file), showing a descriptive progress bar and thumbnail preview upon upload."
  // Verifies: /claims/new/documents renders thumbnail previews, resolution badges (>= 1024x768), and the step progress bar.
  it('ac_15_displays_resolution_badges_progress_bar_and_thumbnail_previews_for_damage_photos', () => {
    render(
      <MemoryRouter initialEntries={['/claims/new/documents']}>
        <ClaimDocumentsPage />
      </MemoryRouter>
    )

    expect(screen.getByRole('progressbar')).toBeInTheDocument()
    expect(screen.getAllByText(/4032x3024 HEIC/i).length).toBeGreaterThan(0)
    expect(screen.getByAltText(/Rear Bumper & Impact Zone/i)).toBeInTheDocument()
    expect(screen.getByAltText(/Driver Door VIN Barcode \/ Odometer/i)).toBeInTheDocument()
  })

  // AC-16: "Submitting an unsupported file type or corrupt document produces an explicit error message: 'File format not supported. Please upload JPG, PNG, or PDF files.'"
  // Verifies: When an upload fails validation with an unsupported format, /claims/new/documents displays the exact PRD error string.
  it('ac_16_unsupported_file_type_displays_exact_prd_error_message', async () => {
    const user = userEvent.setup()
    mockStoreMutate.mockImplementationOnce(
      (_payload: unknown, opts?: { onError?: (err: unknown) => void }) => {
        opts?.onError?.({
          response: {
            data: {
              errors: {
                mime_type: ['File format not supported. Please upload JPG, PNG, or PDF files.'],
              },
            },
          },
        })
      }
    )

    render(
      <MemoryRouter initialEntries={['/claims/new/documents']}>
        <ClaimDocumentsPage />
      </MemoryRouter>
    )

    const retakeButtons = screen.getAllByRole('button', { name: /Retake Photo/i })
    await user.click(retakeButtons[0])

    expect(
      await screen.findByText(/File format not supported\. Please upload JPG, PNG, or PDF files\./i)
    ).toBeInTheDocument()
  })

  // AC-17: "Successful upload associates files with the active claim ID and routes the policyholder to the review summary at /claims/:id/status."
  // Verifies: Uploading associates claim_id with the active claim and submitting routes to /claims/:id/status.
  it('ac_17_associates_uploaded_files_with_active_claim_id_and_routes_to_claim_status', async () => {
    const user = userEvent.setup()
    const { unmount } = render(
      <MemoryRouter initialEntries={['/claims/new/documents']}>
        <ClaimDocumentsPage />
      </MemoryRouter>
    )

    const retakeButtons = screen.getAllByRole('button', { name: /Retake Photo/i })
    await user.click(retakeButtons[0])

    expect(mockStoreMutate).toHaveBeenCalledWith(
      expect.objectContaining({
        claim_id: 1,
        document_type: 'damage_photo',
      }),
      expect.any(Object)
    )
    unmount()

    render(
      <MemoryRouter initialEntries={['/claims/new/repair-shop']}>
        <Routes>
          <Route path="/claims/new/repair-shop" element={<ClaimRepairShopPage />} />
          <Route path="/claims/:id/status" element={<div>Claim Status Summary View</div>} />
        </Routes>
      </MemoryRouter>
    )

    await user.click(screen.getByRole('button', { name: /Skip to Step 4: STP Evaluation/i }))
    expect(await screen.findByText('Claim Status Summary View')).toBeInTheDocument()
  })

  // AC-35: "The app provides an upload UI for repair estimate and bill parsing data, accepting PDF and image formats, and visibly confirms a successful import."
  // Verifies: /claims/new/documents renders the repair estimate upload & OCR line-item extraction preview table with parsed line items and confidence confirmation.
  it('ac_35_provides_repair_estimate_upload_ui_and_ocr_extraction_confirmation', () => {
    render(
      <MemoryRouter initialEntries={['/claims/new/documents']}>
        <ClaimDocumentsPage />
      </MemoryRouter>
    )

    expect(screen.getByText(/Upload Repair Estimate & Supporting Docs/i)).toBeInTheDocument()
    expect(screen.getAllByText(/Metro_Collision_Prelim_Est_8842\.pdf/i).length).toBeGreaterThan(0)
    expect(screen.getByText(/Real-Time OCR Line-Item Extraction Preview/i)).toBeInTheDocument()
    expect(screen.getByText(/OEM Rear Bumper Cover Fascia/i)).toBeInTheDocument()
  })

  // AC-89: "The repair shop selector displays nearby certified partner facilities with certification badges, distance from incident, user ratings, and direct electronic disbursement capability."
  // Verifies: /claims/new/repair-shop renders certified partner facilities with badges, distance, star ratings, and RTP Instant Payout tags.
  it('ac_89_repair_shop_selector_displays_certified_partners_with_badges_distance_ratings_and_rtp', () => {
    render(
      <MemoryRouter initialEntries={['/claims/new/repair-shop']}>
        <ClaimRepairShopPage />
      </MemoryRouter>
    )

    expect(screen.getAllByText(/Apex Certified Collision Center/i).length).toBeGreaterThan(0)
    expect(screen.getAllByText(/Precision Auto Body & Frame/i).length).toBeGreaterThan(0)
    expect(screen.getByText(/2\.4 mi away/i)).toBeInTheDocument()
    expect(screen.getByText(/4\.8 \(312\)/i)).toBeInTheDocument()
    expect(screen.getAllByText(/RTP Instant Payout/i).length).toBeGreaterThan(0)
  })

  // AC-90: "Policyholder can select an in-network repair shop or confirm their preferred certified partner facility, with an option to defer or modify shop selection at /claims/:id/approved."
  // Verifies: Selecting a shop on /claims/new/repair-shop updates repair_shop_id on the claim, and /claims/:id/approved exposes the Change or Defer Partner Repair Shop control.
  it('ac_90_policyholder_can_select_in_network_shop_and_defer_or_modify_at_claim_approved', async () => {
    const user = userEvent.setup()
    const { unmount } = render(
      <MemoryRouter initialEntries={['/claims/new/repair-shop']}>
        <ClaimRepairShopPage />
      </MemoryRouter>
    )

    await user.click(screen.getByText('Precision Auto Body & Frame'))
    expect(mockUpdateMutate).toHaveBeenCalledWith(
      { id: 1, data: { repair_shop_id: 102 } },
      expect.any(Object)
    )
    unmount()

    render(
      <MemoryRouter initialEntries={['/claims/1/approved']}>
        <Routes>
          <Route path="/claims/:id/approved" element={<ClaimApprovedPage />} />
        </Routes>
      </MemoryRouter>
    )

    expect(screen.getByText(/Change or Defer Partner Repair Shop/i)).toBeInTheDocument()
  })

  // AC-99: "If deductible payment charge fails, system prompts policyholder to update payment method with an alert and holds shop disbursement until successfully charged."
  // Verifies: When settlement.payment_status is 'failed', /claims/:id/approved renders the Deductible Charge Failed alert with Retry and Update payment method buttons.
  it('ac_99_failed_deductible_charge_displays_hold_alert_and_prompts_to_update_payment_method', async () => {
    const user = userEvent.setup()
    const models = defaultMockModels()
    models.settlements = [
      {
        id: 301,
        claim_id: 1,
        approved_amount: 1420,
        deductible_applied: 500,
        net_payout: 920,
        payment_method: 'Declined Visa •••• 0000',
        payment_status: 'failed',
      },
    ]
    resetMockRhinoState({ isAuthenticated: true, roles: ['policyholder'], models })

    render(
      <MemoryRouter initialEntries={['/claims/1/approved']}>
        <Routes>
          <Route path="/claims/:id/approved" element={<ClaimApprovedPage />} />
        </Routes>
      </MemoryRouter>
    )

    expect(
      screen.getByText(/Deductible Charge Failed — Shop Disbursement Held/i)
    ).toBeInTheDocument()
    expect(screen.getByRole('button', { name: /Update payment method/i })).toBeInTheDocument()

    const retryBtn = screen.getByRole('button', { name: /Retry Deductible Charge/i })
    await user.click(retryBtn)

    await waitFor(() => {
      expect(mockApiPost).toHaveBeenCalledWith('/demo-org/claims/1/retry_deductible', {})
    })
  })

  // AC-100: "The confirmation screen at /claims/:id/approved confirms the successful deductible charge to the payment method on file alongside the direct shop payout reference ID."
  // Verifies: /claims/:id/approved renders the deductible charge receipt reference and the direct shop RTP disbursement trace reference.
  it('ac_100_confirmation_screen_displays_deductible_charge_receipt_and_shop_payout_reference', () => {
    render(
      <MemoryRouter initialEntries={['/claims/1/approved']}>
        <Routes>
          <Route path="/claims/:id/approved" element={<ClaimApprovedPage />} />
        </Routes>
      </MemoryRouter>
    )

    expect(screen.getByText(/Receipt #SANDBOX-DED-112233/i)).toBeInTheDocument()
    expect(screen.getByText(/Trace #SANDBOX-RTP-778899/i)).toBeInTheDocument()
    expect(screen.getAllByText(/Apex Certified Collision Center/i).length).toBeGreaterThan(0)
  })

  // AC-130: "The claim details page at /claims/:id shows the claim dossier: status, vehicle, selected repair shop, deductible status, extracted repair line items, damage photos, settlement math and fraud/activity timeline."
  // Verifies: /claims/:id renders the dossier header and all five dossier tabs (line items, dispatch, photos, settlement math, and fraud/activity timeline).
  it('ac_130_claim_details_page_renders_full_claim_dossier_and_tabs', () => {
    render(
      <MemoryRouter initialEntries={['/claims/1']}>
        <Routes>
          <Route path="/claims/:id" element={<ClaimDetailPage />} />
        </Routes>
      </MemoryRouter>
    )

    expect(screen.getByText(/Approved - Auto STP/i)).toBeInTheDocument()
    expect(screen.getByText(/2022 Honda Civic Sedan/i)).toBeInTheDocument()
    expect(screen.getAllByText(/Apex Certified Collision Center/i).length).toBeGreaterThan(0)
    expect(screen.getByText(/\$500\.00 Paid \(Card on File\)/i)).toBeInTheDocument()
    expect(screen.getByRole('tab', { name: /Extracted Repair Line Items/i })).toBeInTheDocument()
    expect(screen.getByRole('tab', { name: /Certified Repair Shop & Dispatch Tracking/i })).toBeInTheDocument()
    expect(screen.getByRole('tab', { name: /Uploaded Damage Photos/i })).toBeInTheDocument()
    expect(screen.getByRole('tab', { name: /Deductible & Settlement Disbursement Math/i })).toBeInTheDocument()
    expect(screen.getByRole('tab', { name: /LangGraph Fraud Audit & Activity Log/i })).toBeInTheDocument()
  })

  // AC-132: "The FNOL intake uses a four-step progress tracker: Incident Specifics, Photos & Documents, Certified Repair Shop & Deductible, Review & STP Evaluation."
  // Verifies: FnolProgressStepper renders all four steps with links to /claims/new, /claims/new/documents, /claims/new/repair-shop, and /claims/:id/status.
  it('ac_132_fnol_intake_uses_four_step_progress_tracker', () => {
    render(
      <MemoryRouter>
        <FnolProgressStepper currentStep={2} totalSteps={4} />
      </MemoryRouter>
    )

    expect(screen.getByText('2/4')).toBeInTheDocument()
    expect(screen.getByRole('link', { name: /1\. Incident Specifics/i })).toHaveAttribute(
      'href',
      '/claims/new'
    )
    expect(screen.getByRole('link', { name: /2\. Photos & Documents/i })).toHaveAttribute(
      'href',
      '/claims/new/documents'
    )
    expect(screen.getByRole('link', { name: /3\. Partner Shop & Deductible/i })).toHaveAttribute(
      'href',
      '/claims/new/repair-shop'
    )
    expect(screen.getByRole('link', { name: /4\. Review & STP Pipeline/i })).toHaveAttribute(
      'href',
      '/claims/CP-8842/status'
    )
  })
})
