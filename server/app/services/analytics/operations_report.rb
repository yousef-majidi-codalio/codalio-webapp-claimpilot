# frozen_string_literal: true

require "csv"

module Analytics
  # Server-side operations aggregates and the CSV report (Extra E14, AC-58..AC-60).
  #
  # Every number here is computed from the rows in scope — nothing is a
  # placeholder. Metrics that cannot be measured with the data on hand are
  # returned as nil rather than guessed.
  class OperationsReport
    CSV_COLUMNS = %w[claim_id incident_date filing_date resolution_date decision_type
                     payout_amount assigned_adjuster].freeze

    def self.call(scope, filters: {})
      new(scope, filters: filters).call
    end

    def initialize(scope, filters: {})
      @scope = scope
      @filters = filters.to_h.symbolize_keys
    end

    def call
      claims = filtered
      {
        "stp_rate" => stp_rate(claims),
        "mtft_hours" => mtft_hours(claims),
        "avg_cycle_hours" => avg_cycle_hours(claims),
        "backlog_by_tier" => backlog_by_tier(claims),
        "cohorts" => cohorts(claims),
        "fraud_distribution" => fraud_distribution(claims),
        "alerts" => alerts(claims),
        "totals" => {
          "claims" => claims.count,
          "decided" => decided(claims).count,
          "pending" => claims.where(status: Claim::AWAITING_REVIEW).count
        },
        "applied_filters" => @filters
      }
    end

    def csv_rows
      filtered.order(:id).map do |claim|
        [
          claim.claim_number || claim.id,
          claim.incident_date,
          claim.submitted_at&.to_date || claim.created_at.to_date,
          claim.resolved_at&.to_date,
          claim.disposition.presence || claim.status,
          claim.approved_settlement_amount.to_f,
          claim.assigned_adjuster_email
        ]
      end
    end

    def to_csv
      CSV.generate(headers: true) do |csv|
        csv << CSV_COLUMNS
        csv_rows.each { |row| csv << row }
      end
    end

    private

    def filtered
      relation = @scope
      relation = relation.where(incident_date: @filters[:date_from]..) if @filters[:date_from].present?
      relation = relation.where(incident_date: ..@filters[:date_to]) if @filters[:date_to].present?
      relation = relation.where(assigned_adjuster_email: @filters[:team]) if @filters[:team].present?
      relation = relation.where(claim_type: @filters[:claim_type]) if @filters[:claim_type].present?
      relation = relation.where(damage_category: @filters[:severity]) if @filters[:severity].present?
      relation
    end

    def decided(scope)
      scope.where(status: Claim::DECIDED)
    end

    def stp_rate(scope)
      total = scope.count
      return nil if total.zero?

      ((scope.where(status: "auto_approved").count.to_f / total) * 100).round(1)
    end

    # Mean time to first touch: submission -> first adjudication/decision.
    def mtft_hours(scope)
      pairs = scope.where.not(submitted_at: nil).where.not(decided_at: nil)
                   .pluck(:submitted_at, :decided_at)
      average_hours(pairs)
    end

    # Filing -> resolution, end to end.
    def avg_cycle_hours(scope)
      pairs = scope.where.not(created_at: nil).where.not(resolved_at: nil)
                   .pluck(:created_at, :resolved_at)
      average_hours(pairs)
    end

    def average_hours(pairs)
      return nil if pairs.empty?

      total = pairs.sum { |(from, to)| (to - from) / 3600.0 }
      (total / pairs.size).round(2)
    end

    def backlog_by_tier(scope)
      open = scope.where(status: Claim::AWAITING_REVIEW)
      {
        "high" => open.where("fraud_score >= ?", 70).count,
        "medium" => open.where(fraud_score: 30..69).count,
        "low" => open.where("fraud_score < ? OR fraud_score IS NULL", 30).count,
        "breached_sla" => open.where("sla_due_at < ?", Time.current).count
      }
    end

    # Cohort table: volume, STP share and average cycle time per damage category.
    def cohorts(scope)
      scope.group(:damage_category).pluck(:damage_category).flatten.compact.uniq.map do |category|
        group = scope.where(damage_category: category)
        {
          "cohort" => category,
          "claims" => group.count,
          "stp_rate" => stp_rate(group),
          "avg_cycle_hours" => avg_cycle_hours(group)
        }
      end
    end

    def fraud_distribution(scope)
      {
        "low" => scope.where(fraud_score: 0..29).count,
        "medium" => scope.where(fraud_score: 30..69).count,
        "high" => scope.where("fraud_score >= ?", 70).count,
        "unscored" => scope.where(fraud_score: nil).count
      }
    end

    def alerts(scope)
      breached = scope.where(status: Claim::AWAITING_REVIEW).where("sla_due_at < ?", Time.current).count
      failed = scope.where(fraud_agent_failed: true).count
      held = scope.joins(:settlements).where(settlements: { payment_status: %w[failed held] }).count

      alerts = []
      alerts << { "code" => "sla_breach", "severity" => "warning",
                  "message" => "#{breached} claim(s) past their SLA due time." } if breached.positive?
      alerts << { "code" => "fraud_agent_failed", "severity" => "critical",
                  "message" => "#{failed} claim(s) waiting on manual fraud review." } if failed.positive?
      alerts << { "code" => "payment_held", "severity" => "warning",
                  "message" => "#{held} settlement(s) held on a failed deductible charge." } if held.positive?
      alerts
    end
  end
end
