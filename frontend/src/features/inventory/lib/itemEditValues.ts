import type { ItemView } from "@/shared/model";
import type { ItemEditDraft } from "@/shared/utils/schemas/item-edit.schema";

export function itemEditValues(item: ItemView): ItemEditDraft {
  return {
    name: item.name,
    description: item.description ?? "",
    barcode: item.barcode ?? "",
    price: item.price ?? "",
    serialNumber: item.serialNumber ?? "",
    manufacturerId: item.manufacturerId ?? "",
    deviceTypeId: item.deviceTypeId ?? "",
    unit: item.unit ?? "",
    nicknames: item.nicknames.map((value) => ({ value })),
    locations: item.locations.map((location) => ({
      ...(location.id === undefined ? {} : { locationId: location.id }),
      warehouseId: location.warehouseId,
      shelfRow: location.shelfRow,
      shelfBay: location.shelfBay,
      shelfLocation: location.shelfLocation,
      quantity: location.quantity ?? "",
    })),
  };
}
