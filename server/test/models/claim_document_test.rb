# frozen_string_literal: true

require "test_helper"

# AC-14/AC-15/AC-16/AC-114: upload validation with the exact error strings.
# AC-63/AC-121: PHI payloads are encrypted at rest and masked in responses.
class ClaimDocumentTest < ActiveSupport::TestCase
  setup do
    @organization = build_organization
    @user = build_user
    @policy = build_policy(organization: @organization, user: @user)
    @claim = build_claim(organization: @organization, policy: @policy, user: @user)
  end

  def document(attributes = {})
    ClaimDocument.new({
      organization_id: @organization.id,
      claim_id: @claim.id,
      document_type: "repair_estimate",
      file_name: "estimate.pdf",
      file_size: 1_000_000,
      mime_type: "application/pdf"
    }.merge(attributes))
  end

  test "accepts a JPG, PNG or PDF" do
    assert document.valid?
    assert document(mime_type: "image/jpeg", document_type: "damage_photo",
                    image_width: 2048, image_height: 1536).valid?
    assert document(mime_type: "image/png", document_type: "damage_photo",
                    image_width: 2048, image_height: 1536).valid?
  end

  test "rejects an unsupported file type with the exact PRD message" do
    record = document(mime_type: "application/zip")

    assert_not record.valid?
    assert_includes record.errors[:mime_type],
                    "File format not supported. Please upload JPG, PNG, or PDF files."
    assert_includes record.errors[:base],
                    "File format not supported. Please upload JPG, PNG, or PDF files."
  end

  test "rejects a file above 25MB" do
    record = document(file_size: (25 * 1024 * 1024) + 1)

    assert_not record.valid?
    assert_includes record.errors[:file_size], "File is too large. Maximum size is 25MB per file."
  end

  # AC-114: "Uploads are rejected when the file is not JPG/PNG/PDF, larger than 25MB, or a damage photo below 1024x768, with the exact customer-facing message."
  # Verifies: ClaimDocument rejects damage photos below 1024x768 with the exact error message.
  test "rejects a damage photo below 1024x768" do
    record = document(mime_type: "image/jpeg", document_type: "damage_photo",
                      image_width: 800, image_height: 600)

    assert_not record.valid?
    assert_includes record.errors[:image_width],
                    "Damage photos must be at least 1024x768 pixels."
  end

  # AC-63: "Medical records and physician bills are encrypted at rest with AES-256 and masked by default in the workbench view."
  # Verifies: ClaimDocument encrypts phi_payload at rest using AES-256-GCM so plaintext never appears in ciphertext.
  test "encrypts the PHI payload at rest" do
    record = document(document_type: "medical_bill", is_phi: true)
    record.phi_payload = "PATIENT: Test Person; DX: cervical strain"
    record.save!

    stored = ClaimDocument.find(record.id)

    assert stored.phi_payload_ciphertext.present?
    assert_not_includes stored.phi_payload_ciphertext, "cervical strain"
    assert_equal "PATIENT: Test Person; DX: cervical strain", stored.phi_payload
  end

  test "masks the OCR text and PHI ciphertext in API responses" do
    add_membership(@user, @organization, "claims_manager")
    record = document
    record.extracted_text = "VIN: 1HGCR2F83HA120491"
    record.phi_payload = "patient data"
    record.save!

    with_tenant(user: @user, organization: @organization) do
      payload = record.as_rhino_json

      assert_not payload.key?("extracted_text")
      assert_not payload.key?("phi_payload_ciphertext")
      assert_equal "repair_estimate", payload["document_type"]
    end
  end
end
