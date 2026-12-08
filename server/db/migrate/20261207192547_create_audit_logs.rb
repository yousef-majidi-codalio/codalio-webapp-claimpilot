# frozen_string_literal: true

class CreateAuditLogs < ActiveRecord::Migration[8.0]
  def change
    create_table :audit_logs do |t|
      t.references :organization, null: false, foreign_key: true
      t.references :claim, foreign_key: true, null: true
      t.references :user, foreign_key: true, null: true
      t.string :action
      t.string :category, null: true
      t.string :target_object, null: true
      t.text :justification, null: true
      t.boolean :phi_accessed
      t.string :ip_address, null: true
      t.string :severity, default: "info"
      t.string :record_hash, null: true
      t.datetime :timestamp
      t.json :metadata_json, null: true
      t.datetime :discarded_at
      t.index :discarded_at
      t.timestamps
    end
  end
end
