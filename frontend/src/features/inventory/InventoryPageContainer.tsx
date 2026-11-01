import { useState, type ReactNode } from "react";
import { PageHeader, showsCollection } from "@/shared/ui";
import { InventorySummary } from "./components/InventorySummary";
import { SearchControl } from "@/shared/ui/SearchControl/SearchControl";
import { useInventorySearch } from "./hooks/useInventorySearch";
import {
  InventoryResults,
  type InventoryResultsProps,
} from "./components/InventoryResults";
import { InventorySearchPresentation } from "./components/InventoryResults.types";
import { selectItemsBySearch } from "./lib/selectItemsBySearch";
import { sortInventoryItems } from "./lib/sortInventoryItems";
import { selectItemsByLocationFilters } from "./lib/selectItemsByLocationFilters";
import { buildFilterOptions } from "./lib/buildFilterOptions";
import { LocationFilters } from "./model";
import { InventoryPage } from "./InventoryPage";

export interface InventoryPageContainerProps extends InventoryResultsProps {
  readonly actions?: ReactNode;
}

export function InventoryPageContainer({
  items,
  warehouses,
  status,
  actions,
  allItems,
  search,
  emptyActions = actions,
  getItemHref,
  onOpenItem,
}: InventoryPageContainerProps) {
  const showItems = showsCollection(status);
  const countAvailable = showItems || status?.kind === "empty";

  const {
    keyword,
    query,
    mode,
    warehouseId,
    shelfRow,
    sort,
    setKeyword,
    setMode,
    setWarehouseId,
    setShelfRow,
    setSort,
    handleClear,
    handleClearInput,
    handleCommit,
    handleClearFilters
  } = useInventorySearch();

  const filters: LocationFilters = {
    warehouseId,
    shelfRow,
    shelfBay: null,
    shelfLocation: null
  };

  const filterOptions = buildFilterOptions(
    items,
    warehouses ?? [],
    filters
  );

  const activeFilters = [
    ...(warehouseId
      ? [{ label: "Warehouse", value: warehouseId }]
      : []),
    ...(shelfRow
      ? [{ label: "Shelf row", value: shelfRow }]
      : [])
  ];

  const searchPresentation: InventorySearchPresentation = {
    query,
    modeLabel: mode,
    filters: activeFilters,
    controls: (
      <SearchControl
        warehouses={warehouses}
        shelfRows={
          warehouseId === null
            ? []
            : filterOptions.shelfRow
        }
        warehouseId={filters.warehouseId}
        shelfRow={shelfRow}
        keyword={keyword}
        mode={mode}
        busy={false}
        disabled={false}
        onChange={setKeyword}
        onModeChange={setMode}
        onWarehouseChange={setWarehouseId}
        onShelfRowChange={setShelfRow}
        onCommit={handleCommit}
        onClear={handleClear}
        onClearInput={handleClearInput}
      />
    ),
    searchInputId: "search-input",
    sort,
    onSortChange: setSort,
    onReset: handleClear,
    onClearSearch: handleClear,
    onClearFilters: handleClearFilters
  };

  const searchedItems = selectItemsBySearch(
    items,
    {
      q: query,
      searchMode: mode
    }
  );

  const filteredItems = selectItemsByLocationFilters(
    searchedItems,
    {
      warehouseId: warehouseId === "" ? null : warehouseId,
      shelfRow: shelfRow === "" ? null : shelfRow,
      shelfBay: null,
      shelfLocation: null
    }
  );

  const sortedItems = sortInventoryItems(
    filteredItems,
    sort
  );

  return (
    <InventoryPage
      items={sortedItems}
      allItems={items}
      warehouses={warehouses}
      status={status}
      search={searchPresentation}
      emptyActions={emptyActions}
      getItemHref={getItemHref}
      onOpenItem={onOpenItem}
      actions={actions}
    />
  );
}