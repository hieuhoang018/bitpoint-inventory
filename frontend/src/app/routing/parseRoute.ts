import type { AppRoute } from './routes';

export function normalizePathname(pathname: string): string {
  return pathname.replace(/\/+$/, '') || '/';
}

export function parseRoute(pathname: string): AppRoute {
  const path = normalizePathname(pathname);
  if (path === '/') return { name: 'root', redirectTo: '/items' };
  if (path === '/items') return { name: 'items' };
  if (path === '/warehouses') return { name: 'warehouses' };
  if (path === '/shelves') return { name: 'shelves' };
  if (path === '/items/new') return { name: 'item-new' };
  if (path === '/warehouses/new') return { name: 'warehouse-new' };

  const match = /^\/(items|warehouses)\/([^/]+)(\/edit)?$/.exec(path);
  if (!match) return { name: 'not-found', pathname: path };

  const [, collection, rawId, edit] = match;
  const resource = collection === 'items' ? 'item' : 'warehouse';
  let id: string;
  try {
    id = decodeURIComponent(rawId);
  } catch {
    return { name: 'invalid-id', resource, rawId };
  }
  if (!/^-?\d+$/.test(id)) return { name: 'invalid-id', resource, rawId };

  if (resource === 'item') {
    return { name: edit ? 'item-edit' : 'item-detail', itemId: id };
  }
  return { name: edit ? 'warehouse-edit' : 'warehouse-detail', warehouseId: id };
}
