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

export interface InventoryPageProps extends InventoryResultsProps {
  readonly actions?: ReactNode;
}

export function InventoryPage({
  items,
  warehouses,
  status,
  actions,
  allItems,
  search,
  emptyActions = actions,
  getItemHref,
  onOpenItem,
}: InventoryPageProps) {
  const showItems = showsCollection(status);
  const countAvailable = showItems || status?.kind === "empty";

  const {
    keyword,
    query,
    mode,
    warehouseId,
    shelfRow,
    setKeyword,
    setMode,
    setWarehouseId,
    handleCommit,
    handleClear
  } = useInventorySearch();

  const [sort, setSort] = useState<"name-asc" | "name-desc">("name-asc");

  const searchPresentation: InventorySearchPresentation = {
    query,
    modeLabel: mode,
    filters: [],
    controls: (
      <SearchControl
        warehouses={warehouses}
        warehouseId={warehouseId}
        shelfRow={shelfRow}
        keyword={keyword}
        mode={mode}
        busy={false}
        disabled={false}
        onChange={setKeyword}
        onModeChange={setMode}
        onWarehouseChange={setWarehouseId}
        onCommit={handleCommit}
        onClear={handleClear}
      />
    ),
    searchInputId: "search-input",
    sort,
    onSortChange: setSort,
    onReset: handleClear,
    onClearSearch: handleClear
  };

  const visibleItems = selectItemsBySearch(allItems ?? items, {
    q: query,
    searchMode: mode
  });

  return (
    <>
      <PageHeader
        titleId="inventory-page-heading"
        title="All items"
        description="Find what you need and every recorded storage location."
        actions={actions}
      />
      <InventorySummary
        itemCount={allItems?.length ?? (countAvailable ? items.length : null)}
        warehouseCount={warehouses === undefined ? null : warehouses.length}
      />
      <InventoryResults
        items={visibleItems}
        allItems={allItems}
        warehouses={warehouses}
        status={status}
        search={searchPresentation}
        emptyActions={emptyActions}
        getItemHref={getItemHref}
        onOpenItem={onOpenItem}
      />
    </>
  );
}
