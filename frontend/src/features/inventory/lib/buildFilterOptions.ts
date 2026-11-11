import type { ItemView, WarehouseView } from "@/shared/model";
import type {
  FilterOption,
  InventoryFilterOptions,
  LocationFilters,
} from "../model";
import { compareInventoryLabels } from "./compareInventoryLabels";
import { selectMatchingLocations } from "./selectMatchingLocations";

function shelfOptions(values: readonly string[], selected: string | null) {
  const known = new Set(values);
  const options = new Set(known);
  if (selected !== null) options.add(selected);
  return [...options].sort(compareInventoryLabels).map((value) => ({
    value,
    label: value,
    unavailable: !known.has(value),
  }));
}

/** Use the full inventory snapshot, independently of text-search results. */
export function buildFilterOptions(
  items: readonly ItemView[],
  warehouses: readonly WarehouseView[],
  filters: LocationFilters,
): InventoryFilterOptions {
  const locations = items.flatMap((item) => item.locations);
  const metadata = new Map(
    warehouses.map((warehouse) => [warehouse.id, warehouse]),
  );
  const warehouseIds = new Set([
    ...metadata.keys(),
    ...locations.map((location) => location.warehouseId),
  ]);
  if (filters.warehouseId !== null) warehouseIds.add(filters.warehouseId);
  const warehouseOptions: FilterOption[] = [...warehouseIds].map((value) => {
    const warehouse = metadata.get(value);
    return {
      value,
      label: warehouse
        ? `${warehouse.name} · ${warehouse.location}`
        : "Warehouse name unavailable",
      unavailable: warehouse === undefined,
    };
  });
  warehouseOptions.sort(
    (left, right) =>
      compareInventoryLabels(left.label, right.label) ||
      compareInventoryLabels(left.value, right.value),
  );

  const inWarehouse = selectMatchingLocations(locations, {
    ...filters,
    shelfRow: null,
    shelfBay: null,
    shelfLocation: null,
  });
  const inRow = selectMatchingLocations(inWarehouse, {
    ...filters,
    shelfBay: null,
    shelfLocation: null,
  });
  const inBay = selectMatchingLocations(inRow, {
    ...filters,
    shelfLocation: null,
  });

  return {
    warehouseId: warehouseOptions,
    shelfRow: shelfOptions(
      inWarehouse.map((location) => location.shelfRow),
      filters.shelfRow,
    ),
    shelfBay: shelfOptions(
      inRow.map((location) => location.shelfBay),
      filters.shelfBay,
    ),
    shelfLocation: shelfOptions(
      inBay.map((location) => location.shelfLocation),
      filters.shelfLocation,
    ),
  };
}
