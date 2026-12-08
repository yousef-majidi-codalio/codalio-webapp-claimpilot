# frozen_string_literal: true

module Scopes
  # Adjusters need to read the live STP rules (they see why a claim was routed),
  # managers edit them; both are already gated by the policy. No row filter.
  class StpPolicyRuleScope < Rhino::ResourceScope
    def apply(relation)
      relation.respond_to?(:kept) ? relation.kept : relation
    end
  end
end
