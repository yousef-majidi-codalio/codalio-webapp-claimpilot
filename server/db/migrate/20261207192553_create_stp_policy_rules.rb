# frozen_string_literal: true

class CreateStpPolicyRules < ActiveRecord::Migration[8.0]
  def change
    create_table :stp_policy_rules do |t|
      t.references :organization, null: false, foreign_key: true
      t.references :user, foreign_key: true, null: true
      t.string :rule_code
      t.string :rule_name
      t.decimal :max_claim_amount, precision: 12, scale: 2
      t.integer :max_fraud_score, default: 29
      t.json :allowed_claim_types, null: true
      t.boolean :is_active, default: true
      t.boolean :requires_secondary_approval
      t.string :last_revised_by, null: true
      t.datetime :discarded_at
      t.index :discarded_at
      t.timestamps
    end
  end
end
