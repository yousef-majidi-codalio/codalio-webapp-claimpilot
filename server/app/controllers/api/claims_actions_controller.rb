# frozen_string_literal: true

module Api
  # Non-CRUD claim actions — everything that is not a plain row edit:
  # submit, lock/unlock/assign, disposition, PHI unlock/lock, loaner request and
  # the deductible retry (Extras E8-E12).
  #
  # Every action resolves the tenant through TenantContext, gates on the role
  # that may perform it, and writes to the immutable audit ledger.
  class ClaimsActionsController < ApplicationController
    include TenantContext

    before_action :set_claim, only: %i[submit lock unlock assign disposition phi_unlock phi_lock
                                       loaner_request retry_deductible]

    # POST /api/:organization/claims/:id/submit
    def submit
      return unless require_role!("policyholder", "claims_manager")
      return unless authorize_claim(:update?)

      result = Claims::Pipeline.call(@claim, user: current_user)
      render json: claim_payload(result.claim).merge("stp" => stp_payload(result.stp)), status: :ok
    end

    # POST /api/:organization/claims/:id/lock
    def lock
      return unless require_role!("adjuster", "claims_manager")

      holder_email = @claim.locked_by_email
      if holder_email.present? && !@claim.lock_expired? && holder_email != current_user.email
        return render json: {
          message: "This file is locked by #{@claim.locked_by_name || holder_email}."
        }, status: :conflict
      end

      @claim.with_lock do
        @claim.update!(
          locked_by_email: current_user.email,
          locked_by_name: current_user.full_name,
          locked_at: Time.current,
          lock_expires_at: Time.current + shift_length,
          assigned_adjuster_email: current_user.email,
          handoff_notes: nil
        )
      end

      audit("claim_locked", "Claim##{@claim.id}",
            { "expires_at" => @claim.lock_expires_at })
      render json: claim_payload(@claim.reload), status: :ok
    end

    # POST /api/:organization/claims/:id/unlock
    def unlock
      return unless require_role!("adjuster", "claims_manager")

      unless manager?
        return render_errors({ handoff_notes: [ "Handoff notes are required to release a file." ] }) if handoff_notes.blank?
        return render json: { message: "This file is held by another adjuster." }, status: :conflict if held_by_other?
      end

      @claim.with_lock do
        @claim.update!(
          locked_by_email: nil,
          locked_by_name: nil,
          locked_at: nil,
          lock_expires_at: nil,
          handoff_notes: handoff_notes.presence || @claim.handoff_notes
        )
      end

      audit("claim_released", "Claim##{@claim.id}", { "handoff_notes" => handoff_notes })
      render json: claim_payload(@claim.reload), status: :ok
    end

    # POST /api/:organization/claims/:id/assign  (claims managers only)
    def assign
      return unless require_role!("claims_manager")

      adjuster = User.find_by(email: params[:adjuster_email].to_s)
      return render_errors({ adjuster_email: [ "No such adjuster in this organization." ] }) if adjuster.nil?

      @claim.with_lock do
        @claim.update!(
          assigned_adjuster_email: adjuster.email,
          locked_by_email: adjuster.email,
          locked_by_name: adjuster.full_name,
          locked_at: Time.current,
          lock_expires_at: Time.current + shift_length
        )
      end

      audit("claim_reassigned", "Claim##{@claim.id}", { "adjuster_email" => adjuster.email })
      render json: claim_payload(@claim.reload), status: :ok
    end

    # POST /api/:organization/claims/release_stale_locks
    def release_stale_locks
      return unless require_role!("claims_manager")

      released = ShiftEndLockReleaseJob.perform_now(force: true)
      render json: { released: released }, status: :ok
    end

    # POST /api/:organization/claims/:id/disposition
    def disposition
      return unless require_role!("adjuster", "claims_manager")
      return unless authorize_claim(:update?)

      decision = params[:disposition].to_s
      return render_errors({ disposition: [ "Unknown disposition '#{decision}'." ] }) unless DISPOSITIONS.include?(decision)

      errors = disposition_validation(decision)
      return render_errors(errors) if errors.any?

      result = nil
      @claim.with_lock do
        result = apply_disposition(decision)
      end

      render json: claim_payload(@claim.reload).merge("settlement" => settlement_payload(result)),
             status: :ok
    end

    # POST /api/:organization/claims/:id/phi_unlock
    def phi_unlock
      return unless require_role!("adjuster", "claims_manager")
      return unless require_phi_certification!
      return render_errors({ justification: [ "A justification of at least 10 characters is required." ] }) if justification.length < 10
      return render_errors({ mfa_code: [ "A 6-digit verification code is required." ] }) unless mfa_code.match?(/\A\d{6}\z/)

      grant = nil
      PhiAccessGrant.transaction do
        grant = PhiAccessGrant.issue!(claim: @claim, user: current_user,
                                      justification: justification, mfa_code: mfa_code)
        Audit::Recorder.call(
          organization: organization, claim: @claim, user: current_user,
          action: "phi_records_unlocked", category: "phi_access",
          target_object: "Claim##{@claim.id}", severity: "warning", phi_accessed: true,
          justification: justification, ip_address: request.remote_ip,
          metadata: { "expires_at" => grant.expires_at, "grant_minutes" => PhiAccessGrant::GRANT_MINUTES }
        )
      end

      render json: {
        claim_id: @claim.id,
        unlocked: true,
        expires_at: grant.expires_at,
        expires_in_seconds: grant.expires_in_seconds,
        phi_documents: phi_payloads
      }, status: :ok
    end

    # POST /api/:organization/claims/:id/phi_lock
    def phi_lock
      return unless require_role!("adjuster", "claims_manager")

      PhiAccessGrant.revoke!(claim: @claim, user: current_user)
      audit("phi_records_locked", "Claim##{@claim.id}", {}, phi_accessed: true)
      render json: { claim_id: @claim.id, unlocked: false }, status: :ok
    end

    # POST /api/:organization/claims/:id/loaner_request
    def loaner_request
      return unless require_role!("policyholder", "claims_manager")
      return unless authorize_claim(:show?)

      audit("loaner_requested", "Claim##{@claim.id}", { "note" => params[:note].to_s })
      render json: { claim_id: @claim.id, loaner_requested: true }, status: :ok
    end

    # POST /api/:organization/claims/:id/retry_deductible
    def retry_deductible
      return unless require_role!("policyholder", "claims_manager")
      return unless authorize_claim(:update?)

      settlement = @claim.settlements.order(:id).last
      return render_errors({ base: [ "No settlement to charge." ] }) if settlement.nil?

      result = Payments::DeductibleCharger.call(settlement, claim: @claim, user: current_user)

      if result.failed?
        return render json: {
          message: result.message,
          payment_status: "failed",
          errors: { payment_method: [ result.message ] }
        }, status: :unprocessable_entity
      end

      reference = Settlements::Disbursement.call(settlement) if settlement.repair_shop
      settlement.update_columns(processed_at: Time.current)
      @claim.update_columns(status: "auto_approved", decided_at: Time.current)

      audit("deductible_retry_succeeded", "Settlement##{settlement.id}",
            { "reference" => result.reference, "gateway_mode" => result.mode })

      render json: claim_payload(@claim.reload).merge("settlement" => settlement_payload(reference)),
             status: :ok
    end

    private

    DISPOSITIONS = %w[approved counter_offered denied docs_requested siu_referral
                      risk_cleared].freeze

    def set_claim
      @claim = Rhino.query(Claim).find(params[:id])
    rescue ActiveRecord::RecordNotFound
      render json: { message: "Not found" }, status: :not_found
    end

    def authorize_claim(action)
      policy = ClaimPolicy.new(current_user, @claim)
      return true if policy.public_send(action)

      render json: { message: "This action is unauthorized." }, status: :forbidden
      false
    end

    def require_phi_certification!
      return true if current_user.phi_certified?

      render json: {
        message: "Bodily injury certification is required to view medical records."
      }, status: :forbidden
      false
    end

    def manager?
      role_slug.to_s == "claims_manager"
    end

    def held_by_other?
      @claim.locked_by_email.present? && !@claim.lock_expired? &&
        @claim.locked_by_email != current_user.email
    end

    def shift_length
      # Locks are released at shift end by ShiftEndLockReleaseJob; the expiry is
      # the safety net when the job has not run yet.
      8.hours
    end

    def handoff_notes
      params[:handoff_notes].to_s.strip
    end

    def justification
      params[:justification].to_s.strip
    end

    def mfa_code
      params[:mfa_code].to_s.strip
    end

    def disposition_validation(decision)
      errors = {}
      errors[:denial_reason_code] = [ "A policy reason code is required." ] if
        %w[denied counter_offered].include?(decision) && params[:denial_reason_code].blank?
      errors[:adjuster_notes] = [ "A narrative explanation is required." ] if
        %w[denied counter_offered docs_requested siu_referral risk_cleared].include?(decision) &&
        params[:adjuster_notes].to_s.strip.length < 10
      if decision == "approved" && params[:approved_amount].presence.to_d <= 0
        errors[:approved_amount] = [ "An approved amount greater than zero is required." ]
      end
      errors
    end

    def apply_disposition(decision)
      notes = params[:adjuster_notes].to_s.strip
      case decision
      when "approved"
        Settlements::AdjusterApprove.call(
          @claim,
          approved_amount: params[:approved_amount].presence.to_d,
          deductible_applied: params[:deductible_applied].presence,
          disbursement_type: params[:disbursement_type],
          user: current_user,
          notes: notes
        )
      when "counter_offered"
        @claim.update!(status: "counter_offered", disposition: decision,
                       approved_settlement_amount: params[:approved_amount].presence.to_d,
                       denial_reason_code: params[:denial_reason_code],
                       adjuster_notes: notes, decided_at: Time.current)
        audit("settlement_countered", "Claim##{@claim.id}", decision_metadata(notes))
        nil
      when "denied"
        @claim.update!(status: "denied", disposition: decision,
                       denial_reason_code: params[:denial_reason_code],
                       adjuster_notes: notes, decided_at: Time.current,
                       resolved_at: Time.current)
        audit("settlement_denied", "Claim##{@claim.id}", decision_metadata(notes))
        nil
      when "docs_requested"
        @claim.update!(status: "under_review", disposition: decision, adjuster_notes: notes,
                       sla_due_at: Time.current + 24.hours)
        audit("documents_requested", "Claim##{@claim.id}", decision_metadata(notes))
        nil
      when "siu_referral"
        @claim.update!(status: "siu_referred", disposition: decision, adjuster_notes: notes,
                       decided_at: Time.current)
        audit("referred_to_siu", "Claim##{@claim.id}", decision_metadata(notes))
        nil
      when "risk_cleared"
        @claim.update!(status: "risk_cleared", disposition: decision, adjuster_notes: notes,
                       fraud_agent_failed: false)
        audit("risk_cleared", "Claim##{@claim.id}", decision_metadata(notes))
        nil
      end
    end

    def decision_metadata(notes)
      {
        "reason_code" => params[:denial_reason_code],
        "narrative" => notes,
        "approved_amount" => params[:approved_amount]&.to_d&.to_f,
        "deductible_applied" => params[:deductible_applied]&.to_d&.to_f,
        "net_payout" => params[:net_payout]&.to_d&.to_f,
        "disbursement_type" => params[:disbursement_type]
      }
    end

    def audit(action, target, metadata, phi_accessed: false)
      Audit::Recorder.call(
        organization: organization, claim: @claim, user: current_user,
        action: action, category: "adjudication", target_object: target,
        severity: "info", phi_accessed: phi_accessed,
        ip_address: request.remote_ip, metadata: metadata
      )
    end

    def phi_payloads
      docs = @claim.claim_documents.where(is_phi: true)
      docs.map do |doc|
        {
          id: doc.id,
          document_type: doc.document_type,
          file_name: doc.file_name,
          decrypted_payload: doc.phi_payload
        }
      end
    end

    def claim_payload(claim)
      ClaimSerializer.call(claim, for_policyholder: role_slug.to_s == "policyholder")
                      .merge("id" => claim.id)
    end

    def stp_payload(stp)
      return { "evaluated" => false } if stp.nil?

      {
        "approved" => stp.approved?,
        "reasons" => stp.reasons,
        "rule_id" => stp.rule&.id,
        "rule_code" => stp.rule&.rule_code
      }
    end

    def settlement_payload(result)
      settlement = result.is_a?(Settlements::AdjusterApprove::Result) ? result.settlement : @claim.settlements.order(:id).last
      return nil if settlement.nil?

      settlement.reload
      settlement.as_rhino_json.merge("repair_shop" => settlement.rhino_computed_attributes["repair_shop"])
    end
  end
end
