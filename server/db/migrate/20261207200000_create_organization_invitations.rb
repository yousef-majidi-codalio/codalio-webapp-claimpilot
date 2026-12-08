# frozen_string_literal: true

# Rhino's only registration path is invitation based: POST /api/auth/register
# consumes an `organization_invitations` token and creates the membership row.
#
# The table is part of Rhino's contract (Rhino::OrganizationInvitation and
# Rhino::InvitationsController both read it), so it is created here rather than
# inventing an application-specific sign-up table. `metadata` carries the
# verified policy a self-service policyholder is claiming, so the after_register
# hook can finish the profile without asking the client to resend it.
class CreateOrganizationInvitations < ActiveRecord::Migration[8.0]
  def change
    create_table :organization_invitations do |t|
      t.references :organization, null: true, foreign_key: true
      t.references :role, null: true, foreign_key: true
      t.references :invited_by, null: true, foreign_key: { to_table: :users }
      t.string :email, null: false
      t.string :token, null: false
      t.string :status, null: false, default: "pending"
      t.string :route_group
      t.jsonb :metadata, null: false, default: {}
      t.datetime :expires_at
      t.datetime :accepted_at

      t.timestamps
    end

    add_index :organization_invitations, :token, unique: true
    add_index :organization_invitations, %i[email organization_id status]
  end
end
