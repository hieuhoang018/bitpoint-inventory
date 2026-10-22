import { z } from "zod";
import {
    requiredTextSchema,
    optionalDecimalSubmitSchema,
    optionalDecimalTextSubmitSchema
} from "@/shared/utils/schemas/shared.schema";

const DUPLICATE_LOCATION_MESSAGE = "This storage location is already listed.";
const AT_LEAST_ONE_LOCATION_MESSAGE = "Add at least one storage location.";

type LocationKeyFields = {
    warehouseId: string;
    shelfRow: string;
    shelfBay: string;
    shelfLocation: string;
};

/**
 * Builds a unique comparison key for a storage position. Each identifying
 * field is trimmed before comparison so values that differ only in
 * surrounding whitespace are treated as equal.
 *
 * @param location Identifying fileds of a storage position (warehouse
 * id, shelfrow, shelfbay, shelflocation) as LocationKeyFields type
 * @returns Unique key for a complete position (all warehouse fields
 * are filled with non-whitespace), null for incomplete
 */
function locationKey(location: LocationKeyFields): string | null {
    const parts = [
        location.warehouseId.trim(),
        location.shelfRow.trim(),
        location.shelfBay.trim(),
        location.shelfLocation.trim()
    ];

    if (parts.some((part) => !part)) return null;

    return JSON.stringify(parts);
}

/**
 * Adds validation errors for duplicate storage positions.
 * 
 * Iterates through the location list and uses locationKey() to
 * identify complete storage positions.
 * 
 * This function only adds issues to the provided Zod context.
 * 
 * @param locations Storage positions to check for duplicates
 * @param ctx Zod context used to report validation errors
 */
function addDuplicateLocationIssues(
    locations: readonly LocationKeyFields[],
    ctx: z.RefinementCtx
): void {
    const seen = new Set<string>();

    locations.forEach((location, index) => {
        const key = locationKey(location);

        if (key === null) return;

        if (seen.has(key)) {
            ctx.addIssue({
                code: "custom",
                path: [index, "shelfLocation"],
                message: DUPLICATE_LOCATION_MESSAGE
            });
        }

        seen.add(key);
    })
}

/**
 * Schema for one locations raw form state.
 * 
 * This schema allows empty string and incomplete values.
 * 
 * Checks data's basic shape but nothing else.
 */
export const locationDraftSchema = z.object({
    warehouseId: z.string(),
    shelfRow: z.string(),
    shelfBay: z.string(),
    shelfLocation: z.string(),
    quantity: z.string()
});

/**
 * Schema for one location entry when creating an item.
 * 
 * Each identifying field is required and trimmed.
 * 
 * Everything else is required except quantity is optional: blank 
 * becomes undefined, nonblank is validated and parsed by
 * optionalDecimalSubmitSchema.
 * 
 * Parsed quantity when present, contains both canonical decimal
 * text and a numeric value. Final item payload builder can use
 * the NUMERIC value for the API request. 
 */
export const locationCreateEntrySchema = z.object({
    warehouseId: requiredTextSchema,
    shelfRow: requiredTextSchema,
    shelfBay: requiredTextSchema,
    shelfLocation: requiredTextSchema,
    quantity: optionalDecimalSubmitSchema
});

/**
 * Schema validating the entire location list while editing a form.
 * 
 * It checks that:
 * -At least one location entry exists.
 * -Every identifying field is filled in after trimming.
 * -No complete storage position appears more than once
 * 
 * Quantity remains draft text and is not parsed as decimal here. This
 * lets the form validate required fields and duplicates while the user
 * is editing without requiring a finished quantity value. 
 */
export const itemLocationsDraftSchema = z.array(locationDraftSchema)
    .min(1, AT_LEAST_ONE_LOCATION_MESSAGE)
    .superRefine((locations, ctx) => {
        locations.forEach((location, index) => {
            const fields = [
                ["warehouseId", location.warehouseId],
                ["shelfRow", location.shelfRow],
                ["shelfBay", location.shelfBay],
                ["shelfLocation", location.shelfLocation]
            ] as const;

            for (const [field, value] of fields) {
                if (!value.trim()) {
                    ctx.addIssue({
                        code: "custom",
                        path: [index, field],
                        message: "This field is required."
                    });
                }
            }
        })

        addDuplicateLocationIssues(locations, ctx);
    });

/**
 * Schema validating the entire location list for item creation.
 * 
 * It requires at least one location and validates each entry
 * using locationCreateEntrySchema. Parses each optional quantity for
 * submission.
 * 
 * Duplicate detection is applied after entries have passed their 
 * individual schema validation so identifying fields are already trimmed
 * and required.
 */
export const itemLocationsCreateSchema = z.array(locationCreateEntrySchema)
    .min(1, AT_LEAST_ONE_LOCATION_MESSAGE)
    .superRefine(addDuplicateLocationIssues);

/** The demo stores quantities as text; only the wire boundary requires safe numbers. */
export const itemLocationsCreateValuesSchema = z.array(locationCreateEntrySchema.extend({
    quantity: optionalDecimalTextSubmitSchema,
}))
    .min(1, AT_LEAST_ONE_LOCATION_MESSAGE)
    .superRefine(addDuplicateLocationIssues);

/**
 * Type representing the raw input accepted by locationDraftSchema.
 * 
 * All fields including quantity are strings as this type is intended
 * for editable form state.
 */
export type LocationDraft = z.input<typeof locationDraftSchema>;

/**
 * Type representing one validated location entry for item creation.
 * 
 * This is the schema's output type, so identifying fields are validated
 * and trimmed and quantity is represented as undefined or as parsed
 * decimal result.
 */
export type LocationCreateEntry = z.output<typeof locationCreateEntrySchema>;
