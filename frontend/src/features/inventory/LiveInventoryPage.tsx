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

/** The complete snapshot supplies options/totals; the active query supplies matches. */
export function LiveInventoryPage({
  items: collection,
  warehouses: warehouseCollection,
}: {
  readonly items: InventoryItemsQuery;
  readonly warehouses: WarehousesQuery;
}) {
  const search = useInventorySearch(undefined, true);
  const results = useInventoryItems(
    search.committedMode,
    search.committedQuery,
  );
  const searching = search.committedQuery !== "";
  const status: StatusPanelProps | undefined = search.isSearchPending
    ? { kind: "loading", label: "Waiting to search", variant: "list" }
    : inventoryQueryStatus(results, searching);
  const warehouseStatus = warehouseQueryStatus(warehouseCollection, "list");
  const snapshotStatus = searching
    ? inventoryQueryStatus(collection)
    : undefined;

  function refresh() {
    void collection.refetch();
    // Empty search already observes the same list request/cache entry.
    if (searching) void results.refetch();
  }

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
              <button
                type="button"
                className="form-button"
                disabled
                title="Unavailable in live mode"
              >
                Edit item
              </button>
            </div>
          }
          emptyActions={null}
          //onOpenItem={openItem}
          //getItemHref={getItemHref}
        />
      </section>
    </>
  );
}
