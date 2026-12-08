# frozen_string_literal: true

module Api
  # Operations analytics + CSV export (Extra E14, AC-58..AC-60).
  #
  # Everything is computed server side from the tenant-scoped claim relation; a
  # claims manager (or an adjuster for their own queue) is the only caller.
  class AnalyticsController < ApplicationController
    include TenantContext

    before_action :require_manager!

    # GET /api/:organization/analytics/operations
    def operations
      render json: report.call, status: :ok
    end

    # GET /api/:organization/analytics/claims.csv
    def claims_csv
      send_data report.to_csv,
                filename: "claims-#{Date.current}.csv",
                type: "text/csv",
                disposition: "attachment"
    end

    # GET /api/:organization/analytics/queue
    def queue
      claims = ClaimQueue::Prioritizer.call(Rhino.query(Claim), user: current_user)
      prioritizer = ClaimQueue::Prioritizer.new(Rhino.query(Claim), user: current_user)

      render json: {
        counts: prioritizer.counts,
        claims: claims.limit(100).map do |claim|
          ClaimSerializer.call(claim).merge("id" => claim.id)
        end
      }, status: :ok
    end

    private

    def require_manager!
      return if role_slug.to_s == "claims_manager"

      render json: { message: "This action is unauthorized." }, status: :forbidden
    end

    def report
      @report ||= Analytics::OperationsReport.new(Rhino.query(Claim), filters: filter_params)
    end

    def filter_params
      {
        date_from: params[:date_from].presence,
        date_to: params[:date_to].presence,
        team: params[:team].presence,
        claim_type: params[:claim_type].presence,
        severity: params[:severity].presence
      }
    end
  end
end
