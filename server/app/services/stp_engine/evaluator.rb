# frozen_string_literal: true

module StpEngine
  # Deterministic straight-through-processing decision (Extra E8).
  #
  # Every hard boundary from the PRD is evaluated in order; the FIRST breached
  # rule wins and its code becomes the claim's `stp_disqualification_reason`, so
  # the queue can explain exactly why a file was escalated.
  class Evaluator
    DEFAULT_MAX_CLAIM_AMOUNT = 2_000
    DEFAULT_MAX_FRAUD_SCORE = 29
    MIN_EXTRACTION_CONFIDENCE = 0.85

    Result = Struct.new(:approved, :reasons, :rule, keyword_init: true) do
      def approved?
        approved
      end

      def reason
        reasons.first
      end
    end

    def self.call(claim)
      new(claim).call
    end

    def initialize(claim)
      @claim = claim
    end

    def call
      rule = matching_rule
      reasons = breaches(rule)

      Result.new(approved: reasons.empty?, reasons: reasons, rule: rule)
    end

    private

    def matching_rule
      active_rules.find { |candidate| candidate.matches?(@claim) } || active_rules.first
    end

    def active_rules
      @active_rules ||= StpPolicyRule.where(is_active: true).order(:max_claim_amount).to_a
    end

    def cap(rule)
      rule&.max_claim_amount&.to_d || DEFAULT_MAX_CLAIM_AMOUNT.to_d
    end

    def fraud_threshold(rule)
      rule&.max_fraud_score || DEFAULT_MAX_FRAUD_SCORE
    end

    # Ordered hard boundaries. Return the codes of every breached rule so the
    # workbench can show all of them, but the first one drives the status pill.
    def breaches(rule)
      reasons = []

      reasons << "claim_amount_exceeds_cap" if @claim.total_claimed_amount.to_d > cap(rule)
      reasons << "fraud_agent_failed" if @claim.fraud_agent_failed
      reasons << "fraud_score_exceeds_threshold" if @claim.fraud_score.present? &&
                                                    @claim.fraud_score > fraud_threshold(rule)
      reasons << "policy_not_active" unless policy_covers_incident?
      reasons << "bodily_injury_phi_present" if phi_present?
      reasons << "vin_mismatch" unless vin_matches?
      reasons << "extraction_unreadable" if unreadable_extraction?
      reasons << "low_extraction_confidence" if low_confidence_extraction?
      reasons << "estimate_math_mismatch" unless estimates_reconcile?
      reasons.concat(photo_anomaly_reasons)

      reasons.uniq
    end

    def policy_covers_incident?
      policy = @claim.insurance_policy
      return false if policy.nil?

      policy.covers?(@claim.incident_date)
    end

    def phi_present?
      @claim.phi_present || @claim.claim_documents.where(is_phi: true).exists?
    end

    def vin_matches?
      policy = @claim.insurance_policy
      return false if policy.nil?
      return false if policy.vehicle_vin.blank? || @claim.vehicle_vin.blank?

      return false if estimate_extractions.any? { |extraction| extraction.extraction_status == "vin_mismatch" }

      @claim.vehicle_vin.strip.casecmp(policy.vehicle_vin.strip).zero?
    end

    def unreadable_extraction?
      return true if estimate_documents.exists?(extraction_status: %w[unreadable failed])

      estimate_extractions.any? { |extraction| extraction.extraction_status == "unreadable" }
    end

    def low_confidence_extraction?
      return true if estimate_documents.exists?(extraction_status: "low_confidence")

      estimate_extractions.any? do |extraction|
        extraction.confidence_score.present? &&
          extraction.confidence_score.to_f < MIN_EXTRACTION_CONFIDENCE
      end
    end

    def estimates_reconcile?
      estimate_extractions.none? do |extraction|
        details = extraction.extracted_data_json
        details.is_a?(Hash) && details["mathematically_reconciled"] == false
      end
    end

    def photo_anomaly_reasons
      assessment = @claim.fraud_assessments.order(:id).last
      return [] if assessment.nil?

      flags = Array(assessment.anomaly_flags)
      reasons = []
      reasons << "duplicate_photo_match" if flags.any? { |f| f["code"] == "DUPLICATE_PHOTO_MATCH" }
      reasons << "exif_anomaly" if flags.any? { |f| f["code"].to_s.start_with?("EXIF_") }
      reasons
    end

    def estimate_extractions
      @estimate_extractions ||= DocumentExtraction
                                .joins(:claim_document)
                                .where(claim_documents: { claim_id: @claim.id,
                                                          document_type: "repair_estimate" })
                                .to_a
    end

    def estimate_documents
      @claim.claim_documents.where(document_type: "repair_estimate")
    end
  end
end
