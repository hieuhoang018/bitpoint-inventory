import type { ItemView } from "@/shared/model";

export function getWarehouseCounts(
  items: readonly ItemView[],
  warehouseId: string,
) {
  const itemIds = new Set<string>();
  const rows = new Set<string>();

  for (const item of items) {
    for (const location of item.locations) {
      if (location.warehouseId === warehouseId) {
        itemIds.add(item.id);
        rows.add(location.shelfRow);
      }
    }
  }

  return { itemCount: itemIds.size, rowCount: rows.size };
}
