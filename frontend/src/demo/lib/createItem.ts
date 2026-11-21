import { getWarehouseName } from "@/shared/lib/getWarehouseName";
import type { ItemView } from "@/shared/model";
import { DemoActionError } from "../DemoActionError";
import type { DemoInventoryState, NewDemoItem } from "../model";

export function createItem(
  state: DemoInventoryState,
  values: NewDemoItem,
): DemoInventoryState {
  // Recheck current prerequisites, even if a form validated an earlier snapshot.
  for (const location of values.locations) {
    if (
      !state.warehouses.some(
        (warehouse) => warehouse.id === location.warehouseId,
      )
    ) {
      throw new DemoActionError(
        "warehouse-not-found",
        "A selected warehouse is no longer available.",
      );
    }
  }

  const id = state.nextItemId;
  const item: ItemView = {
    id,
    name: values.name,
    ...(values.description === undefined
      ? {}
      : { description: values.description }),
    barcode: values.barcode,
    price: values.price,
    serialNumber: values.serialNumber,
    unit: values.unit,
    ...(values.manufacturerId === undefined
      ? {}
      : { manufacturerId: values.manufacturerId }),
    ...(values.deviceTypeId === undefined
      ? {}
      : { deviceTypeId: values.deviceTypeId }),
    photographPath: null,
    nicknames: [...values.nicknames],
    locations: values.locations.map((location) => ({
      key: JSON.stringify([
        id,
        location.warehouseId,
        location.shelfRow,
        location.shelfBay,
        location.shelfLocation,
      ]),
      warehouseId: location.warehouseId,
      warehouseName: getWarehouseName(location.warehouseId, state.warehouses),
      shelfRow: location.shelfRow,
      shelfBay: location.shelfBay,
      shelfLocation: location.shelfLocation,
      quantity: location.quantity,
    })),
  };
  return {
    ...state,
    items: [...state.items, item],
    nextItemId: (BigInt(id) + 1n).toString(),
  };
}
