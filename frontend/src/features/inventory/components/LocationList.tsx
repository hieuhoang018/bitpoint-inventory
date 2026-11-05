import { getWarehouseName } from "@/shared/lib/getWarehouseName";
import type { LocationView, WarehouseView } from "@/shared/model";
import { formatQuantity } from "../lib/formatQuantity";
import { formatFilterLabel } from "../lib/formatFilterLabel";
import "./LocationList.css";

export interface LocationListProps {
  readonly locations: readonly LocationView[];
  /** The item's unit, applied to every location quantity. */
  readonly unit: string | null;
  readonly warehouses: readonly WarehouseView[];
}

export function LocationList({
  locations,
  unit,
  warehouses,
}: LocationListProps) {
  if (locations.length === 0) {
    return <p className="text-muted">No storage locations recorded</p>;
  }

  return (
    <ul className="inventory-locations">
      {locations.map((location) => {
        const warehouseName = getWarehouseName(
          location.warehouseId,
          warehouses,
        );
        return (
          <li key={location.key}>
            <span className="inventory-locations__warehouse">
              {warehouseName !== null && <strong>{warehouseName}</strong>}
              <span>Warehouse ID {location.warehouseId}</span>
            </span>
            {warehouseName === null && (
              <span className="text-muted">Warehouse name unavailable</span>
            )}
            <span className="inventory-locations__coordinates">
              Row {formatFilterLabel(location.shelfRow)} · Bay{" "}
              {formatFilterLabel(location.shelfBay)} · Position{" "}
              {formatFilterLabel(location.shelfLocation)}
            </span>
            <span>Quantity: {formatQuantity(location.quantity, unit)}</span>
          </li>
        );
      })}
    </ul>
  );
}
