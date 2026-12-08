# frozen_string_literal: true

# Tenant resolution for hand-written (non-CRUD) controllers.
#
# Rhino's resource controller resolves the organization and checks membership;
# a custom controller under `api/:organization` does not, so it must repeat both
# steps before it trusts params[:organization]. Unknown orgs and non-members get
# the same 404 the generated endpoints return (info hiding).
module TenantContext
  extend ActiveSupport::Concern

  included do
    around_action :with_tenant_context
  end

  private

  def with_tenant_context
    user = tenant_user
    return render(json: { message: "Unauthenticated." }, status: :unauthorized) unless user

    column = Rhino.config.multi_tenant[:organization_identifier_column] || "id"
    org = Organization.find_by(column => params[:organization])
    unless org && user.user_roles.exists?(organization_id: org.id)
      return render(json: { message: "Organization not found" }, status: :not_found)
    end

    Rhino.for_user(user).in_organization(org).run { yield }
  end

  def tenant_user
    token = request.headers["Authorization"]&.delete_prefix("Bearer ")
    return nil if token.blank?

    if User.respond_to?(:find_by_api_token)
      User.find_by_api_token(token)
    else
      User.find_by(api_token: token)
    end
  end

  def organization
    Rhino.context.organization
  end

  def current_user
    Rhino.context.user
  end

  def role_slug
    current_user&.role_slug_for_validation(organization)
  end

  def require_role!(*roles)
    return true if roles.map(&:to_s).include?(role_slug.to_s)

    render json: { message: "This action is unauthorized." }, status: :forbidden
    false
  end

  def render_errors(errors, status: :unprocessable_entity)
    render json: { errors: errors }, status: status
  end
end
