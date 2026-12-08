# frozen_string_literal: true

module DocumentParsing
  # Runs the extraction pipeline for one uploaded document (Extra E6):
  # capability call -> persist DocumentExtraction -> build ClaimLineItem rows
  # -> flag the document and the claim.
  #
  # The parsing itself belongs to the AI capability (`Ai::DocumentExtraction`).
  # This class owns the persistence, the PHI boundary and the failure handling:
  #
  #   * a document flagged `is_phi` is quarantined before any provider call, so
  #     protected health information is never transmitted to the model;
  #   * a document with no OCR text is reported unreadable without a provider call;
  #   * a provider failure, timeout or schema violation stores nothing at all —
  #     no extraction row, no line items, no invented text — and marks the
  #     document `failed` so the workbench can ask for a manual transcription.
  class Pipeline
    Result = Struct.new(:document, :extraction, :status, :error, keyword_init: true) do
      def failed?
        status == "failed"
      end

      def ok?
        !failed? && extraction.present?
      end
    end

    def self.call(document, client: Ai::ChatClient.new)
      new(document, client: client).call
    end

    def initialize(document, client: Ai::ChatClient.new)
      @document = document
      @claim = document.claim
      @client = client
    end

    def call
      return quarantine if @document.is_phi

      extraction = persist(Ai::DocumentExtraction.call(@document, client: @client))
      Result.new(document: @document, extraction: extraction, status: extraction.extraction_status)
    rescue Ai::Error::InvalidInput => e
      # Nothing to parse: rejected before the provider is called.
      mark_document("unreadable")
      audit("document_extraction_skipped", "info", "status" => "unreadable", "reason" => e.message)
      Result.new(document: @document, extraction: nil, status: "unreadable", error: e.message)
    rescue Ai::Error => e
      # Provider failure or invalid output: store nothing, keep the claim moving.
      mark_document("failed")
      audit("document_extraction_failed", "warning",
            "status" => "failed", "reason" => e.class.name, "message" => e.message)
      Result.new(document: @document, extraction: nil, status: "failed", error: e.message)
    end

    private

    def quarantine
      @claim&.update_columns(phi_present: true)
      mark_document("phi_quarantined")

      extraction = DocumentExtraction.create!(
        organization_id: @document.organization_id,
        claim_document_id: @document.id,
        extraction_status: "phi_quarantined",
        extracted_vin: nil,
        confidence_score: nil,
        line_item_count: 0,
        parsed_at: Time.current,
        extracted_data_json: {
          "classification" => "medical_bill",
          "contains_phi" => true,
          "quarantine_reason" => "is_phi document - payload stays encrypted in the PHI vault"
        }
      )

      audit("document_quarantined", "warning", "extraction_id" => extraction.id,
                                               "status" => "phi_quarantined")
      Result.new(document: @document, extraction: extraction, status: "phi_quarantined")
    end

    def persist(result)
      @claim&.update_columns(phi_present: true) if result.contained_phi?

      line_items = result.contained_phi? ? [] : LineItemBuilder.call(@document, result)
      extraction = DocumentExtraction.create!(
        organization_id: @document.organization_id,
        claim_document_id: @document.id,
        extracted_vin: result.vin,
        extracted_estimate_total: result.declared_total,
        confidence_score: result.confidence,
        extraction_status: result.status,
        line_item_count: line_items.size,
        parsed_at: Time.current,
        extracted_data_json: extraction_details(result, line_items)
      )

      mark_document(result.status)
      refresh_claim_totals unless result.contained_phi?

      Audit::Recorder.call(
        organization: @document.organization,
        claim: @claim,
        action: "document_extracted",
        category: "claim",
        target_object: "ClaimDocument##{@document.id}",
        severity: result.status == "completed" ? "info" : "warning",
        metadata: {
          "extraction_id" => extraction.id,
          "status" => result.status,
          "confidence" => result.confidence,
          "vin_status" => result.vin_match_status,
          "line_items" => line_items.size,
          "flags" => result.flags
        }
      )

      extraction
    end

    # The stored JSON is the validated, guardrail-corrected capability output —
    # never the raw provider reply.
    def extraction_details(result, line_items)
      totals = result.payload["financial_totals"] || {}
      {
        "classification" => result.classification,
        "contains_phi" => result.contained_phi?,
        "vin_match_status" => result.vin_match_status,
        "sales_tax" => totals["sales_tax"],
        "declared_total" => result.declared_total&.to_f,
        "calculated_total" => result.calculated_total&.to_f,
        "reconciliation_variance" => result.variance&.to_f,
        "mathematically_reconciled" => totals["mathematically_reconciled"],
        "adjudication_flags" => result.flags,
        "facility" => result.payload.dig("repair_facility", "facility_name"),
        "field_confidence_scores" => result.payload["field_confidence_scores"],
        "items" => line_items.map do |item|
          {
            "line_number" => item.line_number,
            "category" => item.category,
            "description" => item.description,
            "part_type" => item.part_type,
            "part_cost" => item.part_cost.to_f,
            "labor_hours" => item.labor_hours.to_f,
            "labor_rate" => item.labor_rate.to_f,
            "amount" => item.amount.to_f
          }
        end
      }
    end

    def mark_document(status)
      @document.update_columns(extraction_status: status)
    end

    def refresh_claim_totals
      return if @claim.nil?

      total = ClaimLineItem.where(claim_id: @claim.id).sum(:amount)
      @claim.update_columns(total_claimed_amount: total) if total.present?
    end

    def audit(action, severity, metadata)
      Audit::Recorder.call(
        organization: @document.organization,
        claim: @claim,
        action: action,
        category: "claim",
        target_object: "ClaimDocument##{@document.id}",
        severity: severity,
        metadata: metadata
      )
    end
  end
end
