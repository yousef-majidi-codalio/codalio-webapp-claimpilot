# frozen_string_literal: true

require "test_helper"

# AC-1/AC-2/AC-5/AC-110/AC-113: tenant-scoped CRUD through the real API stack.
class ClaimsApiTest < ActionDispatch::IntegrationTest
  setup do
    @organization = build_organization(slug: "demo-org")
    @other_organization = build_organization(slug: "other-org")

    @policyholder = build_user(email: "holder-#{SecureRandom.hex(3)}@example.com",
                               name: "Alex Rivera")
    @adjuster = build_user(email: "adjuster-#{SecureRandom.hex(3)}@example.com",
                           name: "Brenda Vance")
    @manager = build_user(email: "manager-#{SecureRandom.hex(3)}@example.com",
                          name: "Marcus Chen")

    add_membership(@policyholder, @organization, "policyholder")
    add_membership(@adjuster, @organization, "adjuster")
    add_membership(@manager, @organization, "claims_manager")

    @policy = build_policy(organization: @organization, user: @policyholder,
                           policy_number: "POL-API-1")
    @claim = build_claim(organization: @organization, policy: @policy, user: @policyholder)

    @token = login_and_get_token(@policyholder.email)
  end

  def claim_payload
    {
      insurance_policy_id: @policy.id,
      incident_date: Date.current.to_s,
      incident_time: "08:15",
      incident_type: "comprehensive",
      claim_type: "windshield",
      damage_category: "glass",
      incident_location: "I-95 North, Richmond, VA",
      incident_description: "A rock struck the windshield producing an expanding crack.",
      safety_status: "safe_no_injury",
      is_drivable: true
    }
  end

  test "unauthenticated requests are rejected" do
    get "/api/#{@organization.slug}/claims"

    assert_response :unauthorized
  end

  test "an unknown organization returns 404" do
    get "/api/does-not-exist/claims", headers: auth_headers(@token)

    assert_response :not_found
  end

  test "a non-member cannot read another organization's claims" do
    outsider = build_user(email: "outsider-#{SecureRandom.hex(3)}@example.com")
    add_membership(outsider, @other_organization, "policyholder")
    outsider_token = login_and_get_token(outsider.email)

    get "/api/#{@organization.slug}/claims", headers: auth_headers(outsider_token)

    assert_response :not_found
  end

  # AC-110: "Policyholder records are scoped to the signed-in claimant: a policyholder can only list, read or update their own policies, claims, documents, line items, settlements and fraud assessments."
  # Verifies: GET /api/:org/claims returns only the signed-in policyholder's own claims.
  test "a policyholder lists only their own claims" do
    other_holder = build_user(email: "other-#{SecureRandom.hex(3)}@example.com")
    add_membership(other_holder, @organization, "policyholder")
    other_policy = build_policy(organization: @organization, user: other_holder)
    theirs = build_claim(organization: @organization, policy: other_policy, user: other_holder)

    get "/api/#{@organization.slug}/claims", headers: auth_headers(@token)

    assert_response :ok
    ids = json_body["data"].map { |row| row["id"] }

    assert_includes ids, @claim.id
    assert_not_includes ids, theirs.id
  end

  test "a policyholder cannot read another policyholder's claim by id" do
    other_holder = build_user(email: "peek-#{SecureRandom.hex(3)}@example.com")
    add_membership(other_holder, @organization, "policyholder")
    other_policy = build_policy(organization: @organization, user: other_holder)
    theirs = build_claim(organization: @organization, policy: other_policy, user: other_holder)

    get "/api/#{@organization.slug}/claims/#{theirs.id}", headers: auth_headers(@token)

    assert_response :not_found
  end

  # AC-5: "Submitting valid incident details generates a unique claim tracking ID and saves the claim draft in the claimant dashboard at /dashboard."
  # Verifies: POST /api/:org/claims generates CP-##### claim_number, snapshots claimant/vehicle fields, and persists the draft claim.
  test "creating a claim returns the generated claim number and server-owned fields" do
    post_json "/api/#{@organization.slug}/claims", claim_payload, @token

    assert_response :created
    body = json_body

    assert_match(/\ACP-\d{5}\z/, body["claim_number"])
    assert_equal "Alex Rivera", body["claimant_name"]
    assert_equal @policyholder.id, body["user_id"]
    assert_equal @policy.vehicle_vin, body["vehicle_vin"]
    assert_equal @organization.id, Claim.find(body["id"]).organization_id
  end

  test "a client-supplied owner is rejected rather than trusted" do
    post_json "/api/#{@organization.slug}/claims",
              claim_payload.merge(user_id: @manager.id), @token

    assert_response :forbidden
    assert_nil Claim.where(user_id: @manager.id).first
  end

  # AC-112: "A claim cannot be saved with an incident date outside the selected policy's effective and expiration dates, or on a cancelled policy."
  # Verifies: POST /api/:org/claims with an out-of-window incident_date returns 422 Unprocessable Entity.
  test "an incident date outside the policy period is a 422" do
    post_json "/api/#{@organization.slug}/claims",
              claim_payload.merge(incident_date: (@policy.effective_date - 30).to_s), @token

    assert_response :unprocessable_entity
    assert json_body["errors"].key?("incident_date")
  end

  test "an empty payload is a 422, never a 500" do
    post_json "/api/#{@organization.slug}/claims", {}, @token

    assert_response :unprocessable_entity
    assert json_body["errors"].present?
  end

  test "an adjuster cannot create a claim" do
    adjuster_token = login_and_get_token(@adjuster.email)

    post_json "/api/#{@organization.slug}/claims", claim_payload, adjuster_token

    assert_response :forbidden
  end

  test "an adjuster can update a claim in the organization" do
    adjuster_token = login_and_get_token(@adjuster.email)

    put "/api/#{@organization.slug}/claims/#{@claim.id}",
        params: { status: "under_review", adjuster_notes: "Reviewing the estimate." }.to_json,
        headers: auth_headers(adjuster_token)

    assert_response :ok
    assert_equal "under_review", @claim.reload.status
  end

  test "a policyholder cannot change the organization of a claim" do
    put "/api/#{@organization.slug}/claims/#{@claim.id}",
        params: { organization_id: @other_organization.id }.to_json,
        headers: auth_headers(@token)

    assert_response :forbidden
  end

  # AC-129: "The claims API emits the flat keys the imported screens read (claim_number, claimant_name, vehicle_description, vehicle_vin, fraud_score, risk_tier, locked_by_name, repair_shop name, status)."
  # Verifies: GET /api/:org/claims/:id emits the flat contract keys and nested repair_shop.name.
  test "the show payload carries the nested repair shop and fraud keys" do
    shop = build_repair_shop(organization: @organization, name: "Apex Collision")
    @claim.update_columns(repair_shop_id: shop.id, fraud_score: 12, risk_tier: "low")

    get "/api/#{@organization.slug}/claims/#{@claim.id}", headers: auth_headers(@token)

    assert_response :ok
    body = json_body

    assert_equal "Apex Collision", body["repair_shop"]["name"]
    assert_equal 12, body["fraud_score"]
    assert_equal "low", body["risk_tier"]
    assert_equal "Draft", body["status_label"]
  end

  test "a viewer (adjuster) can list repair shops but cannot create one" do
    build_repair_shop(organization: @organization, name: "Precision Auto Body")
    adjuster_token = login_and_get_token(@adjuster.email)

    get "/api/#{@organization.slug}/repair_shops", headers: auth_headers(adjuster_token)

    assert_response :ok
    assert_operator json_body["data"].size, :>=, 1

    post_json "/api/#{@organization.slug}/repair_shops", { name: "Rogue Shop" }, adjuster_token

    assert_response :forbidden
  end

  test "a claims manager can create and destroy a repair shop" do
    manager_token = login_and_get_token(@manager.email)

    post_json "/api/#{@organization.slug}/repair_shops",
              { name: "Manager Shop", partner_code: "RS-777" }, manager_token

    assert_response :created
    shop_id = json_body["id"]

    delete "/api/#{@organization.slug}/repair_shops/#{shop_id}", headers: auth_headers(manager_token)

    assert_response :no_content

    get "/api/#{@organization.slug}/repair_shops/#{shop_id}", headers: auth_headers(manager_token)

    assert_response :not_found
  end

  test "a repair shop without its required name is a 422" do
    manager_token = login_and_get_token(@manager.email)

    post_json "/api/#{@organization.slug}/repair_shops", { partner_code: "RS-000" }, manager_token

    assert_response :unprocessable_entity
    assert json_body["errors"].key?("name")
  end
end
