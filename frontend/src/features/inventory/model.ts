import type { IdText } from "@/shared/model";

/** Null disables a filter; every other value is an exact, unmodified label. */
export interface LocationFilters {
  readonly warehouseId: IdText | null;
  readonly shelfRow: string | null;
  readonly shelfBay: string | null;
  readonly shelfLocation: string | null;
}

export type InventorySort = "name-asc" | "name-desc";

export interface FilterOption {
  readonly value: string;
  readonly label: string;
  /** Missing metadata, or a selected label absent from its parent scope. */
  readonly unavailable: boolean;
}

export type InventoryFilterOptions = {
  readonly [Key in keyof LocationFilters]: readonly FilterOption[];
};
