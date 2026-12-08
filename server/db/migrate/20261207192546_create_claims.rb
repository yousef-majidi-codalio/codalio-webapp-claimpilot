# frozen_string_literal: true

class CreateClaims < ActiveRecord::Migration[8.0]
  def change
    create_table :claims do |t|
      t.references :organization, null: false, foreign_key: true
      t.references :insurance_policy, foreign_key: true
      t.references :user, foreign_key: true, null: true
      t.string :claim_number, null: true
      t.string :claimant_name, null: true
      t.string :vehicle_description, null: true
      t.string :vehicle_vin, null: true
      t.date :incident_date
      t.string :incident_time, null: true
      t.string :safety_status, default: "safe_no_injury"
      t.string :incident_type, null: true
      t.string :claim_type, null: true
      t.string :damage_category, null: true
      t.string :incident_location
      t.decimal :incident_latitude, precision: 10, scale: 6, null: true
      t.decimal :incident_longitude, precision: 10, scale: 6, null: true
      t.text :incident_description
      t.boolean :is_drivable, default: true
      t.string :status, default: "draft"
      t.decimal :total_claimed_amount, precision: 12, scale: 2
      t.decimal :approved_settlement_amount, precision: 12, scale: 2, null: true
      t.decimal :deductible_amount, precision: 12, scale: 2, null: true
      t.boolean :stp_eligible
      t.string :stp_disqualification_reason, null: true
      t.integer :fraud_score, null: true
      t.string :risk_tier, null: true
      t.boolean :fraud_agent_failed
      t.boolean :phi_present
      t.string :assigned_adjuster_email, null: true
      t.references :repair_shop, foreign_key: true, null: true
      t.string :locked_by_email, null: true
      t.string :locked_by_name, null: true
      t.datetime :locked_at, null: true
      t.datetime :lock_expires_at, null: true
      t.text :handoff_notes, null: true
      t.text :adjuster_notes, null: true
      t.string :denial_reason_code, null: true
      t.string :disposition, null: true
      t.datetime :sla_due_at, null: true
      t.datetime :submitted_at, null: true
      t.datetime :decided_at, null: true
      t.datetime :resolved_at, null: true
      t.datetime :discarded_at
      t.index :discarded_at
      t.timestamps
    end
  end
end
