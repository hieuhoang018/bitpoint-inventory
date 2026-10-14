import type { IdText } from '../shared/model';
import type { NavigationSection } from '../shared/ui/shell';
import type { AppRoute, PageRoute } from './routes';
import { isValidId, normalizePathname, parseRoute,
  safeCollectionPath, sectionOf } from './routes';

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

  getState(): NavigationState;
}

const HISTORY_KEY = '__bitpointNavigation';

interface AppHistoryEntry {
  readonly owner: 'bitpoint';
  readonly index: number;
  readonly overlayOrigin: OverlayOrigin | null;
}

function isAppHistoryEntry(value: unknown): value is AppHistoryEntry {
  if (typeof value !== 'object' || value === null) return false;

  const entry = value as Partial<AppHistoryEntry>;

  return (
    entry.owner === 'bitpoint' &&
    typeof entry.index === 'number' &&
    Number.isSafeInteger(entry.index) &&
    entry.index >= 0
  );
}

function readHistoryEntry(): AppHistoryEntry | null {
  const state: unknown = window.history.state;

  if (typeof state !== 'object' || state === null) return null;

  const entry = (state as Record<string, unknown>)[HISTORY_KEY];

  return isAppHistoryEntry(entry) ? entry : null;
}

/** 
function writeHistoryEntry(
  index: number,
  overlayOrigin: OverlayOrigin | null,
): void {
  const existing =
    typeof window.history.state === 'object' &&
    window.history.state !== null
      ? window.history.state
      : {};

  const entry: AppHistoryEntry = {
    owner: 'bitpoint',
    index,
    overlayOrigin,
  };

  window.history.replaceState(
    { ...existing, [HISTORY_KEY]: entry },
    '',
    window.location.href,
  );
}
*/

function readQuery(url: URL): InventoryQuery {
  const params = url.searchParams;

  const rawSearchMode = params.get('searchMode');
  const searchMode: SearchMode =
    rawSearchMode === 'name' ||
    rawSearchMode === 'nickname' ||
    rawSearchMode === 'barcode' ||
    rawSearchMode === 'serial'
      ? rawSearchMode
      : 'all';

  const rawView = params.get('view');
  const view: InventoryView =
    rawView === 'grid' ? 'grid' : 'list';

  const rawSort = params.get('sort');
  const sort: InventorySort =
    rawSort === 'name-desc' ? 'name-desc' : 'name-asc';

  const rawWarehouseId = params.get('warehouseId');
  const warehouseId: IdText | null =
    rawWarehouseId !== null && isValidId(rawWarehouseId)
      ? (rawWarehouseId as IdText)
      : null;

  return {
    q: params.get('q') ?? '',
    searchMode,
    warehouseId,
    shelfRow: params.get('shelfRow'),
    shelfBay: params.get('shelfBay'),
    shelfLocation: params.get('shelfLocation'),
    view,
    sort,
  };
}

function normalizeQuery(url: URL, query: InventoryQuery): boolean {
  const originalSearch = url.search;

  function setOrDelete(key: string, value: string | null): void {
    if (value === null || value === '') {
      url.searchParams.delete(key);
    } else {
      url.searchParams.set(key, value);
    }
  }

  setOrDelete('q', query.q);
  setOrDelete(
    'searchMode',
    query.searchMode === 'all' ? null : query.searchMode,
  );
  setOrDelete('warehouseId', query.warehouseId);
  setOrDelete('shelfRow', query.shelfRow);
  setOrDelete('shelfBay', query.shelfBay);
  setOrDelete('shelfLocation', query.shelfLocation);
  setOrDelete('view', query.view === 'list' ? null : query.view);
  setOrDelete('sort', query.sort === 'name-asc' ? null : query.sort);

  return originalSearch !== url.search;
}

function createState(): NavigationState {
  const url = new URL(window.location.href);
  const route = parseRoute(url.pathname);

  // The root is a redirect, not a separate rendered page.
  if (route.name === 'root') {
    url.pathname = route.redirectTo;
    window.history.replaceState(
      window.history.state,
      '',
      `${url.pathname}${url.search}${url.hash}`,
    );
  }

  const query = readQuery(url);
  const queryChanged = normalizeQuery(url, query);

  if (queryChanged) {
    window.history.replaceState(
      window.history.state,
      '',
      `${url.pathname}${url.search}${url.hash}`,
    );
  }

  const entry = readHistoryEntry();

  return {
    route: parseRoute(url.pathname),
    query,
    url: `${url.pathname}${url.search}${url.hash}`,
    historyIndex: entry?.index ?? null,
    overlayOrigin: entry?.overlayOrigin ?? null,
  };
}

export function createNavigation(): NavigationActions {
  let state = createState();
  const listeners = new Set<() => void>();

  function publish(): void {
    state = createState();

    for (const listener of listeners) {
      listener();
    }
  }

  function navigate(
    target: string,
    options?: { readonly origin?: OverlayOrigin },
  ): void {
    const url = new URL(target, window.location.origin);

    if (url.origin !== window.location.origin) {
      window.location.assign(url.href);
      return;
    }

    url.pathname = normalizePathname(url.pathname);

    const currentEntry = readHistoryEntry();
    const nextIndex = (currentEntry?.index ?? 0) + 1;

    window.history.pushState(
      {
        [HISTORY_KEY]: {
          owner: 'bitpoint',
          index: nextIndex,
          overlayOrigin: options?.origin ?? null,
        } satisfies AppHistoryEntry,
      },
      '',
      `${url.pathname}${url.search}${url.hash}`,
    );

    publish();
  }

  function replace(target: string): void {
    const url = new URL(target, window.location.origin);

    if (url.origin !== window.location.origin) {
      throw new Error('Cannot replace navigation with a different origin.');
    }

    url.pathname = normalizePathname(url.pathname);

    const currentEntry = readHistoryEntry();

    window.history.replaceState(
      {
        [HISTORY_KEY]: {
          owner: 'bitpoint',
          index: currentEntry?.index ?? 0,
          overlayOrigin: currentEntry?.overlayOrigin ?? null,
        } satisfies AppHistoryEntry,
      },
      '',
      `${url.pathname}${url.search}${url.hash}`,
    );

    publish();
  }

  function requestClose(): void {
    const origin = state.overlayOrigin;
    const entry = readHistoryEntry();

    /*
    if (
      origin &&
      entry &&
      entry.overlayOrigin === origin &&
      entry.index === origin.historyIndex + 1
    ) {
      window.history.back();
      return;
    }
    */
    if (
      origin &&
      entry &&
      entry.overlayOrigin !== null &&
      entry.index === origin.historyIndex + 1 &&
      entry.overlayOrigin.historyIndex === origin.historyIndex &&
      entry.overlayOrigin.url === origin.url
    ) {
      window.history.back();
      return;
    }

    replace(safeCollectionPath(state.route));
  }

  function handlePopState(): void {
    publish();
  }

  window.addEventListener('popstate', handlePopState);

  return {
    getState: () => state,

    navigate,

    replace,

    requestClose,

    subscribe(listener) {
      listeners.add(listener);

      return () => {
        listeners.delete(listener);
      };
    },
  };
}