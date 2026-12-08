# frozen_string_literal: true


Role.find_or_create_by!(slug: 'policyholder') do |r|
  r.name = 'Policyholder'
  r.description = 'Vehicle owner who files and tracks their own insurance claims.'
end

Role.find_or_create_by!(slug: 'adjuster') do |r|
  r.name = 'Claims Adjuster'
  r.description = 'Claims professional who works the shared queue and adjudicates assigned claims.'
end

Role.find_or_create_by!(slug: 'claims_manager') do |r|
  r.name = 'Claims Operations Manager'
  r.description = 'Operations lead who configures auto-approval rules, monitors analytics, and audits compliance.'
end
