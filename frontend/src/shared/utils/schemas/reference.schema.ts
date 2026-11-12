import { z } from "zod";
export const referenceCreateSchema = z.object({
  name: z.string().trim().min(1, "Enter a name."),
});
export const referenceReadSchema = z.object({
  id: z
    .string()
    .regex(/^[1-9]\d*$/)
    .refine((id) => BigInt(id) <= 9223372036854775807n),
  name: z.string().trim().min(1),
});
export type ReferenceCreateValues = z.output<typeof referenceCreateSchema>;
export type ReferenceKind = "manufacturers" | "device-types";
