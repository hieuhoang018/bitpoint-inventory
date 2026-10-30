import type { ReactNode } from "react";
import { PageHeader, showsCollection } from "@/shared/ui";
import { InventorySummary } from "./components/InventorySummary";
<<<<<<< HEAD
import { InventoryTable } from "./components/InventoryTable";
import { SearchControl } from "@/shared/ui/SearchControl/SearchControl";
import { useInventorySearch } from "./hooks/useInventorySearch";
import "./InventoryPage.css";
=======
import {
  InventoryResults,
  type InventoryResultsProps,
} from "./components/InventoryResults";
>>>>>>> frontend-phase-1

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
    mode,
    setKeyword,
    setMode,
    handleCommit,
    handleClear
  } = useInventorySearch();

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
<<<<<<< HEAD
      <SearchControl
        keyword={keyword}
        mode={mode}
        busy={false}
        disabled={false}
        onChange={setKeyword}
        onModeChange={setMode}
        onCommit={handleCommit}
        onClear={handleClear}
      />
      <section aria-labelledby="inventory-results-heading">
        <div className="inventory-page__result-header">
          <h2 id="inventory-results-heading">Inventory</h2>
          {countAvailable && (
            <span className="inventory-page__count">
              {items.length} item records
            </span>
          )}
        </div>
        {status && <StatusPanel {...status} />}
        {showItems && warehouses === undefined && (
          <StatusPanel
            kind="banner"
            tone="warning"
            title="Warehouse names unavailable"
            message="Storage locations remain visible by warehouse ID. The warehouse total is unavailable."
          />
        )}
        {showItems && status?.kind !== "error" && items.length === 0 && (
          <StatusPanel
            kind="empty"
            scope="collection"
            title="No items yet"
            message="No item records have been added to the inventory."
          />
        )}
        {showItems && items.length > 0 && (
          <InventoryTable
            items={items}
            warehouses={warehouses ?? []}
            labelledBy="inventory-results-heading"
            getItemHref={getItemHref}
            onOpenItem={onOpenItem}
          />
        )}
      </section>
=======
      <InventoryResults
        items={items}
        allItems={allItems}
        warehouses={warehouses}
        status={status}
        search={search}
        emptyActions={emptyActions}
        getItemHref={getItemHref}
        onOpenItem={onOpenItem}
      />
>>>>>>> frontend-phase-1
    </>
  );
}
