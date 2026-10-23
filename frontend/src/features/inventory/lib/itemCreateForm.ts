import { z } from "zod";
import {
  itemDraftSchema,
  itemCreateValuesSchema,
} from "@/shared/utils/schemas/item.schema";
import type { NewDemoItem } from "@/demo/model";

/** RHF needs object rows; the shared validation still owns domain rules. */
export function createItemFormSchema(warehouseIds: ReadonlySet<string>) {
  return itemDraftSchema
    .extend({
      nicknames: z.array(z.object({ value: z.string() })),
    })
    .transform((draft, ctx): NewDemoItem => {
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
export const emptyLocation = (warehouseId = "") => ({
  warehouseId,
  shelfRow: "",
  shelfBay: "",
  shelfLocation: "",
  quantity: "",
});
