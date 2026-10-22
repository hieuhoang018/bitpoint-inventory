import { z } from "zod";
import {
  canonicalDecimalTextSchema,
  decimalTextSchema,
  requiredTextSchema,
} from "./shared.schema";

/** Raw scalar drafts only; normalization happens after successful validation. */
export function itemEditSchema(baselinePrice: string | null = null) {
  return z
    .object({
      name: z
        .string()
        .refine(
          (value) => requiredTextSchema.safeParse(value).success,
          "Enter an item name.",
        ),
      barcode: z.string(),
      price: z.string().superRefine((value, ctx) => {
        if (!value.trim()) return;
        const text = canonicalDecimalTextSchema.safeParse(value);
        const baseline = canonicalDecimalTextSchema.safeParse(baselinePrice);
        // An unchanged read value is not serialized, even if it exceeds Number precision.
        if (text.success && baseline.success && text.data === baseline.data)
          return;
        const result = decimalTextSchema.safeParse(value);
        if (!result.success) {
          ctx.addIssue({
            code: "custom",
            message: result.error.issues[0].message,
          });
        }
      }),
      serialNumber: z.string(),
      unit: z.string(),
    })
    .strict();
}

export type ItemEditDraft = z.infer<ReturnType<typeof itemEditSchema>>;
