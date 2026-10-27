import type { ReactNode } from "react";

export interface InventorySearchPresentation {
  readonly query: string;
  readonly modeLabel: string;
  readonly filters: readonly {
    readonly label: string;
    readonly value: string;
  }[];
  /** A dedicated warehouse route keeps this scope when resetting. */
  readonly warehouseScope?: {
    readonly id: string;
    readonly name: string | null;
  };
  readonly browseAllItemsHref?: string;
  readonly controls: ReactNode;
  readonly searchInputId: string;
  readonly sort: "name-asc" | "name-desc";
  readonly onSortChange: (sort: "name-asc" | "name-desc") => void;
  readonly onReset: () => void;
  readonly onClearSearch?: () => void;
  readonly onClearFilters?: () => void;
}
