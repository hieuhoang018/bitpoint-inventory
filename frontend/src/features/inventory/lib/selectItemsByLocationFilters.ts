import type { ItemView } from "@/shared/model";
import type { LocationFilters } from "../model";
import { selectMatchingLocations } from "./selectMatchingLocations";

export function selectItemsByLocationFilters(
    items: readonly ItemView[],
    filters: LocationFilters,
): readonly ItemView[] {
    const hasActiveFilters = 
        filters.warehouseId !== null ||
        filters.shelfRow !== null ||
        filters.shelfBay !== null ||
        filters.shelfLocation !== null;

    if (!hasActiveFilters) {
        return items;
    }

    return items
        .map((item) => ({
            ...item,
            locations: selectMatchingLocations(item.locations, filters)
        }))
        .filter((item) => 0 < item.locations.length);
}