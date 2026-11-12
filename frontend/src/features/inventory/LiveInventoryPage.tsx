import type { WarehousesQuery } from "@/features/warehouses/useWarehouses";
import { warehouseQueryStatus } from "@/features/warehouses/lib/warehouseQueryStatus";
import type { ApiFailure, ItemView } from "@/shared/model";
import type { useCollection } from "@/shared/api/useCollection";
import { StatusPanel, type StatusPanelProps } from "@/shared/ui";
import { InventoryPageContainer, InventoryPageContainerProps } from "./InventoryPageContainer";
import { decodeInventoryItems } from "./api/inventoryRead";

type Collection = ReturnType<typeof useCollection>;

const decodeFailure = (resource: string): ApiFailure => ({
  kind: "decode",
  operation: `GET /api/${resource}`,
  fieldPath: null,
  userMessage: `The ${resource} response contained invalid records. Try loading it again.`,
});

interface LiveInventoryPageProps {
  readonly items: Collection;
  readonly warehouses: WarehousesQuery;
  readonly openItem: NonNullable<InventoryPageContainerProps["onOpenItem"]>;
  readonly getItemHref: NonNullable<InventoryPageContainerProps["getItemHref"]>;
}

/** Read adapters own record validation; the existing container owns URL criteria. */
export function LiveInventoryPage({
  items: collection,
  warehouses: warehouseCollection,
  openItem,
  getItemHref
}: LiveInventoryPageProps) {
  let items: readonly ItemView[] = [];
  let status: StatusPanelProps | undefined;
  let itemFailure: ApiFailure | undefined;

  if (collection.isPending) {
    status = { kind: "loading", label: "Loading items", variant: "list" };
  } else if (collection.isError) {
    itemFailure = collection.error.failure;
  } else {
    try {
      items = decodeInventoryItems(collection.data);
    } catch {
      itemFailure = decodeFailure("items");
    }
  }
  if (itemFailure) {
    status = {
      kind: "error",
      title: "Unable to load items",
      failure: itemFailure,
      onRetry: () => void collection.refetch(),
      retrying: collection.isFetching,
      stale: false,
    };
  }

  const warehouses = warehouseCollection.data;
  const warehouseStatus = warehouseQueryStatus(warehouseCollection, "list");

  return (
    <>
      {warehouseStatus && (
        <section aria-label="Warehouses data">
          <StatusPanel {...warehouseStatus} />
        </section>
      )}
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
                onClick={() => {
                  void collection.refetch();
                }}
                disabled={collection.isFetching}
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
          onOpenItem={openItem}
          getItemHref={getItemHref}
        />
      </section>
    </>
  );
}
