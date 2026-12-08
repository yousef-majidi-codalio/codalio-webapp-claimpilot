# frozen_string_literal: true


org = Organization.find_or_create_by!(slug: 'demo-org') do |o|
  o.name = 'Demo Organization'
end

# Policyholder
policyholder_user = User.find_or_create_by!(email: 'policyholder@demo.com') do |u|
  u.password = 'password'
end
policyholder_role = Role.find_by!(slug: 'policyholder')
UserRole.find_or_create_by!(
  user: policyholder_user,
  organization: org,
  role: policyholder_role
) do |ur|
  ur.permissions = [
        'claim_documents.destroy',
        'claim_documents.index',
        'claim_documents.show',
        'claim_documents.store',
        'claim_line_items.index',
        'claim_line_items.show',
        'claims.index',
        'claims.show',
        'claims.store',
        'claims.update',
        'document_extractions.index',
        'document_extractions.show',
        'fraud_assessments.index',
        'fraud_assessments.show',
        'insurance_policies.index',
        'insurance_policies.show',
        'insurance_policies.update',
        'repair_shops.index',
        'repair_shops.show',
        'settlements.index',
        'settlements.show'
      ]
end

# Claims Adjuster
adjuster_user = User.find_or_create_by!(email: 'adjuster@demo.com') do |u|
  u.password = 'password'
end
adjuster_role = Role.find_by!(slug: 'adjuster')
UserRole.find_or_create_by!(
  user: adjuster_user,
  organization: org,
  role: adjuster_role
) do |ur|
  ur.permissions = [
        'claim_documents.index',
        'claim_documents.show',
        'claim_documents.update',
        'claim_line_items.destroy',
        'claim_line_items.index',
        'claim_line_items.show',
        'claim_line_items.store',
        'claim_line_items.update',
        'claims.index',
        'claims.show',
        'claims.update',
        'document_extractions.index',
        'document_extractions.show',
        'document_extractions.update',
        'fraud_assessments.index',
        'fraud_assessments.show',
        'insurance_policies.index',
        'insurance_policies.show',
        'repair_shops.index',
        'repair_shops.show',
        'settlements.index',
        'settlements.show',
        'settlements.update',
        'stp_policy_rules.index',
        'stp_policy_rules.show'
      ]
end

# Claims Operations Manager
claims_manager_user = User.find_or_create_by!(email: 'claims_manager@demo.com') do |u|
  u.password = 'password'
end
claims_manager_role = Role.find_by!(slug: 'claims_manager')
UserRole.find_or_create_by!(
  user: claims_manager_user,
  organization: org,
  role: claims_manager_role
) do |ur|
  ur.permissions = [
        'audit_logs.index',
        'audit_logs.show',
        'claim_documents.destroy',
        'claim_documents.index',
        'claim_documents.show',
        'claim_documents.store',
        'claim_documents.update',
        'claim_line_items.destroy',
        'claim_line_items.index',
        'claim_line_items.show',
        'claim_line_items.store',
        'claim_line_items.update',
        'claims.destroy',
        'claims.index',
        'claims.show',
        'claims.store',
        'claims.update',
        'document_extractions.destroy',
        'document_extractions.index',
        'document_extractions.show',
        'document_extractions.store',
        'document_extractions.update',
        'fraud_assessments.index',
        'fraud_assessments.show',
        'fraud_assessments.store',
        'fraud_assessments.update',
        'insurance_policies.destroy',
        'insurance_policies.index',
        'insurance_policies.show',
        'insurance_policies.store',
        'insurance_policies.update',
        'repair_shops.destroy',
        'repair_shops.index',
        'repair_shops.show',
        'repair_shops.store',
        'repair_shops.update',
        'settlements.destroy',
        'settlements.index',
        'settlements.show',
        'settlements.store',
        'settlements.update',
        'stp_policy_rules.destroy',
        'stp_policy_rules.index',
        'stp_policy_rules.show',
        'stp_policy_rules.store',
        'stp_policy_rules.update'
      ]
end
