import { z } from "zod";
import {
  itemDraftSchema,
  itemCreateValuesSchema,
  itemCreateSchema,
} from "@/shared/utils/schemas/item.schema";

/** RHF needs object rows; the shared validation still owns domain rules. */
export function createItemFormSchema(warehouseIds: ReadonlySet<string>) {
  return itemDraftSchema
    .extend({
      nicknames: z.array(z.object({ value: z.string() })),
    })
    .transform((draft, ctx) => {
      const parsed = itemCreateValuesSchema.safeParse({
        ...draft,
        nicknames: draft.nicknames.map((entry) => entry.value),
      });
      if (!parsed.success) {
        for (const issue of parsed.error.issues) {
          ctx.addIssue({
            ...issue,
            path:
              issue.path[0] === "nicknames"
                ? [...issue.path, "value"]
                : issue.path,
          });
        }
        return z.NEVER;
      }
      const item = parsed.data;
      item.locations.forEach((location, index) => {
        if (!warehouseIds.has(location.warehouseId))
          ctx.addIssue({
            code: "custom",
            path: ["locations", index, "warehouseId"],
            message: "Choose an available warehouse.",
          });
      });
      return {
        name: item.name,
        barcode: item.barcode ?? null,
        serialNumber: item.serialNumber ?? null,
        manufacturer: item.manufacturer ?? null,
        deviceType: item.deviceType ?? null,
        unit: item.unit ?? null,
        price: item.price?.text ?? null,
        nicknames: item.nicknames
          .filter((value) => value.trim())
          .map((value) => value.trim()),
        locations: item.locations.map((location) => ({
          warehouseId: location.warehouseId,
          shelfRow: location.shelfRow,
          shelfBay: location.shelfBay,
          shelfLocation: location.shelfLocation,
          quantity: location.quantity?.text ?? null,
        })),
      };
    });
}

export type ItemFormDraft = z.input<ReturnType<typeof createItemFormSchema>>;
export type ItemFormValues = z.output<ReturnType<typeof createItemFormSchema>>;


/** Convert validated form values to the POST body; transport is owned by the caller. */
/*
export function buildItemCreatePayload(values: ItemFormValues) {
  return itemCreateSchema.parse({
    ...values,
    barcode: values.barcode ?? null,
    price: values.price ?? null,
    serialNumber: values.serialNumber ?? null,
    manufacturer: values.manufacturer ?? null,
    deviceType: values.deviceType ?? null,
    unit: values.unit ?? null,
    locations: values.locations.map((location) => ({
      ...location,
      quantity: location.quantity ?? null,
    })),
  });
} */

export function buildItemCreatePayload(values: ItemFormValues) {
  return itemCreateSchema.parse(values);
}

export const emptyLocation = (warehouseId = "") => ({
  warehouseId,
  shelfRow: "",
  shelfBay: "",
  shelfLocation: "",
  quantity: "",
});
