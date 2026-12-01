import type { ComponentProps } from "react";
import { InventorySearchResults } from "../../src/features/inventory/InventorySearchResults";
import { useInventorySearch } from "../../src/features/inventory/hooks/useInventorySearch";

export function InventoryResultsFixture(
  props: Omit<
    ComponentProps<typeof InventorySearchResults>,
    "searchState" | "allItems"
  >,
) {
  const search = useInventorySearch(props.warehouseScope?.id);
  return (
    <InventorySearchResults
      {...props}
      searchState={search}
      allItems={props.items}
    />
  );
}
