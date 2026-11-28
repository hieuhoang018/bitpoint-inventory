import type { ItemView } from "@/shared/model";
import { z } from "zod";
import {
  canonicalDecimalTextSchema,
  decimalTextSchema,
  requiredTextSchema,
} from "./shared.schema";

type ItemEditBaseline = Pick<
  ItemView,
  "serialNumber" | "manufacturerId" | "deviceTypeId" | "locations"
>;

/** Raw scalar drafts only; normalization happens after successful validation. */
export function itemEditSchema(
  baselinePrice: string | null = null,
  baseline?: ItemEditBaseline,
) {
  return z
    .object({
      name: z
        .string()
        .refine(
          (value) => requiredTextSchema.safeParse(value).success,
          "Enter an item name.",
        ),
      description: z.string().optional(),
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
      manufacturerId: z.string().optional(),
      deviceTypeId: z.string().optional(),
      unit: z.string(),
      nicknames: z.array(z.object({ value: z.string() })),
      locations: z.array(
        z.object({
          locationId: z.string().optional(),
          warehouseId: z.string(),
          shelfRow: z.string(),
          shelfBay: z.string(),
          shelfLocation: z.string(),
          quantity: z.string(),
        }),
      ),
    })
    .strict()
    .superRefine((draft, ctx) => {
      draft.locations.forEach((location, index) => {
        if (!location.warehouseId.trim())
          ctx.addIssue({
            code: "custom",
            path: ["locations", index, "warehouseId"],
            message: "Choose a warehouse.",
          });
        for (const coordinate of [
          "shelfRow",
          "shelfBay",
          "shelfLocation",
        ] as const)
          if (!location[coordinate].trim())
            ctx.addIssue({
              code: "custom",
              path: ["locations", index, coordinate],
              message: "This location field is required.",
            });
        if (
          location.quantity.trim() &&
          !decimalTextSchema.safeParse(location.quantity).success
        )
          ctx.addIssue({
            code: "custom",
            path: ["locations", index, "quantity"],
            message: "Enter a valid quantity.",
          });
      });
      const newLocations = baseline
        ? draft.locations.filter((location, index) => {
            const previous = baseline.locations[index];
            return previous
              ? location.locationId !== previous.id
              : true;
          })
        : [];
      if (newLocations.length > 1)
        ctx.addIssue({
          code: "custom",
          path: ["locations"],
          message: "Add one location at a time.",
        });
      if (!baseline) return;
      const changed =
        draft.serialNumber.trim() !== (baseline.serialNumber ?? "").trim() ||
        (draft.manufacturerId ?? "") !== (baseline.manufacturerId ?? "") ||
        (draft.deviceTypeId ?? "") !== (baseline.deviceTypeId ?? "");
      if (changed && draft.serialNumber.trim()) {
        for (const field of ["manufacturerId", "deviceTypeId"] as const)
          if (!(draft[field] ?? baseline[field]))
            ctx.addIssue({
              code: "custom",
              path: [field],
              message: "Required when a serial number is provided.",
            });
        if (baseline.locations.length > 1)
          ctx.addIssue({
            code: "custom",
            path: ["serialNumber"],
            message:
              "An item with a serial number can have at most one location.",
          });
      }
    });
}

export type ItemEditDraft = z.infer<ReturnType<typeof itemEditSchema>>;
