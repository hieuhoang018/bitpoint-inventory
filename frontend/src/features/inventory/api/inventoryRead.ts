import { z } from "zod";
import type { ItemView } from "@/shared/model";
import { itemReadSchema } from "@/shared/utils/schemas/item.schema";

export const inventoryIdSchema = z.union([
  z
    .string()
    .regex(/^[1-9]\d*$/)
    .pipe(z.string().refine((value) => BigInt(value) <= 9223372036854775807n)),
  z.number().int().positive().max(Number.MAX_SAFE_INTEGER).transform(String),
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
  id: inventoryIdSchema,
  warehouseId: inventoryIdSchema,
  shelfRow: z.string(),
  shelfBay: coordinateSchema,
  shelfLocation: coordinateSchema,
  quantity: decimalSchema.nullish(),
});
export const inventoryItemReadSchema = itemReadSchema.extend({
  id: inventoryIdSchema,
  name: nameSchema,
  price: decimalSchema.nullish(),
  // SQL json_agg returns null when no child rows exist.
  nicknames: z.array(z.string()).nullable(),
  images: z.array(z.string()).nullish(),
  locations: z.array(locationSchema).nullable(),
});
export const inventoryItemsReadSchema = z.array(inventoryItemReadSchema);
export type InventoryItemRead = z.output<typeof inventoryItemReadSchema> & {
  readonly imageRevision?: string;
};

export function decodeInventoryItems(data: unknown): readonly ItemView[] {
  return toInventoryViews(inventoryItemsReadSchema.parse(data));
}

export function getItemImageUrl(
  itemId: string,
  imagePath: string | null | undefined,
  revision?: string,
): string | null {
  if (!imagePath) return null;

  const filename = imagePath.split("/").filter(Boolean).pop();

  if (!filename) return null;

  return `/api/images/${itemId}/${encodeURIComponent(filename)}${revision ? `?v=${encodeURIComponent(revision)}` : ""}`;
}

/** Derive presentation outside the cache; warehouse names stay in their own query. */
export function toInventoryViews(
  items: readonly InventoryItemRead[],
): readonly ItemView[] {
  return items.map((item) => ({
    id: item.id,
    name: item.name,
    ...(item.description === undefined
      ? {}
      : { description: item.description }),
    nicknames: item.nicknames ?? [],
    barcode: item.barcode ?? null,
    serialNumber: item.serialNumber ?? null,
    ...(item.manufacturer === undefined
      ? {}
      : { manufacturer: item.manufacturer }),
    ...(item.deviceType === undefined ? {} : { deviceType: item.deviceType }),
    ...(item.manufacturerId == null
      ? {}
      : { manufacturerId: String(item.manufacturerId) }),
    ...(item.deviceTypeId == null
      ? {}
      : { deviceTypeId: String(item.deviceTypeId) }),
    price: item.price ?? null,
    unit: item.unit ?? null,
    images: item.images ?? [],
    imageRevision: item.imageRevision,
    photographPath: getItemImageUrl(
      item.id,
      item.photographPath ?? item.images?.[0],
      item.imageRevision,
    ),
    locations: (item.locations ?? []).map((location) => ({
      ...location,
      ...(location.id === undefined ? {} : { id: String(location.id) }),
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
