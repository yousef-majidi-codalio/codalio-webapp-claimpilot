# frozen_string_literal: true

module ClaimQueue
  # SLA / urgency ordering and bucket counts for the adjuster queue
  # (Extra E18, AC-81, AC-127).
  class Prioritizer
    BUCKETS = %w[unassigned my_docket fraud_flagged].freeze

    def self.call(relation, user: nil)
      new(relation, user: user).call
    end

    def initialize(relation, user: nil)
      @relation = relation
      @user = user
    end

    # Ordered by: breached/nearest SLA first, then fraud score, then value.
    def call
      @relation
        .where(status: Claim::AWAITING_REVIEW)
        .order(Arel.sql("sla_due_at IS NULL, sla_due_at ASC, fraud_score DESC NULLS LAST, " \
                        "total_claimed_amount DESC"))
    end

    def counts
      {
        "unassigned" => @relation.where(status: Claim::AWAITING_REVIEW,
                                        locked_by_email: nil).count,
        "my_docket" => my_docket_count,
        "fraud_flagged" => @relation.where(status: Claim::AWAITING_REVIEW)
                                    .where("fraud_score >= ?", 30).count
      }
    end

    private

    def my_docket_count
      return 0 if @user.nil?

      @relation.where(locked_by_email: @user.email).count
    end
  end
end
