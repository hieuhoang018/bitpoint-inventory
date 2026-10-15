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
