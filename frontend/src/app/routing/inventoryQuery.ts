import type { InventoryQuery } from "./navigation.contract";
import {
  InventoryViewSchema,
  SearchModeSchema,
  SortSchema,
  WarehouseIdSchema,
} from "@/shared/utils/schemas/search-filter.schema";

export function parseInventoryQuery(params: URLSearchParams): InventoryQuery {
  const warehouse = WarehouseIdSchema.safeParse(params.get("warehouseId"));
  return {
    q: params.get("q") ?? "",
    searchMode: SearchModeSchema.parse(params.get("searchMode")),
    warehouseId: warehouse.success ? warehouse.data : null,
    // Only absence disables a shelf filter. Empty text, whitespace, leading
    // zeros and labels without selected parents retain their exact identity.
    shelfRow: params.get("shelfRow"),
    shelfBay: params.get("shelfBay"),
    shelfLocation: params.get("shelfLocation"),
    view: InventoryViewSchema.parse(params.get("view")),
    sort: SortSchema.parse(params.get("sort")),
  };
}
