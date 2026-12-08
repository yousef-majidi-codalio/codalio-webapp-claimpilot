# frozen_string_literal: true

module Api
  # STP rule governance (Extra E15, AC-53..AC-55, AC-124).
  #
  # POST /verify_and_commit re-authenticates the manager, enforces the $5,000
  # system ceiling, flags dual control above $2,500, writes the audit entry and
  # only then applies the staged values — so the live engine never sees an
  # unverified change.
  class StpRulesController < ApplicationController
    include TenantContext

    RULE_ATTRIBUTES = %i[rule_code rule_name max_claim_amount max_fraud_score
                         allowed_claim_types is_active requires_secondary_approval].freeze

    before_action :require_manager!

    # POST /api/:organization/stp_policy_rules/:id/verify_and_commit
    def verify_and_commit
      rule = Rhino.query(StpPolicyRule).find(params[:id])

      unless current_user.authenticate(params[:password].to_s)
        return render json: {
          message: "Re-authentication failed.",
          errors: { password: [ "Incorrect password." ] }
        }, status: :unprocessable_entity
      end

      permitted = StpPolicyRulePolicy.new(current_user, rule).permitted_attributes_for_update(current_user)
      submitted = staged_attributes(permitted)
      return if performed?

      violations = ceiling_violations(submitted)
      return render json: { errors: violations }, status: :unprocessable_entity if violations.any?

      previous = rule.attributes.slice(*submitted.keys)
      rule.assign_attributes(submitted)
      return render json: { errors: rule.errors.to_hash }, status: :unprocessable_entity unless rule.valid?

      rule_id = rule.id
      StpPolicyRule.transaction do
        # Row lock on a freshly loaded copy: locking a record with unsaved
        # changes is not allowed, and the staged values must land atomically
        # with the audit entry.
        locked = StpPolicyRule.lock.find(rule_id)
        locked.assign_attributes(submitted)
        locked.last_revised_by = current_user.email
        locked.save!
        rule = locked

        Audit::Recorder.call(
          organization: organization,
          user: current_user,
          action: "stp_rule_updated",
          category: "rules",
          target_object: "StpPolicyRule##{rule.id}",
          severity: "warning",
          ip_address: request.remote_ip,
          metadata: {
            "rule_code" => rule.rule_code,
            "previous_values" => previous,
            "updated_values" => submitted,
            "dual_control" => rule.dual_control_required?,
            "reauthenticated" => true
          }
        )
      end

      render json: rule.as_rhino_json.merge(
        "id" => rule.id,
        "dual_control_required" => rule.dual_control_required?,
        "system_ceiling" => StpPolicyRule::SYSTEM_MAX_CLAIM_AMOUNT
      ), status: :ok
    end

    private

    def require_manager!
      return if role_slug.to_s == "claims_manager"

      render json: { message: "This action is unauthorized." }, status: :forbidden
    end

    # Only the blueprint-writable rule columns may be staged; the policy's
    # permitted list narrows this further per role.
    def staged_attributes(permitted)
      raw = params.fetch(:rule, params).permit(*RULE_ATTRIBUTES).to_h.symbolize_keys
      return raw if permitted == [ "*" ]

      raw.slice(*permitted.map(&:to_sym))
    end

    def ceiling_violations(attributes)
      amount = attributes[:max_claim_amount]
      return {} if amount.blank?
      return {} if amount.to_d <= StpPolicyRule::SYSTEM_MAX_CLAIM_AMOUNT

      { max_claim_amount: [ "must be less than or equal to " \
                           "#{StpPolicyRule::SYSTEM_MAX_CLAIM_AMOUNT}" ] }
    end
  end
end
