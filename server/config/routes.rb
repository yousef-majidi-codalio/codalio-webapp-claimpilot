Rails.application.routes.draw do
  # Health check for load balancers and uptime monitors.
  get "up" => "rails/health#show", as: :rails_health_check

  # ---------------------------------------------------------------------------
  # Public (no organization, no token): policy-ownership verification for
  # self-service onboarding (Extra E2 / AC-26..AC-28, AC-111, AC-136).
  #
  # These routes never create an account or issue a session — Rhino owns that.
  # They validate the policy, send the 6-digit code and hand back the invitation
  # token that `POST /api/auth/register` consumes.
  # ---------------------------------------------------------------------------
  scope "api", defaults: { format: :json } do
    post "policy_verifications", to: "api/policy_verifications#create"
    post "policy_verifications/verify", to: "api/policy_verifications#verify"
  end

  # ---------------------------------------------------------------------------
  # Tenant-scoped, non-CRUD endpoints. Every controller includes TenantContext,
  # which resolves the organization from the slug and verifies membership.
  # ---------------------------------------------------------------------------
  scope "api/:organization", defaults: { format: :json } do
    # Claims: submission pipeline and adjudication actions (Extras E8-E12)
    post "claims/release_stale_locks", to: "api/claims_actions#release_stale_locks"
    post "claims/:id/submit", to: "api/claims_actions#submit"
    post "claims/:id/lock", to: "api/claims_actions#lock"
    post "claims/:id/unlock", to: "api/claims_actions#unlock"
    post "claims/:id/assign", to: "api/claims_actions#assign"
    post "claims/:id/disposition", to: "api/claims_actions#disposition"
    post "claims/:id/phi_unlock", to: "api/claims_actions#phi_unlock"
    post "claims/:id/phi_lock", to: "api/claims_actions#phi_lock"
    post "claims/:id/loaner_request", to: "api/claims_actions#loaner_request"
    post "claims/:id/retry_deductible", to: "api/claims_actions#retry_deductible"

    # STP rule governance (Extra E15)
    post "stp_policy_rules/:id/verify_and_commit", to: "api/stp_rules#verify_and_commit"

    # AI capabilities (one tenant-scoped route per declared API contract).
    # Document extraction runs in this app; fraud scoring is delegated to the
    # `fraud-scoring-agent` service over the shared service token.
    post "claims/:claim_id/documents/:document_id/extract",
         to: "api/claim_intelligence#extract_document"
    get "claims/:claim_id/documents/:document_id/extraction",
        to: "api/claim_intelligence#show_extraction"
    post "claims/:claim_id/fraud-assessment", to: "api/claim_intelligence#create_fraud_assessment"
    get "claims/:claim_id/fraud-assessment", to: "api/claim_intelligence#show_fraud_assessment"
    post "claims/:claim_id/stp-evaluate", to: "api/claim_intelligence#evaluate_stp"

    # Operations analytics + CSV export (Extra E14)
    get "analytics/operations", to: "api/analytics#operations"
    get "analytics/claims.csv", to: "api/analytics#claims_csv"
    get "analytics/queue", to: "api/analytics#queue"
  end

  # Rhino draws every registered model's CRUD routes from config/initializers/rhino.rb.
end
