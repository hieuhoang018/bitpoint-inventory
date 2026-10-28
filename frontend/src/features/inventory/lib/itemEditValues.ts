import type { ItemView } from "@/shared/model";
import type { ItemEditDraft } from "@/shared/utils/schemas/item-edit.schema";

export function itemEditValues(item: ItemView): ItemEditDraft {
  return {
    name: item.name,
    barcode: item.barcode ?? "",
    price: item.price ?? "",
    serialNumber: item.serialNumber ?? "",
    unit: item.unit ?? "",
  };
}
