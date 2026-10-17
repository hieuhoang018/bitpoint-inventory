import type { IdText } from '../shared/model';
import type { NavigationSection } from '../shared/ui/shell';

/** IDs have passed route validation; a string annotation alone is not validation. */
export type PageRoute =
  | { readonly name: 'items' }
  | { readonly name: 'item-new' }
  | { readonly name: 'item-detail'; readonly itemId: IdText }
  | { readonly name: 'item-edit'; readonly itemId: IdText }
  | { readonly name: 'warehouses' }
  | { readonly name: 'warehouse-new' }
  | { readonly name: 'warehouse-detail'; readonly warehouseId: IdText }
  | { readonly name: 'warehouse-edit'; readonly warehouseId: IdText }
  | { readonly name: 'shelves' };

export type AppRoute = PageRoute
  | { readonly name: 'root'; readonly redirectTo: '/items' }
  | { readonly name: 'invalid-id'; readonly resource: 'item' | 'warehouse'; readonly rawId: string }
  | { readonly name: 'not-found'; readonly pathname: string };

export interface RouteContract {
  readonly name: PageRoute['name'] | 'root';
  readonly path: string;
  readonly owner: 'app' | 'inventory' | 'warehouses' | 'shelves';
  readonly section: NavigationSection;
  readonly presentation: 'page' | 'page-or-overlay' | 'redirect';
}

/**
 * Browser route declarations, not a parser or a list of enabled navigation links.
 * Fixed /new paths precede ID paths. See parseRoute for matching/validation;
 * useNavigation enables collection History changes without enabling future views.
 */
export const routeContracts = [
  { name: 'root', path: '/', owner: 'app', section: 'items', presentation: 'redirect' },
  { name: 'items', path: '/items', owner: 'inventory', section: 'items', presentation: 'page' },
  { name: 'item-new', path: '/items/new', owner: 'inventory', section: 'items', presentation: 'page-or-overlay' },
  { name: 'item-edit', path: '/items/{itemId}/edit', owner: 'inventory', section: 'items', presentation: 'page-or-overlay' },
  { name: 'item-detail', path: '/items/{itemId}', owner: 'inventory', section: 'items', presentation: 'page-or-overlay' },
  { name: 'warehouses', path: '/warehouses', owner: 'warehouses', section: 'warehouses', presentation: 'page' },
  { name: 'warehouse-new', path: '/warehouses/new', owner: 'warehouses', section: 'warehouses', presentation: 'page-or-overlay' },
  { name: 'warehouse-edit', path: '/warehouses/{warehouseId}/edit', owner: 'warehouses', section: 'warehouses', presentation: 'page-or-overlay' },
  { name: 'warehouse-detail', path: '/warehouses/{warehouseId}', owner: 'warehouses', section: 'warehouses', presentation: 'page' },
  { name: 'shelves', path: '/shelves', owner: 'shelves', section: 'shelves', presentation: 'page' },
] as const satisfies readonly RouteContract[];

/**
 * IDs are non-negative integers, the app does not support UUIDs 
 * or other formats.
 */
const ID_PATTERN = /^(0|[1-9]\d*)$/;

/**
 * Test if a string is a valid non-negative integer ID.
 */
export function isValidId(value: string): boolean {
  return ID_PATTERN.test(value);
}

/**
 * Test if a string is a valid non-negative integer ID and can be 
 * safely converted to a number.
 */
function toIdText(value: string): IdText {
  if (!isValidId(value)) {
    throw new Error(`Invalid ID: ${value}`);
  }

  return value as IdText;
}

/**
 * Remove trailing slashes from a pathname except for the root path.
 * 
 * Examples:
 * "/" --> "/"
 * "" --> "/"
 * "/items/" --> "/items"
 * "/items///" --> "/items"
 * "/items" --> "/items"
 * "/items/new/" --> "/items/new"
 * "/items/new" --> "/items/new"
 * "/items/123/edit/" --> "/items/123/edit"
 * "/items/123/edit" --> "/items/123/edit"
 */
export function normalizePathname(pathname: string): string {
  if (pathname === '/' || pathname === '') return '/';
  if (!pathname) return '/';

  let clean = pathname.startsWith('/') ? pathname : `/${pathname}`;

  return clean.replace(/\/+$/, '') || '/';
}

/**
 * Decode a URI component safely, returning the original value if
 * decoding fails.
 */
function safeDecode(value: string): string {
  try {
    return decodeURIComponent(value);
  } catch {
    return value;
  }
}

export function parseRoute(pathname: string): AppRoute {
  const path = normalizePathname(pathname);

  if (path === '/') {
    return { name: 'root', redirectTo: '/items'};
  }

  const segments = path.slice(1).split('/');

  if (segments.some((segment) => segment === '')) {
    return { name: 'not-found', pathname};
  }

  const [head, second, third, ...rest] = segments;

  if (0 < rest.length) {
    return { name: 'not-found', pathname };
  }

  if (head === 'shelves') {
    return second === undefined
      ? { name: 'shelves'}
      : { name: 'not-found', pathname };
  }

  if (head !== 'items' && head !== 'warehouses') {
    return { name: "not-found", pathname };
  }

  const isItem = head === 'items';
  const resource = isItem ? 'item' : 'warehouse';

  if (second === undefined) {
    return isItem
      ? { name: 'items' }
      : { name: 'warehouses' };
  }

  if (second === 'new') {
    if (third !== undefined) {
      return { name: 'not-found', pathname};
    }

    return isItem
      ? { name: 'item-new' }
      : { name: 'warehouse-new' };
  }

  if (third !== undefined && third !== 'edit') {
    return { name: 'not-found', pathname };
  }

  if (!isValidId(second)) {
    return {
      name: 'invalid-id',
      resource,
      rawId: safeDecode(second)
    };
  }

  const id = toIdText(second);

  if (third === 'edit') {
    return isItem
      ? { name: 'item-edit', itemId: id }
      : { name: 'warehouse-edit', warehouseId: id};
  }

  return isItem
    ? { name: 'item-detail', itemId: id }
    : { name: 'warehouse-detail', warehouseId: id };
}

function idSegment(id: string): string {
  if (!isValidId(id)) {
    throw new Error(`Invalid resource ID: ${id}`);
  }

  return id;
}

export const paths = {
  root: () => '/',
  items: () => '/items',
  itemNew: () => '/items/new',
  item: (id: string) => `/items/${idSegment(id)}`,
  itemEdit: (id: string) => `/items/${idSegment(id)}/edit`,
  warehouses: () => '/warehouses',
  warehouseNew: () => '/warehouses/new',
  warehouse: (id: string) => `/warehouses/${idSegment(id)}`,
  warehouseEdit: (id: string) => `/warehouses/${idSegment(id)}/edit`,
  shelves: () => '/shelves',
} as const;

export function sectionOf(route: AppRoute): NavigationSection | null {
  switch (route.name) {
    case 'root':
    case 'items':
    case 'item-new':
    case 'item-detail':
    case 'item-edit':
      return 'items';

    case 'warehouses':
    case 'warehouse-new':
    case 'warehouse-detail':
    case 'warehouse-edit':
      return 'warehouses';

    case 'shelves':
      return 'shelves';

    case 'invalid-id':
      return route.resource === 'item' ? 'items' : 'warehouses';

    case 'not-found':
      return null;
  }
}

export function supportsOverlayPresentation(route: PageRoute): boolean {
  return routeContracts.some(
    (contract) =>
      contract.name === route.name && contract.presentation === 'page-or-overlay'
  );
}

export function routeUsesInventoryQuery(route: AppRoute): boolean {
  return (
    route.name === 'items' ||
    route.name === 'shelves' ||
    route.name === 'warehouse-detail'
  );
}

export function safeCollectionPath(route: AppRoute): string {
  switch (sectionOf(route)) {
    case 'warehouses':
      return paths.warehouses();

    case 'shelves':
      return paths.shelves();

    case 'items':
    case null:
      return paths.items();
  }
}