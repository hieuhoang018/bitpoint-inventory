import type { InventoryItemRead } from "@/features/inventory/api/inventoryRead";
import { toInventoryViews } from "@/features/inventory/api/inventoryRead";
import type { WarehouseView, ItemView } from "@/shared/model";
export function toItemView(
  dto: InventoryItemRead,
  warehouses: readonly WarehouseView[],
): ItemView {
  const item = toInventoryViews([dto])[0];
  return {
    ...item,
    locations: item.locations.map((location) => ({
      ...location,
      warehouseName:
        warehouses.find((warehouse) => warehouse.id === location.warehouseId)
          ?.name ?? null,
    })),
  };
}
