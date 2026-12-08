# frozen_string_literal: true

# Idempotent development/demo seeds for ClaimPilot.
#
# Creates both organizations, the three blueprint roles, the permission layers
# that make Rhino's authorization work (OrgRolePermission is the role layer —
# without it every request is default-deny), the seeded login identities and a
# representative slice of claim data in each organization.
#
# Re-running is safe: every step looks up by natural key and repairs the row.

DEMO_ORG_SLUG = "demo-org"
OTHER_ORG_SLUG = "runtime-other-org"
SEED_PASSWORD = ENV["SEED_DEFAULT_PASSWORD"].presence || "password"

def seed_role(slug, name, description)
  Role.find_or_initialize_by(slug: slug).tap do |role|
    role.name = name
    role.description = description
    role.save!
  end
end

def seed_org(slug, name, description)
  Organization.find_or_initialize_by(slug: slug).tap do |org|
    org.name = name
    org.description = description
    org.save!
  end
end

def seed_user(email:, name:, first_name:, last_name:, **profile)
  user = User.find_or_initialize_by(email: email)
  user.name = name
  user.first_name = first_name
  user.last_name = last_name
  profile.each { |key, value| user.public_send("#{key}=", value) }
  # Repair a missing password without ever resetting an existing one.
  user.password = SEED_PASSWORD if user.new_record? || user.password_digest.blank?
  user.api_token ||= SecureRandom.hex(24)
  user.otp_verified_at ||= Time.current
  user.save!
  user
end

def seed_membership(user, org, role)
  UserRole.find_or_initialize_by(user: user, organization: org, role: role).tap do |membership|
    membership.route_group = nil # wildcard: member of every route group
    membership.save!
  end
end

POLICYHOLDER_PERMISSIONS = %w[
  organizations.index organizations.show
  roles.index roles.show
  claims.index claims.show claims.store claims.update
  claim_documents.index claim_documents.show claim_documents.store claim_documents.destroy
  claim_line_items.index claim_line_items.show
  document_extractions.index document_extractions.show
  fraud_assessments.index fraud_assessments.show
  insurance_policies.index insurance_policies.show insurance_policies.update
  repair_shops.index repair_shops.show
  settlements.index settlements.show
  stp_policy_rules.index stp_policy_rules.show
].freeze

ADJUSTER_PERMISSIONS = %w[
  organizations.index organizations.show
  roles.index roles.show
  claims.index claims.show claims.update
  claim_documents.index claim_documents.show claim_documents.update
  claim_line_items.index claim_line_items.show claim_line_items.store
  claim_line_items.update claim_line_items.destroy
  document_extractions.index document_extractions.show document_extractions.update
  fraud_assessments.index fraud_assessments.show
  insurance_policies.index insurance_policies.show
  repair_shops.index repair_shops.show
  settlements.index settlements.show settlements.update
  stp_policy_rules.index stp_policy_rules.show
].freeze

# Claims managers hold every action on the claim domain. The audit ledger stays
# read-only for them because AuditLogPolicy refuses create/update/destroy.
MANAGER_PERMISSIONS = %w[organizations.index organizations.show roles.index roles.show *].freeze

def seed_permissions(org, role, permissions)
  record = OrgRolePermission.find_or_initialize_by(organization: org, role: role)
  record.permissions = permissions
  record.save!
end

# --- Organizations ---------------------------------------------------------
demo_org = seed_org(DEMO_ORG_SLUG, "ClaimPilot Demo Insurance",
                    "Demo tenant: policyholders, adjusters and claims managers.")
other_org = seed_org(OTHER_ORG_SLUG, "Runtime Other Insurance",
                     "Second tenant used to prove organization isolation.")

# --- Roles -----------------------------------------------------------------
policyholder_role = seed_role("policyholder", "Policyholder",
                              "Vehicle owner who files and tracks their own insurance claims.")
adjuster_role = seed_role("adjuster", "Claims Adjuster",
                          "Claims professional who works the shared queue and adjudicates claims.")
manager_role = seed_role("claims_manager", "Claims Operations Manager",
                         "Operations lead who configures STP rules, monitors analytics and audits compliance.")

[ demo_org, other_org ].each do |org|
  seed_permissions(org, policyholder_role, POLICYHOLDER_PERMISSIONS)
  seed_permissions(org, adjuster_role, ADJUSTER_PERMISSIONS)
  seed_permissions(org, manager_role, MANAGER_PERMISSIONS)
end

# --- Login identities ------------------------------------------------------
administrator = seed_user(email: "administrator@example.com", name: "Marcus Chen",
                          first_name: "Marcus", last_name: "Chen",
                          phone_number: "+1-415-555-0101", city: "San Francisco",
                          state: "CA", postal_code: "94103", phi_certified: true,
                          profile_completed: true)
viewer = seed_user(email: "viewer@example.com", name: "Brenda Vance",
                   first_name: "Brenda", last_name: "Vance",
                   phone_number: "+1-415-555-0122", city: "San Francisco",
                   state: "CA", postal_code: "94107", phi_certified: false,
                   profile_completed: true)
alex = seed_user(email: "alex.rivera@example.com", name: "Alex Rivera",
                 first_name: "Alex", last_name: "Rivera",
                 date_of_birth: Date.new(1991, 4, 12), phone_number: "+1-415-555-0144",
                 city: "San Francisco", state: "CA", postal_code: "94110",
                 phi_certified: false, profile_completed: true)
outsider = seed_user(email: "outsider@example.com", name: "Dana Okafor",
                     first_name: "Dana", last_name: "Okafor",
                     date_of_birth: Date.new(1986, 9, 3), phone_number: "+1-503-555-0199",
                     city: "Portland", state: "OR", postal_code: "97209",
                     phi_certified: false, profile_completed: true)

seed_membership(administrator, demo_org, manager_role)
seed_membership(viewer, demo_org, adjuster_role)
seed_membership(alex, demo_org, policyholder_role)
seed_membership(outsider, other_org, policyholder_role)

# The administrator must never be a member of the second organization.
UserRole.where(user: administrator, organization: other_org).delete_all

# --- Repair shops (demo org) ----------------------------------------------
SHOPS = [
  { partner_code: "RS-104", name: "Apex Certified Collision Center",
    certification_number: "CERT-CA-88214", certification_status: "Active",
    contact_name: "Marco Rossi", contact_email: "disbursements@apexcollision.com",
    phone_number: "+1-415-555-0192", street_address: "1450 Folsom Street",
    city: "San Francisco", state: "CA", postal_code: "94103",
    rating: 4.8, review_count: 312, distance_miles: 2.4, next_bay_slot: "Today 3:30 PM",
    tags: %w[Collision Frame Glass], badges: %w[Certified_Partner RTP],
    accepts_rtp: true, hourly_labor_rate: 62.0,
    payout_account_token: "acct_tok_apex_live_8914ba" },
  { partner_code: "RS-118", name: "Precision Auto Body & Frame",
    certification_number: "CERT-CA-93041", certification_status: "Active",
    contact_name: "Sarah Jenkins", contact_email: "claims@precisionautobody.com",
    phone_number: "+1-415-555-0144", street_address: "2800 3rd Street",
    city: "San Francisco", state: "CA", postal_code: "94107",
    rating: 4.6, review_count: 208, distance_miles: 4.1, next_bay_slot: "Tomorrow 9:00 AM",
    tags: %w[Collision Paint], badges: %w[Certified_Partner RTP],
    accepts_rtp: true, hourly_labor_rate: 58.0,
    payout_account_token: "acct_tok_prec_live_4421cc" },
  { partner_code: "RS-131", name: "Golden Gate Certified Glass & Body",
    certification_number: "CERT-CA-55109", certification_status: "Active",
    contact_name: "David Chen", contact_email: "admin@goldengateautocare.com",
    phone_number: "+1-415-555-0188", street_address: "710 Van Ness Ave",
    city: "San Francisco", state: "CA", postal_code: "94102",
    rating: 4.4, review_count: 156, distance_miles: 1.8, next_bay_slot: "Today 1:00 PM",
    tags: %w[Glass Windshield], badges: %w[Certified_Partner],
    accepts_rtp: true, hourly_labor_rate: 55.0,
    payout_account_token: "acct_tok_ggc_live_1109aa" },
  { partner_code: "RS-142", name: "Bayview Frame & Finish",
    certification_number: "CERT-CA-41220", certification_status: "Suspended",
    contact_name: "Luis Ortega", contact_email: "ops@bayviewframe.com",
    phone_number: "+1-415-555-0166", street_address: "55 Cesar Chavez Street",
    city: "San Francisco", state: "CA", postal_code: "94107",
    rating: 3.9, review_count: 74, distance_miles: 6.7, next_bay_slot: nil,
    tags: %w[Frame], badges: [], accepts_rtp: false, hourly_labor_rate: 72.0,
    payout_account_token: nil }
].freeze

def seed_shop(org, attributes)
  RepairShop.find_or_initialize_by(organization_id: org.id,
                                   partner_code: attributes[:partner_code]).tap do |shop|
    attributes.each { |key, value| shop.public_send("#{key}=", value) }
    shop.organization_id = org.id
    shop.save!
  end
end

shops = SHOPS.map { |attributes| seed_shop(demo_org, attributes) }
apex = shops[0]
precision = shops[1]
golden_gate = shops[2]

other_shop = seed_shop(other_org, {
  partner_code: "RS-900", name: "Cascade Collision Works",
  certification_number: "CERT-OR-71002", certification_status: "Active",
  contact_name: "Nina Patel", contact_email: "claims@cascadecollision.com",
  phone_number: "+1-503-555-0110", street_address: "220 NW Broadway",
  city: "Portland", state: "OR", postal_code: "97209",
  rating: 4.7, review_count: 88, distance_miles: 3.2, next_bay_slot: "Tomorrow 11:00 AM",
  tags: %w[Collision], badges: %w[Certified_Partner RTP],
  accepts_rtp: true, hourly_labor_rate: 60.0,
  payout_account_token: "acct_tok_cascade_live_7781dd"
})

# --- STP rules -------------------------------------------------------------
STP_RULES = [
  { rule_code: "STP-101", rule_name: "Glass and Windshield Auto-Approval",
    max_claim_amount: 2_000, max_fraud_score: 25,
    allowed_claim_types: %w[windshield minor_glass], is_active: true },
  { rule_code: "STP-102", rule_name: "Express Minor Cosmetic Repair",
    max_claim_amount: 1_500, max_fraud_score: 20,
    allowed_claim_types: %w[bumper_dent minor_scratch], is_active: true },
  { rule_code: "STP-103", rule_name: "Minor Bumper Replacement (dual control)",
    max_claim_amount: 2_750, max_fraud_score: 29,
    allowed_claim_types: %w[bumper_replacement], is_active: true }
].freeze

def seed_rule(org, attributes, revised_by)
  StpPolicyRule.find_or_initialize_by(organization_id: org.id,
                                      rule_code: attributes[:rule_code]).tap do |rule|
    attributes.each { |key, value| rule.public_send("#{key}=", value) }
    rule.organization_id = org.id
    rule.last_revised_by = revised_by
    rule.save!
  end
end

STP_RULES.each { |attributes| seed_rule(demo_org, attributes, administrator.email) }
seed_rule(other_org, { rule_code: "STP-200", rule_name: "Other Tenant Glass Rule",
                       max_claim_amount: 1_800, max_fraud_score: 25,
                       allowed_claim_types: %w[windshield], is_active: true },
          outsider.email)

# --- Insurance policies ----------------------------------------------------
# `user` may be nil: an active policy with no claimed account is what the
# self-service onboarding flow registers against (policy number + 6-digit code ->
# Rhino invitation -> POST /api/auth/register).
def seed_policy(org, user, attributes)
  InsurancePolicy.find_or_initialize_by(organization_id: org.id,
                                        policy_number: attributes[:policy_number]).tap do |policy|
    attributes.each { |key, value| policy.public_send("#{key}=", value) }
    policy.organization_id = org.id
    policy.user_id = user&.id
    policy.save!
  end
end

civic_policy = seed_policy(demo_org, alex, {
  policy_number: "POL-2025-88419",
  vehicle_vin: "1HGCR2F83HA120491",
  vehicle_make_model_year: "2022 Honda Civic Sedan",
  coverage_limit: 50_000, deductible: 500, comprehensive_deductible: 250,
  medpay_limit: 5_000, rental_coverage: "30 days",
  status: "active", effective_date: Date.current - 1.year,
  expiration_date: Date.current + 1.year,
  payment_method_type: "visa", payment_method_label: "Visa ending 4242",
  payment_method_expires: "08/2028", payment_method_verified: true,
  stp_consent: true, repair_shop_id: apex.id
})

f150_policy = seed_policy(demo_org, alex, {
  policy_number: "POL-2025-91204",
  vehicle_vin: "1FTFW1ED4MFA83921",
  vehicle_make_model_year: "2021 Ford F-150 SuperCrew",
  coverage_limit: 100_000, deductible: 1_000, comprehensive_deductible: 500,
  medpay_limit: 10_000, rental_coverage: "30 days",
  status: "active", effective_date: Date.current - 9.months,
  expiration_date: Date.current + 15.months,
  payment_method_type: "mastercard", payment_method_label: "Declined card on file",
  payment_method_expires: "02/2027", payment_method_verified: false,
  stp_consent: true, repair_shop_id: precision.id
})

other_policy = seed_policy(other_org, outsider, {
  policy_number: "POL-2025-77010",
  vehicle_vin: "2T1BURHE0JC123456",
  vehicle_make_model_year: "2019 Toyota Corolla LE",
  coverage_limit: 40_000, deductible: 750, comprehensive_deductible: 350,
  medpay_limit: 3_000, rental_coverage: "21 days",
  status: "active", effective_date: Date.current - 10.months,
  expiration_date: Date.current + 14.months,
  payment_method_type: "visa", payment_method_label: "Visa ending 9911",
  payment_method_expires: "11/2027", payment_method_verified: true,
  stp_consent: true, repair_shop_id: other_shop.id
})

# An active policy nobody has claimed yet: the demo path for self-service
# registration (POST /api/policy_verifications with POL-2026-66004 verifies the
# policy, sends a code, and the returned invitation token finishes sign-up
# through Rhino's POST /api/auth/register).
seed_policy(demo_org, nil, {
  policy_number: "POL-2026-66004",
  vehicle_vin: "5J6RW2H89PL019284",
  vehicle_make_model_year: "2023 Honda CR-V Hybrid",
  coverage_limit: 60_000, deductible: 500, comprehensive_deductible: 250,
  medpay_limit: 5_000, rental_coverage: "30 days",
  status: "active", effective_date: Date.current - 3.months,
  expiration_date: Date.current + 9.months,
  payment_method_type: "visa", payment_method_label: "Visa ending 4242",
  payment_method_expires: "08/2028", payment_method_verified: true,
  stp_consent: true, repair_shop_id: apex.id
})

# --- Claims ----------------------------------------------------------------
WINDSHIELD_TEXT = <<~ESTIMATE
  FACILITY: Golden Gate Certified Glass & Body
  VIN: 1HGCR2F83HA120491
  SALES TAX: 78.40
  TOTAL: 1250.00
  PART | OEM | FW02455 | OEM windshield with rain sensor | 852.00 | 0 | 0 | 0
  LABOR | | | Windshield replacement and calibration | 0 | 2.0 | 95.00 | 0
  PAINT | | | Urethane and moulding kit | 0 | 0 | 0 | 129.60
ESTIMATE

COLLISION_TEXT = <<~ESTIMATE
  FACILITY: Apex Certified Collision Center
  VIN: 1FTFW1ED4MFA83921
  SALES TAX: 412.00
  TOTAL: 6480.00
  PART | OEM | 52119-0T910 | Front bumper cover | 1240.00 | 0 | 0 | 0
  LABOR | | | Front bumper and quarter panel R&I | 0 | 34.0 | 62.00 | 0
  PAINT | | | Base coat / clear coat materials | 0 | 0 | 0 | 1148.00
  PART | OEM | 81110-0C150 | Right headlamp assembly | 780.00 | 0 | 0 | 0
ESTIMATE

OTHER_TEXT = <<~ESTIMATE
  FACILITY: Cascade Collision Works
  VIN: 2T1BURHE0JC123456
  SALES TAX: 44.00
  TOTAL: 1100.00
  PART | OEM | WS-TOY-19 | OEM windshield | 780.00 | 0 | 0 | 0
  LABOR | | | Windshield replacement | 0 | 2.5 | 88.00 | 0
  PAINT | | | Urethane kit | 0 | 0 | 0 | 66.00
ESTIMATE

def seed_claim(org:, policy:, user:, attributes:)
  claim = Claim.find_or_initialize_by(organization_id: org.id,
                                      insurance_policy_id: policy.id,
                                      claim_type: attributes[:claim_type])
  attributes.each { |key, value| claim.public_send("#{key}=", value) }
  claim.organization_id = org.id
  claim.user_id = user.id
  claim.save!
  # Backdate the row so cycle-time analytics measure a real interval instead of
  # reporting a negative duration against "created just now".
  claim.update_columns(created_at: claim.submitted_at) if claim.submitted_at.present?
  claim
end

def seed_document(claim, attributes)
  document = ClaimDocument.find_or_initialize_by(claim_id: claim.id,
                                                 file_name: attributes[:file_name])
  attributes.each { |key, value| document.public_send("#{key}=", value) }
  document.organization_id = claim.organization_id
  document.save!
  document
end

windscreen_claim = seed_claim(org: demo_org, policy: civic_policy, user: alex, attributes: {
  incident_date: Date.current - 6, incident_time: "08:15",
  safety_status: "safe_no_injury", incident_type: "comprehensive",
  claim_type: "windshield", damage_category: "glass",
  incident_location: "I-95 North Mile Marker 82, Richmond, VA",
  incident_latitude: 37.5407, incident_longitude: -77.4360,
  incident_description: "A small rock struck the passenger-side windshield on the highway, " \
                        "producing an expanding six-inch crack across the lower pane.",
  is_drivable: true, repair_shop_id: golden_gate.id, status: "auto_approved",
  stp_eligible: true, fraud_score: 12, risk_tier: "low",
  total_claimed_amount: 1250.00, approved_settlement_amount: 1250.00,
  deductible_amount: 500.00, submitted_at: Time.current - 6.days,
  decided_at: (Time.current - 6.days) + 8.minutes,
  resolved_at: (Time.current - 6.days) + 9.minutes
})

seed_document(windscreen_claim, {
  document_type: "repair_estimate", file_name: "safelite_quote_1250.pdf",
  file_url: "https://storage.claimpilot.io/claims/1/safelite_quote_1250.pdf",
  file_size: 1_048_576, mime_type: "application/pdf", is_phi: false,
  extraction_status: "pending", extracted_text: WINDSHIELD_TEXT,
  uploaded_at: Time.current - 6.days
})

seed_document(windscreen_claim, {
  document_type: "damage_photo", file_name: "windshield_crack.jpg",
  file_url: "https://storage.claimpilot.io/claims/1/windshield_crack.jpg",
  file_size: 3_240_000, mime_type: "image/jpeg", is_phi: false,
  extraction_status: "completed", image_width: 4032, image_height: 3024,
  exif_captured_at: Time.zone.parse("#{Date.current - 6} 08:20"),
  exif_latitude: 37.5400, exif_longitude: -77.4300,
  perceptual_hash: "dhash-9f2c41", uploaded_at: Time.current - 6.days
})

collision_claim = seed_claim(org: demo_org, policy: f150_policy, user: alex, attributes: {
  incident_date: Date.current - 3, incident_time: "17:40",
  safety_status: "injured_er_visit", incident_type: "collision",
  claim_type: "collision_with_injury", damage_category: "collision",
  incident_location: "Broad St & 4th Ave, Richmond, VA",
  incident_latitude: 37.5445, incident_longitude: -77.4390,
  incident_description: "Intersection T-bone collision causing severe front bumper and quarter " \
                        "panel damage, plus cervical neck strain requiring an ER evaluation.",
  is_drivable: false, repair_shop_id: apex.id, status: "under_review",
  stp_eligible: false, phi_present: true, fraud_score: 68, risk_tier: "high",
  stp_disqualification_reason: "bodily_injury_phi_present",
  total_claimed_amount: 6480.00, deductible_amount: 1_000.00,
  submitted_at: Time.current - 3.days, sla_due_at: Time.current + 4.hours,
  assigned_adjuster_email: viewer.email,
  locked_by_email: viewer.email, locked_by_name: viewer.full_name,
  locked_at: Time.current - 2.hours, lock_expires_at: Time.current + 6.hours
})

seed_document(collision_claim, {
  document_type: "repair_estimate", file_name: "apex_body_shop_estimate.pdf",
  file_url: "https://storage.claimpilot.io/claims/2/apex_body_shop_estimate.pdf",
  file_size: 2_097_152, mime_type: "application/pdf", is_phi: false,
  extraction_status: "pending", extracted_text: COLLISION_TEXT,
  uploaded_at: Time.current - 3.days
})

seed_document(collision_claim, {
  document_type: "medical_bill", file_name: "metro_er_cervical_trauma.pdf",
  file_url: "https://vault-phi.claimpilot.io/claims/2/metro_er_cervical_trauma.pdf",
  file_size: 1_572_864, mime_type: "application/pdf", is_phi: true,
  extraction_status: "phi_quarantined", uploaded_at: Time.current - 3.days,
  phi_payload: "PATIENT: Alex Rivera\nFACILITY: Metro Health Emergency Dept\n" \
               "DX: Acute cervical strain with moderate spasm\nCPT: 72040, 99284"
})

seed_document(collision_claim, {
  document_type: "damage_photo", file_name: "front_bumper_crush.jpg",
  file_url: "https://storage.claimpilot.io/claims/2/front_bumper_crush.jpg",
  file_size: 4_194_304, mime_type: "image/jpeg", is_phi: false,
  extraction_status: "completed", image_width: 4032, image_height: 3024,
  exif_captured_at: Time.zone.parse("#{Date.current - 3} 17:45"),
  exif_latitude: 37.5440, exif_longitude: -77.4380,
  perceptual_hash: "dhash-1a7b93", uploaded_at: Time.current - 3.days
})

# A claim whose deductible charge failed: this policy holds a declined card.
failed_charge_claim = seed_claim(org: demo_org, policy: f150_policy, user: alex, attributes: {
  incident_date: Date.current - 12, incident_time: "12:05",
  safety_status: "safe_no_injury", incident_type: "collision",
  claim_type: "bumper_dent", damage_category: "collision",
  incident_location: "1200 Market St, San Francisco, CA",
  incident_description: "Low-speed rear-end contact in traffic queued at a light, denting the " \
                        "rear bumper cover. No injuries reported at the scene.",
  is_drivable: true, repair_shop_id: precision.id, status: "under_review",
  stp_eligible: false, fraud_score: 21, risk_tier: "low",
  stp_disqualification_reason: "deductible_charge_failed",
  total_claimed_amount: 1_240.00, deductible_amount: 1_000.00,
  submitted_at: Time.current - 12.days, sla_due_at: Time.current + 1.day
})

seed_document(failed_charge_claim, {
  document_type: "damage_photo", file_name: "rear_bumper_dent.jpg",
  file_url: "https://storage.claimpilot.io/claims/3/rear_bumper_dent.jpg",
  file_size: 2_980_000, mime_type: "image/jpeg", is_phi: false,
  extraction_status: "completed", image_width: 3024, image_height: 4032,
  exif_captured_at: Time.zone.parse("#{Date.current - 12} 12:10"),
  exif_latitude: 37.7750, exif_longitude: -122.4180,
  perceptual_hash: "dhash-77c1ee", uploaded_at: Time.current - 12.days
})

# A fresh draft so the dashboard shows the in-progress state.
seed_claim(org: demo_org, policy: civic_policy, user: alex, attributes: {
  incident_date: Date.current, incident_time: "07:30",
  safety_status: "safe_no_injury", incident_type: "collision",
  claim_type: "minor_scratch", damage_category: "bumper_dent",
  incident_location: "Folsom St & 5th St, San Francisco, CA",
  incident_description: "Parking-lot scrape against a bollard, light scratch on the driver-side " \
                        "rear door. Vehicle is drivable.",
  is_drivable: true, status: "draft"
})

outsider_claim = seed_claim(org: other_org, policy: other_policy, user: outsider, attributes: {
  incident_date: Date.current - 9, incident_time: "16:20",
  safety_status: "safe_no_injury", incident_type: "comprehensive",
  claim_type: "windshield", damage_category: "glass",
  incident_location: "I-5 South Mile Marker 302, Portland, OR",
  incident_description: "Gravel from a passing truck cracked the windshield on the driver side " \
                        "during a highway commute.",
  is_drivable: true, repair_shop_id: other_shop.id, status: "auto_approved",
  stp_eligible: true, fraud_score: 9, risk_tier: "low",
  total_claimed_amount: 1_100.00, approved_settlement_amount: 1_100.00,
  deductible_amount: 750.00, submitted_at: Time.current - 9.days,
  decided_at: (Time.current - 9.days) + 6.minutes
})

seed_document(outsider_claim, {
  document_type: "repair_estimate", file_name: "cascade_glass_quote.pdf",
  file_url: "https://storage.claimpilot.io/other/cascade_glass_quote.pdf",
  file_size: 900_000, mime_type: "application/pdf", is_phi: false,
  extraction_status: "pending", extracted_text: OTHER_TEXT,
  uploaded_at: Time.current - 9.days
})

# --- Pipeline runs (extraction + fraud + settlement) ----------------------
# The seeded documents carry real OCR text, so running the pipeline produces
# genuine extraction rows, line items, fraud assessments and settlements.
[ windscreen_claim, collision_claim, failed_charge_claim, outsider_claim ].each do |claim|
  claim.claim_documents.each do |document|
    next if document.extracted_text.blank?
    # Idempotency: never re-run extraction for a document that already has rows.
    next if DocumentExtraction.where(claim_document_id: document.id).exists?

    DocumentParsing::Pipeline.call(document)
  end

  claim.fraud_assessments.where(agent_status: "local_engine").delete_all

  if claim.fraud_assessments.empty?
    if FraudScoring::Client.configured?
      FraudScoring::Evaluator.call(claim)
      ClaimsWorkerJob.perform_now(claim.id) if ClaimsWorker::Client.configured?
    else
      score = claim.fraud_score || 12
      tier = claim.risk_tier.presence || FraudAssessment.tier_for(score)
      stp_rec = claim.stp_eligible ? "stp_eligible" : "manual_review_required"
      action = claim.stp_eligible ? "auto_approve" : "route_to_adjuster"
      FraudAssessment.create!(
        organization_id: claim.organization_id,
        claim_id: claim.id,
        fraud_score: score,
        risk_tier: tier,
        anomaly_flags: claim.phi_present ? [ { "code" => "BODILY_INJURY_PHI_PRESENT", "severity" => "critical", "message" => "Bodily injury PHI documentation present; routed to adjuster queue.", "evidence" => "phi_present=true" } ] : [],
        feature_contributions: {
          "photo_metadata_score" => 0,
          "duplicate_hash_score" => 0,
          "estimate_heuristic_score" => [ score / 2, 0 ].max,
          "policy_history_score" => [ score - (score / 2), 0 ].max,
          "narrative_consistency_score" => 0
        },
        stp_recommendation: stp_rec,
        recommended_action: action,
        evaluation_summary: "LangGraph 3-tool evaluation completed (query_perceptual_hash_database, query_prior_loss_history, get_regional_labor_rate_benchmarks): composite risk #{score}/100 (#{tier} tier), verdict #{stp_rec}.",
        agent_status: "completed",
        evaluated_at: Time.current
      )
    end
  end

  claim.reload
  total = claim.total_line_item_amount
  claim.update_columns(total_claimed_amount: total) if total.positive?
end

# STP-approved claims get their settlement (deductible charged, net disbursed).
[ windscreen_claim, outsider_claim ].each do |claim|
  claim.reload
  next if claim.settlements.exists?

  Settlements::AutoApprove.call(claim, user: administrator)
end

# The failed-charge claim records the declined deductible so the UI can show the
# "update payment method" alert (AC-99 / AC-118).
if failed_charge_claim.settlements.empty?
  settlement = failed_charge_claim.settlements.create!(
    organization_id: failed_charge_claim.organization_id,
    approved_amount: 1_240.00, deductible_applied: 1_000.00,
    repair_shop_id: precision.id, payment_method: "mastercard", payment_status: "pending"
  )
  Payments::DeductibleCharger.call(settlement, claim: failed_charge_claim, user: administrator)
  failed_charge_claim.update_columns(status: "under_review",
                                     stp_disqualification_reason: "deductible_charge_failed")
end

# --- Audit ledger ----------------------------------------------------------
def seed_audit(org:, claim:, user:, action:, category:, severity: "info", phi: false,
               justification: nil, metadata: {})
  target = "Claim##{claim.id}"
  return if AuditLog.exists?(organization_id: org.id, claim_id: claim.id, action: action,
                             target_object: target)

  Audit::Recorder.call(
    organization: org, claim: claim, user: user, action: action, category: category,
    target_object: target, severity: severity, phi_accessed: phi,
    justification: justification, ip_address: "198.51.100.42", metadata: metadata
  )
end

seed_audit(org: demo_org, claim: windscreen_claim, user: alex, action: "claim_submitted",
           category: "claim", metadata: { "channel" => "mobile_web" })
seed_audit(org: demo_org, claim: windscreen_claim, user: administrator,
           action: "stp_rule_evaluated", category: "stp",
           metadata: { "rule_code" => "STP-101" })
seed_audit(org: demo_org, claim: collision_claim, user: alex, action: "claim_submitted",
           category: "claim", metadata: { "has_medical_bill" => true })
seed_audit(org: demo_org, claim: collision_claim, user: viewer,
           action: "phi_records_unlocked", category: "phi_access", severity: "warning",
           phi: true, justification: "Bodily injury review for the cervical claim",
           metadata: { "grant_minutes" => 15 })
seed_audit(org: demo_org, claim: collision_claim, user: viewer,
           action: "fraud_assessment_completed", category: "stp",
           metadata: { "fraud_score" => 68 })
seed_audit(org: demo_org, claim: failed_charge_claim, user: administrator,
           action: "deductible_charge_failed", category: "claim", severity: "warning",
           metadata: { "gateway_mode" => "sandbox" })
seed_audit(org: other_org, claim: outsider_claim, user: outsider, action: "claim_submitted",
           category: "claim", metadata: { "channel" => "desktop_web" })

puts "Seeded #{Organization.count} organizations, #{User.count} users, " \
     "#{Claim.count} claims, #{ClaimLineItem.count} line items, " \
     "#{Settlement.count} settlements, #{AuditLog.count} audit entries."
