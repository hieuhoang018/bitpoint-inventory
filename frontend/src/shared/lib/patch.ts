import { 
    canonicalDecimal,
    decimalTextSchema
} from "@/shared/utils/schemas/shared.schema";
import {
    itemPatchSchema,
    type ItemPatchPayload,
    type ItemRead,
    type ItemDraft
} from "@/shared/utils/schemas/item.schema";
import {
    warehousePatchSchema,
    type WarehouseRead,
    type WarehouseDraft
} from "@/shared/utils/schemas/warehouse.schema";

/**
 * Trims surrounding white space form an optional text draft.
 * 
 * An empty result remans an empty string. Caller decides whether that
 * means that the field should be cleared or omitted.
 * 
 * @param value Text input from form
 * @returns Trimmed input
 */
function normalizedOptionalText(value: string): string {
    return value.trim();
}

/**
 * Normalizes an optional text value from the original API data.
 * 
 * Null and undefined are converted to an empty string so they can be
 * compared consistently with a trimmed form value
 * 
 * @param value Original text value which may be null or undefined
 * @returns Trimmed text or empty string when no value exists
 */
function normalizedBaselineText(
    value: string | null | undefined
): string {
    return value?.trim() ?? "";
}

/**
 * Checks whether the price entered in the form represents the same
 * value as the original price. Comparison uses canonical decimal strings.
 * draft 1 baseline 1 -> unchanged
 * draft 2 baseline 1 -> changed
 * draft blank baseline null -> unchanged
 * @param draft Price text from form input
 * @param baseline Original price from API
 * @returns True when draft and baseline represent same value
 */
function samePrice(
    draft: string,
    baseline: number | null | undefined
): boolean {
    const trimmed = draft.trim();

    if (trimmed === "") return baseline == null;

    const parsed = decimalTextSchema.safeParse(trimmed);
    if (!parsed.success) return false;

    if (baseline === null) {
        return false;
    }

    return parsed.data.text === canonicalDecimal(String(baseline));
}

/**
 * Builds an item PATCH payload by comparing the edited form values
 * with the original item data.
 * 
 * Only changed fields are added to the patch:
 * -Changed text fields contain trimmed strings
 * -Cleared optional text fields contain null
 * -Cleared price contains null
 * -Supplied price is validated and converted to number
 * -Unchanged fields are omitted
 * 
 * The completed object is validated by itemPatchSchema before
 * it is returned.
 * @param draft Current item form values
 * @param baseline Original item data loaded from the API
 * @returns A validated item PATCH payload
 */
export function buildItemPatch(
    draft: ItemDraft,
    baseline: ItemRead
): ItemPatchPayload {
    const patch: Record<string, unknown> = {};

    const name = draft.name.trim();

    if (name !== baseline.name) {
        patch.name = name;
    }

    const barcode = normalizedOptionalText(draft.barcode);
    const oldBarcode = normalizedBaselineText(baseline.barcode);

    if (barcode !== oldBarcode) {
        patch.barcode = barcode === "" ? null : barcode;
    }

    if (!samePrice(draft.price, baseline.price)) {
        const value = draft.price.trim();

        if (value === "") {
            patch.price = null;
        } else {
            const parsed = decimalTextSchema.parse(value);
            patch.price = parsed.value;
        }
    }

    const serialNumber = normalizedOptionalText(draft.serialNumber);
    const oldSerialNumber = normalizedBaselineText(baseline.serialNumber);

    if (serialNumber !== oldSerialNumber) {
        patch.serialNumber = serialNumber === ""
            ? null
            : serialNumber;
    }

    const unit = normalizedOptionalText(draft.unit);
    const oldUnit = normalizedBaselineText(baseline.unit);

    if (unit !== oldUnit) {
        patch.unit = unit === ""
            ? null
            : unit;
    }

    // Return validated final patch
    return itemPatchSchema.parse(patch);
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
    baseline: WarehouseRead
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

