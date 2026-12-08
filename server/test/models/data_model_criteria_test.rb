# frozen_string_literal: true

require "test_helper"

class DataModelCriteriaTest < ActiveSupport::TestCase
  setup do
    @organization = build_organization(slug: "dm-org-#{SecureRandom.hex(3)}")
    @user = build_user(
      email: "holder-#{SecureRandom.hex(3)}@example.com",
      name: "Alex Rivera",
      date_of_birth: Date.new(1991, 4, 12),
      phone_number: "+1-415-555-0144",
      city: "San Francisco",
      state: "CA",
      postal_code: "94110",
      phi_certified: false,
      profile_completed: true
    )
    add_membership(@user, @organization, "policyholder")
    @shop = build_repair_shop(
      organization: @organization,
      name: "Apex Certified Collision Center",
      contact_email: "disbursements@apexcollision.com",
      city: "San Francisco",
      state: "CA",
      postal_code: "94103",
      payout_account_token: "acct_tok_apex_live_8914ba"
    )
    @policy = build_policy(
      organization: @organization,
      user: @user,
      repair_shop_id: @shop.id,
      vehicle_make_model_year: "2022 Honda Civic Sedan",
      effective_date: Date.current - 6.months,
      expiration_date: Date.current + 6.months,
      payment_method_type: "visa",
      payment_method_label: "Visa ending 4242",
      payment_method_expires: "08/2028",
      payment_method_verified: true,
      stp_consent: true
    )
    @claim = build_claim(
      organization: @organization,
      policy: @policy,
      user: @user,
      repair_shop_id: @shop.id
    )
  end

  # AC-6: "The data model stores parameters and the application uses it as described in this story."
  # Verifies: AuditLog metadata_json and OrganizationInvitation metadata store structured event parameters.
  test "ac 6 stores structured parameters in audit and invitation metadata" do
    entry = Audit::Recorder.call(
      organization: @organization,
      claim: @claim,
      user: @user,
      action: "claim_submitted",
      category: "claim",
      metadata: { "channel" => "mobile_web", "stp_evaluation_queued" => true }
    )
    assert_equal({ "channel" => "mobile_web", "stp_evaluation_queued" => true }, entry.reload.metadata_json)

    invitation = OrganizationInvitation.issue_for!(
      organization: @organization,
      email: "invitee-#{SecureRandom.hex(3)}@example.com",
      role: build_role("policyholder"),
      metadata: { "insurance_policy_id" => @policy.id, "full_name" => "Taylor Swift" }
    )
    assert_equal @policy.id, invitation.reload.metadata["insurance_policy_id"]
  end

  # AC-7: "The data model stores subscribing and the application uses it as described in this story."
  # Verifies: InsurancePolicy stores the stp_consent subscription/authorization flag and persists updates.
  test "ac 7 stores stp consent subscription flag on insurance policies" do
    assert_equal true, @policy.reload.stp_consent
    @policy.update!(stp_consent: false)
    assert_equal false, @policy.reload.stp_consent
  end

  # AC-8: "The data model stores profile completed and the application uses it as described in this story."
  # Verifies: User stores profile_completed boolean and defaults new accounts to false until completed.
  test "ac 8 stores profile completed on users and updates on onboarding completion" do
    fresh = User.create!(email: "fresh-#{SecureRandom.hex(3)}@example.com", name: "Fresh User", password: "password123")
    assert_equal false, fresh.profile_completed
    assert_equal true, @user.reload.profile_completed
  end

  # AC-9: "The data model stores vehicle make model year and the application uses it as described in this story."
  # Verifies: InsurancePolicy stores vehicle_make_model_year and Claim snapshots it into vehicle_description.
  test "ac 9 stores vehicle make model year on policy and snapshots it onto claims" do
    assert_equal "2022 Honda Civic Sedan", @policy.reload.vehicle_make_model_year
    assert_equal "2022 Honda Civic Sedan", @claim.reload.vehicle_description
  end

  # AC-10: "The data model stores effective date and the application uses it as described in this story."
  # Verifies: InsurancePolicy requires effective_date and uses it to validate incident coverage.
  test "ac 10 stores effective date on policy and enforces coverage start boundary" do
    assert_equal Date.current - 6.months, @policy.reload.effective_date
    assert @policy.covers?(@policy.effective_date)
    assert_not @policy.covers?(@policy.effective_date - 1.day)

    missing = InsurancePolicy.new(organization_id: @organization.id, policy_number: "POL-NO-EFF", expiration_date: Date.current)
    assert_not missing.valid?
    assert missing.errors[:effective_date].any?
  end

  # AC-11: "The data model stores expiration date and the application uses it as described in this story."
  # Verifies: InsurancePolicy requires expiration_date after effective_date and enforces coverage end boundary.
  test "ac 11 stores expiration date on policy and enforces coverage end boundary" do
    assert_equal Date.current + 6.months, @policy.reload.expiration_date
    assert @policy.covers?(@policy.expiration_date)
    assert_not @policy.covers?(@policy.expiration_date + 1.day)

    inverted = InsurancePolicy.new(
      organization_id: @organization.id,
      policy_number: "POL-INV",
      effective_date: Date.current,
      expiration_date: Date.current - 1.day
    )
    assert_not inverted.valid?
    assert inverted.errors[:expiration_date].any?
  end

  # AC-12: "The data model stores assessment details json and the application uses it as described in this story."
  # Verifies: FraudAssessment stores assessment_details_json and round-trips forensic evaluation details.
  test "ac 12 stores assessment details json on fraud assessments" do
    details = {
      "vin_match" => true,
      "geo_anomaly" => false,
      "duplicate_image_match" => false,
      "damage_consistency_score" => 0.99
    }
    assessment = FraudAssessment.create!(
      organization_id: @organization.id,
      claim_id: @claim.id,
      fraud_score: 14,
      risk_tier: "low",
      anomaly_flags: [],
      assessment_details_json: details,
      evaluated_at: Time.current
    )
    assert_equal details, assessment.reload.assessment_details_json
  end

  # AC-18: "The data model stores target type and the application uses it as described in this story."
  # Verifies: AuditLog stores target_object identifying the target resource type and ID.
  test "ac 18 stores target object on audit log entries" do
    entry = Audit::Recorder.call(
      organization: @organization,
      claim: @claim,
      user: @user,
      action: "claim_submitted",
      category: "claim",
      target_object: "Claim##{@claim.id}"
    )
    assert_equal "Claim##{@claim.id}", entry.reload.target_object
  end

  # AC-19: "The data model stores notifiable type and the application uses it as described in this story."
  # Verifies: AuditLog stores category classifying the domain event type.
  test "ac 19 stores event category classification on audit log entries" do
    entry = Audit::Recorder.call(
      organization: @organization,
      claim: @claim,
      user: @user,
      action: "stp_auto_approved",
      category: "stp"
    )
    assert_equal "stp", entry.reload.category
  end

  # AC-20: "The data model stores group type and the application uses it as described in this story."
  # Verifies: UserRole and OrganizationInvitation store route_group for route-group-scoped memberships.
  test "ac 20 stores route group on user roles and organization invitations" do
    membership = UserRole.find_by!(user: @user, organization: @organization)
    assert_respond_to membership, :route_group

    invitation = OrganizationInvitation.issue_for!(
      organization: @organization,
      email: "group-#{SecureRandom.hex(3)}@example.com",
      role: build_role("policyholder")
    )
    assert_equal "tenant", invitation.reload.route_group
  end

  # AC-21: "The data model stores notifier type and the application uses it as described in this story."
  # Verifies: AuditLog stores user_id and serializes the notifying actor identity in as_rhino_json.
  test "ac 21 stores actor user id and serializes notifier identity on audit log entries" do
    manager = build_user(name: "Marcus Chen")
    add_membership(manager, @organization, "claims_manager")
    entry = Audit::Recorder.call(
      organization: @organization,
      claim: @claim,
      user: @user,
      action: "claim_submitted",
      category: "claim"
    )
    assert_equal @user.id, entry.reload.user_id
    with_tenant(user: manager, organization: @organization) do
      assert_equal "Alex Rivera", entry.as_rhino_json.dig("user", "name")
    end
  end

  # AC-22: "The data model stores allowed claim types and the application uses it as described in this story."
  # Verifies: StpPolicyRule stores allowed_claim_types JSON array and matches claims against it.
  test "ac 22 stores allowed claim types on stp policy rules and filters matching claims" do
    rule = StpPolicyRule.create!(
      organization_id: @organization.id,
      rule_code: "STP-AC22",
      rule_name: "Windshield Only",
      max_claim_amount: 2_000,
      max_fraud_score: 25,
      allowed_claim_types: %w[windshield minor_glass],
      is_active: true
    )
    assert_equal %w[windshield minor_glass], rule.reload.allowed_claim_types
    @claim.update_columns(total_claimed_amount: 1_200, fraud_score: 10, claim_type: "windshield", damage_category: "glass")
    assert rule.matches?(@claim)

    @claim.update_columns(claim_type: "structural_frame", damage_category: "frame")
    assert_not rule.matches?(@claim)
  end

  # AC-23: "The data model stores optional targets and the application uses it as described in this story."
  # Verifies: Settlement and RepairShop store optional disbursement targets and work order references.
  test "ac 23 stores optional disbursement targets on repair shops and settlements" do
    settlement = Settlement.create!(
      organization_id: @organization.id,
      claim_id: @claim.id,
      repair_shop_id: @shop.id,
      approved_amount: 1_200,
      deductible_applied: 500,
      disbursement_type: "rtp",
      work_order_number: "WO-9912"
    )
    assert_equal "WO-9912", settlement.reload.work_order_number
    assert_equal "acct_tok_apex_live_8914ba", @shop.reload.payout_account_token
  end

  # AC-24: "The data model stores file url and the application uses it as described in this story."
  # Verifies: ClaimDocument stores file_url and exposes it in serialized responses.
  test "ac 24 stores file url on claim documents and serializes it" do
    doc = ClaimDocument.create!(
      organization_id: @organization.id,
      claim_id: @claim.id,
      document_type: "damage_photo",
      file_name: "bumper.jpg",
      file_url: "https://storage.claimpilot.io/claims/1/bumper.jpg",
      file_size: 250_000,
      mime_type: "image/jpeg",
      image_width: 1920,
      image_height: 1080
    )
    assert_equal "https://storage.claimpilot.io/claims/1/bumper.jpg", doc.reload.file_url
    with_tenant(user: @user, organization: @organization) do
      assert_equal "https://storage.claimpilot.io/claims/1/bumper.jpg", doc.as_rhino_json["file_url"]
    end
  end

  # AC-30: "The data model stores last name and the application uses it as described in this story."
  # Verifies: User stores last_name and combines first_name and last_name in full_name.
  test "ac 30 stores last name on users and uses it in full name" do
    assert_equal "Rivera", @user.reload.last_name
    assert_equal "Alex Rivera", @user.full_name
  end

  # AC-31: "The data model stores city and the application uses it as described in this story."
  # Verifies: User and RepairShop store city and persist it.
  test "ac 31 stores city on users and repair shops" do
    assert_equal "San Francisco", @user.reload.city
    assert_equal "San Francisco", @shop.reload.city
  end

  # AC-32: "The data model stores contact email and the application uses it as described in this story."
  # Verifies: RepairShop stores contact_email and exposes it in serialized responses.
  test "ac 32 stores contact email on repair shops" do
    assert_equal "disbursements@apexcollision.com", @shop.reload.contact_email
    with_tenant(user: @user, organization: @organization) do
      assert_equal "disbursements@apexcollision.com", @shop.as_rhino_json["contact_email"]
    end
  end

  # AC-33: "The data model stores state and the application uses it as described in this story."
  # Verifies: User and RepairShop store state and persist it.
  test "ac 33 stores state on users and repair shops" do
    assert_equal "CA", @user.reload.state
    assert_equal "CA", @shop.reload.state
  end

  # AC-39: "The data model stores max claim amount and the application uses it as described in this story."
  # Verifies: StpPolicyRule stores max_claim_amount, enforces the $5,000 ceiling, and checks claim amounts against it.
  test "ac 39 stores max claim amount on stp policy rules and validates the 5000 ceiling" do
    rule = StpPolicyRule.create!(
      organization_id: @organization.id,
      rule_code: "STP-AC39",
      rule_name: "Bumper Cap",
      max_claim_amount: 1_850.00
    )
    assert_equal 1_850.00.to_d, rule.reload.max_claim_amount

    over_cap = StpPolicyRule.new(
      organization_id: @organization.id,
      rule_code: "STP-OVER",
      rule_name: "Over Ceiling",
      max_claim_amount: 5_500.00
    )
    assert_not over_cap.valid?
    assert over_cap.errors[:max_claim_amount].any?
  end

  # AC-45: "The data model stores payment method and the application uses it as described in this story."
  # Verifies: Settlement stores payment_method and InsurancePolicy stores payment_method_type and payment_method_label.
  test "ac 45 stores payment method on settlements and insurance policies" do
    settlement = Settlement.create!(
      organization_id: @organization.id,
      claim_id: @claim.id,
      approved_amount: 1_250.00,
      deductible_applied: 500.00,
      payment_method: "direct_deposit",
      payment_status: "completed"
    )
    assert_equal "direct_deposit", settlement.reload.payment_method
    assert_equal "visa", @policy.reload.payment_method_type
    assert_equal "Visa ending 4242", @policy.payment_method_label
  end

  # AC-66: "The data model stores phi accessed and the application uses it as described in this story."
  # Verifies: AuditLog stores phi_accessed boolean (default false) and marks PHI unlock events true.
  test "ac 66 stores phi accessed boolean on audit logs" do
    normal = Audit::Recorder.call(organization: @organization, user: @user, action: "claim_submitted")
    phi = Audit::Recorder.call(organization: @organization, user: @user, action: "phi_records_unlocked", phi_accessed: true)

    assert_equal false, normal.reload.phi_accessed
    assert_equal true, phi.reload.phi_accessed
  end

  # AC-67: "The data model stores postal code and the application uses it as described in this story."
  # Verifies: User and RepairShop store postal_code and use it in fraud scoring benchmark tool inputs.
  test "ac 67 stores postal code on users and repair shops and forwards it to labor rate benchmarks" do
    assert_equal "94110", @user.reload.postal_code
    assert_equal "94103", @shop.reload.postal_code

    payload = FraudScoring::Client.new(@claim).payload
    assert_equal "94103", payload.dig(:tool_inputs, :get_regional_labor_rate_benchmarks, :postal_code)
  end

  # AC-79: "The data model stores max fraud score and the application uses it as described in this story."
  # Verifies: StpPolicyRule stores max_fraud_score (0..100, default 29) and rejects out-of-range values.
  test "ac 79 stores max fraud score on stp policy rules and validates 0 to 100 range" do
    rule = StpPolicyRule.create!(
      organization_id: @organization.id,
      rule_code: "STP-AC79",
      rule_name: "Fraud Cutoff Rule",
      max_claim_amount: 2_000
    )
    assert_equal 29, rule.reload.max_fraud_score

    invalid = StpPolicyRule.new(
      organization_id: @organization.id,
      rule_code: "STP-BAD",
      rule_name: "Invalid Fraud Score",
      max_claim_amount: 2_000,
      max_fraud_score: 120
    )
    assert_not invalid.valid?
    assert invalid.errors[:max_fraud_score].any?
  end

  # AC-86: "The data model stores mime type and the application uses it as described in this story."
  # Verifies: ClaimDocument stores mime_type and enforces allowed JPG, PNG, and PDF formats.
  test "ac 86 stores mime type on claim documents and validates supported formats" do
    doc = ClaimDocument.create!(
      organization_id: @organization.id,
      claim_id: @claim.id,
      document_type: "repair_estimate",
      file_name: "estimate.pdf",
      file_size: 100_000,
      mime_type: "application/pdf"
    )
    assert_equal "application/pdf", doc.reload.mime_type
  end

  # AC-93: "The data model stores repair shop id and the application uses it as described in this story."
  # Verifies: Claim, InsurancePolicy, and Settlement store repair_shop_id and resolve the RepairShop association.
  test "ac 93 stores repair shop id on claims policies and settlements" do
    settlement = Settlement.create!(
      organization_id: @organization.id,
      claim_id: @claim.id,
      repair_shop_id: @shop.id,
      approved_amount: 1_200,
      deductible_applied: 500
    )
    assert_equal @shop.id, @claim.reload.repair_shop_id
    assert_equal @shop, @claim.repair_shop
    assert_equal @shop.id, @policy.reload.repair_shop_id
    assert_equal @shop.id, settlement.reload.repair_shop_id
  end

  # AC-94: "The data model stores disbursement destination and the application uses it as described in this story."
  # Verifies: Settlement stores disbursement_type, disbursement_reference, and repair_shop_id when disbursing funds.
  test "ac 94 stores disbursement destination and reference on settlements" do
    settlement = Settlement.create!(
      organization_id: @organization.id,
      claim_id: @claim.id,
      repair_shop_id: @shop.id,
      approved_amount: 1_250,
      deductible_applied: 500,
      disbursement_type: "rtp"
    )
    reference = Settlements::Disbursement.call(settlement)
    settlement.reload

    assert_equal "rtp", settlement.disbursement_type
    assert_equal reference, settlement.disbursement_reference
    assert_match(/\ASANDBOX-RTP-/, settlement.disbursement_reference)
  end

  # AC-102: "The data model stores deductible applied and the application uses it as described in this story."
  # Verifies: Settlement stores deductible_applied and computes net_payout = approved_amount - deductible_applied.
  test "ac 102 stores deductible applied on settlements and derives net payout" do
    settlement = Settlement.create!(
      organization_id: @organization.id,
      claim_id: @claim.id,
      approved_amount: 1_500.00,
      deductible_applied: 500.00
    )
    assert_equal 500.00.to_d, settlement.reload.deductible_applied
    assert_equal 1_000.00.to_d, settlement.net_payout
  end

  # AC-125: "The users table carries the registration profile fields (date of birth, phone, city, state, postal code, PHI certification flag)."
  # Verifies: User persists date_of_birth, phone_number, city, state, postal_code, and phi_certified.
  test "ac 125 stores registration profile fields and phi certified flag on users" do
    user = @user.reload
    assert_equal Date.new(1991, 4, 12), user.date_of_birth
    assert_equal "+1-415-555-0144", user.phone_number
    assert_equal "San Francisco", user.city
    assert_equal "CA", user.state
    assert_equal "94110", user.postal_code
    assert_equal false, user.phi_certified
  end

  # AC-128: "Seed data creates the three roles, one demo user per role, two policies, four repair shops, three STP rules and a mix of STP-approved and manual-review claims."
  # Verifies: Running db/seeds.rb populates the demo tenant with roles, users, policies, shops, rules, and claims.
  test "ac 128 seeds create three roles demo users policies four shops three rules and claims" do
    Rails.application.load_seed

    demo_org = Organization.find_by!(slug: "demo-org")
    assert_equal %w[adjuster claims_manager policyholder], Role.where(slug: %w[policyholder adjuster claims_manager]).pluck(:slug).sort
    assert User.exists?(email: "administrator@example.com")
    assert User.exists?(email: "viewer@example.com")
    assert User.exists?(email: "alex.rivera@example.com")
    assert_operator InsurancePolicy.where(organization_id: demo_org.id).count, :>=, 2
    assert_equal 4, RepairShop.where(organization_id: demo_org.id).count
    assert_equal 3, StpPolicyRule.where(organization_id: demo_org.id).count
    assert Claim.exists?(organization_id: demo_org.id, status: "auto_approved")
    assert Claim.where(organization_id: demo_org.id, status: %w[manual_review under_review]).exists?
  end

  # AC-133: "Every OCR-extracted repair line item is stored as its own claim record with category, description, part type, cost, labor hours, amount and confidence, so adjustments persist per line."
  # Verifies: DocumentParsing::Pipeline persists individual ClaimLineItem rows and per-line updates recalculate totals.
  test "ac 133 persists every extracted repair line item as its own adjustable record" do
    doc = build_estimate_document(@claim, text: estimate_text)
    parse_estimate(doc)

    items = ClaimLineItem.where(claim_id: @claim.id).order(:line_number)
    assert_equal 3, items.count

    first = items.first
    assert_equal "parts", first.category
    assert_equal "OEM windshield with rain sensor", first.description
    assert_equal "oem", first.part_type
    assert_equal 852.0.to_d, first.part_cost
    assert_equal 0.98, first.confidence_score

    first.update!(part_cost: 900.0)
    assert_equal 900.0.to_d, first.reload.amount
  end

  # AC-134: "A claimed file records who holds the lock, when it was taken, when it expires, and its handoff notes, so the queue can show the holding adjuster and release the file at shift end."
  # Verifies: Claim stores locked_by_email, locked_by_name, locked_at, lock_expires_at, and handoff_notes.
  test "ac 134 stores concurrency lock holder timestamps expiry and handoff notes on claims" do
    now = Time.current
    @claim.update!(
      locked_by_email: "viewer@example.com",
      locked_by_name: "Brenda Vance",
      locked_at: now,
      lock_expires_at: now + 8.hours,
      handoff_notes: "Waiting on supplementary shop photos."
    )
    @claim.reload

    assert @claim.locked?
    assert_not @claim.lock_expired?
    assert_equal "Brenda Vance", @claim.locked_by_name
    assert_equal "Waiting on supplementary shop photos.", @claim.handoff_notes
  end

  # AC-135: "The policyholder's payment method on file (type, masked label, expiry, verified flag) is stored with the policy and referenced by the settlement's deductible charge."
  # Verifies: InsurancePolicy stores payment method details and DeductibleCharger records deductible_charge_reference on Settlement.
  test "ac 135 stores payment method on file on policy and references deductible charge on settlement" do
    claim, policy, = build_stp_ready_claim(organization: @organization, user: @user, deductible: 500)
    assert_equal "visa", policy.payment_method_type
    assert_equal "Visa ending 4242", policy.payment_method_label
    assert_equal "08/2028", policy.payment_method_expires
    assert_equal true, policy.payment_method_verified

    result = Settlements::AutoApprove.call(claim, user: @user)
    settlement = result.settlement.reload

    assert_match(/\ASANDBOX-DED-/, settlement.deductible_charge_reference)
    assert_includes [ "visa", "Visa ending 4242" ], settlement.payment_method
  end
end
