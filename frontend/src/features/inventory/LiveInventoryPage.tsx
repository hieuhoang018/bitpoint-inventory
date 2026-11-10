import type { ApiFailure, ItemView, WarehouseView } from "@/shared/model";
import type { useCollection } from "@/shared/api/useCollection";
import { StatusPanel, type StatusPanelProps } from "@/shared/ui";
import { InventoryPageContainer } from "./InventoryPageContainer";
import {
  decodeInventoryItems,
  decodeInventoryWarehouses,
} from "./api/inventoryRead";

type Collection = ReturnType<typeof useCollection>;

const decodeFailure = (resource: string): ApiFailure => ({
  kind: "decode",
  operation: `GET /api/${resource}`,
  fieldPath: null,
  userMessage: `The ${resource} response contained invalid records. Try loading it again.`,
});

/** Read adapters own record validation; the existing container owns URL criteria. */
export function LiveInventoryPage({
  items: collection,
  warehouses: warehouseCollection,
}: {
  readonly items: Collection;
  readonly warehouses: Collection;
}) {
  let items: readonly ItemView[] = [];
  let status: StatusPanelProps | undefined;
  let itemFailure: ApiFailure | undefined;
  if (collection.state.phase === "loading") {
    status = { kind: "loading", label: "Loading items", variant: "list" };
  } else if (collection.state.phase === "error") {
    itemFailure = collection.state.error;
  } else {
    try {
      items = decodeInventoryItems(collection.state.data);
    } catch {
      itemFailure = decodeFailure("items");
    }
  }
  if (itemFailure) {
    status = {
      kind: "error",
      title: "Unable to load items",
      failure: itemFailure,
      onRetry: collection.retry,
      retrying: false,
      stale: false,
    };
  }

  let warehouses: readonly WarehouseView[] | undefined;
  let warehouseFailure: ApiFailure | undefined;
  if (warehouseCollection.state.phase === "error") {
    warehouseFailure = warehouseCollection.state.error;
  } else if (warehouseCollection.state.phase === "ready") {
    try {
      warehouses = decodeInventoryWarehouses(warehouseCollection.state.data);
    } catch {
      warehouseFailure = decodeFailure("warehouses");
    }
  }

  return (
    <>
      <section aria-label="Warehouses data">
        {warehouseCollection.state.phase === "loading" && (
          <StatusPanel
            kind="loading"
            label="Loading warehouses"
            variant="list"
          />
        )}
        {warehouseFailure && (
          <StatusPanel
            kind="error"
            title="Unable to load warehouses"
            failure={warehouseFailure}
            onRetry={warehouseCollection.retry}
            retrying={false}
            stale={false}
          />
        )}
      </section>
      <section aria-label="Items data">
        <InventoryPageContainer
          items={items}
          warehouses={warehouses}
          status={status}
          actions={
            <div className="stack">
              <button
                type="button"
                className="form-button"
                onClick={collection.retry}
                disabled={collection.state.phase === "loading"}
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
        />
      </section>
    </>
  );
}
