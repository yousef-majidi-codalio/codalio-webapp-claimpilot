# frozen_string_literal: true

# End-of-shift lock release (Extra E10, AC-83, AC-119).
#
# A file claimed by an adjuster who went home must return to the shared
# unassigned queue. Scheduling: Solid Queue's recurring configuration runs this
# at 18:00 in the organization's shift time zone (config/recurring.yml); the
# `force:` flag is used by the manual "release stale locks" endpoint, which
# ignores the shift window.
class ShiftEndLockReleaseJob < ApplicationJob
  queue_as :default

  SHIFT_END_HOUR = 18

  def perform(force: false, now: Time.current)
    return 0 unless force || after_shift_end?(now)

    released = 0
    Claim.where.not(locked_by_email: nil).find_each do |claim|
      claim.with_lock do
        next if claim.locked_by_email.nil?

        Audit::Recorder.call(
          organization: claim.organization,
          claim: claim,
          action: "claim_lock_released_shift_end",
          category: "adjudication",
          target_object: "Claim##{claim.id}",
          severity: "info",
          metadata: { "released_from" => claim.locked_by_email,
                      "lock_expires_at" => claim.lock_expires_at }
        )

        claim.update_columns(
          locked_by_email: nil,
          locked_by_name: nil,
          locked_at: nil,
          lock_expires_at: nil,
          handoff_notes: claim.handoff_notes.presence ||
                         "Automatically returned to the shared queue at shift end."
        )
      end
      released += 1
    end

    if ClaimsWorker::Client.configured?
      begin
        ClaimsWorker::Client.new.release_stale_locks(force: force)
      rescue ClaimsWorker::Client::Error => e
        Rails.logger.warn("[ClaimPilot] claims-worker release_stale_locks failed: #{e.message}")
      end
    end

    released
  end

  private

  def after_shift_end?(now)
    now.hour >= SHIFT_END_HOUR
  end
end
