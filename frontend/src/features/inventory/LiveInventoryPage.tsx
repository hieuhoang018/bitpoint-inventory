import { Link } from "react-router";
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

/** The complete snapshot supplies options/totals; the active query supplies matches. */
export function LiveInventoryPage({
  items: collection,
  warehouses: warehouseCollection,
  onOpenItem,
  onOpenForm,
}: {
  readonly onOpenItem?: (
    event: MouseEvent<HTMLAnchorElement>,
    id: string,
  ) => void;
  readonly onOpenForm?: (
    event: MouseEvent<HTMLAnchorElement>,
    path: string,
  ) => void;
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
          getItemHref={(id) => `/items/${id}`}
          onOpenItem={onOpenItem}
          actions={
            <div className="stack">
              <Link
                id="add-item"
                className="form-button form-button--primary"
                aria-label="Add item"
                to="/items/new"
                onClick={(event) => onOpenForm?.(event, "/items/new")}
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
        />
      </section>
    </>
  );
}
