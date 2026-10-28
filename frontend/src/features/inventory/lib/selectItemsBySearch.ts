import type { InventoryQuery } from "@/app/routing/navigation.contract";
import type { ItemView } from "@/shared/model";

/**
 * Local demo matching, not a backend search contract: trim query edges and use
 * locale-independent lowercase literal substrings in the selected fields.
 * Retains source order, item references and every location; blank queries use
 * the complete source. Location filtering and sorting are separate selectors.
 */
export function selectItemsBySearch(
  items: readonly ItemView[],
  { q, searchMode }: Pick<InventoryQuery, "q" | "searchMode">,
): readonly ItemView[] {
  const query = q.trim().toLowerCase();
  if (query === "") return items;

  const matches = (value: string | null): boolean =>
    value !== null && value.toLowerCase().includes(query);

  return items.filter((item) => {
    switch (searchMode) {
      case "all":
        return (
          matches(item.name) ||
          item.nicknames.some(matches) ||
          matches(item.barcode) ||
          matches(item.serialNumber)
        );
      case "name":
        return matches(item.name);
      case "nickname":
        return item.nicknames.some(matches);
      case "barcode":
        return matches(item.barcode);
      case "serial":
        return matches(item.serialNumber);
    }
  });
}
