# frozen_string_literal: true

module Claims
  # Post-submission pipeline (Extra E6/E7/E8):
  # extract pending documents -> score fraud -> evaluate STP -> settle or route.
  #
  # Runs synchronously inside the submit action so the caller gets a decided
  # claim back (the PRD's 8 second STP budget) instead of polling.
  class Pipeline
    Result = Struct.new(:claim, :stp, :settlement_result, :fraud, keyword_init: true)

    def self.call(claim, user: nil)
      new(claim, user: user).call
    end

    def initialize(claim, user: nil)
      @claim = claim
      @user = user
    end

    def call
      @claim.update_columns(status: "processing", submitted_at: Time.current)

      extract_documents
      fraud = FraudScoring::Evaluator.call(@claim)
      @claim.reload

      stp = StpEngine::Evaluator.call(@claim)
      settlement_result = decide(stp)

      @claim.reload
      Result.new(claim: @claim, stp: stp, settlement_result: settlement_result, fraud: fraud)
    end

    private

    def extract_documents
      @claim.claim_documents.where(extraction_status: %w[pending queued failed]).find_each do |document|
        DocumentParsing::Pipeline.call(document)
      end
    end

    def decide(stp)
      if stp.approved?
        Settlements::AutoApprove.call(@claim, user: @user)
      else
        route_to_review(stp)
        nil
      end
    end

    def route_to_review(stp)
      @claim.update_columns(
        status: "under_review",
        stp_eligible: false,
        stp_disqualification_reason: stp.reason,
        sla_due_at: Time.current + sla_hours(stp.reason)
      )

      Audit::Recorder.call(
        organization: @claim.organization,
        claim: @claim,
        user: @user,
        action: "stp_escalated",
        category: "stp",
        target_object: "Claim##{@claim.id}",
        severity: "info",
        metadata: { "reasons" => stp.reasons, "rule_id" => stp.rule&.id }
      )

      enqueue_worker_review
    end

    # Off the 8-second budget: when the claims-worker service is configured, the
    # escalated claim is queued there too so the adjuster also has the worker's
    # independent parse and fraud verdict. A no-op without the service.
    def enqueue_worker_review
      return unless ClaimsWorker::Client.configured?

      ClaimsWorkerJob.perform_later(@claim.id)
    end

    # Fraud and amount breaches get the shortest SLA; everything else waits.
    def sla_hours(reason)
      return 2.hours if %w[fraud_score_exceeds_threshold duplicate_photo_match
                           fraud_agent_failed].include?(reason)
      return 8.hours if reason == "claim_amount_exceeds_cap"

      24.hours
    end
  end
end
