import { Link } from "react-router";
import { useState, type MouseEvent } from "react";
import type { WarehousesQuery } from "./useWarehouses";
import { warehouseQueryStatus } from "./lib/warehouseQueryStatus";
import { WarehousesPage } from "./WarehousesPage";
import { DeleteWarehouseModal } from "./DeleteWarehouseModal";
import { InventoryItemsQuery } from "../inventory/hooks/useInventoryItems";

interface LiveWarehousesPageProps {
  readonly collection: WarehousesQuery;
  readonly items: InventoryItemsQuery;
  readonly onOpenForm: (
    event: MouseEvent<HTMLAnchorElement>,
    path: string,
  ) => void;
}

export function LiveWarehousesPage({
  collection,
  items,
  onOpenForm,
}: LiveWarehousesPageProps) {
  const [deleteOpen, setDeleteOpen] = useState(false);
  const [deleteNotice, setDeleteNotice] = useState("");
  const warehouses = collection.data ?? [];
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
        disabled={warehouses.length === 0}
        onClick={() => {
          setDeleteNotice("");
          setDeleteOpen(true);
        }}
      >
        Delete warehouse
      </button>
    </>
  );
  return (
    <>
      {deleteNotice && <p role="status">{deleteNotice}</p>}
      <WarehousesPage
        warehouses={warehouses}
        items={items.data}
        status={warehouseQueryStatus(collection)}
        actions={actions}
        getWarehouseEditHref={(id) => `/warehouses/${id}/edit`}
        onEditWarehouse={(event, id) =>
          onOpenForm(event, `/warehouses/${id}/edit`)
        }
      />
      {deleteOpen && (
        <DeleteWarehouseModal
          collection={collection}
          onClose={() => setDeleteOpen(false)}
          onRemoved={(message) => {
            setDeleteNotice(message);
            setDeleteOpen(false);
          }}
        />
      )}
    </>
  );
}
