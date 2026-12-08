# frozen_string_literal: true

require "test_helper"

# AC-26 / AC-27 / AC-28 / AC-111 / AC-136
#
# Self-service onboarding is invitation based. Rhino owns registration: the app
# never creates a user, a session or a password on its own. The public
# policy-verification endpoints only prove the caller owns an active policy and
# hand back the invitation token that POST /api/auth/register consumes.
class PolicyOnboardingApiTest < ActionDispatch::IntegrationTest
  setup do
    @organization = build_organization(slug: "demo-onboarding-#{SecureRandom.hex(3)}")
    @policy = build_policy(organization: @organization, user: nil,
                           policy_number: "POL-ONB-#{SecureRandom.random_number(9000) + 1000}")
    @email = "jamie-#{SecureRandom.hex(3)}@example.com"
    grant_permissions(@organization, build_role("policyholder"))
  end

  def applicant(email = @email, policy_number = @policy.policy_number)
    {
      full_name: "Jamie Rivers",
      policy_number: policy_number,
      date_of_birth: "1990-05-04",
      email: email,
      phone_number: "+1-415-555-0111",
      city: "San Francisco",
      state: "CA",
      postal_code: "94110"
    }
  end

  def request_code(email: @email, policy_number: @policy.policy_number)
    post "/api/policy_verifications",
         params: applicant(email, policy_number).to_json,
         headers: { "Content-Type" => "application/json" }
  end

  # Only the digest is stored, so tests re-issue a challenge to know the code.
  def issue_code
    OtpChallenge.issue!(email: @email, organization: @organization,
                        insurance_policy: @policy).plain_code
  end

  def verify(code)
    post "/api/policy_verifications/verify",
         params: { email: @email, code: code }.to_json,
         headers: { "Content-Type" => "application/json" }
  end

  def register_with(invitation_token, password: "longenough")
    post "/api/auth/register",
         params: {
           token: invitation_token,
           name: "Jamie Rivers",
           email: @email,
           password: password,
           password_confirmation: password
         }.to_json,
         headers: { "Content-Type" => "application/json" }
  end

  # --- policy verification -------------------------------------------------

  # AC-27: "Attempting registration with an invalid or non-existent policy number displays an error: 'Policy number not found in active records.'"
  # Verifies: POST /api/policy_verifications with an unknown policy_number returns 422 with the exact error string.
  test "an unknown policy number returns the exact PRD error" do
    request_code(policy_number: "POL-NOPE-0000")

    assert_response :unprocessable_entity
    assert_equal [ "Policy number not found in active records." ],
                 json_body["errors"]["policy_number"]
    assert_nil User.find_by(email: @email)
  end

  test "a cancelled policy is not an active record" do
    @policy.update_columns(status: "cancelled")

    request_code

    assert_response :unprocessable_entity
    assert_equal [ "Policy number not found in active records." ],
                 json_body["errors"]["policy_number"]
  end

  # AC-111: "Registration verifies an active policy number and completes a 6-digit one-time passcode before the account is usable."
  # Verifies: POST /api/policy_verifications requires OTP verification and creates no user account or membership prior to verification.
  test "requesting a code creates no account and no membership" do
    request_code

    assert_response :created
    body = json_body

    assert_equal true, body["otp_required"]
    assert_equal @organization.slug, body["organization_slug"]
    assert_equal "logged", body["otp_delivery"]
    assert_nil User.find_by(email: @email), "an unverified applicant has no account"

    invitation = OrganizationInvitation.find_by(email: @email)

    assert_not_nil invitation
    assert_equal "pending", invitation.status
    assert_equal @policy.id, invitation.metadata["insurance_policy_id"]
  end

  test "an address that already has an account cannot start onboarding" do
    existing = build_user(email: @email)

    request_code

    assert_response :unprocessable_entity
    assert_match(/already has an account/, json_body["errors"]["email"].first)
    assert_equal 0, existing.user_roles.count
  end

  test "the submitted address must match the address on the policy" do
    @policy.update_columns(user_id: build_user(email: "owner-#{SecureRandom.hex(3)}@example.com").id)

    request_code

    assert_response :unprocessable_entity
    assert_match(/does not match the address on the policy/, json_body["errors"]["email"].first)
  end

  # --- one-time passcode ---------------------------------------------------

  # AC-28: "System dispatches a 6-digit one-time passcode (OTP) to the registered email/SMS; entering the valid OTP completes verification and redirects the user to /dashboard."
  # Verifies: Wrong OTP is rejected with 422 while valid 6-digit OTP completes verification and issues the invitation token.
  test "a wrong code is rejected and a correct one issues the invitation token" do
    verify("000000")

    assert_response :unprocessable_entity
    assert json_body["errors"].key?("code")

    verify(issue_code)

    assert_response :ok
    assert_equal true, json_body["verified"]
    assert_equal @policy.policy_number, json_body["policy_number"]
    assert_equal @organization.slug, json_body["organization_slug"]
    assert json_body["invitation_token"].present?
    assert_nil User.find_by(email: @email), "verification still creates no account"
    assert AuditLog.exists?(action: "policy_ownership_verified")
  end

  test "verification without a pending challenge is a 422" do
    verify("123456")

    assert_response :unprocessable_entity
    assert_match(/No pending verification/, json_body["errors"]["code"].first)
  end

  test "an expired challenge cannot be verified" do
    OtpChallenge.issue!(email: @email, organization: @organization, insurance_policy: @policy)
    OtpChallenge.latest_for(@email).update_columns(expires_at: Time.current - 1.minute)

    verify("123456")

    assert_response :unprocessable_entity
    assert_match(/expired/, json_body["errors"]["code"].first)
  end

  # --- Rhino's invitation registration ------------------------------------

  test "Rhino's register endpoint creates the account and the policyholder membership" do
    request_code
    assert_response :created
    verify(issue_code)
    token = json_body["invitation_token"]

    register_with(token)

    assert_response :created
    assert json_body["token"].present?

    user = User.find_by(email: @email)

    assert_not_nil user
    assert_not_nil user.otp_verified_at
    assert_equal true, user.profile_completed
    # AC-30 / AC-31 / AC-33: the profile fields travel on the invitation.
    assert_equal "Rivers", user.last_name
    assert_equal "San Francisco", user.city
    assert_equal "CA", user.state
    assert_equal "policyholder", user.role_slug_for_validation(@organization)
    assert_equal user.id, @policy.reload.user_id, "the verified policy is claimed by the new account"
    assert AuditLog.exists?(action: "policyholder_registered", user_id: user.id)
    assert_equal "accepted", OrganizationInvitation.find_by(email: @email).status
  end

  test "the account is usable: the issued token reads the tenant it just joined" do
    verify(issue_code)
    register_with(json_body["invitation_token"])
    api_token = json_body["token"]

    get "/api/#{@organization.slug}/insurance_policies", headers: auth_headers(api_token)

    assert_response :ok
    assert_includes response.body, @policy.policy_number
  end

  test "a short password is rejected by Rhino's register endpoint" do
    verify(issue_code)

    register_with(json_body["invitation_token"], password: "short")

    assert_response :unprocessable_entity
    assert json_body["errors"].key?("password")
    assert_nil User.find_by(email: @email)
  end

  test "an invitation only registers the address it was issued to" do
    verify(issue_code)
    token = json_body["invitation_token"]
    other_email = @email
    @email = "someone-else-#{SecureRandom.hex(3)}@example.com"

    register_with(token)

    assert_response :unprocessable_entity
    assert_match(/Email does not match the invitation/, json_body["message"].to_s)
    assert_nil User.find_by(email: other_email)
  end

  test "the app exposes no hand-written registration or session route" do
    %w[/api/register /api/otp/request /api/otp/verify].each do |path|
      post path, params: {}.to_json, headers: { "Content-Type" => "application/json" }
      assert_response :not_found, "#{path} must not exist"
    end

    # Rhino's own endpoints stay available.
    assert_includes Rails.application.routes.routes.map { |r| r.path.spec.to_s },
                    "/api/auth/register(.:format)"
  end
end
