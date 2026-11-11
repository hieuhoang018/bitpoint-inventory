import { Link } from "react-router";
import type { MouseEvent } from "react";
import type { WarehousesQuery } from "./useWarehouses";
import { warehouseQueryStatus } from "./lib/warehouseQueryStatus";
import { WarehousesPage } from "./WarehousesPage";

interface LiveWarehousesPageProps {
  readonly collection: WarehousesQuery;
  readonly onOpenForm: (
    event: MouseEvent<HTMLAnchorElement>,
    path: string,
  ) => void;
}

export function LiveWarehousesPage({
  collection,
  onOpenForm,
}: LiveWarehousesPageProps) {
  const actions = (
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
  );
  return (
    <WarehousesPage
      warehouses={collection.data ?? []}
      status={warehouseQueryStatus(collection)}
      actions={actions}
      getWarehouseEditHref={(id) => `/warehouses/${id}/edit`}
      onEditWarehouse={(event, id) =>
        onOpenForm(event, `/warehouses/${id}/edit`)
      }
    />
  );
}
