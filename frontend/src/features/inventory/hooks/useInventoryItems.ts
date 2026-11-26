import { useQuery } from "@tanstack/react-query";
import type { SearchMode } from "@/app/routing/navigation.contract";
import { inventoryQueryOptions } from "../api/inventory.queries";
import { toInventoryViews } from "../api/inventoryRead";

export function useInventoryItems(mode: SearchMode = "all", query = "") {
  return useQuery({
    ...inventoryQueryOptions(mode, query),
    select: toInventoryViews,
  });
}

export type InventoryItemsQuery = ReturnType<typeof useInventoryItems>;
