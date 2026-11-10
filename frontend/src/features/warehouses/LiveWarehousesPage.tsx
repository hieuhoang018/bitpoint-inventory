import { Link } from "react-router";
import type { MouseEvent } from "react";
import type { useCollection } from "@/shared/api/useCollection";
import type { WarehouseView } from "@/shared/model";
import type { StatusPanelProps } from "@/shared/ui";
import { decodeWarehouseCollection } from "./api/warehouseApi";
import { WarehousesPage } from "./WarehousesPage";

export function LiveWarehousesPage({
  collection: { state, retry },
  onOpenForm,
}: {
  readonly collection: ReturnType<typeof useCollection>;
  readonly onOpenForm: (
    event: MouseEvent<HTMLAnchorElement>,
    path: string,
  ) => void;
}) {
  let warehouses: readonly WarehouseView[] = [];
  let status: StatusPanelProps | undefined;
  if (state.phase === "loading")
    status = { kind: "loading", label: "Loading warehouses", variant: "grid" };
  else if (state.phase === "error")
    status = {
      kind: "error",
      title: "Unable to load warehouses",
      failure: state.error,
      onRetry: retry,
      retrying: false,
      stale: false,
    };
  else {
    try {
      warehouses = decodeWarehouseCollection(state.data);
    } catch {
      status = {
        kind: "error",
        title: "Unable to load warehouses",
        failure: {
          kind: "decode",
          operation: "listWarehouses",
          fieldPath: null,
          userMessage: "The warehouse response was invalid. Try again.",
        },
        onRetry: retry,
        retrying: false,
        stale: false,
      };
    }
  }
  return (
    <WarehousesPage
      warehouses={warehouses}
      status={status}
      actions={
        <>
          <Link
            id="add-warehouse"
            aria-label="Add warehouse"
            className="form-button form-button--primary"
            to="/warehouses/new"
            onClick={(event) => onOpenForm(event, "/warehouses/new")}
          >
            + Add warehouse
          </Link>
          <button
            className="form-button"
            type="button"
            disabled
            title="Warehouse deletion is not available in live mode"
          >
            Delete warehouse
          </button>
        </>
      }
      getWarehouseEditHref={(id) => `/warehouses/${id}/edit`}
      onEditWarehouse={(event, id) =>
        onOpenForm(event, `/warehouses/${id}/edit`)
      }
    />
  );
}
