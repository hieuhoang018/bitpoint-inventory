import type { IdText } from '../shared/model';
import type { NavigationSection } from '../shared/ui/shell';
import type { AppRoute, PageRoute } from './routes';

export type SearchMode = 'all' | 'name' | 'nickname' | 'barcode' | 'serial';
export type InventoryView = 'list' | 'grid';
export type InventorySort = 'name-asc' | 'name-desc';

/** Normalized URL state; controls send intents, the app owns parsing/history. */
export interface InventoryQuery {
  readonly q: string;
  readonly searchMode: SearchMode;
  readonly warehouseId: IdText | null;
  readonly shelfRow: string | null;
  readonly shelfBay: string | null;
  readonly shelfLocation: string | null;
  readonly view: InventoryView;
  readonly sort: InventorySort;
}

export const defaultInventoryQuery: InventoryQuery = {
  q: '',
  searchMode: 'all',
  warehouseId: null,
  shelfRow: null,
  shelfBay: null,
  shelfLocation: null,
  view: 'list',
  sort: 'name-asc',
};

export type BackgroundRoute = Extract<PageRoute, {
  name: 'items' | 'warehouses' | 'warehouse-detail' | 'shelves';
}>;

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
  /** Null on direct loads: render a standalone page, never a fictitious modal. */
  readonly overlayOrigin: OverlayOrigin | null;
}

/** No implementation yet. A single app-level controller will own these actions. */
export interface NavigationActions {
  readonly navigate: (url: string, options?: { readonly origin?: OverlayOrigin }) => void;
  readonly replace: (url: string) => void;
  readonly requestClose: () => void;
  /** push/replace and popstate all notify; returns listener cleanup. */
  readonly subscribe: (listener: () => void) => () => void;
}
