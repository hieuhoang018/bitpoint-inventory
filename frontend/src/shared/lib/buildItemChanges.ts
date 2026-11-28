import type { ItemView } from "@/shared/model";
import {
  canonicalDecimalTextSchema,
  decimalTextSchema,
} from "@/shared/utils/schemas/shared.schema";
import {
  itemEditSchema,
  type ItemEditDraft,
} from "@/shared/utils/schemas/item-edit.schema";

export type ItemScalarChanges = Partial<
  Pick<
    ItemView,
    | "name"
    | "description"
    | "barcode"
    | "price"
    | "serialNumber"
    | "unit"
    | "manufacturerId"
    | "deviceTypeId"
    | "nicknames"
  >
>;
export type ItemLocationPatch = Record<
  string,
  Record<string, string | number | null>
>;
export type ItemChanges = ItemScalarChanges & { locations?: ItemLocationPatch };
export type ItemScalarBaseline = Pick<
  ItemView,
  | "name"
  | "description"
  | "barcode"
  | "price"
  | "serialNumber"
  | "unit"
  | "manufacturerId"
  | "deviceTypeId"
  | "nicknames"
  | "locations"
>;

/** Only meaningful scalar differences; stored decimals stay textual in the demo. */
export function buildItemChanges(
  draft: ItemEditDraft,
  baseline: ItemScalarBaseline,
): ItemChanges {
  // Select explicitly: callers cannot submit read-only collections through this boundary.
  itemEditSchema(baseline.price, baseline).parse({
    name: draft.name,
    description: draft.description,
    barcode: draft.barcode,
    price: draft.price,
    serialNumber: draft.serialNumber,
    manufacturerId: draft.manufacturerId,
    deviceTypeId: draft.deviceTypeId,
    unit: draft.unit,
    nicknames: draft.nicknames,
    locations: draft.locations,
  });
  const changes: {
    -readonly [K in keyof ItemChanges]: ItemChanges[K];
  } = {};
  if (draft.name.trim() !== baseline.name.trim())
    changes.name = draft.name.trim();
  for (const field of [
    "barcode",
    "serialNumber",
    "unit",
    "description",
  ] as const) {
    const text = draft[field];
    if (text === undefined) continue;
    const value = text.trim() || null;
    if (value !== (baseline[field]?.trim() || null)) changes[field] = value;
  }
  for (const field of ["manufacturerId", "deviceTypeId"] as const) {
    if (draft[field] === undefined) continue;
    const value = draft[field]!.trim() || null;
    if (value !== (baseline[field] ?? null)) changes[field] = value;
  }
  const price = draft.price.trim()
    ? canonicalDecimalTextSchema.parse(draft.price)
    : null;
  const oldPrice =
    baseline.price === null
      ? null
      : canonicalDecimalTextSchema.parse(baseline.price);
  if (price !== oldPrice) changes.price = price;
  const nicknames = draft.nicknames
    .map(({ value }) => value.trim())
    .filter(Boolean);
  const baselineNicknames = baseline.nicknames
    .map((value) => value.trim())
    .filter(Boolean);
  if (JSON.stringify(nicknames) !== JSON.stringify(baselineNicknames))
    changes.nicknames = nicknames;
  const locationChanges: ItemLocationPatch = {};
  draft.locations.forEach((location, index) => {
    const previous = baseline.locations[index];
    const key = location.locationId ?? "new";
    const fields: Record<string, string | number | null> = {};
    if (!previous) {
      fields.warehouseId = Number(location.warehouseId);
      fields.shelfRow = location.shelfRow.trim();
      fields.shelfBay = location.shelfBay.trim();
      fields.shelfLocation = location.shelfLocation.trim();
      fields.quantity = location.quantity.trim()
        ? decimalTextSchema.parse(location.quantity).value
        : null;
    } else {
      if (location.warehouseId !== previous.warehouseId)
        fields.warehouseId = Number(location.warehouseId);
      if (location.shelfRow.trim() !== previous.shelfRow)
        fields.shelfRow = location.shelfRow.trim();
      if (location.shelfBay.trim() !== previous.shelfBay)
        fields.shelfBay = location.shelfBay.trim();
      if (location.shelfLocation.trim() !== previous.shelfLocation)
        fields.shelfLocation = location.shelfLocation.trim();
      const quantity = location.quantity.trim()
        ? canonicalDecimalTextSchema.parse(location.quantity)
        : null;
      const oldQuantity =
        previous.quantity === null
          ? null
          : canonicalDecimalTextSchema.parse(previous.quantity);
      if (quantity !== oldQuantity)
        fields.quantity =
          quantity === null ? null : decimalTextSchema.parse(quantity).value;
    }
    if (Object.keys(fields).length) locationChanges[key] = fields;
  });
  if (Object.keys(locationChanges).length) changes.locations = locationChanges;
  return changes;
}
