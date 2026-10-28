import { DemoActionError } from "../DemoActionError";
import type { DemoInventoryState, WarehouseChanges } from "../model";

export function updateWarehouse(
  state: DemoInventoryState,
  id: string,
  changes: WarehouseChanges,
): DemoInventoryState {
  const warehouse = state.warehouses.find((record) => record.id === id);
  if (!warehouse)
    throw new DemoActionError(
      "warehouse-not-found",
      "This warehouse is no longer available.",
    );

  const updated = {
    ...warehouse,
    name: changes.name === undefined ? warehouse.name : changes.name,
    location:
      changes.location === undefined ? warehouse.location : changes.location,
  };
  if (
    updated.name === warehouse.name &&
    updated.location === warehouse.location
  )
    return state;

  return {
    ...state,
    warehouses: state.warehouses.map((record) =>
      record === warehouse ? updated : record,
    ),
    // Keep the display model's denormalized names consistent for detail consumers too.
    items:
      updated.name === warehouse.name
        ? state.items
        : state.items.map((item) =>
            item.locations.some((location) => location.warehouseId === id)
              ? {
                  ...item,
                  locations: item.locations.map((location) =>
                    location.warehouseId === id
                      ? { ...location, warehouseName: updated.name }
                      : location,
                  ),
                }
              : item,
          ),
  };
}
