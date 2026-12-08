# frozen_string_literal: true

require "test_helper"

# AC-36/AC-37/AC-38/AC-115/AC-133: the pipeline turns the validated capability
# output into a DocumentExtraction plus real ClaimLineItem rows, quarantines PHI
# before the model is ever called and stores nothing when extraction fails.
class DocumentParsingTest < ActiveSupport::TestCase
  setup do
    @organization = build_organization
    @user = build_user
    @policy = build_policy(organization: @organization, user: @user)
    @claim = build_claim(organization: @organization, policy: @policy, user: @user)
  end

  # AC-115: "Extracted repair line items are persisted as first-class rows attached to the claim and source document, with confidence and benchmark variance."
  # Verifies: DocumentParsing::Pipeline persists first-class ClaimLineItem rows linked to the claim and source document.
  test "creates first-class line items attached to the claim and the document" do
    document = build_estimate_document(@claim, text: estimate_text)
    result = parse_estimate(document)

    assert_not result.failed?
    extraction = result.extraction

    assert_equal "completed", extraction.extraction_status
    assert_equal 3, extraction.line_item_count
    assert_equal "1HGCR2F83HA120491", extraction.extracted_vin
    assert_equal 3, ClaimLineItem.where(claim_id: @claim.id).count

    item = ClaimLineItem.find_by(claim_id: @claim.id, line_number: 2)

    assert_equal document.id, item.claim_document_id
    assert_equal "labor", item.category
    assert_equal 190.00.to_d, item.labor_cost
    assert_equal 190.00.to_d, item.amount
    assert_equal 1171.60.to_d, @claim.reload.total_claimed_amount
    assert_equal "completed", document.reload.extraction_status
  end

  test "stores the reconciled totals the guardrail computed" do
    document = build_estimate_document(@claim, text: estimate_text)
    extraction = parse_estimate(document).extraction
    details = extraction.extracted_data_json

    assert_equal true, details["mathematically_reconciled"]
    assert_equal 1250.0, details["calculated_total"]
    assert_equal "match", details["vin_match_status"]
    assert_equal "repair_estimate", details["classification"]
  end

  # AC-37: "Extracted VIN is automatically cross-referenced against the policyholder's vehicle registration; mismatches generate a 'VIN Mismatch' flag with confidence scoring."
  # Verifies: DocumentParsing::Pipeline compares the extracted VIN against the policy vehicle VIN and flags mismatches.
  test "marks a VIN mismatch against the policy vehicle" do
    document = build_estimate_document(@claim, text: estimate_text(vin: "2T1BURHE0JC123456"))
    extraction = parse_estimate(document, vin: "2T1BURHE0JC123456").extraction

    assert_equal "vin_mismatch", extraction.extraction_status
    assert_equal "mismatch", extraction.extracted_data_json["vin_match_status"]
  end

  test "a printed total that does not reconcile is low confidence and keeps no rows trusted" do
    document = build_estimate_document(@claim, text: estimate_text(total: "900.00"))
    extraction = parse_estimate(document, total: 900.0).extraction

    assert_equal "low_confidence", extraction.extraction_status
    assert_equal false, extraction.extracted_data_json["mathematically_reconciled"]
    assert_includes extraction.extracted_data_json["adjudication_flags"], "ESTIMATE_MATH_MISMATCH"
  end

  test "a document with no OCR text is unreadable, with no provider call and no extraction row" do
    document = build_estimate_document(@claim, text: "")

    with_ai_provider(content: estimate_extraction) do |requests|
      result = DocumentParsing::Pipeline.call(document)

      assert_equal "unreadable", result.status
      assert_nil result.extraction
      assert_empty requests
    end

    assert_equal 0, DocumentExtraction.where(claim_document_id: document.id).count
    assert_equal 0, ClaimLineItem.where(claim_id: @claim.id).count
    assert_equal "unreadable", document.reload.extraction_status
  end

  test "a provider failure stores nothing and marks the document failed" do
    document = build_estimate_document(@claim, text: estimate_text)

    with_ai_provider(raise_error: Ai::Error::Timeout.new("timed out")) do
      result = DocumentParsing::Pipeline.call(document)

      assert result.failed?
      assert_nil result.extraction
    end

    assert_equal 0, DocumentExtraction.where(claim_document_id: document.id).count
    assert_equal 0, ClaimLineItem.where(claim_id: @claim.id).count
    assert_equal "failed", document.reload.extraction_status
    assert AuditLog.exists?(action: "document_extraction_failed", claim_id: @claim.id)
  end

  test "invalid model output stores nothing" do
    document = build_estimate_document(@claim, text: estimate_text)
    broken = estimate_extraction
    broken["composite_confidence"] = "very sure"

    with_ai_provider(content: broken) do
      result = DocumentParsing::Pipeline.call(document)

      assert result.failed?
    end

    assert_equal 0, DocumentExtraction.where(claim_document_id: document.id).count
    assert_equal 0, ClaimLineItem.where(claim_id: @claim.id).count
  end

  test "an unconfigured provider fails safe without inventing an extraction" do
    document = build_estimate_document(@claim, text: estimate_text)

    with_ai_provider(configured: false) do |requests|
      result = DocumentParsing::Pipeline.call(document)

      assert result.failed?
      assert_empty requests
    end

    assert_equal 0, DocumentExtraction.where(claim_document_id: document.id).count
  end

  test "quarantines a PHI document without calling the model" do
    document = build_estimate_document(@claim, text: estimate_text,
                                       document_type: "medical_bill", is_phi: true)
    document.phi_payload = "PATIENT: Test Person, DX: cervical strain"
    document.save!

    with_ai_provider(content: estimate_extraction) do |requests|
      result = DocumentParsing::Pipeline.call(document)

      assert_equal "phi_quarantined", result.status
      assert_empty requests
    end

    assert_equal 0, ClaimLineItem.where(claim_id: @claim.id).count
    assert_equal true, @claim.reload.phi_present
    assert_equal "phi_quarantined", document.reload.extraction_status
  end

  test "a document the model identifies as PHI is quarantined and persists no items" do
    document = build_estimate_document(@claim, text: estimate_text)
    result = parse_estimate(document, contains_phi: true, classification: "medical_bill")

    assert_equal "phi_quarantined", result.status
    assert_equal 0, ClaimLineItem.where(claim_id: @claim.id).count
    assert_equal true, @claim.reload.phi_present
  end

  test "re-extracting replaces only this document's rows" do
    document = build_estimate_document(@claim, text: estimate_text)
    parse_estimate(document)
    other = build_estimate_document(@claim, text: estimate_text)
    parse_estimate(other)

    assert_equal 6, ClaimLineItem.where(claim_id: @claim.id).count

    DocumentExtraction.where(claim_document_id: document.id).delete_all
    parse_estimate(document)

    assert_equal 3, ClaimLineItem.where(claim_document_id: document.id).count
    assert_equal 6, ClaimLineItem.where(claim_id: @claim.id).count
  end
end
