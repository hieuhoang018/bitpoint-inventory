import { useEffect, useRef, useState } from "react";
import { useLocation, useNavigationType } from "react-router";
import { useInventoryQueryState } from "./useInventoryQueryState";

/** Commit URL search criteria after 300 ms or immediately on submission. */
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
  const location = useLocation();
  const navigationType = useNavigationType();

  const term = q.trim();
  const requestMode = term ? searchMode : "all";
  const [committed, setCommitted] = useState({
    query: term,
    mode: requestMode,
  });
  const [routeKey, setRouteKey] = useState(location.key);
  const [typed, setTyped] = useState<string | null>(null);

  // History restores its saved criteria immediately; clearing observes the list key.
  if (routeKey !== location.key) {
    setRouteKey(location.key);
    const restoredFromHistory = navigationType === "POP" && typed !== q;
    // Typing is no longer in flight once history has been restored.
    if (restoredFromHistory) setTyped(null);
    if (restoredFromHistory || !term)
      setCommitted({ query: term, mode: requestMode });
  }
  const isSearchPending =
    committed.query !== term || committed.mode !== requestMode;
  const timer = useRef<ReturnType<typeof setTimeout> | null>(null);
  useEffect(() => {
    if (!isSearchPending) return;
    timer.current = setTimeout(() => {
      setCommitted({ query: term, mode: requestMode });
      timer.current = null;
    }, 300);
    return () => {
      if (timer.current !== null) clearTimeout(timer.current);
    };
  }, [isSearchPending, term, requestMode]);

  function changeKeyword(value: string) {
    setTyped(value);
    update({ q: value }, true);
  }

  const clearedLocations = {
    warehouseId: fixedWarehouseId ?? null,
    shelfRow: null,
    shelfBay: null,
    shelfLocation: null,
  };
  function handleClearAll() {
    update({ ...clearedLocations, q: "", searchMode: "all" });
  }

  return {
    keyword: q,
    query: q,
    mode: searchMode,
    committedQuery: committed.query,
    committedMode: committed.mode,
    isSearchPending,
    warehouseId,
    shelfRow,
    shelfBay,
    shelfLocation,
    sort,
    setKeyword: changeKeyword,
    setWarehouseId: (value: string | null) =>
      update({ ...clearedLocations, warehouseId: fixedWarehouseId ?? value }),
    setShelfRow: (value: string | null) =>
      update({ shelfRow: value, shelfBay: null, shelfLocation: null }),
    setShelfBay: (value: string | null) =>
      update({ shelfBay: value, shelfLocation: null }),
    setShelfLocation: (value: string | null) =>
      update({ shelfLocation: value }),
    setSort: (value: typeof sort) => update({ sort: value }),
    setMode: (value: typeof searchMode) => update({ searchMode: value }, true),
    handleCommit: () => {
      if (timer.current !== null) clearTimeout(timer.current);
      setCommitted({ query: term, mode: requestMode });
    },
    handleClearInput: () => changeKeyword(""),
    handleClearSearch: () => update({ q: "" }),
    // Dedicated warehouse pages also clear search (DESIGN 8.5). All-items
    // Clear filters retains search/mode; both retain view and sorting.
    handleClearFilters: () => {
      if (fixedWarehouseId !== undefined) handleClearAll();
      else update(clearedLocations);
    },
    handleClearAll,
  };
}

export type InventorySearchState = ReturnType<typeof useInventorySearch>;
