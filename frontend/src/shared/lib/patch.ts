import { decimalTextSchema } from "@/shared/utils/schemas/shared.schema";
import {
  itemPatchSchema,
  type ItemPatchPayload,
} from "@/shared/utils/schemas/item.schema";
import type { ItemEditDraft } from "@/shared/utils/schemas/item-edit.schema";
import {
  warehousePatchSchema,
  type WarehouseRead,
  type WarehouseDraft,
} from "@/shared/utils/schemas/warehouse.schema";
import { buildItemChanges, type ItemScalarBaseline } from "./buildItemChanges";

/** Future wire payload; the demo uses the same differences with textual decimals. */
export function buildItemPatch(
  draft: ItemEditDraft,
  baseline: ItemScalarBaseline,
): ItemPatchPayload {
  const changes = buildItemChanges(draft, baseline);
  if (Object.keys(changes).length === 0) return {};
  return itemPatchSchema.parse({
    ...changes,
    ...(changes.price === undefined
      ? {}
      : {
          price:
            changes.price === null
              ? null
              : decimalTextSchema.parse(changes.price).value,
        }),
  });
}
/**
 * Builds a warehouse PATCH payload by comparing the edited warehouse
 * form with the original warehouse data.
 *
 * Only changed fields are included. Text is trimmed before comparison
 * and before it is added to the outgoing payload.
 *
 * The completed patch is validated by warehousePatchSchema.
 *
 * @param draft Current warehouse form values
 * @param baseline Original warehouse data loaded from API
 * @returns Validated warehouse PATCH payload
 */
export function buildWarehousePatch(
  draft: WarehouseDraft,
  baseline: Pick<WarehouseRead, "name" | "location">,
) {
  const patch: Record<string, unknown> = {};

  const name = draft.name.trim();
  const location = draft.location.trim();

  if (name !== baseline.name.trim()) patch.name = name;
  if (location !== baseline.location.trim()) {
    patch.location = location;
  }

  // Return validated final payload
  return warehousePatchSchema.parse(patch);
}
