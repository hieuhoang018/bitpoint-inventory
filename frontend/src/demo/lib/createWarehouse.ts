import type { WarehouseView } from "@/shared/model";
import type { DemoInventoryState, WarehouseValues } from "../model";

export function createWarehouse(
  state: DemoInventoryState,
  values: WarehouseValues,
): DemoInventoryState {
  const id = state.nextWarehouseId;
  const warehouse: WarehouseView = {
    id,
    name: values.name,
    location: values.location,
    reportedItemCount: 0,
  };
  return {
    ...state,
    warehouses: [...state.warehouses, warehouse],
    nextWarehouseId: (BigInt(id) + 1n).toString(),
  };
}
