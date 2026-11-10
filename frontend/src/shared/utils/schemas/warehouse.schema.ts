import { z } from "zod";
import { requiredTextSchema } from "@/shared/utils/schemas/shared.schema";

/**
 * Schema describing the raw values held by the warehouse form.
 */
export const warehouseDraftSchema = z.object({
  name: z.string(),
  location: z.string(),
});

/**
 * Type representing the input accepted by warehouseDraftSchema
 */
export type WarehouseDraft = z.input<typeof warehouseDraftSchema>;

/**
 * Schema validating warehouse data when creating a new warehouse.
 * Name and location are required and reject whitespace only values.
 */
export const warehouseCreateSchema = z
  .object({
    name: requiredTextSchema,
    location: requiredTextSchema,
  })
  .strict();

/**
 * Type representing the validated warehouse creation payload.
 * Inferred from warehouseCreateSchema so the type reflects the
 * validated and normalized output.
 */
export type WarehouseCreatePayload = z.output<typeof warehouseCreateSchema>;

/**
 * Schema validating a partial warehouse update (PATCH).
 *
 * Each field is optional as PATCH request can update
 * only name or location or both.
 *
 * Note: This schema doesn't allow null to clear either field. That is
 * appropriate if both fields are required by the API.
 */
export const warehousePatchSchema = z
  .object({
    name: requiredTextSchema.optional(),
    location: requiredTextSchema.optional(),
  })
  .strict()
  .refine(
    (patch) => Object.keys(patch).length > 0,
    "There are no changes to save.",
  );

/**
 * Type representing a validated warehouse PATCH payload.
 *
 * Both fields are optional but any supplied value must be a nonempty
 * string after trimming.
 */
export type WarehousePatchPayload = z.output<typeof warehousePatchSchema>;

/**
 * Schema describing the warehouse data received from the API.
 */
export const warehouseIdSchema = z.union([
  z
    .string()
    .regex(/^[1-9]\d*$/)
    .pipe(
      z
        .string()
        .refine(
          (value) => BigInt(value) <= 9223372036854775807n,
          "Warehouse ID is outside the supported range",
        ),
    ),
  z.number().int().positive().max(Number.MAX_SAFE_INTEGER).transform(String),
]);

const warehouseCountSchema = z.union([
  z.number().int().nonnegative().max(Number.MAX_SAFE_INTEGER),
  z
    .string()
    .regex(/^(0|[1-9]\d*)$/)
    .pipe(
      z
        .string()
        .refine(
          (value) => BigInt(value) <= BigInt(Number.MAX_SAFE_INTEGER),
          "Warehouse count is outside the supported range",
        ),
    )
    .transform(Number),
]);

export const warehouseReadSchema = z.object({
  id: warehouseIdSchema,
  name: z
    .string()
    .refine((value) => value.trim().length > 0, "Warehouse name is missing"),
  location: z
    .string()
    .refine(
      (value) => value.trim().length > 0,
      "Warehouse location is missing",
    ),
  itemCount: warehouseCountSchema,
});

export const warehouseReadSchemaNew = z.object({
  id: z.union([z.string(), z.number()]),
  name: z.string(),
  location: z.string(),
  itemCount: z.coerce.number().int().nonnegative(),
});

/**
 * Type representing a validated warehouse returned by the API.
 *
 * Inferred from warehouseReadSchema to keep code typing aligned with
 * accepted server response.
 */
export type WarehouseRead = z.output<typeof warehouseReadSchema>;
