import type { InventoryQuery } from "@/app/routing/navigation.contract";

/** Update owned parameters without discarding unrelated URL state. */
export function buildInventorySearchParams(
  state: InventoryQuery,
  current = new URLSearchParams(),
): URLSearchParams {
  const params = new URLSearchParams(current);
  const values = {
    q: state.q === "" ? null : state.q,
    searchMode: state.searchMode === "all" ? null : state.searchMode,
    sort: state.sort === "name-asc" ? null : state.sort,
    // An explicit list choice must continue to override a stored preference.
    view: state.view === "list" && !current.has("view") ? null : state.view,
    warehouseId: state.warehouseId,
    shelfRow: state.shelfRow,
    shelfBay: state.shelfBay,
    shelfLocation: state.shelfLocation,
  };
  for (const [key, value] of Object.entries(values)) {
    if (value === null) params.delete(key);
    else params.set(key, value);
  }
  return params;
}
