# frozen_string_literal: true

class CreateClaimDocuments < ActiveRecord::Migration[8.0]
  def change
    create_table :claim_documents do |t|
      t.references :organization, null: false, foreign_key: true
      t.references :claim, foreign_key: true
      t.string :document_type
      t.string :file_name, null: true
      t.string :file_url, null: true
      t.integer :file_size, null: true
      t.string :mime_type, null: true
      t.boolean :is_phi
      t.string :extraction_status, default: "pending"
      t.datetime :exif_captured_at, null: true
      t.decimal :exif_latitude, precision: 10, scale: 6, null: true
      t.decimal :exif_longitude, precision: 10, scale: 6, null: true
      t.string :perceptual_hash, null: true
      t.datetime :uploaded_at, null: true
      t.datetime :discarded_at
      t.index :discarded_at
      t.timestamps
    end
  end
end
