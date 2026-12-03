import { referenceIdSchema } from "./reference.schema";
import { z } from "zod";
import {
  requiredTextSchema,
  decimalTextSchema,
  optionalDecimalTextSubmitSchema,
  optionalTextDraftSchema,
} from "@/shared/utils/schemas/shared.schema";
import {
  itemLocationsCreateValuesSchema,
  locationDraftSchema,
  locationReadSchema,
} from "@/shared/utils/schemas/item-location.schema";

export const MAX_ITEM_COPIES = 100;
const copiesError = `Enter a whole number from 1 to ${MAX_ITEM_COPIES}.`;
const copiesSchema = z
  .number({ error: copiesError })
  .int(copiesError)
  .min(1, copiesError)
  .max(MAX_ITEM_COPIES, copiesError)
  .default(1);

/**
 * Schema describing the raw values stored in the item form.
 *
 * Draft schemas allow users to enter values before they are ready
 * for submission. For example a price is stored as a string so the
 * input can temporarily contain incomplete decimal text.
 *
 * Locations are also represented as draft data until submission.
 *
 * Usage: Use this schema to validate the general shape of the form
 * state, not as the final API payload schema.
 */
export const itemDraftSchema = z.object({
  name: z.string(),
  copies: copiesSchema,
  description: z.string().optional(),
  barcode: optionalTextDraftSchema,
  price: z.string(),
  serialNumber: optionalTextDraftSchema,
  manufacturerId: optionalTextDraftSchema.default(""),
  deviceTypeId: optionalTextDraftSchema.default(""),
  unit: optionalTextDraftSchema,
  nicknames: z.array(z.string()),
  locations: z.array(locationDraftSchema),
});

/**
 * Type representing the input accepted by ItemDraftSchema.
 *
 * z.input extracrts the schema's input type. Here the fields
 * represent raw form values before create-time transformations.
 */
export type ItemDraft = z.input<typeof itemDraftSchema>;

/**
 * Helper schema for optional text fields during item creation.
 *
 * It trims whitespace from the input and converts a blank result into
 * undefined.
 *
 * Fields with undefined values can then be omitted from the outgoing
 * API payload.
 */
const optionalTextForCreate = z
  .string()
  .transform((value) => value.trim())
  .transform((value) => (value === "" ? undefined : value));

/**
 * Validated item form values before API serialization.
 *
 * It validates required fields, parses the optional price, validates
 * storage locations and checks for duplicate nicknames. Decimal results retain
 * canonical text until the request payload is built.
 */
export const itemCreateValuesSchema = z
  .object({
    name: requiredTextSchema,
    copies: copiesSchema,
    description: optionalTextForCreate.optional(),
    barcode: optionalTextForCreate,
    price: optionalDecimalTextSubmitSchema,
    serialNumber: optionalTextForCreate,
    manufacturerId: optionalTextForCreate,
    deviceTypeId: optionalTextForCreate,
    unit: optionalTextForCreate,
    nicknames: z.array(z.string()),
    locations: itemLocationsCreateValuesSchema,
  })
  .superRefine((item, ctx) => {
    if (item.copies > 1) {
      if (item.serialNumber !== undefined)
        ctx.addIssue({
          code: "custom",
          path: ["serialNumber"],
          message: "Leave the serial number blank when creating multiple copies.",
        });
      item.locations.forEach((location, index) => {
        if (location.quantity && location.quantity.text !== "1")
          ctx.addIssue({
            code: "custom",
            path: ["locations", index, "quantity"],
            message: "Enter 1 or leave the quantity blank for multiple copies.",
          });
      });
    } else if (item.serialNumber !== undefined) {
      for (const field of ["manufacturerId", "deviceTypeId"] as const) {
        if (item[field] === undefined) {
          ctx.addIssue({
            code: "custom",
            path: [field],
            message: "Required when a serial number is provided.",
          });
        }
      }
      if (item.locations.length > 1) {
        ctx.addIssue({
          code: "custom",
          path: ["locations"],
          message:
            "An item with a serial number can have at most one storage location.",
        });
      }
    }

    // Chceks nicknames for duplicates
    const seen = new Set<string>();

    item.nicknames.forEach((nickname, index) => {
      const normalized = nickname.trim();

      if (!normalized) return;

      if (seen.has(normalized)) {
        ctx.addIssue({
          code: "custom",
          path: ["nicknames", index],
          message: "Nickname already added.",
        });
      }

      seen.add(normalized);
    });
  });

const numericCatalogIdSchema = z
  .string()
  .regex(/^[1-9]\d*$/)
  .transform(Number)
  .pipe(z.number().int().positive().max(Number.MAX_SAFE_INTEGER));
const numericCreateFieldsSchema = z.object({
  manufacturerId: numericCatalogIdSchema.optional(),
  deviceTypeId: numericCatalogIdSchema.optional(),
  price: decimalTextSchema.optional(),
  locations: z.array(
    z.object({
      warehouseId: z
        .string()
        .regex(/^[1-9]\d*$/, "Choose a valid warehouse.")
        .transform(Number)
        .pipe(z.number().int().positive()),
      quantity: decimalTextSchema.optional(),
    }),
  ),
});

export const itemCreateSchema = itemCreateValuesSchema.transform(
  (item, ctx) => {
    const numeric = numericCreateFieldsSchema.safeParse({
      price: item.price?.text,
      manufacturerId: item.manufacturerId,
      deviceTypeId: item.deviceTypeId,
      locations: item.locations.map((location) => ({
        warehouseId: location.warehouseId,
        quantity: location.quantity?.text,
      })),
    });
    if (!numeric.success) {
      for (const issue of numeric.error.issues) ctx.addIssue({ ...issue });
      return z.NEVER;
    }
    return {
      // Validated item data to final create payload
      name: item.name,
      ...(item.copies > 1 ? { copies: item.copies } : {}),
      ...(item.description === undefined
        ? {}
        : { description: item.description }),
      ...(item.barcode !== undefined ? { barcode: item.barcode } : {}),
      ...(numeric.data.price !== undefined
        ? { price: numeric.data.price.value }
        : {}),
      ...(item.serialNumber !== undefined
        ? { serialNumber: item.serialNumber }
        : {}),
      ...(item.manufacturerId !== undefined
        ? { manufacturerId: numeric.data.manufacturerId }
        : {}),
      ...(item.deviceTypeId !== undefined
        ? { deviceTypeId: numeric.data.deviceTypeId }
        : {}),
      ...(item.unit !== undefined ? { unit: item.unit } : {}),
      nicknames: item.nicknames.map((value) => value.trim()).filter(Boolean),
      locations: item.locations.map((location, index) => {
        const quantity = numeric.data.locations[index].quantity;
        return {
          warehouseId: numeric.data.locations[index].warehouseId,
          shelfRow: location.shelfRow,
          shelfBay: location.shelfBay,
          shelfLocation: location.shelfLocation,
          ...(quantity !== undefined ? { quantity: quantity.value } : {}),
        };
      }),
    };
  },
);

/**
 * Type representing the raw input accepted by ItemCreateSchema.
 *
 * Describes data before the schemas transformations so optional
 * decimal fields are still represented as strings.
 */
export type ItemCreateInput = z.input<typeof itemCreateSchema>;

/**
 * Type representing the final transformed create payload.
 *
 * Describes output after validation and transformation, including
 * numeric price and quantity values and omitted optional fields where
 * their parsed values are undefined.
 */
export type ItemCreatePayload = z.output<typeof itemCreateSchema>;

/**
 * Schema validating an item PATCH payload.
 *
 * Every field is optional because PATCH request can update only
 * selected fields.
 */
export const itemPatchSchema = z
  .object({
    name: requiredTextSchema.optional(),
    description: z.string().nullable().optional(),
    barcode: z.string().nullable().optional(),
    price: z.number().nullable().optional(),
    serialNumber: z.string().nullable().optional(),
    manufacturerId: z.string().nullable().optional(),
    deviceTypeId: z.string().nullable().optional(),
    unit: z.string().nullable().optional(),
    nicknames: z.array(z.string()).optional(),
  })
  .strict()
  .refine(
    (patch) => Object.values(patch).some((value) => value !== undefined),
    "There are no changes to save",
  );

/**
 * Type representing a validated item PATCH payload.
 *
 * Inferred from the schema so typescript type stays aligned with
 * the fields and nullability accepted by the validator.
 */
export type ItemPatchPayload = z.output<typeof itemPatchSchema>;

/**
 * Schema describing the item data returned by API
 *
 * This schema validates incoming server data. Some fields are
 * optional or nullable because the API may omit them or return null
 * when no value is available.
 */
export const itemReadSchema = z.object({
  description: z.string().nullish(),
  manufacturer: z.string().nullable().optional(),
  deviceType: z.string().nullable().optional(),
  manufacturerId: referenceIdSchema.nullable().optional(),
  deviceTypeId: referenceIdSchema.nullable().optional(),
  id: z.union([z.string(), z.number()]),
  name: z.string(),
  barcode: z.string().nullable().optional(),
  price: z.number().nullable().optional(),
  serialNumber: z.string().nullable().optional(),
  unit: z.string().nullable().optional(),
  photographPath: z.string().nullable().optional(),
  nicknames: z.array(z.string()).optional(),
});

export const itemReadSchemaNew = z.object({
  manufacturer: z.string().nullable().optional(),
  deviceType: z.string().nullable().optional(),
  manufacturerId: referenceIdSchema.nullable().optional(),
  deviceTypeId: referenceIdSchema.nullable().optional(),
  id: z.union([z.string(), z.number()]),
  name: z.string(),
  barcode: z.string().nullable().optional(),
  price: z.union([z.string(), z.number()]).nullable().optional(),
  serialNumber: z.string().nullable().optional(),
  photographPath: z.string().nullable().optional(),
  unit: z.string().nullable().optional(),
  nicknames: z.array(z.string()).nullable().optional(),
  locations: z.array(locationReadSchema),
});

/**
 * Type representing a validated item returned by the API.
 *
 * The type is inferred from itemReadSchema, keeping the read model
 * type consistent with the fields accepted by the schema.
 */
export type ItemReadDto = z.output<typeof itemReadSchemaNew>;
