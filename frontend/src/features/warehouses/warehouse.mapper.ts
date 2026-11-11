import type { WarehouseView } from "@/shared/model";
import type { WarehouseRead } from "@/shared/utils/schemas/warehouse.schema";

export function toWarehouseView(dto: WarehouseRead): WarehouseView {
  return {
    id: dto.id,
    name: dto.name,
    location: dto.location,
    reportedItemCount: dto.itemCount,
  };
}
