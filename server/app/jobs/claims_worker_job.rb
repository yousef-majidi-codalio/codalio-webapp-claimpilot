# frozen_string_literal: true

# Hands one claim to the Python claims-worker service for an independent parse,
# fraud score and auto-approval evaluation (`.codalio/service-plan.json`).
#
# The in-app pipeline stays authoritative for the 8-second STP budget; this job
# runs off that path, so an escalated claim also has the worker's extraction and
# verdict stored under its own job id for the adjuster to compare. It is a no-op
# when CLAIMS_WORKER_URL is not configured, so the application runs unchanged
# without the service.
class ClaimsWorkerJob < ApplicationJob
  queue_as :default

  def perform(claim_id)
    return false unless ClaimsWorker::Client.configured?

    claim = Claim.find_by(id: claim_id)
    return false if claim.nil?

    ClaimsWorker::Client.submit(claim)
    true
  rescue ClaimsWorker::Client::Error => e
    Rails.logger.warn("[ClaimPilot] claims-worker submit failed for claim #{claim_id}: #{e.message}")
    false
  end
end
