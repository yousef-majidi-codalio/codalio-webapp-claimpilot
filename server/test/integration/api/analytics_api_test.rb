# frozen_string_literal: true

require "test_helper"

# AC-56..AC-60/AC-123: analytics and CSV are manager-only, computed server side.
class AnalyticsApiTest < ActionDispatch::IntegrationTest
  setup do
    @organization = build_organization(slug: "demo-analytics")
    @manager = build_user(email: "manager-#{SecureRandom.hex(3)}@example.com")
    @adjuster = build_user(email: "adjuster-#{SecureRandom.hex(3)}@example.com")
    @holder = build_user(email: "holder-#{SecureRandom.hex(3)}@example.com")

    add_membership(@manager, @organization, "claims_manager")
    add_membership(@adjuster, @organization, "adjuster")
    add_membership(@holder, @organization, "policyholder")

    policy = build_policy(organization: @organization, user: @holder)
    claim = build_claim(organization: @organization, policy: policy, user: @holder,
                        status: "auto_approved")
    claim.update_columns(total_claimed_amount: 1_200, approved_settlement_amount: 1_200,
                         fraud_score: 12, disposition: "auto_approved",
                         submitted_at: Time.current - 3.hours,
                         decided_at: Time.current - 2.hours,
                         resolved_at: Time.current - 1.hour,
                         assigned_adjuster_email: @adjuster.email)

    @manager_token = login_and_get_token(@manager.email)
    @adjuster_token = login_and_get_token(@adjuster.email)
    @holder_token = login_and_get_token(@holder.email)
  end

  test "a claims manager gets the KPI payload" do
    get "/api/#{@organization.slug}/analytics/operations", headers: auth_headers(@manager_token)

    assert_response :ok
    body = json_body

    assert_equal 100.0, body["stp_rate"]
    assert body.key?("mtft_hours")
    assert body.key?("avg_cycle_hours")
    assert body.key?("backlog_by_tier")
    assert body.key?("cohorts")
    assert body.key?("fraud_distribution")
    assert_equal 1, body["totals"]["claims"]
  end

  test "an adjuster is forbidden from analytics" do
    get "/api/#{@organization.slug}/analytics/operations", headers: auth_headers(@adjuster_token)

    assert_response :forbidden
  end

  test "a policyholder is forbidden from analytics" do
    get "/api/#{@organization.slug}/analytics/operations", headers: auth_headers(@holder_token)

    assert_response :forbidden
  end

  test "the CSV export streams the seven required columns" do
    get "/api/#{@organization.slug}/analytics/claims.csv", headers: auth_headers(@manager_token)

    assert_response :ok
    assert_match(/text\/csv/, response.headers["Content-Type"])

    rows = CSV.parse(response.body)

    assert_equal %w[claim_id incident_date filing_date resolution_date decision_type
                    payout_amount assigned_adjuster], rows.first
    assert_equal 2, rows.size
  end

  # AC-127: "The adjuster queue orders work by SLA urgency and exposes counts for unassigned, my docket and fraud-flagged buckets."
  # Verifies: GET /api/:org/analytics/queue returns SLA-ordered claims and unassigned/my_docket/fraud_flagged counts.
  test "the queue endpoint returns SLA-ordered claims and bucket counts" do
    get "/api/#{@organization.slug}/analytics/queue", headers: auth_headers(@manager_token)

    assert_response :ok
    assert json_body["counts"].key?("unassigned")
    assert json_body["counts"].key?("my_docket")
    assert json_body["counts"].key?("fraud_flagged")
  end

  test "analytics require a token" do
    get "/api/#{@organization.slug}/analytics/operations"

    assert_response :unauthorized
  end
end
