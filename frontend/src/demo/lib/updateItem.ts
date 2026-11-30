import { DemoActionError } from "../DemoActionError";
import type { DemoInventoryState, ItemScalarChanges } from "../model";

export function updateItem(
  state: DemoInventoryState,
  id: string,
  changes: ItemScalarChanges,
): DemoInventoryState {
  const item = state.items.find((record) => record.id === id);
  if (!item)
    throw new DemoActionError(
      "item-not-found",
      "This item is no longer available.",
    );

  // Explicit allowlist: IDs, collections, photographs, and UI-only fields cannot leak in.
  const updated = {
    ...item,
    name: changes.name === undefined ? item.name : changes.name,
    ...(changes.description === undefined
      ? {}
      : { description: changes.description }),
    barcode: changes.barcode === undefined ? item.barcode : changes.barcode,
    price: changes.price === undefined ? item.price : changes.price,
    serialNumber:
      changes.serialNumber === undefined
        ? item.serialNumber
        : changes.serialNumber,
    ...(changes.manufacturerId === undefined
      ? {}
      : { manufacturerId: changes.manufacturerId }),
    ...(changes.deviceTypeId === undefined
      ? {}
      : { deviceTypeId: changes.deviceTypeId }),
    unit: changes.unit === undefined ? item.unit : changes.unit,
    nicknames:
      changes.nicknames === undefined ? item.nicknames : [...changes.nicknames],
  };
  if (
    updated.name === item.name &&
    updated.description === item.description &&
    updated.barcode === item.barcode &&
    updated.price === item.price &&
    updated.serialNumber === item.serialNumber &&
    updated.manufacturerId === item.manufacturerId &&
    updated.deviceTypeId === item.deviceTypeId &&
    updated.unit === item.unit &&
    JSON.stringify(updated.nicknames) === JSON.stringify(item.nicknames)
  )
    return state;

  return {
    ...state,
    items: state.items.map((record) => (record === item ? updated : record)),
  };
}
