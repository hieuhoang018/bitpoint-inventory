import type { ItemCatalogs } from "@/features/reference-data/reference.queries";
import { z } from "zod";
import {
  itemDraftSchema,
  itemCreateValuesSchema,
  itemCreateSchema,
} from "@/shared/utils/schemas/item.schema";

/** RHF needs object rows; the shared validation still owns domain rules. */
export function createItemFormSchema(
  warehouseIds: ReadonlySet<string>,
  catalogs?: ItemCatalogs,
) {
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
      for (const [field, options] of [
        ["manufacturerId", catalogs?.manufacturers],
        ["deviceTypeId", catalogs?.deviceTypes],
      ] as const) {
        if (
          item[field] &&
          (!/^[1-9]\d*$/.test(item[field]) ||
            !Number.isSafeInteger(Number(item[field])))
        )
          ctx.addIssue({
            code: "custom",
            path: [field],
            message:
              "This selection cannot be submitted safely. Choose another.",
          });
        if (
          item[field] &&
          options &&
          !options.some((option) => option.id === item[field])
        )
          ctx.addIssue({
            code: "custom",
            path: [field],
            message: "This selection is no longer available. Choose another.",
          });
      }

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
        copies: item.copies,
        ...(item.description === undefined
          ? {}
          : { description: item.description }),
        barcode: item.barcode ?? null,
        serialNumber: item.serialNumber ?? null,
        manufacturerId: item.manufacturerId ?? null,
        deviceTypeId: item.deviceTypeId ?? null,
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
export function buildItemCreatePayload(values: ItemFormValues) {
  return itemCreateSchema.parse({
    ...values,
    barcode: values.barcode ?? "",
    price: values.price ?? "",
    serialNumber: values.serialNumber ?? "",
    manufacturerId: values.manufacturerId ?? "",
    deviceTypeId: values.deviceTypeId ?? "",
    unit: values.unit ?? "",
    locations: values.locations.map((location) => ({
      ...location,
      quantity: location.quantity ?? "",
    })),
  });
}

export const emptyLocation = (warehouseId = "") => ({
  warehouseId,
  shelfRow: "",
  shelfBay: "",
  shelfLocation: "",
  quantity: "",
});
