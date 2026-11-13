import type { ReactNode } from "react";
import { showsCollection } from "@/shared/ui";
import { SearchControl } from "@/shared/ui/SearchControl/SearchControl";
import {
  useInventorySearch,
  type InventorySearchState,
} from "./hooks/useInventorySearch";
import type { InventoryResultsProps } from "./components/InventoryResults";
import type { InventorySearchPresentation } from "./components/InventoryResults.types";
import { LocationFilters } from "./components/LocationFilters";
import { selectItemsBySearch } from "./lib/selectItemsBySearch";
import { sortInventoryItems } from "./lib/sortInventoryItems";
import { selectItemsByLocationFilters } from "./lib/selectItemsByLocationFilters";
import { buildFilterOptions } from "./lib/buildFilterOptions";
import { formatFilterLabel } from "./lib/formatFilterLabel";
import type { LocationFilters as FilterValues } from "./model";
import { InventoryPage } from "./InventoryPage";

export interface InventoryPageContainerProps extends InventoryResultsProps {
  readonly actions?: ReactNode;
  readonly warehouseScope?: {
    readonly id: string;
    readonly name: string;
    readonly location: string;
  };
}

/** Derive options from the complete snapshot and results from current criteria. */
export function InventoryPageContainer({
  items,
  status,
  ...props
}: InventoryPageContainerProps) {
  const search = useInventorySearch(
    props.warehouseScope?.id,
    true
  );

  return (
    <InventorySearchResults
      {...props}
      searchState={search}
      items={selectItemsBySearch(items, {
        q: search.query,
        searchMode: search.mode,
      })}
      allItems={
        showsCollection(status) || status?.kind === "empty" ? items : undefined
      }
      status={status}
    />
  );
}

/** Live callers supply server matches; both modes keep location filtering local. */
export function InventorySearchResults({
  items,
  allItems,
  warehouses,
  status,
  actions,
  emptyActions = actions,
  getItemHref,
  onOpenItem,
  warehouseScope,
  searchState: search,
  live = false,
}: InventoryPageContainerProps & {
  readonly searchState: InventorySearchState;
  readonly live?: boolean;
}) {
  const filters: FilterValues = {
    warehouseId: search.warehouseId,
    shelfRow: search.shelfRow,
    shelfBay: search.shelfBay,
    shelfLocation: search.shelfLocation,
  };
  const filterOptions = buildFilterOptions(
    allItems ?? [],
    warehouses ?? [],
    filters,
  );
  const labels = {
    warehouseId: "Warehouse",
    shelfRow: "Shelf row",
    shelfBay: "Shelf bay",
    shelfLocation: "Shelf position",
  };
  const activeFilters = (Object.keys(labels) as (keyof FilterValues)[])
    .filter((key) => filters[key] !== null)
    .map((key) => {
      const value = filters[key]!;
      const option = filterOptions[key].find((entry) => entry.value === value);
      return {
        label: labels[key],
        value:
          formatFilterLabel(
            option?.label ??
              (key === "warehouseId" ? "Warehouse name unavailable" : value),
          ) +
          (option?.unavailable && key !== "warehouseId"
            ? " — unavailable"
            : ""),
      };
    });
  const hasRemovableFilters =
    search.shelfRow !== null ||
    search.shelfBay !== null ||
    search.shelfLocation !== null ||
    (!warehouseScope && search.warehouseId !== null);
  const busy =
    status?.kind === "loading" || (status?.kind === "error" && status.retrying);
  const searchPresentation: InventorySearchPresentation = {
    query: search.query,
    modeLabel: search.mode,
    filters: activeFilters,
    warehouseScope,
    browseAllItemsHref: warehouseScope ? "/items" : undefined,
    controls: (
      <SearchControl
        keyword={search.keyword}
        query={search.query}
        mode={search.mode}
        hasFilters={hasRemovableFilters}
        warehouseScoped={!!warehouseScope}
        busy={busy && !live}
        onChange={search.setKeyword}
        onModeChange={search.setMode}
        onCommit={search.handleCommit}
        onClearInput={search.handleClearInput}
        onClearFilters={search.handleClearFilters}
        onClearSearch={search.handleClearSearch}
        onClearAll={search.handleClearAll}
        filters={
          <LocationFilters
            filters={filters}
            options={filterOptions}
            fixedWarehouse={!!warehouseScope}
            disabled={busy && !live}
            onWarehouseChange={search.setWarehouseId}
            onRowChange={search.setShelfRow}
            onBayChange={search.setShelfBay}
            onPositionChange={search.setShelfLocation}
          />
        }
      />
    ),
    searchInputId: "search-input",
    sort: search.sort,
    onSortChange: search.setSort,
    onClearSearch: search.handleClearSearch,
    onClearFilters: search.handleClearFilters,
    onReset: search.handleClearAll,
  };
  const visible = selectItemsByLocationFilters(items, filters);
  return (
    <InventoryPage
      items={sortInventoryItems(visible, search.sort)}
      allItems={allItems}
      warehouses={warehouses}
      status={status}
      search={searchPresentation}
      title={warehouseScope?.name}
      description={warehouseScope?.location}
      emptyActions={emptyActions}
      getItemHref={getItemHref}
      onOpenItem={onOpenItem}
      actions={actions}
    />
  );
}
