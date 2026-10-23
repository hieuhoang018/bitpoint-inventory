import { DemoActionError } from "../DemoActionError";
import type { DemoInventoryState } from "../model";

export function deleteWarehouse(
  state: DemoInventoryState,
  id: string,
): DemoInventoryState {
  const warehouse = state.warehouses.find((record) => record.id === id);
  if (!warehouse) return state;
  if (
    state.items.some((item) =>
      item.locations.some((location) => location.warehouseId === id),
    )
  ) {
    throw new DemoActionError(
      "warehouse-in-use",
      "This warehouse contains recorded item locations and cannot be deleted here.",
    );
  }
  if (warehouse.reportedItemCount !== 0) {
    throw new DemoActionError(
      "warehouse-count-conflict",
      "The reported item count does not confirm that this warehouse is empty.",
    );
  }
  return {
    ...state,
    warehouses: state.warehouses.filter((record) => record.id !== id),
  };
}
