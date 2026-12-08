# frozen_string_literal: true

module Api
  # The two declared AI capabilities and the deterministic engine that consumes
  # them, served on the tenant-scoped routes from config/routes.rb:
  #
  #   POST /api/:organization/claims/:claim_id/documents/:document_id/extract
  #   GET  /api/:organization/claims/:claim_id/documents/:document_id/extraction
  #   POST /api/:organization/claims/:claim_id/fraud-assessment
  #   GET  /api/:organization/claims/:claim_id/fraud-assessment
  #   POST /api/:organization/claims/:claim_id/stp-evaluate
  #
  # Document extraction runs in this app (it owns the capability service and the
  # `ai/document-extraction-parsing-engine` files). Fraud scoring belongs to the
  # `fraud-scoring-agent` service, which this controller reaches through
  # `FraudScoring::Client` with the shared service token.
  #
  # Every action resolves the tenant through TenantContext (membership check),
  # gates on the role that may perform it and the resource policy, and never
  # exposes a raw provider reply, a prompt or a secret.
  class ClaimIntelligenceController < ApplicationController
    include TenantContext

    MAX_EXTRACTIONS_PER_CLAIM = 20
    MAX_REEXTRACTS_PER_MINUTE = 5

    before_action :set_claim
    before_action :set_document, only: %i[extract_document show_extraction]

    # POST .../documents/:document_id/extract
    def extract_document
      return unless require_role!("policyholder", "adjuster", "claims_manager")
      return unless authorize_claim(:update?)

      return too_many_extractions if extraction_cap_reached?
      return rate_limited unless rate_limit_ok?

      result = DocumentParsing::Pipeline.call(@document)

      if result.status == "unreadable" && result.extraction.nil?
        return render json: {
          message: "This document has no machine-readable text to extract.",
          errors: { document: [ "OCR text is missing; upload a text-based PDF or request a manual transcription." ] }
        }, status: :unprocessable_entity
      end

      if result.failed?
        return render json: {
          message: "Document extraction is temporarily unavailable.",
          errors: { base: [ result.error ] }
        }, status: :service_unavailable
      end

      render json: extraction_response(result), status: :ok
    end

    # GET .../documents/:document_id/extraction
    def show_extraction
      return unless require_role!("policyholder", "adjuster", "claims_manager")
      return unless authorize_claim(:show?)

      extraction = @document.document_extractions.order(:id).last
      if extraction.nil?
        return render json: {
          claim_id: @claim.id, document_id: @document.id, extraction: nil,
          message: "No extraction has run for this document yet."
        }, status: :ok
      end

      render json: { claim_id: @claim.id, document_id: @document.id,
                     extraction: extraction_payload(extraction) }, status: :ok
    end

    # POST .../claims/:claim_id/fraud-assessment
    def create_fraud_assessment
      return unless require_role!("adjuster", "claims_manager")
      return unless authorize_claim(:update?)

      result = FraudScoring::Evaluator.call(@claim)

      if result.is_a?(FraudScoring::Evaluator::Failure)
        return render json: {
          error: "agent_failed",
          message: result.reason,
          fraud_agent_failed: true
        }, status: :service_unavailable
      end

      ClaimsWorkerJob.perform_now(@claim.id) if ClaimsWorker::Client.configured?

      render json: { claim_id: @claim.id, assessment: assessment_payload(result) }, status: :ok
    end

    # GET .../claims/:claim_id/fraud-assessment
    def show_fraud_assessment
      return unless require_role!("policyholder", "adjuster", "claims_manager")
      return unless authorize_claim(:show?)

      assessment = @claim.fraud_assessments.order(:id).last
      if (assessment.nil? || assessment.agent_status == "local_engine") && FraudScoring::Client.configured?
        evaluated = FraudScoring::Evaluator.call(@claim)
        assessment = evaluated if evaluated.is_a?(FraudAssessment)
      end

      if assessment.nil?
        return render json: { claim_id: @claim.id, assessment: nil,
                              fraud_agent_failed: @claim.fraud_agent_failed? }, status: :ok
      end

      render json: { claim_id: @claim.id, assessment: assessment_payload(assessment) }, status: :ok
    end

    # POST .../claims/:claim_id/stp-evaluate
    def evaluate_stp
      return unless require_role!("adjuster", "claims_manager")
      return unless authorize_claim(:update?)

      result = StpEngine::Evaluator.call(@claim)
      settlement = result.approved? ? Settlements::AutoApprove.call(@claim, user: current_user) : nil
      ClaimsWorkerJob.perform_now(@claim.id) if ClaimsWorker::Client.configured?

      render json: {
        claim_id: @claim.id,
        approved: result.approved?,
        reasons: result.reasons,
        rule_id: result.rule&.id,
        rule_code: result.rule&.rule_code,
        settlement: settlement && {
          id: settlement.settlement&.id,
          approved_amount: settlement.settlement&.approved_amount&.to_f,
          deductible_applied: settlement.settlement&.deductible_applied&.to_f,
          net_payout: settlement.settlement&.net_payout&.to_f,
          payment_status: settlement.settlement&.payment_status,
          disbursement_reference: settlement.disbursement_reference
        },
        claim_status: @claim.reload.status
      }, status: :ok
    end

    private

    def set_claim
      @claim = Rhino.query(Claim).find(params[:claim_id])
    rescue ActiveRecord::RecordNotFound
      render json: { message: "Not found" }, status: :not_found
    end

    def set_document
      @document = Rhino.query(ClaimDocument).find_by(id: params[:document_id], claim_id: @claim.id)
      return if @document.present?

      render json: { message: "Not found" }, status: :not_found
    end

    def authorize_claim(action)
      policy = ClaimPolicy.new(current_user, @claim)
      return true if policy.public_send(action)

      render json: { message: "This action is unauthorized." }, status: :forbidden
      false
    end

    # PRD guardrail 5: at most 20 parsing jobs per claim.
    def extraction_cap_reached?
      DocumentExtraction
        .joins(:claim_document)
        .where(claim_documents: { claim_id: @claim.id })
        .count >= MAX_EXTRACTIONS_PER_CLAIM
    end

    # PRD guardrail 5: at most 5 re-extract requests per minute per user.
    def rate_limit_ok?
      key = "ai:extract:#{current_user.id}:#{Time.current.utc.strftime('%Y%m%d%H%M')}"
      count = Rails.cache.increment(key, 1, expires_in: 2.minutes)
      # A cache store without counters (null store) must not block a request.
      return true if count.nil?

      count <= MAX_REEXTRACTS_PER_MINUTE
    end

    def too_many_extractions
      render json: {
        message: "This claim has reached the #{MAX_EXTRACTIONS_PER_CLAIM}-extraction limit."
      }, status: :too_many_requests
    end

    def rate_limited
      render json: {
        message: "Too many extraction requests. Try again in a minute."
      }, status: :too_many_requests
    end

    def extraction_response(result)
      {
        claim_id: @claim.id,
        document_id: @document.id,
        job: {
          kind: "document_extraction",
          queued: false,
          status: result.status,
          extraction_id: result.extraction&.id
        },
        extraction: result.extraction && extraction_payload(result.extraction)
      }
    end

    # The validated, guardrail-corrected extraction. Line items come from the
    # persisted rows, so what the workbench reads is exactly what the pipeline
    # stored. PHI-quarantined documents expose no items and no clinical content.
    def extraction_payload(extraction)
      details = extraction.extracted_data_json.is_a?(Hash) ? extraction.extracted_data_json : {}
      quarantined = extraction.extraction_status == "phi_quarantined"
      items = if quarantined
                []
      else
                ClaimLineItem.where(claim_document_id: extraction.claim_document_id).order(:line_number)
                             .map { |item| line_item_payload(item) }
      end

      {
        id: extraction.id,
        document_id: extraction.claim_document_id,
        extraction_status: extraction.extraction_status,
        confidence_score: extraction.confidence_score,
        extracted_vin: quarantined ? nil : extraction.extracted_vin,
        vin_match_status: details["vin_match_status"],
        extracted_estimate_total: extraction.extracted_estimate_total&.to_f,
        line_item_count: extraction.line_item_count,
        parsed_at: extraction.parsed_at,
        classification: details["classification"],
        contains_phi: details["contains_phi"] == true,
        financially_reconciled: details["mathematically_reconciled"],
        reconciliation_variance: details["reconciliation_variance"],
        adjudication_flags: details["adjudication_flags"] || [],
        line_items: items
      }
    end

    def line_item_payload(item)
      {
        id: item.id,
        line_number: item.line_number,
        category: item.category,
        description: item.description,
        part_number: item.part_number,
        part_type: item.part_type,
        part_cost: item.part_cost&.to_f,
        labor_hours: item.labor_hours&.to_f,
        labor_rate: item.labor_rate&.to_f,
        labor_cost: item.labor_cost&.to_f,
        paint_materials_cost: item.paint_materials_cost&.to_f,
        amount: item.amount&.to_f,
        confidence_score: item.confidence_score&.to_f,
        verified: item.verified
      }
    end

    def assessment_payload(assessment)
      {
        id: assessment.id,
        fraud_score: assessment.fraud_score,
        risk_tier: assessment.risk_tier,
        stp_recommendation: assessment.stp_recommendation,
        recommended_action: assessment.recommended_action,
        evaluation_summary: assessment.evaluation_summary,
        explainability_flags: assessment.anomaly_flags || [],
        feature_contributions: assessment.feature_contributions || {},
        agent_status: assessment.agent_status,
        evaluated_at: assessment.evaluated_at || assessment.created_at
      }
    end
  end
end
