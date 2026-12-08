import { vi } from 'vitest'

export interface MockRhinoState {
  isAuthenticated: boolean
  organizationSlug: string | null
  roles: string[]
  isRoleLoading: boolean
  models: Record<string, unknown[]>
  showModels: Record<string, Record<string | number, unknown>>
  storageData: Record<string, string>
}

export const defaultMockModels = (): Record<string, unknown[]> => ({
  insurance_policies: [
    {
      id: 1,
      policy_number: 'POL-2025-88419',
      vehicle_make_model_year: '2022 Honda Civic Sedan',
      vehicle_vin: '1HGCR2F83HA120491',
      deductible: 500,
      effective_date: '2025-01-01',
      expiration_date: '2027-01-01',
      payment_method_type: 'visa',
      payment_method_label: 'Visa Signature •••• 4821',
      payment_method_expires: '09/2028',
      payment_method_verified: true,
      stp_consent: true,
    },
  ],
  claims: [
    {
      id: 1,
      insurance_policy_id: 1,
      claim_number: 'CP-00001',
      claimant_name: 'Alex Rivera',
      vehicle_description: '2022 Honda Civic Sedan',
      vehicle_vin: '1HGCR2F83HA120491',
      incident_date: '2026-10-14',
      incident_time: '14:15 PST',
      incident_type: 'Rear-End Bumper Impact',
      claim_type: 'bumper_dent',
      damage_category: 'collision',
      incident_location: 'Harrison St & 8th St, San Francisco, CA 94103',
      incident_description: 'Low-speed rear bumper tap at stop sign.',
      status: 'auto_approved',
      status_label: 'Approved - Auto STP',
      total_claimed_amount: 1420,
      approved_settlement_amount: 1420,
      deductible_amount: 500,
      stp_eligible: true,
      fraud_score: 12,
      risk_tier: 'low',
      phi_present: false,
      repair_shop_id: 101,
      repair_shop: {
        id: 101,
        name: 'Apex Certified Collision Center',
        partner_code: 'RS-104',
        street_address: '1450 Folsom Street',
        city: 'San Francisco',
        state: 'CA',
        postal_code: '94103',
        phone_number: '+1-415-555-0192',
        accepts_rtp: true,
        rating: 4.8,
      },
      sla_due_at: new Date(Date.now() + 2 * 3600 * 1000).toISOString(),
    },
    {
      id: 2,
      insurance_policy_id: 1,
      claim_number: 'CP-8910',
      claimant_name: 'Jordan Mercer',
      vehicle_description: '2021 Ford F-150 SuperCrew',
      vehicle_vin: '1FTFW1ED4MFA83921',
      incident_date: '2026-10-18',
      incident_time: '09:30 PST',
      incident_type: 'Intersection T-Bone Collision',
      claim_type: 'collision_with_injury',
      damage_category: 'collision',
      incident_location: 'Broad St & 4th Ave, San Francisco, CA',
      incident_description: 'Intersection collision with rear bumper and neck strain.',
      status: 'manual_review',
      status_label: 'Under Review',
      total_claimed_amount: 3840,
      approved_settlement_amount: 3340,
      deductible_amount: 500,
      stp_eligible: false,
      stp_disqualification_reason: 'Exceeds $2,000 threshold + Bodily Injury PHI',
      fraud_score: 64,
      risk_tier: 'medium',
      phi_present: true,
      locked_by_email: 'viewer@example.com',
      locked_by_name: 'Brenda Vance',
      repair_shop_id: 101,
      repair_shop: {
        id: 101,
        name: 'Apex Certified Collision Center',
        partner_code: 'RS-104',
      },
      sla_due_at: new Date(Date.now() + 3600 * 1000).toISOString(),
    },
  ],
  claim_documents: [
    {
      id: 10,
      claim_id: 1,
      document_type: 'damage_photo',
      file_name: 'rear_bumper_damage.jpg',
      file_url: '/images/ui-prototype/5190050.jpg',
      file_size: 2450000,
      mime_type: 'image/jpeg',
      is_phi: false,
      extraction_status: 'completed',
    },
    {
      id: 11,
      claim_id: 2,
      document_type: 'damage_photo',
      file_name: 'front_quarter_impact.jpg',
      file_url: '/images/ui-prototype/8177051.jpg',
      file_size: 2850000,
      mime_type: 'image/jpeg',
      is_phi: false,
      extraction_status: 'completed',
    },
  ],
  claim_line_items: [
    {
      id: 201,
      claim_id: 1,
      line_number: 1,
      category: 'parts',
      description: 'OEM Rear Bumper Cover Fascia',
      part_number: 'OEM-04715-TLA-A00ZZ',
      part_type: 'oem',
      quantity_label: '1.0 pc',
      part_cost: 820,
      labor_hours: 2,
      labor_rate: 75,
      labor_cost: 150,
      amount: 970,
      benchmark_amount: 950,
      variance_percent: 2.1,
      confidence_score: 0.99,
      verified: true,
    },
    {
      id: 202,
      claim_id: 2,
      line_number: 1,
      category: 'parts',
      description: 'Rear Bumper Reinforcement Bar',
      part_number: 'OEM-71530-TLA-A00',
      part_type: 'oem',
      quantity_label: '1.0 pc',
      part_cost: 600,
      labor_hours: 3,
      labor_rate: 80,
      labor_cost: 240,
      amount: 840,
      benchmark_amount: 780,
      variance_percent: 7.7,
      confidence_score: 0.96,
      verified: false,
    },
  ],
  repair_shops: [
    {
      id: 101,
      name: 'Apex Certified Collision Center',
      partner_code: 'RS-104',
      certification_number: 'CERT-CA-88214',
      certification_status: 'Active',
      street_address: '1450 Folsom Street',
      city: 'San Francisco',
      state: 'CA',
      postal_code: '94103',
      phone_number: '+1-415-555-0192',
      distance_miles: 2.4,
      rating: 4.8,
      review_count: 312,
      next_bay_slot: 'Today 3:30 PM',
      tags: ['Collision', 'Frame', 'Glass'],
      badges: ['Certified_Partner', 'RTP'],
      accepts_rtp: true,
      hourly_labor_rate: 62.0,
    },
    {
      id: 102,
      name: 'Precision Auto Body & Frame',
      partner_code: 'RS-118',
      certification_number: 'CERT-CA-93041',
      certification_status: 'Active',
      street_address: '2800 3rd Street',
      city: 'San Francisco',
      state: 'CA',
      postal_code: '94107',
      phone_number: '+1-415-555-0144',
      distance_miles: 4.1,
      rating: 4.6,
      review_count: 208,
      next_bay_slot: 'Tomorrow 9:00 AM',
      tags: ['Collision', 'Paint'],
      badges: ['Certified_Partner', 'RTP'],
      accepts_rtp: true,
      hourly_labor_rate: 58.0,
    },
  ],
  settlements: [
    {
      id: 301,
      claim_id: 1,
      approved_amount: 1420,
      deductible_applied: 500,
      net_payout: 920,
      payment_method: 'Visa Signature •••• 4821',
      payment_status: 'completed',
      disbursement_type: 'rtp',
      disbursement_reference: 'SANDBOX-RTP-778899',
      deductible_charge_reference: 'SANDBOX-DED-112233',
      work_order_number: 'WO-8842-SF',
      repair_shop: {
        id: 101,
        name: 'Apex Certified Collision Center',
        partner_code: 'RS-104',
      },
    },
  ],
  fraud_assessments: [
    {
      id: 401,
      claim_id: 2,
      fraud_score: 64,
      risk_tier: 'medium',
      anomaly_flags: [
        {
          code: 'LABOR_RATE_INFLATED',
          severity: 'warning',
          message: 'Quoted labor rate exceeds regional benchmark',
          evidence: '$142/hr vs $110/hr benchmark',
        },
        {
          code: 'DUPLICATE_PHOTO_MATCH',
          severity: 'critical',
          message: 'Perceptual hash matches historical claim photo',
          evidence: 'pHash collision',
        },
      ],
      feature_contributions: {
        photo_metadata_score: 14,
        duplicate_hash_score: 22,
        estimate_heuristic_score: 26,
        policy_history_score: 24,
        narrative_consistency_score: 8,
      },
      evaluation_summary: 'Prior loss history and labor rate variance flagged for review.',
    },
  ],
  stp_policy_rules: [
    {
      id: 501,
      rule_code: 'STP-101',
      rule_name: 'Glass and Windshield Auto-Approval',
      max_claim_amount: 2000,
      max_fraud_score: 25,
      allowed_claim_types: ['windshield', 'minor_glass'],
      is_active: true,
    },
  ],
  audit_logs: [
    {
      id: 601,
      timestamp: '2026-10-18T14:15:22Z',
      action: 'phi_records_unlocked',
      category: 'phi_access',
      target_object: 'Claim#CP-8910',
      justification: 'Verify ER cervical trauma bill',
      ip_address: '10.0.2.88',
      phi_accessed: true,
      severity: 'warning',
      record_hash: '9f86d081884c7d659a2feaa0c55ad015a3bf4f1b2b0b822cd15d6c15b0f00a08',
      user: { id: 2, name: 'Brenda Vance', email: 'viewer@example.com' },
    },
    {
      id: 602,
      timestamp: '2026-10-14T14:23:10Z',
      action: 'stp_auto_approved',
      category: 'stp',
      target_object: 'Claim#CP-00001',
      justification: 'Rule STP-101 matched',
      ip_address: '10.0.4.12',
      phi_accessed: false,
      severity: 'info',
      record_hash: 'e3b0c44298fc1c149afbf4c8996fb92427ae41e4649b934ca495991b7852b855',
      user: { id: 1, name: 'Marcus Chen', email: 'administrator@example.com' },
    },
  ],
})

export const mockRhinoState: MockRhinoState = {
  isAuthenticated: true,
  organizationSlug: 'demo-org',
  roles: ['policyholder'],
  isRoleLoading: false,
  models: defaultMockModels(),
  showModels: {},
  storageData: {},
}

export const mockStoreMutate = vi.fn()
export const mockUpdateMutate = vi.fn()
export const mockApiGet = vi.fn()
export const mockApiPost = vi.fn()
export const mockLogin = vi.fn()
export const mockLogout = vi.fn()
export const mockSetOrganization = vi.fn()
export const mockRefetch = vi.fn()

export function resetMockRhinoState(overrides?: Partial<MockRhinoState>) {
  mockStoreMutate.mockReset()
  mockUpdateMutate.mockReset()
  mockApiGet.mockReset()
  mockApiPost.mockReset()
  mockLogin.mockReset()
  mockLogout.mockReset()
  mockSetOrganization.mockReset()
  mockRefetch.mockReset()

  mockStoreMutate.mockImplementation(
    (payload: Record<string, unknown>, opts?: { onSuccess?: (res: unknown) => void }) => {
      const created = { id: 99, claim_number: 'CP-00099', ...payload }
      opts?.onSuccess?.(created)
    }
  )

  mockUpdateMutate.mockImplementation(
    (
      payload: { id: number; data: Record<string, unknown> },
      opts?: { onSuccess?: (res: unknown) => void }
    ) => {
      const updated = { id: payload.id, ...payload.data }
      opts?.onSuccess?.(updated)
    }
  )

  mockApiGet.mockResolvedValue({
    data: {
      stp_rate: 42.5,
      mtft_hours: 1.2,
      avg_cycle_hours: 3.4,
      backlog_by_tier: { urgent: 2, unassigned: 3, locked: 1 },
      cohorts: [{ name: 'Glass / Windshield', volume: 24, stp_rate: 78, median_cycle: '0.4h' }],
      fraud_distribution: { low: 68, moderate: 22, high: 10 },
      alerts: [{ severity: 'warning', message: '2 Bodily Injury claims approaching SLA' }],
    },
  })

  mockApiPost.mockResolvedValue({
    data: {
      status: 'auto_approved',
      unlocked: true,
      expires_in_seconds: 900,
      phi_documents: [
        {
          id: 5,
          document_type: 'medical_bill',
          file_name: 'metro_er_cervical_trauma.pdf',
          decrypted_payload: 'PATIENT: Jordan Mercer, DX: Acute cervical strain (ICD-10 S16.1XXA)',
        },
      ],
      settlement: {
        disbursement_reference: 'SANDBOX-RTP-998877',
      },
    },
  })

  Object.assign(mockRhinoState, {
    isAuthenticated: true,
    organizationSlug: 'demo-org',
    roles: ['policyholder'],
    isRoleLoading: false,
    models: defaultMockModels(),
    showModels: {},
    storageData: {},
    ...overrides,
  })
}

export function createRhinoReactMock() {
  return {
    configureApi: vi.fn(),
    useAuth: () => ({
      isAuthenticated: mockRhinoState.isAuthenticated,
      login: mockLogin,
      logout: mockLogout,
      setOrganization: mockSetOrganization,
    }),
    useOrganization: () => mockRhinoState.organizationSlug,
    useUserRole: () => ({
      hasRole: (role: string) => mockRhinoState.roles.includes(role),
      isLoading: mockRhinoState.isRoleLoading,
      roles: mockRhinoState.roles,
    }),
    useModelIndex: (
      model: string,
      options?: { filters?: Record<string, unknown>; search?: string }
    ) => {
      let rows = (mockRhinoState.models[model] ?? []) as Array<Record<string, unknown>>
      if (options?.filters) {
        rows = rows.filter((row) =>
          Object.entries(options.filters!).every(([k, v]) => {
            if (v === undefined) return true
            if (v === null) return row[k] == null
            return String(row[k]) === String(v)
          })
        )
      }
      return {
        data: { data: rows, pagination: null },
        isLoading: false,
        refetch: mockRefetch,
      }
    },
    useModelShow: (model: string, id?: number | string) => {
      const list = (mockRhinoState.models[model] ?? []) as Array<{ id?: number | string }>
      const found =
        (id !== undefined ? mockRhinoState.showModels[model]?.[id] : undefined) ??
        list.find((item) => String(item.id) === String(id)) ??
        list[0] ??
        null
      return {
        data: found,
        isLoading: false,
        refetch: mockRefetch,
      }
    },
    useModelStore: () => ({
      mutate: mockStoreMutate,
      isPending: false,
    }),
    useModelUpdate: () => ({
      mutate: mockUpdateMutate,
      isPending: false,
    }),
    useRegister: () => ({
      mutateAsync: vi.fn().mockResolvedValue({ token: 'tok_test' }),
      mutate: vi.fn(),
      isPending: false,
    }),
    usePasswordRecover: () => ({
      mutateAsync: vi.fn().mockResolvedValue({}),
      isPending: false,
    }),
    useResetPassword: () => ({
      mutateAsync: vi.fn().mockResolvedValue({}),
      isPending: false,
    }),
    api: {
      get: (...args: unknown[]) => mockApiGet(...args),
      post: (...args: unknown[]) => mockApiPost(...args),
      put: vi.fn(),
      delete: vi.fn(),
    },
    storage: {
      getItem: (key: string) => mockRhinoState.storageData[key] ?? null,
      setItem: (key: string, val: string) => {
        mockRhinoState.storageData[key] = val
      },
      removeItem: (key: string) => {
        delete mockRhinoState.storageData[key]
      },
    },
    events: {
      emit: vi.fn(),
      subscribe: vi.fn(() => () => {}),
    },
  }
}
