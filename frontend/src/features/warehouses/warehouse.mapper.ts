import { WarehouseReadDto } from "@/shared/model/dto";
import { WarehouseView } from "@/shared/model/views";

export function toWarehouseView(dto: WarehouseReadDto): WarehouseView {
    return {
        id: String(dto.id),
        name: dto.name,
        location: dto.location,
        reportedItemCount: dto.itemCount
    };
}