# frozen_string_literal: true

class OrganizationPolicy < Rhino::ResourcePolicy
  # Authenticated members of the resolved organization may read the organization
  # record so the client can resolve organization context and user roles.
  def index?
    user.present?
  end

  def show?
    user.present?
  end
end
