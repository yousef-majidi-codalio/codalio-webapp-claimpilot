# frozen_string_literal: true

# Background fraud scoring for a submitted claim (Extra E7).
#
# The submit pipeline scores inline for the 8-second STP budget; this job exists
# so a re-score can be queued independently (bulk re-evaluation, retry after an
# agent outage).
class FraudScoringJob < ApplicationJob
  queue_as :default

  def perform(claim_id)
    claim = Claim.find_by(id: claim_id)
    return if claim.nil?

    FraudScoring::Evaluator.call(claim)
  end
end
