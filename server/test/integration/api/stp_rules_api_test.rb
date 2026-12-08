# frozen_string_literal: true

require "test_helper"

# AC-53/AC-55/AC-124: STP rule commits require re-authentication, respect the
# $5,000 ceiling, flag dual control and write the audit entry.
class StpRulesApiTest < ActionDispatch::IntegrationTest
  setup do
    @organization = build_organization(slug: "demo-rules")
    @manager = build_user(email: "manager-#{SecureRandom.hex(3)}@example.com",
                          name: "Marcus Chen")
    @adjuster = build_user(email: "adjuster-#{SecureRandom.hex(3)}@example.com")
    add_membership(@manager, @organization, "claims_manager")
    add_membership(@adjuster, @organization, "adjuster")

    @rule = StpPolicyRule.create!(
      organization_id: @organization.id, rule_code: "STP-101",
      rule_name: "Glass rule", max_claim_amount: 2_000, max_fraud_score: 25,
      allowed_claim_types: %w[windshield], is_active: true
    )

    @manager_token = login_and_get_token(@manager.email)
    @adjuster_token = login_and_get_token(@adjuster.email)
  end

  def commit_path
    "/api/#{@organization.slug}/stp_policy_rules/#{@rule.id}/verify_and_commit"
  end

  test "rejects a wrong password with 422 and leaves the rule unchanged" do
    post_json commit_path, { password: "nope", max_claim_amount: 3_000 }, @manager_token

    assert_response :unprocessable_entity
    assert json_body["errors"].key?("password")
    assert_equal 2_000.to_d, @rule.reload.max_claim_amount
  end

  # AC-53: "Form allows setting maximum STP payout caps globally and per damage category (e.g., Glass/Windshield, Minor Bumper, Paint Scratch), enforcing a system maximum cap of $5,000."
  # Verifies: POST verify_and_commit rejects a max_claim_amount above $5,000 with 422.
  test "rejects a cap above the 5000 dollar system ceiling" do
    post_json commit_path, { password: "password", max_claim_amount: 6_000 }, @manager_token

    assert_response :unprocessable_entity
    assert json_body["errors"].key?("max_claim_amount")
    assert_equal 2_000.to_d, @rule.reload.max_claim_amount
  end

  # AC-124: "STP rule changes enforce the $5,000 system ceiling, demand re-authentication, flag dual-control above $2,500, and write an audit entry."
  # Verifies: POST verify_and_commit with valid password updates the rule and records an stp_rule_updated AuditLog entry.
  test "commits a verified change and writes an audit entry" do
    post_json commit_path,
              { password: "password", max_claim_amount: 1_800, max_fraud_score: 20 },
              @manager_token

    assert_response :ok

    rule = @rule.reload

    assert_equal 1_800.to_d, rule.max_claim_amount
    assert_equal 20, rule.max_fraud_score
    assert_equal @manager.email, rule.last_revised_by

    audit = AuditLog.where(action: "stp_rule_updated").order(:id).last

    assert_not_nil audit
    assert_equal true, audit.metadata_json["reauthenticated"]
    assert_equal "STP-101", audit.metadata_json["rule_code"]
  end

  test "flags dual control above 2500 dollars" do
    post_json commit_path, { password: "password", max_claim_amount: 2_750 }, @manager_token

    assert_response :ok
    assert_equal true, json_body["dual_control_required"]
    assert_equal 5_000, json_body["system_ceiling"]
  end

  # AC-52: "Unauthenticated users or users with policyholder/adjuster roles are redirected to /login or denied access with a 403 Forbidden status when accessing /admin/stp-rules."
  # Verifies: An adjuster attempting to commit an STP rule receives 403 Forbidden.
  test "an adjuster cannot commit a rule" do
    post_json commit_path, { password: "password", max_claim_amount: 1_500 }, @adjuster_token

    assert_response :forbidden
  end

  test "unauthenticated callers get 401" do
    post commit_path, params: { password: "password" }.to_json,
                      headers: { "Content-Type" => "application/json" }

    assert_response :unauthorized
  end
end
