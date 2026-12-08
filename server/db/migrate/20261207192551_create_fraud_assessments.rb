# frozen_string_literal: true

class CreateFraudAssessments < ActiveRecord::Migration[8.0]
  def change
    create_table :fraud_assessments do |t|
      t.references :organization, null: false, foreign_key: true
      t.references :claim, foreign_key: true
      t.integer :fraud_score
      t.string :risk_tier
      t.json :anomaly_flags, null: true
      t.json :assessment_details_json, null: true
      t.json :feature_contributions, null: true
      t.string :stp_recommendation, null: true
      t.string :recommended_action, null: true
      t.text :evaluation_summary, null: true
      t.string :agent_status, default: "completed"
      t.datetime :evaluated_at, null: true
      t.datetime :discarded_at
      t.index :discarded_at
      t.timestamps
    end
  end
end
