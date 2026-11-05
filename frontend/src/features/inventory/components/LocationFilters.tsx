import type {
  InventoryFilterOptions,
  LocationFilters as FilterValues,
} from "../model";
import { formatFilterLabel } from "../lib/formatFilterLabel";
import "./LocationFilters.css";

interface LocationFiltersProps {
  readonly filters: FilterValues;
  readonly options: InventoryFilterOptions;
  readonly fixedWarehouse?: boolean;
  readonly disabled?: boolean;
  readonly onWarehouseChange: (value: string | null) => void;
  readonly onRowChange: (value: string | null) => void;
  readonly onBayChange: (value: string | null) => void;
  readonly onPositionChange: (value: string | null) => void;
}

export function LocationFilters({
  filters,
  options,
  fixedWarehouse = false,
  disabled = false,
  onWarehouseChange,
  onRowChange,
  onBayChange,
  onPositionChange,
}: LocationFiltersProps) {
  function field(
    key: keyof FilterValues,
    label: string,
    allLabel: string,
    onChange: (value: string | null) => void,
  ) {
    return (
      <label className="location-filters__field" htmlFor={`filter-${key}`}>
        {label}
        <select
          id={`filter-${key}`}
          // Prefix values so an exact empty label is different from All.
          value={filters[key] === null ? "" : `value:${filters[key]}`}
          disabled={disabled || (key === "warehouseId" && fixedWarehouse)}
          onChange={(event) =>
            onChange(
              event.target.value === "" ? null : event.target.value.slice(6),
            )
          }
        >
          <option value="">{allLabel}</option>
          {options[key].map((option) => (
            <option key={option.value} value={`value:${option.value}`}>
              {formatFilterLabel(option.label)}
              {option.unavailable
                ? key === "warehouseId"
                  ? " — name unavailable"
                  : " — unavailable"
                : ""}
            </option>
          ))}
        </select>
      </label>
    );
  }
  return (
    <fieldset className="location-filters" disabled={disabled}>
      <legend>Storage location</legend>
      <div className="location-filters__row">
        {field(
          "warehouseId",
          fixedWarehouse ? "Warehouse (fixed)" : "Warehouse",
          "All warehouses",
          onWarehouseChange,
        )}
        {field("shelfRow", "Shelf row", "All shelf rows", onRowChange)}
      </div>
      <details
        open={
          filters.shelfBay !== null ||
          filters.shelfLocation !== null ||
          undefined
        }
      >
        <summary>Bay and position filters</summary>
        <div className="location-filters__row">
          {field("shelfBay", "Shelf bay", "All shelf bays", onBayChange)}
          {field(
            "shelfLocation",
            "Shelf position",
            "All shelf positions",
            onPositionChange,
          )}
        </div>
      </details>
    </fieldset>
  );
}
