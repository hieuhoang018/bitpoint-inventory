import type { ItemView } from "@/shared/model";
import type { InventorySort } from "../model";
import { compareInventoryLabels } from "./compareInventoryLabels";

/** Return a sorted copy; ID ties stay ascending in both name directions. */
export function sortInventoryItems(
  items: readonly ItemView[],
  sort: InventorySort = "name-asc",
): readonly ItemView[] {
  const direction = sort === "name-desc" ? -1 : 1;
  return [...items].sort(
    (left, right) =>
      direction * compareInventoryLabels(left.name, right.name) ||
      compareInventoryLabels(left.id, right.id),
  );
}
