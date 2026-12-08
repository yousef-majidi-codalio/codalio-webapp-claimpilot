# frozen_string_literal: true

module Scopes
  # The certified shop directory is org-wide: every member of the organization
  # may browse it during intake, so no additional row filter applies here.
  class RepairShopScope < Rhino::ResourceScope
    def apply(relation)
      relation.respond_to?(:kept) ? relation.kept : relation
    end
  end
end
