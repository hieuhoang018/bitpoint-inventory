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
      console.log("BEFORE ZOD:", {
  manufacturerId: draft.manufacturerId,
  deviceTypeId: draft.deviceTypeId,
});
      const parsed = itemCreateValuesSchema.safeParse({
        ...draft,
        description: null,
        images: [],
        nicknames: draft.nicknames.map((entry) => entry.value)
      });

      console.log("AFTER ZOD:", {
  manufacturerId: parsed.success ? parsed.data.manufacturerId : "FAILED",
  deviceTypeId: parsed.success ? parsed.data.deviceTypeId : "FAILED",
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
        
        
        manufacturerId: item.manufacturerId,
        deviceTypeId: item.deviceTypeId,

        unit: item.unit ?? null,
        description: item.description,
        images: item.images,
        price: item.price?.text ?? null,
        nicknames: item.nicknames
          .filter((value) => value.trim())
          .map((value) => value.trim()),
        locations: item.locations.map((location) => ({
          warehouseId: location.warehouseId,
          shelfRow: location.shelfRow,
          shelfBay: location.shelfBay,
          shelfLocation: location.shelfLocation,
          quantity: location.quantity?.text ?? "",
        })),
      };
    });
}

export type ItemFormDraft = z.input<ReturnType<typeof createItemFormSchema>>;
export type ItemFormValues = z.output<ReturnType<typeof createItemFormSchema>>;


/** Convert validated form values to the POST body; transport is owned by the caller. */
export function buildItemCreatePayload(values: ItemFormValues) {
  return itemCreateSchema.parse({
    ...values,
    barcode: values.barcode ?? "",
    price: values.price ?? "",
    serialNumber: values.serialNumber ?? "",
    unit: values.unit ?? "",
    manufacturerId: values.manufacturerId ?? null,
    deviceTypeId: values.deviceTypeId ?? null,
    locations: values.locations.map((location) => ({
      ...location,
      quantity: location.quantity ?? "",
    }))
  });
} 

  /*
export function buildItemCreatePayload(values: ItemFormValues) {
  return itemCreateSchema.parse({
    ...values,
    barcode: values.barcode ?? "",
    price: values.price ?? "",
    serialNumber: values.serialNumber ?? "",
    unit: values.unit ?? "",
    manufacturerId: values.manufacturerId ?? null,
    deviceTypeId: values.deviceTypeId ?? null,
  });
}*/

export const emptyLocation = (warehouseId = "") => ({
  warehouseId,
  shelfRow: "",
  shelfBay: "",
  shelfLocation: "",
  quantity: "",
});
