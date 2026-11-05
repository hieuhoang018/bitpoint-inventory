import { Link, useParams } from "react-router";
import type { MouseEvent } from "react";
import type { DemoInventoryData } from "@/demo/model";
import { InventoryPageContainer } from "@/features/inventory";
import { FallbackPage } from "../FallbackPage";

interface WarehouseInventoryRouteProps {
  readonly data: DemoInventoryData;
  readonly onOpenItem: (
    event: MouseEvent<HTMLAnchorElement>,
    id: string,
  ) => void;
  readonly onOpenForm: (
    event: MouseEvent<HTMLAnchorElement>,
    path: string,
  ) => void;
}

/** Minimal UI-05 composition; full warehouse management remains Sprint 4. */
export function WarehouseInventoryRoute({
  data,
  onOpenItem,
  onOpenForm,
}: WarehouseInventoryRouteProps) {
  const { warehouseId } = useParams();
  const warehouse = data.warehouses.find((record) => record.id === warehouseId);
  if (!warehouse) {
    return (
      <FallbackPage
        title="Warehouse not found"
        description="This warehouse is not in the current inventory. Return to Warehouses to choose another."
      />
    );
  }
  const createHref = `/items/new?warehouseId=${encodeURIComponent(warehouse.id)}`;
  return (
    <InventoryPageContainer
      items={data.items}
      warehouses={data.warehouses}
      warehouseScope={warehouse}
      getItemHref={(id) => `/items/${id}`}
      onOpenItem={onOpenItem}
      actions={
        <>
          <Link to="/items">Browse all items</Link>
          <Link
            id="add-item"
            className="form-button form-button--primary"
            to={createHref}
            onClick={(event) => onOpenForm(event, createHref)}
          >
            + Add item
          </Link>
        </>
      }
    />
  );
}
