import type { ItemReadDto } from "@/shared/utils/schemas/item.schema"
import type { ItemView, WarehouseView, LocationView } from "@/shared/model";

export function toItemView(
    dto: ItemReadDto,
    warehouses: readonly WarehouseView[]
): ItemView {
    return {
        id: String(dto.id),
        name: dto.name,
        nicknames: dto.nicknames ?? [],
        barcode: dto.barcode ?? null,
        serialNumber: dto.serialNumber ?? null,
        price: dto.price == null
            ? null
            : String(dto.price),
        unit: dto.unit ?? null,
        photographPath: dto.photographPath ?? null,
        locations: (dto.locations ?? []).map((location): LocationView => ({
            key: JSON.stringify([
                dto.id,
                location.warehouseId,
                location.shelfRow,
                location.shelfBay,
                location.shelfLocation
            ]),

            warehouseId: String(location.warehouseId),

            warehouseName:
              warehouses.find(
                (warehouse) =>
                  warehouse.id === String(location.warehouseId),
              )?.name ?? null,
          
            shelfRow: location.shelfRow,
          
            shelfBay: String(location.shelfBay),
          
            shelfLocation: String(location.shelfLocation),
          
            quantity: location.quantity == null
                ? null
                : String(location.quantity),
        })),
    }
};