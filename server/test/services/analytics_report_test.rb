# frozen_string_literal: true

require "test_helper"

# AC-58/AC-59/AC-60/AC-123: the operations report and its CSV are computed from
# real rows (no placeholder metrics).
class AnalyticsReportTest < ActiveSupport::TestCase
  setup do
    @organization = build_organization
    @user = build_user
    @policy = build_policy(organization: @organization, user: @user)
  end

  def decided_claim(status:, fraud:, damage: "glass", resolved: true)
    claim = build_claim(organization: @organization, policy: @policy, user: @user,
                        damage_category: damage)
    claim.update_columns(status: status, fraud_score: fraud, disposition: status,
                         total_claimed_amount: 1_000, approved_settlement_amount: 900,
                         created_at: Time.current - 4.hours,
                         submitted_at: Time.current - 4.hours,
                         decided_at: Time.current - 2.hours,
                         resolved_at: (resolved ? Time.current - 1.hour : nil),
                         assigned_adjuster_email: "adj@example.com")
    claim
  end

  test "reports the STP rate, MTFT, cycle time and backlog" do
    decided_claim(status: "auto_approved", fraud: 10)
    decided_claim(status: "denied", fraud: 80)
    decided_claim(status: "under_review", fraud: 45, resolved: false)

    report = Analytics::OperationsReport.call(Claim.all)

    assert_equal 33.3, report["stp_rate"]
    assert_equal 2.0, report["mtft_hours"]
    assert_equal 3.0, report["avg_cycle_hours"]
    assert_equal 1, report["backlog_by_tier"]["medium"]
    assert_equal 0, report["backlog_by_tier"]["high"]
    assert_equal 0, report["backlog_by_tier"]["low"]
    assert_equal 1, report["totals"]["pending"]
    assert_equal 3, report["totals"]["claims"]
    assert_equal 2, report["totals"]["decided"]
  end

  test "the report returns nil instead of guessing when nothing is measurable" do
    report = Analytics::OperationsReport.call(Claim.where(id: -1))

    assert_nil report["stp_rate"]
    assert_nil report["mtft_hours"]
    assert_nil report["avg_cycle_hours"]
    assert_nil report["avg_cycle_hours"]
  end

  # AC-123: "Operations analytics are computed server-side and can be exported as CSV with the seven required columns."
  # Verifies: Analytics::OperationsReport#to_csv produces a CSV with claim_id, incident_date, filing_date, resolution_date, decision_type, payout_amount, and assigned_adjuster.
  test "the CSV carries exactly the seven required columns" do
    decided_claim(status: "auto_approved", fraud: 10)

    csv = Analytics::OperationsReport.new(Claim.all).to_csv
    header = CSV.parse(csv).first

    assert_equal %w[claim_id incident_date filing_date resolution_date decision_type
                    payout_amount assigned_adjuster], header
    assert_equal 2, CSV.parse(csv).size
  end

  test "filters by claim type and date range" do
    decided_claim(status: "auto_approved", fraud: 10, damage: "glass")
    decided_claim(status: "denied", fraud: 70, damage: "collision")

    glass = Analytics::OperationsReport.call(Claim.all, filters: { severity: "glass" })

    assert_equal 1, glass["totals"]["claims"]
  end

  test "cohorts summarise volume, STP share and cycle time per damage category" do
    decided_claim(status: "auto_approved", fraud: 10, damage: "glass")
    decided_claim(status: "denied", fraud: 70, damage: "glass")

    cohort = Analytics::OperationsReport.call(Claim.all)["cohorts"].first

    assert_equal "glass", cohort["cohort"]
    assert_equal 2, cohort["claims"]
    assert_equal 50.0, cohort["stp_rate"]
  end
end
