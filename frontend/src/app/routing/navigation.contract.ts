import type { NavigationSection } from "@/shared/model";
import type { InventorySort, LocationFilters } from "@/features/inventory";
import type { AppRoute, PageRoute } from "./routes";

export type { InventorySort } from "@/features/inventory";
export type SearchMode = "all" | "name" | "nickname" | "barcode" | "serial";
export type InventoryView = "list" | "grid";

/** Normalized URL state; controls send intents, the app owns parsing/history. */
export interface InventoryQuery extends LocationFilters {
  readonly q: string;
  readonly searchMode: SearchMode;
  readonly view: InventoryView;
  readonly sort: InventorySort;
}

export const defaultInventoryQuery: InventoryQuery = {
  q: "",
  searchMode: "all",
  warehouseId: null,
  shelfRow: null,
  shelfBay: null,
  shelfLocation: null,
  view: "list",
  sort: "name-asc",
};

export type BackgroundRoute = Extract<
  PageRoute,
  {
    name: "items" | "warehouses" | "warehouse-detail" | "shelves";
  }
>;

/** In-memory origin; only validated application-owned history may restore it. */
export interface OverlayOrigin {
  readonly url: string;
  readonly route: BackgroundRoute;
  readonly activeSection: NavigationSection;
  readonly scrollX: number;
  readonly scrollY: number;
  readonly returnFocusId: string | null;
  readonly historyIndex: number;
}

export interface NavigationState {
  readonly route: AppRoute;
  readonly query: InventoryQuery;
  readonly url: string;
  /** Null for a direct entry without trusted app history metadata. */
  readonly historyIndex: number | null;
  /** Null on direct loads: modals use their collection as the background and close destination. */
  readonly overlayOrigin: OverlayOrigin | null;
}

/** No implementation yet. A single app-level controller will own these actions. */
export interface NavigationActions {
  readonly navigate: (
    url: string,
    options?: { readonly origin?: OverlayOrigin },
  ) => void;
  readonly replace: (url: string) => void;
  readonly requestClose: () => void;
  /** push/replace and popstate all notify; returns listener cleanup. */
  readonly subscribe: (listener: () => void) => () => void;
}
