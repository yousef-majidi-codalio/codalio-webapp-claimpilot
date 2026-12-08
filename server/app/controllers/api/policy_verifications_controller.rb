# frozen_string_literal: true

module Api
  # Policy-ownership verification for self-service onboarding.
  #
  # This controller is NOT an authentication or registration surface. Rhino owns
  # those (`POST /api/auth/login`, `POST /api/auth/register` with an invitation
  # token, the password endpoints) and no route here creates a user, issues a
  # session or accepts a password. What it does is the insurer's own business
  # rule: prove the caller owns an active policy before an invitation is issued.
  #
  #   POST /api/policy_verifications         -> validate the policy + send a code
  #   POST /api/policy_verifications/verify  -> consume the code, issue the
  #                                             Rhino invitation token
  #
  # The client then completes registration through Rhino's
  # `POST /api/auth/register`, which creates the account and the membership.
  class PolicyVerificationsController < ApplicationController
    POLICY_NOT_FOUND = "Policy number not found in active records."

    # POST /api/policy_verifications
    def create
      policy = find_active_policy(params[:policy_number])
      return render_policy_not_found if policy.nil?

      errors = applicant_errors(policy)
      return render_errors(errors) if errors.any?

      invitation = nil
      challenge = nil
      OrganizationInvitation.transaction do
        invitation = OrganizationInvitation.issue_for!(
          organization: policy.organization,
          email: applicant_email,
          role: policyholder_role!,
          metadata: applicant_metadata(policy)
        )
        challenge = OtpChallenge.issue!(
          email: applicant_email,
          organization: policy.organization,
          insurance_policy: policy
        )
      end

      Audit::Recorder.call(
        organization: policy.organization,
        action: "policy_verification_requested",
        category: "authentication",
        target_object: "InsurancePolicy##{policy.id}",
        severity: "info",
        ip_address: request.remote_ip,
        metadata: { "policy_number" => policy.policy_number,
                    "invitation_id" => invitation.id }
      )

      render json: {
        email: applicant_email,
        organization_slug: policy.organization.slug,
        policy_number: policy.policy_number,
        policy: policy_payload(policy),
        otp_required: true,
        otp_delivery: challenge.delivery_mode,
        message: "We sent a 6-digit verification code to #{applicant_email}."
      }, status: :created
    end

    # POST /api/policy_verifications/verify
    def verify
      email = applicant_email
      challenge = OtpChallenge.latest_for(email)

      if challenge.nil?
        return render_errors({ code: [ "No pending verification for this address." ] })
      end

      outcome = challenge.verify!(params[:code].to_s.strip)
      return render_failure(outcome) unless outcome == :ok

      policy = challenge.insurance_policy
      invitation = OrganizationInvitation.issue_for!(
        organization: challenge.organization,
        email: email,
        role: policyholder_role!,
        metadata: { "insurance_policy_id" => policy.id,
                    "policy_number" => policy.policy_number }
      )

      Audit::Recorder.call(
        organization: challenge.organization,
        action: "policy_ownership_verified",
        category: "authentication",
        target_object: "InsurancePolicy##{policy.id}",
        severity: "info",
        ip_address: request.remote_ip,
        metadata: { "policy_number" => policy.policy_number,
                    "invitation_id" => invitation.id }
      )

      render json: {
        verified: true,
        email: email,
        organization_slug: challenge.organization.slug,
        policy_number: policy.policy_number,
        # Rhino's `POST /api/auth/register` consumes this token. The token is the
        # only credential needed to finish onboarding, so it is returned once.
        invitation_token: invitation.token,
        message: "Policy verified. Finish creating your account to continue."
      }, status: :ok
    end

    private

    def find_active_policy(policy_number)
      number = policy_number.to_s.strip
      return nil if number.empty?

      InsurancePolicy.where(status: "active").find_by(policy_number: number)
    end

    def applicant_email
      params[:email].to_s.strip.downcase
    end

    def applicant_name
      params[:full_name].to_s.strip
    end

    def applicant_errors(policy)
      errors = {}
      errors[:full_name] = [ "is required" ] if applicant_name.blank?
      errors[:email] = [ "is required" ] if applicant_email.blank?
      return errors if errors.any?

      if User.exists?(email: applicant_email)
        errors[:email] = [ "already has an account. Sign in instead." ]
      end

      owner = policy.user
      if owner&.email.present? && owner.email.downcase != applicant_email
        errors[:email] = [ "does not match the address on the policy." ]
      end

      if owner&.date_of_birth.present? && date_of_birth.present? && owner.date_of_birth != date_of_birth
        errors[:date_of_birth] = [ "does not match our records." ]
      end

      errors
    end

    def date_of_birth
      value = params[:date_of_birth].presence
      return nil if value.blank?

      Date.parse(value.to_s)
    rescue ArgumentError, TypeError
      nil
    end

    def applicant_metadata(policy)
      {
        "insurance_policy_id" => policy.id,
        "policy_number" => policy.policy_number,
        "full_name" => applicant_name,
        "first_name" => applicant_name.split(" ", 2).first,
        "last_name" => applicant_name.split(" ", 2).second,
        "date_of_birth" => date_of_birth&.iso8601,
        "phone_number" => params[:phone_number].presence,
        "city" => params[:city].presence,
        "state" => params[:state].presence,
        "postal_code" => params[:postal_code].presence
      }.compact
    end

    def policyholder_role!
      Role.find_or_create_by!(slug: "policyholder") do |role|
        role.name = "Policyholder"
        role.description = "Vehicle owner who files and tracks their own insurance claims."
      end
    end

    # The verified policy summary the registration screen renders next to the
    # code form (keys mirror the handoff data contract for /register).
    def policy_payload(policy)
      {
        "id" => policy.id,
        "policy_number" => policy.policy_number,
        "vehicle_vin" => policy.vehicle_vin,
        "vehicle_make_model_year" => policy.vehicle_make_model_year,
        "deductible" => policy.deductible&.to_f,
        "status" => policy.status,
        "effective_date" => policy.effective_date&.iso8601,
        "expiration_date" => policy.expiration_date&.iso8601
      }
    end

    def render_policy_not_found
      render_errors({ policy_number: [ POLICY_NOT_FOUND ] })
    end

    def render_errors(errors)
      render json: { errors: errors }, status: :unprocessable_entity
    end

    def render_failure(outcome)
      message = {
        consumed: "This code has already been used.",
        expired: "This code has expired. Request a new one.",
        locked_out: "Too many incorrect attempts. Request a new code.",
        invalid: "That verification code is not correct."
      }.fetch(outcome, "Verification failed.")

      render_errors({ code: [ message ] })
    end
  end
end
