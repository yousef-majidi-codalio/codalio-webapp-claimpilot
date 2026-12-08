# frozen_string_literal: true

require "test_helper"

# The Document Extraction & Parsing Engine capability: prompt assembly, schema
# validation and the guardrails the application enforces on top of the model.
class AiDocumentExtractionTest < ActiveSupport::TestCase
  setup do
    @organization = build_organization
    @user = build_user
    @policy = build_policy(organization: @organization, user: @user)
    @claim = build_claim(organization: @organization, policy: @policy, user: @user)
    @document = build_estimate_document(@claim, text: estimate_text)
  end

  test "the project prompt is the system message and is loaded on every call" do
    revisions = [ "FIRST-REVISION", "SECOND-REVISION" ]
    reads = 0
    prompt = Ai::Prompt
    original = prompt.method(:read)
    prompt.define_singleton_method(:read) do |_slug|
      reads += 1
      revisions[reads - 1] || revisions.last
    end

    begin
      with_ai_provider(content: estimate_extraction) do |requests|
        Ai::DocumentExtraction.call(@document, client: Ai::ChatClient.new)
        first = JSON.parse(requests.first[:body])["messages"].first

        assert_equal "system", first["role"]
        assert_equal "FIRST-REVISION", first["content"]

        Ai::DocumentExtraction.call(@document, client: Ai::ChatClient.new)
        second = JSON.parse(requests.last[:body])["messages"].first

        # Nothing is memoised: the second call re-read the (changed) prompt.
        assert_equal "SECOND-REVISION", second["content"]
        assert_equal 2, reads
      end
    ensure
      prompt.define_singleton_method(:read, original)
    end
  end

  test "the stored prompt file really is the project-generated instruction" do
    content = Ai::Prompt.read(Ai::DocumentExtraction::SLUG)

    assert_includes content, "Document Extraction & Parsing Engine"
    assert_includes content, "adjudication_flags"
  end

  test "the user message carries the OCR text and the policy vehicle" do
    with_ai_provider(content: estimate_extraction) do |requests|
      Ai::DocumentExtraction.call(@document, client: Ai::ChatClient.new)

      user = JSON.parse(JSON.parse(requests.first[:body])["messages"].last["content"])

      assert_includes user["document"]["ocr_text"], "Test Collision Center"
      assert_equal @policy.vehicle_vin, user["policy"]["vehicle_vin"]
      assert_equal @policy.policy_number, user["policy"]["policy_number"]
    end
  end

  test "a document without OCR text is rejected before the provider is called" do
    @document.update_columns(extracted_text: "  ")

    with_ai_provider(content: estimate_extraction) do |requests|
      error = assert_raises(Ai::Error::InvalidInput) do
        Ai::DocumentExtraction.call(@document, client: Ai::ChatClient.new)
      end

      assert_includes error.message, "no extracted text"
      assert_empty requests
    end
  end

  test "output that does not match the schema is rejected" do
    broken = estimate_extraction
    broken.delete("financial_totals")

    with_ai_provider(content: broken) do
      error = assert_raises(Ai::Error::InvalidOutput) do
        Ai::DocumentExtraction.call(@document, client: Ai::ChatClient.new)
      end

      assert_includes error.message, "financial_totals"
    end
  end

  test "a line item with an unknown category is rejected by the schema enum" do
    broken = estimate_extraction
    broken["line_items"].first["category"] = "bribes"

    with_ai_provider(content: broken) do
      assert_raises(Ai::Error::InvalidOutput) do
        Ai::DocumentExtraction.call(@document, client: Ai::ChatClient.new)
      end
    end
  end

  test "a confidence above 1 fails the schema" do
    broken = estimate_extraction(confidence: 1.4)

    with_ai_provider(content: broken) do
      assert_raises(Ai::Error::InvalidOutput) do
        Ai::DocumentExtraction.call(@document, client: Ai::ChatClient.new)
      end
    end
  end

  test "the application recomputes the arithmetic and downgrades a false reconciliation" do
    # The model claims the printed total reconciles; 900.00 does not match the
    # line items, so the guardrail must overrule it.
    result = with_ai_provider(content: estimate_extraction(total: 900.0)) do
      Ai::DocumentExtraction.call(@document, client: Ai::ChatClient.new)
    end

    assert_equal false, result.payload["financial_totals"]["mathematically_reconciled"]
    assert_equal 1250.0, result.payload["financial_totals"]["calculated_total"]
    assert_equal 350.0, result.payload["financial_totals"]["reconciliation_variance"]
    assert_includes result.flags, "ESTIMATE_MATH_MISMATCH"
    assert_operator result.confidence, :<, 0.85
    assert_equal "low_confidence", result.status
  end

  test "labour cost is recomputed from hours times rate" do
    payload = estimate_extraction
    payload["line_items"][1]["labor_cost"] = 999.99

    result = with_ai_provider(content: payload) do
      Ai::DocumentExtraction.call(@document, client: Ai::ChatClient.new)
    end

    labor = result.items.find { |item| item["category"] == "labor" }

    assert_equal 190.0, labor["labor_cost"]
    assert_equal 0, labor["part_cost"]
  end

  test "the VIN comparison is computed here, not taken from the model" do
    payload = estimate_extraction(vin: "2T1BURHE0JC123456")
    payload["vin_match_status"] = "match"

    result = with_ai_provider(content: payload) do
      Ai::DocumentExtraction.call(@document, client: Ai::ChatClient.new)
    end

    assert_equal "mismatch", result.vin_match_status
    assert_equal "vin_mismatch", result.status
  end

  test "a below-floor confidence becomes low_confidence even when the model says success" do
    result = with_ai_provider(content: estimate_extraction(confidence: 0.61)) do
      Ai::DocumentExtraction.call(@document, client: Ai::ChatClient.new)
    end

    assert_equal "low_confidence", result.status
  end

  test "an estimate with no line items is unreadable rather than invented" do
    result = with_ai_provider(content: estimate_extraction(items: [])) do
      Ai::DocumentExtraction.call(@document, client: Ai::ChatClient.new)
    end

    assert_equal "unreadable", result.status
    assert_nil result.confidence
    assert_empty result.items
  end

  test "a reply that reports PHI is quarantined and keeps no line items" do
    result = with_ai_provider(content: estimate_extraction(contains_phi: true,
                                                           classification: "medical_bill")) do
      Ai::DocumentExtraction.call(@document, client: Ai::ChatClient.new)
    end

    assert_equal "phi_quarantined", result.status
    assert result.contained_phi?
    assert_empty result.items
    assert_empty result.payload["line_items"]
  end

  test "a repair facility name is not invented when the model omits it" do
    payload = estimate_extraction
    payload["repair_facility"]["facility_name"] = nil

    result = with_ai_provider(content: payload) do
      Ai::DocumentExtraction.call(@document, client: Ai::ChatClient.new)
    end

    assert_nil result.payload.dig("repair_facility", "facility_name")
  end
end
