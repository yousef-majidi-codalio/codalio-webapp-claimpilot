# frozen_string_literal: true

require "test_helper"

# AC-81/AC-83/AC-127: SLA-first ordering and the queue buckets.
class ClaimQueueTest < ActiveSupport::TestCase
  setup do
    @organization = build_organization
    @user = build_user
    @adjuster = build_user(name: "Brenda Vance")
    @policy = build_policy(organization: @organization, user: @user)
  end

  test "orders breaches and near breaches first" do
    later = build_claim(organization: @organization, policy: @policy, user: @user,
                        status: "under_review")
    later.update_columns(sla_due_at: Time.current + 6.hours, fraud_score: 10)
    urgent = build_claim(organization: @organization, policy: @policy, user: @user,
                         incident_date: Date.current - 2, status: "under_review")
    urgent.update_columns(sla_due_at: Time.current - 1.hour, fraud_score: 20)
    no_sla = build_claim(organization: @organization, policy: @policy, user: @user,
                         incident_date: Date.current - 3, status: "under_review")
    no_sla.update_columns(sla_due_at: nil, fraud_score: 5)

    ordered = ClaimQueue::Prioritizer.call(Claim.all).pluck(:id)

    assert_equal [ urgent.id, later.id, no_sla.id ], ordered
  end

  test "returns the unassigned, my docket and fraud flagged counts" do
    unassigned = build_claim(organization: @organization, policy: @policy, user: @user,
                             status: "under_review")
    unassigned.update_columns(fraud_score: 65)
    mine = build_claim(organization: @organization, policy: @policy, user: @user,
                       incident_date: Date.current - 2, status: "manual_review")
    mine.update_columns(locked_by_email: @adjuster.email, fraud_score: 10)
    build_claim(organization: @organization, policy: @policy, user: @user,
                incident_date: Date.current - 3, status: "auto_approved")

    counts = ClaimQueue::Prioritizer.new(Claim.all, user: @adjuster).counts

    assert_equal 1, counts["unassigned"]
    assert_equal 1, counts["my_docket"]
    assert_equal 1, counts["fraud_flagged"]
  end

  # AC-83: "When an adjuster claims a file from the shared queue but does not complete the review before the end of their shift, the system automatically clears the concurrency lock at the end of the work shift and returns the claim to the unassigned shared queue."
  # Verifies: ShiftEndLockReleaseJob clears active concurrency locks at shift end, returns the claim to the shared queue, and writes an AuditLog entry.
  test "the shift-end job releases held locks" do
    claim = build_claim(organization: @organization, policy: @policy, user: @user,
                        status: "under_review")
    claim.update_columns(locked_by_email: @adjuster.email, locked_by_name: "Brenda Vance",
                         locked_at: Time.current - 8.hours,
                         lock_expires_at: Time.current + 1.minute)

    released = ShiftEndLockReleaseJob.new.perform(force: true)

    assert_operator released, :>=, 1
    claim.reload

    assert_nil claim.locked_by_email
    assert_nil claim.lock_expires_at
    assert_match(/shared queue/, claim.handoff_notes)
    assert AuditLog.exists?(claim_id: claim.id, action: "claim_lock_released_shift_end")
  end
end
