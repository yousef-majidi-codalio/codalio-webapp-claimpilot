# frozen_string_literal: true

# Background extraction runner (Extra E6, AC-34).
#
# Only this worker (or the submit pipeline) may drive extraction — the API never
# exposes a "parse this" endpoint that a policyholder could call directly.
class DocumentExtractionJob < ApplicationJob
  queue_as :default

  MAX_EXTRACTIONS_PER_CLAIM = 20

  def perform(claim_document_id)
    document = ClaimDocument.find_by(id: claim_document_id)
    return if document.nil?
    return unless %w[pending queued failed].include?(document.extraction_status)
    return if document.claim.nil?

    if DocumentExtraction.where(claim_document_id: document.claim_id).count >= MAX_EXTRACTIONS_PER_CLAIM
      Rails.logger.warn(
        "[ClaimPilot] claim #{document.claim_id} hit the #{MAX_EXTRACTIONS_PER_CLAIM} parse limit; " \
        "skipping document #{document.id}"
      )
      return
    end

    DocumentParsing::Pipeline.call(document)
  end
end
