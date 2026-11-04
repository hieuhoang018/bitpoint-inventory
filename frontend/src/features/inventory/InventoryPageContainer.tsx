import { type ReactNode } from "react";
import { SearchControl } from "@/shared/ui/SearchControl/SearchControl";
import { useInventorySearch } from "./hooks/useInventorySearch";
import { type InventoryResultsProps,
} from "./components/InventoryResults";
import { InventorySearchPresentation } from "./components/InventoryResults.types";
import { selectItemsBySearch } from "./lib/selectItemsBySearch";
import { sortInventoryItems } from "./lib/sortInventoryItems";
import { selectItemsByLocationFilters } from "./lib/selectItemsByLocationFilters";
import { buildFilterOptions } from "./lib/buildFilterOptions";
import { LocationFilters } from "./model";
import { InventoryPage } from "./InventoryPage";

/**
 * Props for the InventoryPageContainer component.
 * 
 * Extends InventoryResultsProps with an optional actions element that
 * can be displayed alongside the InventoryPage.
 */
export interface InventoryPageContainerProps extends InventoryResultsProps {
  /** Optional actions to display alongside the InventoryPage. */
  readonly actions?: ReactNode;
}

/**
 * Container component for the InventoryPage.
 * 
 * Manages inventory search state, builds location filter options,
 * applies search and location filters, sorts the resulting items
 * and passes the processed data to the InventoryPage presentation
 * component.
 * 
 * This component separates inventory data processing and search state
 * management from the presentation layer.
 * 
 * @param props - Inventory data, search related properties and callbacks.
 * @returns The inventory page with search controls and processed inventory items.
 */
export function InventoryPageContainer({
  items,
  warehouses,
  status,
  actions,
  emptyActions = actions,
  getItemHref,
  onOpenItem,
}: InventoryPageContainerProps) {

  /**
   * Search state and handlers provided by the inventory search hook.
   * 
   * Includes the current search keyword, committed query, search mode
   * location filters, sorting, and handlers for updating or clearing
   * search parameters.
   */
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
    handleClearInput,
    handleClearSearch,
    handleClearFilters,
    handleClearAll,
    handleCommit
  } = useInventorySearch();

  /**
   * Current selected location filters.
   * 
   * Only warehouse and shelf row filters are supported by this container.
   * Shelf bay and self location filters are currently unset.
   */
  const filters: LocationFilters = {
    warehouseId,
    shelfRow,
    shelfBay: null,
    shelfLocation: null
  };

  /**
   * Available filter options derived from the inventory items,
   * warehouses and currently selected location filters.
   * 
   * Defaults to any empty warehouse list when warehouses are
   * undefined.
   */
  const filterOptions = buildFilterOptions(
    items,
    warehouses ?? [],
    filters
  );

  /**
   * Active location filters formatted for the inventory search presentation.
   * 
   * Includes only filters with a selected value.
   */
  const activeFilters = [
    ...(warehouseId
      ? [{ label: "Warehouse", value: warehouseId }]
      : []),
    ...(shelfRow
      ? [{ label: "Shelf row", value: shelfRow }]
      : [])
  ];

  /**
   * Search presentation configuration passed to the InventoryPage component.
   * 
   * Contains the current search query, active filters, search controls,
   * sorting configuration, and callbacks for clearing or updating filters.
   */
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
        query={query}
        keyword={keyword}
        mode={mode}
        sort={sort}
        busy={false}
        disabled={false}
        onChange={setKeyword}
        onModeChange={setMode}
        onWarehouseChange={setWarehouseId}
        onShelfRowChange={setShelfRow}
        onCommit={handleCommit}
        onClearInput={handleClearInput}
        onClearFilters={handleClearFilters}
        onClearSearch={handleClearSearch}
        onClearAll={handleClearAll}
      />
    ),
    searchInputId: "search-input",
    sort,
    onSortChange: setSort,
    onClearFilters: handleClearFilters,
    onReset: handleClearAll
  };

  /** Inventory items matching the committed search query and selected
   * search mode. */
  const searchedItems = selectItemsBySearch(
    items,
    {
      q: query,
      searchMode: mode
    }
  );

  /**
   * Search results further filtered by the selected warehouse and shelf
   * row.
   * 
   * Empty string filter values are normalized to null so they are treated
   * as inactive filters. */
  const filteredItems = selectItemsByLocationFilters(
    searchedItems,
    {
      warehouseId: warehouseId === "" ? null : warehouseId,
      shelfRow: shelfRow === "" ? null : shelfRow,
      shelfBay: null,
      shelfLocation: null
    }
  );

  /**
   * Filtered inventory items sorted according to the current sorting
   * preference. */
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