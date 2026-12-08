# This file is auto-generated from the current state of the database. Instead
# of editing this file, please use the migrations feature of Active Record to
# incrementally modify your database, and then regenerate this schema definition.
#
# This file is the source Rails uses to define your schema when running `bin/rails
# db:schema:load`. When creating a new database, `bin/rails db:schema:load` tends to
# be faster and is potentially less error prone than running all of your
# migrations from scratch. Old migrations may fail to apply correctly if those
# migrations use external dependencies or application code.
#
# It's strongly recommended that you check this file into your version control system.

ActiveRecord::Schema[8.1].define(version: 2026_12_07_200000) do
  # These are extensions that must be enabled in order to support this database
  enable_extension "pg_catalog.plpgsql"

  create_table "audit_logs", force: :cascade do |t|
    t.bigint "organization_id", null: false
    t.bigint "claim_id"
    t.bigint "user_id"
    t.string "action"
    t.string "category"
    t.string "target_object"
    t.text "justification"
    t.boolean "phi_accessed"
    t.string "ip_address"
    t.string "severity", default: "info"
    t.string "record_hash"
    t.datetime "timestamp"
    t.json "metadata_json"
    t.datetime "discarded_at"
    t.datetime "created_at", null: false
    t.datetime "updated_at", null: false
    t.index ["claim_id"], name: "index_audit_logs_on_claim_id"
    t.index ["discarded_at"], name: "index_audit_logs_on_discarded_at"
    t.index ["organization_id"], name: "index_audit_logs_on_organization_id"
    t.index ["user_id"], name: "index_audit_logs_on_user_id"
  end

  create_table "claim_documents", force: :cascade do |t|
    t.bigint "organization_id", null: false
    t.bigint "claim_id"
    t.string "document_type"
    t.string "file_name"
    t.string "file_url"
    t.integer "file_size"
    t.string "mime_type"
    t.boolean "is_phi"
    t.string "extraction_status", default: "pending"
    t.datetime "exif_captured_at"
    t.decimal "exif_latitude", precision: 10, scale: 6
    t.decimal "exif_longitude", precision: 10, scale: 6
    t.string "perceptual_hash"
    t.datetime "uploaded_at"
    t.datetime "discarded_at"
    t.datetime "created_at", null: false
    t.datetime "updated_at", null: false
    t.text "extracted_text"
    t.text "phi_payload_ciphertext"
    t.integer "image_width"
    t.integer "image_height"
    t.index ["claim_id"], name: "index_claim_documents_on_claim_id"
    t.index ["discarded_at"], name: "index_claim_documents_on_discarded_at"
    t.index ["organization_id"], name: "index_claim_documents_on_organization_id"
  end

  create_table "claim_line_items", force: :cascade do |t|
    t.bigint "organization_id", null: false
    t.bigint "claim_id"
    t.bigint "claim_document_id"
    t.integer "line_number"
    t.string "category"
    t.string "description"
    t.string "part_number"
    t.string "part_type"
    t.string "quantity_label"
    t.decimal "part_cost", precision: 12, scale: 2
    t.decimal "labor_hours", precision: 8, scale: 2
    t.decimal "labor_rate", precision: 10, scale: 2
    t.decimal "labor_cost", precision: 12, scale: 2
    t.decimal "paint_materials_cost", precision: 12, scale: 2
    t.decimal "sales_tax", precision: 12, scale: 2
    t.decimal "amount", precision: 12, scale: 2
    t.decimal "benchmark_amount", precision: 12, scale: 2
    t.decimal "variance_percent", precision: 8, scale: 2
    t.float "confidence_score"
    t.boolean "verified"
    t.datetime "discarded_at"
    t.datetime "created_at", null: false
    t.datetime "updated_at", null: false
    t.index ["claim_document_id"], name: "index_claim_line_items_on_claim_document_id"
    t.index ["claim_id"], name: "index_claim_line_items_on_claim_id"
    t.index ["discarded_at"], name: "index_claim_line_items_on_discarded_at"
    t.index ["organization_id"], name: "index_claim_line_items_on_organization_id"
  end

  create_table "claims", force: :cascade do |t|
    t.bigint "organization_id", null: false
    t.bigint "insurance_policy_id"
    t.bigint "user_id"
    t.string "claim_number"
    t.string "claimant_name"
    t.string "vehicle_description"
    t.string "vehicle_vin"
    t.date "incident_date"
    t.string "incident_time"
    t.string "safety_status", default: "safe_no_injury"
    t.string "incident_type"
    t.string "claim_type"
    t.string "damage_category"
    t.string "incident_location"
    t.decimal "incident_latitude", precision: 10, scale: 6
    t.decimal "incident_longitude", precision: 10, scale: 6
    t.text "incident_description"
    t.boolean "is_drivable", default: true
    t.string "status", default: "draft"
    t.decimal "total_claimed_amount", precision: 12, scale: 2
    t.decimal "approved_settlement_amount", precision: 12, scale: 2
    t.decimal "deductible_amount", precision: 12, scale: 2
    t.boolean "stp_eligible"
    t.string "stp_disqualification_reason"
    t.integer "fraud_score"
    t.string "risk_tier"
    t.boolean "fraud_agent_failed"
    t.boolean "phi_present"
    t.string "assigned_adjuster_email"
    t.bigint "repair_shop_id"
    t.string "locked_by_email"
    t.string "locked_by_name"
    t.datetime "locked_at"
    t.datetime "lock_expires_at"
    t.text "handoff_notes"
    t.text "adjuster_notes"
    t.string "denial_reason_code"
    t.string "disposition"
    t.datetime "sla_due_at"
    t.datetime "submitted_at"
    t.datetime "decided_at"
    t.datetime "resolved_at"
    t.datetime "discarded_at"
    t.datetime "created_at", null: false
    t.datetime "updated_at", null: false
    t.index ["claim_number"], name: "index_claims_on_claim_number", unique: true
    t.index ["discarded_at"], name: "index_claims_on_discarded_at"
    t.index ["insurance_policy_id"], name: "index_claims_on_insurance_policy_id"
    t.index ["organization_id"], name: "index_claims_on_organization_id"
    t.index ["repair_shop_id"], name: "index_claims_on_repair_shop_id"
    t.index ["user_id"], name: "index_claims_on_user_id"
  end

  create_table "document_extractions", force: :cascade do |t|
    t.bigint "organization_id", null: false
    t.bigint "claim_document_id"
    t.json "extracted_data_json"
    t.string "extracted_vin"
    t.decimal "extracted_estimate_total", precision: 12, scale: 2
    t.float "confidence_score"
    t.string "extraction_status", default: "pending"
    t.integer "line_item_count"
    t.datetime "parsed_at"
    t.datetime "discarded_at"
    t.datetime "created_at", null: false
    t.datetime "updated_at", null: false
    t.index ["claim_document_id"], name: "index_document_extractions_on_claim_document_id"
    t.index ["discarded_at"], name: "index_document_extractions_on_discarded_at"
    t.index ["organization_id"], name: "index_document_extractions_on_organization_id"
  end

  create_table "fraud_assessments", force: :cascade do |t|
    t.bigint "organization_id", null: false
    t.bigint "claim_id"
    t.integer "fraud_score"
    t.string "risk_tier"
    t.json "anomaly_flags"
    t.json "assessment_details_json"
    t.json "feature_contributions"
    t.string "stp_recommendation"
    t.string "recommended_action"
    t.text "evaluation_summary"
    t.string "agent_status", default: "completed"
    t.datetime "evaluated_at"
    t.datetime "discarded_at"
    t.datetime "created_at", null: false
    t.datetime "updated_at", null: false
    t.index ["claim_id"], name: "index_fraud_assessments_on_claim_id"
    t.index ["discarded_at"], name: "index_fraud_assessments_on_discarded_at"
    t.index ["organization_id"], name: "index_fraud_assessments_on_organization_id"
  end

  create_table "insurance_policies", force: :cascade do |t|
    t.bigint "organization_id", null: false
    t.bigint "user_id"
    t.string "policy_number"
    t.string "vehicle_vin"
    t.string "vehicle_make_model_year"
    t.decimal "coverage_limit", precision: 12, scale: 2
    t.decimal "deductible", precision: 12, scale: 2
    t.decimal "comprehensive_deductible", precision: 12, scale: 2
    t.decimal "medpay_limit", precision: 12, scale: 2
    t.string "rental_coverage"
    t.string "status", default: "active"
    t.date "effective_date"
    t.date "expiration_date"
    t.string "payment_method_type"
    t.string "payment_method_label"
    t.string "payment_method_expires"
    t.boolean "payment_method_verified"
    t.boolean "stp_consent", default: true
    t.bigint "repair_shop_id"
    t.datetime "discarded_at"
    t.datetime "created_at", null: false
    t.datetime "updated_at", null: false
    t.index ["discarded_at"], name: "index_insurance_policies_on_discarded_at"
    t.index ["organization_id"], name: "index_insurance_policies_on_organization_id"
    t.index ["repair_shop_id"], name: "index_insurance_policies_on_repair_shop_id"
    t.index ["user_id"], name: "index_insurance_policies_on_user_id"
  end

  create_table "org_role_permissions", force: :cascade do |t|
    t.bigint "organization_id", null: false
    t.bigint "role_id", null: false
    t.json "permissions", default: []
    t.datetime "created_at", null: false
    t.datetime "updated_at", null: false
    t.index ["organization_id", "role_id"], name: "index_org_role_permissions_on_org_role", unique: true
    t.index ["organization_id"], name: "index_org_role_permissions_on_organization_id"
    t.index ["role_id"], name: "index_org_role_permissions_on_role_id"
  end

  create_table "organization_invitations", force: :cascade do |t|
    t.bigint "organization_id"
    t.bigint "role_id"
    t.bigint "invited_by_id"
    t.string "email", null: false
    t.string "token", null: false
    t.string "status", default: "pending", null: false
    t.string "route_group"
    t.jsonb "metadata", default: {}, null: false
    t.datetime "expires_at"
    t.datetime "accepted_at"
    t.datetime "created_at", null: false
    t.datetime "updated_at", null: false
    t.index ["email", "organization_id", "status"], name: "idx_on_email_organization_id_status_1ff665f903"
    t.index ["invited_by_id"], name: "index_organization_invitations_on_invited_by_id"
    t.index ["organization_id"], name: "index_organization_invitations_on_organization_id"
    t.index ["role_id"], name: "index_organization_invitations_on_role_id"
    t.index ["token"], name: "index_organization_invitations_on_token", unique: true
  end

  create_table "organizations", force: :cascade do |t|
    t.string "name", null: false
    t.string "slug", null: false
    t.text "description"
    t.datetime "created_at", null: false
    t.datetime "updated_at", null: false
    t.index ["slug"], name: "index_organizations_on_slug", unique: true
  end

  create_table "otp_challenges", force: :cascade do |t|
    t.string "email", null: false
    t.string "code_digest", null: false
    t.bigint "organization_id", null: false
    t.bigint "insurance_policy_id", null: false
    t.datetime "expires_at", null: false
    t.datetime "consumed_at"
    t.integer "attempts", default: 0, null: false
    t.datetime "created_at", null: false
    t.datetime "updated_at", null: false
    t.index ["email", "consumed_at"], name: "index_otp_challenges_on_email_and_consumed_at"
    t.index ["insurance_policy_id"], name: "index_otp_challenges_on_insurance_policy_id"
    t.index ["organization_id"], name: "index_otp_challenges_on_organization_id"
  end

  create_table "phi_access_grants", force: :cascade do |t|
    t.bigint "organization_id", null: false
    t.bigint "claim_id", null: false
    t.bigint "user_id", null: false
    t.string "justification", null: false
    t.string "mfa_code_digest"
    t.datetime "expires_at", null: false
    t.datetime "created_at", null: false
    t.datetime "updated_at", null: false
    t.index ["claim_id", "user_id"], name: "index_phi_access_grants_on_claim_user", unique: true
    t.index ["claim_id"], name: "index_phi_access_grants_on_claim_id"
    t.index ["organization_id"], name: "index_phi_access_grants_on_organization_id"
    t.index ["user_id"], name: "index_phi_access_grants_on_user_id"
  end

  create_table "repair_shops", force: :cascade do |t|
    t.bigint "organization_id", null: false
    t.string "name"
    t.string "certification_number"
    t.string "partner_code"
    t.string "certification_status", default: "Active"
    t.string "contact_name"
    t.string "contact_email"
    t.string "phone_number"
    t.string "street_address"
    t.string "city"
    t.string "state"
    t.string "postal_code"
    t.string "payout_account_token"
    t.decimal "rating", precision: 3, scale: 1
    t.integer "review_count", default: 0
    t.decimal "distance_miles", precision: 5, scale: 1
    t.string "next_bay_slot"
    t.json "tags"
    t.json "badges"
    t.boolean "accepts_rtp", default: true
    t.decimal "hourly_labor_rate", precision: 10, scale: 2
    t.datetime "discarded_at"
    t.datetime "created_at", null: false
    t.datetime "updated_at", null: false
    t.index ["discarded_at"], name: "index_repair_shops_on_discarded_at"
    t.index ["organization_id"], name: "index_repair_shops_on_organization_id"
  end

  create_table "roles", force: :cascade do |t|
    t.string "name", null: false
    t.string "slug", null: false
    t.text "description"
    t.datetime "created_at", null: false
    t.datetime "updated_at", null: false
    t.index ["slug"], name: "index_roles_on_slug", unique: true
  end

  create_table "settlements", force: :cascade do |t|
    t.bigint "organization_id", null: false
    t.bigint "claim_id"
    t.decimal "approved_amount", precision: 12, scale: 2
    t.decimal "deductible_applied", precision: 12, scale: 2
    t.decimal "net_payout", precision: 12, scale: 2
    t.string "payment_method"
    t.string "payment_status", default: "pending"
    t.datetime "processed_at"
    t.bigint "repair_shop_id"
    t.string "disbursement_type"
    t.string "disbursement_reference"
    t.string "deductible_charge_reference"
    t.string "work_order_number"
    t.datetime "discarded_at"
    t.datetime "created_at", null: false
    t.datetime "updated_at", null: false
    t.index ["claim_id"], name: "index_settlements_on_claim_id"
    t.index ["discarded_at"], name: "index_settlements_on_discarded_at"
    t.index ["organization_id"], name: "index_settlements_on_organization_id"
    t.index ["repair_shop_id"], name: "index_settlements_on_repair_shop_id"
  end

  create_table "stp_policy_rules", force: :cascade do |t|
    t.bigint "organization_id", null: false
    t.bigint "user_id"
    t.string "rule_code"
    t.string "rule_name"
    t.decimal "max_claim_amount", precision: 12, scale: 2
    t.integer "max_fraud_score", default: 29
    t.json "allowed_claim_types"
    t.boolean "is_active", default: true
    t.boolean "requires_secondary_approval"
    t.string "last_revised_by"
    t.datetime "discarded_at"
    t.datetime "created_at", null: false
    t.datetime "updated_at", null: false
    t.index ["discarded_at"], name: "index_stp_policy_rules_on_discarded_at"
    t.index ["organization_id"], name: "index_stp_policy_rules_on_organization_id"
    t.index ["user_id"], name: "index_stp_policy_rules_on_user_id"
  end

  create_table "user_roles", force: :cascade do |t|
    t.bigint "user_id", null: false
    t.bigint "organization_id"
    t.bigint "role_id", null: false
    t.string "route_group"
    t.json "permissions", default: []
    t.json "granted_permissions", default: []
    t.json "denied_permissions", default: []
    t.datetime "created_at", null: false
    t.datetime "updated_at", null: false
    t.index "user_id, COALESCE(organization_id, (0)::bigint), role_id, COALESCE(route_group, ''::character varying)", name: "index_user_roles_on_user_org_role_group", unique: true
    t.index ["organization_id"], name: "index_user_roles_on_organization_id"
    t.index ["role_id"], name: "index_user_roles_on_role_id"
    t.index ["user_id"], name: "index_user_roles_on_user_id"
  end

  create_table "users", force: :cascade do |t|
    t.string "name", null: false
    t.string "email", null: false
    t.string "password_digest", null: false
    t.datetime "created_at", null: false
    t.datetime "updated_at", null: false
    t.string "api_token"
    t.string "first_name"
    t.string "last_name"
    t.date "date_of_birth"
    t.string "phone_number"
    t.string "city"
    t.string "state"
    t.string "postal_code"
    t.boolean "phi_certified", default: false, null: false
    t.boolean "profile_completed", default: false, null: false
    t.datetime "otp_verified_at"
    t.index ["api_token"], name: "index_users_on_api_token", unique: true
    t.index ["email"], name: "index_users_on_email", unique: true
  end

  add_foreign_key "audit_logs", "claims"
  add_foreign_key "audit_logs", "organizations"
  add_foreign_key "audit_logs", "users"
  add_foreign_key "claim_documents", "claims"
  add_foreign_key "claim_documents", "organizations"
  add_foreign_key "claim_line_items", "claim_documents"
  add_foreign_key "claim_line_items", "claims"
  add_foreign_key "claim_line_items", "organizations"
  add_foreign_key "claims", "insurance_policies"
  add_foreign_key "claims", "organizations"
  add_foreign_key "claims", "repair_shops"
  add_foreign_key "claims", "users"
  add_foreign_key "document_extractions", "claim_documents"
  add_foreign_key "document_extractions", "organizations"
  add_foreign_key "fraud_assessments", "claims"
  add_foreign_key "fraud_assessments", "organizations"
  add_foreign_key "insurance_policies", "organizations"
  add_foreign_key "insurance_policies", "repair_shops"
  add_foreign_key "insurance_policies", "users"
  add_foreign_key "org_role_permissions", "organizations"
  add_foreign_key "org_role_permissions", "roles"
  add_foreign_key "organization_invitations", "organizations"
  add_foreign_key "organization_invitations", "roles"
  add_foreign_key "organization_invitations", "users", column: "invited_by_id"
  add_foreign_key "otp_challenges", "insurance_policies"
  add_foreign_key "otp_challenges", "organizations"
  add_foreign_key "phi_access_grants", "claims"
  add_foreign_key "phi_access_grants", "organizations"
  add_foreign_key "phi_access_grants", "users"
  add_foreign_key "repair_shops", "organizations"
  add_foreign_key "settlements", "claims"
  add_foreign_key "settlements", "organizations"
  add_foreign_key "settlements", "repair_shops"
  add_foreign_key "stp_policy_rules", "organizations"
  add_foreign_key "stp_policy_rules", "users"
  add_foreign_key "user_roles", "organizations"
  add_foreign_key "user_roles", "roles"
  add_foreign_key "user_roles", "users"
end
