import type { ItemView } from "@/shared/model";
import { canonicalDecimalTextSchema } from "@/shared/utils/schemas/shared.schema";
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
  >
>;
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
>;

/** Only meaningful scalar differences; stored decimals stay textual in the demo. */
export function buildItemChanges(
  draft: ItemEditDraft,
  baseline: ItemScalarBaseline,
): ItemScalarChanges {
  // Select explicitly: callers cannot submit read-only collections through this boundary.
  itemEditSchema(baseline.price).parse({
    name: draft.name,
    description: draft.description,
    barcode: draft.barcode,
    price: draft.price,
    serialNumber: draft.serialNumber,
    manufacturerId: draft.manufacturerId,
    deviceTypeId: draft.deviceTypeId,
    unit: draft.unit,
  });
  const changes: {
    -readonly [K in keyof ItemScalarChanges]: ItemScalarChanges[K];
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
  return changes;
}
