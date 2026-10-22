import type { WarehouseView } from "@/shared/model";

export function getWarehouseName(
  warehouseId: string,
  warehouses: readonly WarehouseView[],
): string | null {
  return (
    warehouses.find((warehouse) => warehouse.id === warehouseId)?.name ?? null
  );
}
