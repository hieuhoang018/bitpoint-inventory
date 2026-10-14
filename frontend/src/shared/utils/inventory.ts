import type { ItemView, WarehouseView } from '../model';

export function getWarehouseName(
  warehouseId: string,
  warehouses: readonly WarehouseView[],
): string | null {
  return warehouses.find((warehouse) => warehouse.id === warehouseId)?.name ?? null;
}

export function getWarehouseCounts(items: readonly ItemView[], warehouseId: string) {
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

export function formatQuantity(quantity: string | null, unit: string | null): string {
  if (quantity === null) return 'Not tracked';
  return unit ? `${quantity} ${unit}` : `${quantity} (unit not set)`;
}
