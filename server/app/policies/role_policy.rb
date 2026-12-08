# frozen_string_literal: true

class RolePolicy < Rhino::ResourcePolicy
  # Authenticated members of the resolved organization may read the role list
  # so the client can resolve their role via useUserRole().
  def index?
    user.present?
  end

  def show?
    user.present?
  end
end
