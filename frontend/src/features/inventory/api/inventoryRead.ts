import { z } from "zod";
import type { ItemView } from "@/shared/model";
import { itemReadSchema } from "@/shared/utils/schemas/item.schema";

const idSchema = z.union([
  z
    .string()
    .regex(/^[1-9]\d*$/)
    .pipe(z.string().refine((value) => BigInt(value) <= 9223372036854775807n)),
  z.number().int().positive().transform(String),
]);
const decimalSchema = z.union([
  z.string().regex(/^[+-]?(?:\d+(?:\.\d*)?|\.\d+)$/),
  z.number().transform(String),
]);
const coordinateSchema = z.union([
  z.string(),
  z.number().int().transform(String),
]);
const nameSchema = z.string().refine((value) => value.trim().length > 0);
const locationSchema = z.object({
  warehouseId: idSchema,
  shelfRow: z.string(),
  shelfBay: coordinateSchema,
  shelfLocation: coordinateSchema,
  quantity: decimalSchema.nullish(),
});
const itemSchema = itemReadSchema.extend({
  id: idSchema,
  name: nameSchema,
  price: decimalSchema.nullish(),
  // SQL json_agg returns null when no child rows exist.
  nicknames: z.array(z.string()).nullable(),
  images: z.array(z.string()).nullish(),
  locations: z.array(locationSchema).nullable(),
});
export const inventoryItemsReadSchema = z.array(itemSchema);
export type InventoryItemRead = z.output<typeof itemSchema>;

export function decodeInventoryItems(data: unknown): readonly ItemView[] {
  return toInventoryViews(inventoryItemsReadSchema.parse(data));
}

/** Derive presentation outside the cache; warehouse names stay in their own query. */
export function toInventoryViews(
  items: readonly InventoryItemRead[],
): readonly ItemView[] {
  return items.map((item) => ({
    id: item.id,
    name: item.name,
    nicknames: item.nicknames ?? [],
    barcode: item.barcode ?? null,
    serialNumber: item.serialNumber ?? null,
    price: item.price ?? null,
    unit: item.unit ?? null,
    photographPath:
      item.photographPath ??
      (item.images?.[0]
        ? `/api/images/${item.id}/${encodeURIComponent(item.images[0])}`
        : null),
    locations: (item.locations ?? []).map((location) => ({
      ...location,
      key: JSON.stringify([
        item.id,
        location.warehouseId,
        location.shelfRow,
        location.shelfBay,
        location.shelfLocation,
      ]),
      warehouseName: null,
      quantity: location.quantity ?? null,
    })),
  }));
}
