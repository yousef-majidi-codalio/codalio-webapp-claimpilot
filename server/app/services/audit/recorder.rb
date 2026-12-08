# frozen_string_literal: true

module Audit
  # Single writer for the immutable, hash-chained audit ledger (Extra E13).
  #
  # Every caller passes what happened; the recorder fills the request context
  # (actor, ip) when it is available and retries on a lost hash-chain race —
  # a unique index on record_hash is the backstop that makes the chain safe
  # under concurrent writes.
  class Recorder
    MAX_ATTEMPTS = 3

    def self.call(organization:, action:, claim: nil, user: nil, category: "claim",
                  target_object: nil, justification: nil, severity: "info",
                  phi_accessed: false, metadata: nil, ip_address: nil)
      org = organization || claim&.organization
      raise ArgumentError, "organization is required to record an audit entry" if org.nil?

      attempts = 0
      begin
        AuditLog.create!(
          organization_id: org.id,
          claim_id: claim&.id,
          user_id: (user || Rhino.context.user)&.id,
          action: action,
          category: category,
          target_object: target_object,
          justification: justification,
          severity: severity,
          phi_accessed: phi_accessed,
          ip_address: ip_address,
          metadata_json: metadata
        )
      rescue ActiveRecord::RecordNotUnique
        attempts += 1
        retry if attempts < MAX_ATTEMPTS
        raise
      end
    end
  end
end
