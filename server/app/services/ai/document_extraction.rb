# frozen_string_literal: true

require "json"

module Ai
  # The in-app "Document Extraction & Parsing Engine" capability.
  #
  # Owns everything between the uploaded document and the structured output:
  #   * reads `ai/document-extraction-parsing-engine/prompt.md` on every call and
  #     uses it as the system instruction (never inlined, never cached);
  #   * sends the document's OCR text plus the policy VIN metadata through the
  #     shared `Ai::ChatClient` boundary;
  #   * validates the reply against `ai/document-extraction-parsing-engine/schema.json`
  #     with a real JSON Schema validator;
  #   * enforces the PRD guardrails in application code — the model's arithmetic
  #     is recomputed, its status is re-derived, the confidence floor is applied,
  #     PHI documents are quarantined and no line item is ever invented.
  #
  # PHI never reaches the provider: a document flagged `is_phi` is quarantined by
  # `DocumentParsing::Pipeline` before this service is called, and any output that
  # still reports `contains_phi` is quarantined here.
  class DocumentExtraction
    SLUG = "document-extraction-parsing-engine"

    MIN_CONFIDENCE = 0.85
    RECONCILIATION_TOLERANCE = 1.0
    MATH_MISMATCH_PENALTY = 0.20
    MAX_TEXT_CHARACTERS = 40_000
    ESTIMATE_CLASSIFICATIONS = %w[repair_estimate parts_invoice].freeze
    PARTS_CATEGORIES = %w[parts sublet miscellaneous].freeze
    PAINT_CATEGORY = "paint_materials"
    LABOR_CATEGORY = "labor"

    # `status` is the value stored on DocumentExtraction / ClaimDocument.
    Result = Struct.new(:payload, :status, :confidence, :vin, :vin_match_status, :items,
                        :declared_total, :calculated_total, :variance, :classification,
                        :flags, keyword_init: true) do
      def contained_phi?
        status == "phi_quarantined"
      end

      def failed?
        false
      end
    end

    def self.call(document, client: ChatClient.new)
      new(document, client: client).call
    end

    def initialize(document, client: ChatClient.new)
      @document = document
      @client = client
    end

    def call
      raise Error::InvalidInput, "The document has no extracted text to parse." if ocr_text.blank?
      raise Error::Configuration, "AI provider is not configured." unless @client.configured?

      raw = @client.chat(
        messages: messages,
        response_format: { "type" => "json_object" }
      )

      payload = Schema.validate!(SLUG, parse(raw))
      enforce_guardrails(payload)
    end

    private

    def ocr_text
      @ocr_text ||= @document.extracted_text.to_s.strip[0, MAX_TEXT_CHARACTERS].to_s
    end

    # The system message is the project-generated prompt, read from disk on every
    # call. The user message carries only project data: the OCR text, the declared
    # document type and the policy vehicle it is checked against.
    def messages
      [
        { "role" => "system", "content" => Prompt.read(SLUG) },
        { "role" => "user", "content" => JSON.generate(user_payload) }
      ]
    end

    def user_payload
      policy = @document.claim&.insurance_policy
      {
        "document" => {
          "file_name" => @document.file_name,
          "declared_document_type" => @document.document_type,
          "mime_type" => @document.mime_type,
          "flagged_phi" => @document.is_phi?,
          "ocr_text" => ocr_text
        },
        "policy" => {
          "policy_number" => policy&.policy_number,
          "vehicle_vin" => policy&.vehicle_vin,
          "vehicle_make_model_year" => policy&.vehicle_make_model_year,
          "deductible" => policy&.deductible&.to_f
        }
      }
    end

    def parse(raw)
      JSON.parse(raw.to_s)
    rescue JSON::ParserError => e
      raise Error::InvalidOutput.new("Model output was not valid JSON: #{e.message}")
    end

    # --- guardrails -------------------------------------------------------
    #
    # Everything below is decided by application code from the validated payload.
    # The model proposes; these rules dispose.
    def enforce_guardrails(payload)
      items = Array(payload["line_items"]).map { |item| normalise_item(item) }
      totals = recompute_totals(items, payload["financial_totals"] || {})
      flags = Array(payload["adjudication_flags"]).map(&:to_s)

      vin = normalise_vin(payload["extracted_vin"])
      # The VIN comparison is ours: the model's own verdict is never trusted.
      vin_status = DocumentParsing::VinMatcher.call(vin, policy_vin).to_s

      confidence = payload["composite_confidence"].to_f.round(4)
      unless totals[:mathematically_reconciled]
        flags << "ESTIMATE_MATH_MISMATCH" unless flags.include?("ESTIMATE_MATH_MISMATCH")
        # "Mathematical discrepancies immediately downgrade confidence" (PRD
        # guardrail 4) — applied here, not trusted from the model.
        confidence -= MATH_MISMATCH_PENALTY
      end
      confidence = confidence.clamp(0.0, 1.0).round(2)

      classification = payload["document_classification"].to_s
      status = derive_status(payload, classification, items, confidence, vin_status)
      contains_phi = status == "phi_quarantined"

      Result.new(
        payload: payload.merge(
          "financial_totals" => payload["financial_totals"].merge(
            "parts_total" => totals[:parts].to_f,
            "labor_total" => totals[:labor].to_f,
            "paint_materials_total" => totals[:paint].to_f,
            "calculated_total" => totals[:calculated].to_f,
            "reconciliation_variance" => totals[:variance].to_f,
            "mathematically_reconciled" => totals[:mathematically_reconciled]
          ),
          "line_items" => contains_phi ? [] : items,
          "composite_confidence" => confidence,
          "vin_match_status" => vin_status,
          "extraction_status" => status == "completed" ? "success" : status,
          "adjudication_flags" => flags.uniq
        ),
        status: status,
        confidence: status == "unreadable" ? nil : confidence,
        vin: vin,
        vin_match_status: vin_status,
        items: contains_phi ? [] : items,
        declared_total: decimal(payload.dig("financial_totals", "gross_total")),
        calculated_total: totals[:calculated],
        variance: totals[:variance],
        classification: classification,
        flags: flags.uniq
      )
    end

    def policy_vin
      @policy_vin ||= @document.claim&.insurance_policy&.vehicle_vin
    end

    # Recomputes the line-item math and the totals from the line items, so a
    # printed total that does not reconcile can never be reported as reconciled.
    def recompute_totals(items, financial_totals)
      parts = 0.to_d
      labor = 0.to_d
      paint = 0.to_d

      items.each do |item|
        case item["category"]
        when LABOR_CATEGORY then labor += item["labor_cost"]
        when PAINT_CATEGORY then paint += item["paint_materials_cost"]
        else parts += item["part_cost"]
        end
      end

      sales_tax = decimal(financial_totals["sales_tax"]) || 0.to_d
      deductible = decimal(financial_totals["deductible"]) || 0.to_d
      gross = decimal(financial_totals["gross_total"]) || 0.to_d
      calculated = (parts + labor + paint + sales_tax - deductible).round(2)
      variance = (calculated - gross).round(2)

      {
        parts: parts.round(2),
        labor: labor.round(2),
        paint: paint.round(2),
        calculated: calculated,
        variance: variance,
        mathematically_reconciled: variance.abs <= RECONCILIATION_TOLERANCE
      }
    end

    # One line item, in the shape the application persists (ClaimLineItem).
    # labor_cost is always hours x rate and the money column follows the category,
    # so parts, labour and materials never double-count.
    def normalise_item(item)
      part_cost = decimal(item["part_cost"]) || 0.to_d
      hours = decimal(item["labor_hours"]) || 0.to_d
      rate = decimal(item["labor_rate"]) || 0.to_d
      labor_cost = (hours * rate).round(2)
      category = item["category"].to_s
      materials = category == PAINT_CATEGORY ? part_cost : 0.to_d

      {
        "line_number" => item["line_number"].to_i,
        "category" => category,
        "description" => item["description"].to_s,
        "part_number" => item["part_number"].presence,
        "part_type" => normalise_part_type(item["part_type"]),
        "part_cost" => category == PAINT_CATEGORY ? 0.to_d : part_cost,
        "labor_hours" => hours.round(2),
        "labor_rate" => rate.round(2),
        "labor_cost" => labor_cost,
        "paint_materials_cost" => materials.round(2),
        "amount" => (part_cost + labor_cost).round(2),
        "confidence_score" => (item["confidence_score"] || 0).to_f.clamp(0.0, 1.0).round(2)
      }
    end

    # The stored status is derived from the enforced facts, never copied from the
    # model: PHI wins, then unreadable, then VIN, then the confidence floor.
    def derive_status(payload, classification, items, confidence, vin_status)
      return "phi_quarantined" if payload["contains_phi"] == true
      return "unreadable" if payload["extraction_status"].to_s == "unreadable"
      return "vin_mismatch" if vin_status == "mismatch"
      return "unreadable" if ESTIMATE_CLASSIFICATIONS.include?(classification) && items.empty?
      return "low_confidence" if confidence < MIN_CONFIDENCE

      "completed"
    end

    def normalise_part_type(value)
      normalized = value.to_s.strip.downcase
      ClaimLineItem::PART_TYPES.include?(normalized) ? normalized : "not_applicable"
    end

    def normalise_vin(value)
      candidate = value.to_s.strip.upcase
      candidate.match?(/\A[A-HJ-NPR-Z0-9]{17}\z/) ? candidate : nil
    end

    def decimal(value)
      return nil if value.nil? || value.to_s.strip.empty?
      return value.to_d if value.is_a?(Numeric)

      cleaned = value.to_s.delete("$,").strip
      cleaned.match?(/\A-?\d+(\.\d+)?\z/) ? BigDecimal(cleaned) : nil
    end
  end
end
