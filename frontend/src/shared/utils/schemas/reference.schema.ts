import { z } from "zod";

export const referenceCreateSchema = z.object({
  name: z.string().trim().min(1, "Enter a name."),
});

export const referenceIdSchema = z.union([
  z
    .string()
    .regex(/^[1-9]\d*$/)
    .pipe(z.string().refine((id) => BigInt(id) <= 9223372036854775807n)),
  z.number().int().positive().max(Number.MAX_SAFE_INTEGER).transform(String),
]);
const nameSchema = z.string().refine((name) => name.trim().length > 0);

// develop returns resource-specific column names; the UI uses one display shape.
export const referenceReadSchemas = {
  manufacturers: z
    .object({ manufacturer_id: referenceIdSchema, name: nameSchema })
    .transform(({ manufacturer_id, name }) => ({ id: manufacturer_id, name })),
  "device-types": z
    .object({ device_type_id: referenceIdSchema, name: nameSchema })
    .transform(({ device_type_id, name }) => ({ id: device_type_id, name })),
};

export type ReferenceCreateValues = z.output<typeof referenceCreateSchema>;
export type ReferenceKind = keyof typeof referenceReadSchemas;
