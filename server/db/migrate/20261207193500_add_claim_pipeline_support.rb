# frozen_string_literal: true

# Additive columns and tables the blueprint cannot express:
#
# * claim_documents.extracted_text / phi_payload_ciphertext — the OCR text the
#   extraction pipeline parses, and the AES-256-GCM ciphertext of PHI payloads
#   (the plaintext never touches the database).
# * claim_documents.image_width / image_height — so the 1024x768 damage-photo
#   minimum can be enforced server side.
# * phi_access_grants — a time-boxed (15 minute) HIPAA reveal grant per user and
#   claim, revoked by phi_lock or expiry.
# * claims.claim_number unique index — the number is derived from the row id.
class AddClaimPipelineSupport < ActiveRecord::Migration[8.0]
  def change
    add_column :claim_documents, :extracted_text, :text
    add_column :claim_documents, :phi_payload_ciphertext, :text
    add_column :claim_documents, :image_width, :integer
    add_column :claim_documents, :image_height, :integer

    add_index :claims, :claim_number, unique: true

    create_table :phi_access_grants do |t|
      t.references :organization, null: false, foreign_key: true
      t.references :claim, null: false, foreign_key: true
      t.references :user, null: false, foreign_key: true
      t.string :justification, null: false
      t.string :mfa_code_digest
      t.datetime :expires_at, null: false

      t.timestamps
    end

    add_index :phi_access_grants, %i[claim_id user_id], unique: true,
              name: 'index_phi_access_grants_on_claim_user'
  end
end
