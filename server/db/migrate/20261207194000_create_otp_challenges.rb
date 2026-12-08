# frozen_string_literal: true

# One-time passcode challenges for policyholder registration (Extra E2, AC-28).
#
# Only the SHA-256 digest of the 6-digit code is stored. A challenge is bound to
# the organization and the policy being claimed, so verification can create the
# membership the account needs without trusting client input.
class CreateOtpChallenges < ActiveRecord::Migration[8.0]
  def change
    add_column :users, :otp_verified_at, :datetime

    create_table :otp_challenges do |t|
      t.string :email, null: false
      t.string :code_digest, null: false
      t.references :organization, null: false, foreign_key: true
      t.references :insurance_policy, null: false, foreign_key: true
      t.datetime :expires_at, null: false
      t.datetime :consumed_at
      t.integer :attempts, null: false, default: 0

      t.timestamps
    end

    add_index :otp_challenges, %i[email consumed_at]
  end
end
