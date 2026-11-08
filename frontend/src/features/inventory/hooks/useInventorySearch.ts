import { useState } from "react";
import { useInventoryQueryState } from "./useInventoryQueryState";

/** Search drafts stay local until Enter; filters are committed router state. */
export function useInventorySearch(fixedWarehouseId?: string) {
  const {
    q,
    searchMode,
    warehouseId,
    shelfRow,
    shelfBay,
    shelfLocation,
    sort,
    update,
  } = useInventoryQueryState(fixedWarehouseId);
  const [keyword, setKeyword] = useState(q);
  const [syncedQ, setSyncedQ] = useState(q);
  if (q !== syncedQ) {
    setKeyword(q);
    setSyncedQ(q);
  }

  const clearedLocations = {
    warehouseId: fixedWarehouseId ?? null,
    shelfRow: null,
    shelfBay: null,
    shelfLocation: null,
  };
  function handleClearAll() {
    setKeyword("");
    update({ ...clearedLocations, q: "", searchMode: "all" });
  }

  return {
    keyword,
    query: q,
    mode: searchMode,
    warehouseId,
    shelfRow,
    shelfBay,
    shelfLocation,
    sort,
    setKeyword,
    setWarehouseId: (value: string | null) =>
      update({ ...clearedLocations, warehouseId: fixedWarehouseId ?? value }),
    setShelfRow: (value: string | null) =>
      update({ shelfRow: value, shelfBay: null, shelfLocation: null }),
    setShelfBay: (value: string | null) =>
      update({ shelfBay: value, shelfLocation: null }),
    setShelfLocation: (value: string | null) =>
      update({ shelfLocation: value }),
    setSort: (value: typeof sort) => update({ sort: value }),
    setMode: (value: typeof searchMode) => update({ searchMode: value }),
    handleCommit: () => update({ q: keyword, searchMode }),
    handleClearInput: () => setKeyword(""),
    handleClearSearch: () => {
      setKeyword("");
      update({ q: "" });
    },
    // Dedicated warehouse pages also clear search (DESIGN 8.5). All-items
    // Clear filters retains search/mode; both retain view and sorting.
    handleClearFilters: () => {
      if (fixedWarehouseId !== undefined) handleClearAll();
      else update(clearedLocations);
    },
    handleClearAll,
  };
}
