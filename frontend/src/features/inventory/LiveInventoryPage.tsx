import type { MouseEvent } from "react";
import type { WarehousesQuery } from "@/features/warehouses/useWarehouses";
import { warehouseQueryStatus } from "@/features/warehouses/lib/warehouseQueryStatus";
import { StatusPanel, type StatusPanelProps } from "@/shared/ui";
import { InventorySearchResults } from "./InventoryPageContainer";
import { useInventorySearch } from "./hooks/useInventorySearch";
import {
  useInventoryItems,
  type InventoryItemsQuery,
} from "./hooks/useInventoryItems";
import { inventoryQueryStatus } from "./lib/inventoryQueryStatus";
import { Link } from "react-router";

interface LiveInventoryPageProps {
  readonly items: InventoryItemsQuery;
  readonly warehouses: WarehousesQuery;
  readonly onOpenItem: (
    event: MouseEvent<HTMLAnchorElement>,
    itemId: string,
  ) => void;
  readonly onOpenForm: (
    event: MouseEvent<HTMLAnchorElement>,
    path: string,
  ) => void;
  readonly getItemHref: (id: string) => string;
}

/** The complete snapshot supplies options/totals; the active query supplies matches. */
export function LiveInventoryPage({
  items: collection,
  warehouses: warehouseCollection,
  onOpenItem,
  onOpenForm,
  getItemHref,
}: LiveInventoryPageProps) {
  const search = useInventorySearch(undefined, true);
  const results = useInventoryItems(
    search.committedMode,
    search.committedQuery,
  );
  const searching = search.committedQuery !== "";
  const status: StatusPanelProps | undefined = search.isSearchPending
    ? { kind: "loading", label: "Waiting to search", variant: "list" }
    : inventoryQueryStatus(results, searching);

  if (status?.kind === "loading" && status.label === "Waiting to search") {
  console.log("WAITING STATUS CREATED", status);
  }
  const warehouseStatus = warehouseQueryStatus(warehouseCollection, "list");
  const snapshotStatus = searching
    ? inventoryQueryStatus(collection)
    : undefined;

  function refresh() {
    void collection.refetch();
    // Empty search already observes the same list request/cache entry.
    if (searching) void results.refetch();
  }

  console.log("LIVE INVENTORY STATUS INPUTS", {
  query: search.query,
  keyword: search.keyword,
  isSearchPending: search.isSearchPending,
  committedQuery: search.committedQuery,
  status,
});
  return (
    <>
      {warehouseStatus && (
        <section aria-label="Warehouses data">
          <StatusPanel {...warehouseStatus} />
        </section>
      )}
      {snapshotStatus && (
        <section aria-label="Inventory totals and filter options">
          <StatusPanel {...snapshotStatus} />
        </section>
      )}
      <section aria-label="Items data">
        <InventorySearchResults
          live
          searchState={search}
          items={results.data ?? []}
          allItems={collection.data ?? null}
          warehouses={warehouseCollection.data}
          status={status}
          actions={
            <div className="stack">
              <Link
                id="add-item"
                className="form-button form-button--primary"
                to="/items/new"
                onClick={(event) => onOpenForm(event, "/items/new")}
              >
                + Add item
              </Link>
              <button
                type="button"
                className="form-button"
                onClick={refresh}
                disabled={
                  collection.isFetching ||
                  results.isFetching ||
                  search.isSearchPending
                }
              >
                Refresh inventory
              </button>
            </div>
          }
          emptyActions={null}
          onOpenItem={onOpenItem}
          getItemHref={getItemHref}
        />
      </section>
    </>
  );
}
