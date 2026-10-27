import type { LocationView } from "@/shared/model";
import type { LocationFilters } from "../model";

/** Every active filter must match the same location, never separate positions. */
export function selectMatchingLocations(
  locations: readonly LocationView[],
  filters: LocationFilters,
): readonly LocationView[] {
  return locations.filter(
    (location) =>
      (filters.warehouseId === null ||
        location.warehouseId === filters.warehouseId) &&
      (filters.shelfRow === null || location.shelfRow === filters.shelfRow) &&
      (filters.shelfBay === null || location.shelfBay === filters.shelfBay) &&
      (filters.shelfLocation === null ||
        location.shelfLocation === filters.shelfLocation),
  );
}
