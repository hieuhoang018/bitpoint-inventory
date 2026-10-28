import { demoItems, demoWarehouses } from "../fixtures";
import type { DemoInventoryData, DemoInventoryState } from "../model";

function nextId(ids: readonly string[]): string {
  return (
    ids.reduce((max, id) => {
      const value = BigInt(id);
      return value > max ? value : max;
    }, 0n) + 1n
  ).toString();
}

/** Fresh in-memory data for each mount; fixtures are never used as writable state. */
export function createDemoInventory(
  seed: DemoInventoryData = { items: demoItems, warehouses: demoWarehouses },
): DemoInventoryState {
  return {
    items: seed.items.map((item) => ({
      ...item,
      nicknames: [...item.nicknames],
      locations: item.locations.map((location) => ({ ...location })),
    })),
    warehouses: seed.warehouses.map((warehouse) => ({ ...warehouse })),
    nextItemId: nextId(seed.items.map((item) => item.id)),
    // An unresolved reference must not silently become a new warehouse's location.
    nextWarehouseId: nextId([
      ...seed.warehouses.map((warehouse) => warehouse.id),
      ...seed.items.flatMap((item) =>
        item.locations.map((location) => location.warehouseId),
      ),
    ]),
  };
}
