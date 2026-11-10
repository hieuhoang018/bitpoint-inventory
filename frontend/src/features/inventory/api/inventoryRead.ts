import { z } from "zod";
import type { ItemView, WarehouseView } from "@/shared/model";
import { itemReadSchema } from "@/shared/utils/schemas/item.schema";
import { warehouseReadSchema } from "@/shared/utils/schemas/warehouse.schema";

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
const countSchema = z.union([
  z.number().int().nonnegative(),
  z
    .string()
    .regex(/^(0|[1-9]\d*)$/)
    .pipe(
      z
        .string()
        .refine((value) => BigInt(value) <= BigInt(Number.MAX_SAFE_INTEGER)),
    )
    .transform(Number),
]);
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
const warehouseSchema = warehouseReadSchema.extend({
  id: idSchema,
  name: nameSchema,
  location: nameSchema,
  itemCount: countSchema,
});

export function decodeInventoryItems(data: unknown): readonly ItemView[] {
  return z
    .array(itemSchema)
    .parse(data)
    .map((item) => ({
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

export function decodeInventoryWarehouses(
  data: unknown,
): readonly WarehouseView[] {
  return z
    .array(warehouseSchema)
    .parse(data)
    .map((warehouse) => ({
      id: warehouse.id,
      name: warehouse.name,
      location: warehouse.location,
      reportedItemCount: warehouse.itemCount,
    }));
}
