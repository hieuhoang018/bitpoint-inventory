import { describe, expect, it } from 'vitest';
import {
  isValidId,
  normalizePathname,
  parseRoute,
  paths,
  safeCollectionPath,
  sectionOf,
  supportsOverlayPresentation,
} from './routes';

describe('isValidId', () => {
  it.each([
    '0',
    '1',
    '123',
    '999999999999999999999999',
  ])('accepts valid ID %s', (id) => {
    expect(isValidId(id)).toBe(true);
  });

  it.each([
    '',
    '007',
    '-1',
    '+1',
    '1.5',
    'abc',
    '12abc',
    ' 1',
  ])('rejects invalid ID %s', (id) => {
    expect(isValidId(id)).toBe(false);
  });
});

describe('normalizePathname', () => {
  it.each([
    ['', '/'],
    ['/', '/'],
    ['items', '/items'],
    ['/items', '/items'],
    ['/items/', '/items'],
    ['/items///', '/items'],
    ['/items/new/', '/items/new'],
    ['/items/123/edit/', '/items/123/edit'],
  ])('normalizes %s to %s', (input, expected) => {
    expect(normalizePathname(input)).toBe(expected);
  });
});

describe('parseRoute', () => {
  it('redirects the root route to items', () => {
    expect(parseRoute('/')).toEqual({
      name: 'root',
      redirectTo: '/items',
    });
  });

  it.each([
    ['/items', { name: 'items' }],
    ['/items/', { name: 'items' }],
    ['/items/new', { name: 'item-new' }],
    ['/warehouses', { name: 'warehouses' }],
    ['/warehouses/new', { name: 'warehouse-new' }],
    ['/shelves', { name: 'shelves' }],
  ] as const)('parses %s', (path, expected) => {
    expect(parseRoute(path)).toEqual(expected);
  });

  it('parses an item detail route', () => {
    expect(parseRoute('/items/123')).toEqual({
      name: 'item-detail',
      itemId: '123',
    });
  });

  it('parses an item edit route', () => {
    expect(parseRoute('/items/123/edit')).toEqual({
      name: 'item-edit',
      itemId: '123',
    });
  });

  it('parses a warehouse detail route', () => {
    expect(parseRoute('/warehouses/123')).toEqual({
      name: 'warehouse-detail',
      warehouseId: '123',
    });
  });

  it('parses a warehouse edit route', () => {
    expect(parseRoute('/warehouses/123/edit')).toEqual({
      name: 'warehouse-edit',
      warehouseId: '123',
    });
  });

  it('preserves large IDs without converting them to numbers', () => {
    const largeId = '999999999999999999999999';

    expect(parseRoute(`/items/${largeId}`)).toEqual({
      name: 'item-detail',
      itemId: largeId,
    });
  });

  it.each([
    ['/items/007', 'item'],
    ['/items/-1', 'item'],
    ['/items/abc', 'item'],
    ['/warehouses/007', 'warehouse'],
    ['/warehouses/abc', 'warehouse'],
  ] as const)(
    'identifies an invalid ID in %s',
    (path, resource) => {
      expect(parseRoute(path)).toMatchObject({
        name: 'invalid-id',
        resource,
      });
    },
  );

  it.each([
    '/unknown',
    '/items/123/unknown',
    '/items/123/edit/extra',
    '/items//123',
    '/warehouses/123/extra',
    '/shelves/123',
  ])('returns not-found for %s', (path) => {
    expect(parseRoute(path)).toMatchObject({
      name: 'not-found',
    });
  });
});

describe('path builders', () => {
  it('builds item paths', () => {
    expect(paths.items()).toBe('/items');
    expect(paths.itemNew()).toBe('/items/new');
    expect(paths.item('123')).toBe('/items/123');
    expect(paths.itemEdit('123')).toBe('/items/123/edit');
  });

  it('builds warehouse paths', () => {
    expect(paths.warehouses()).toBe('/warehouses');
    expect(paths.warehouseNew()).toBe('/warehouses/new');
    expect(paths.warehouse('123')).toBe('/warehouses/123');
    expect(paths.warehouseEdit('123')).toBe('/warehouses/123/edit');
  });

  it('rejects invalid IDs when building paths', () => {
    expect(() => paths.item('007')).toThrow();
    expect(() => paths.warehouse('-1')).toThrow();
  });
});

describe('route helpers', () => {
  it('identifies the active section', () => {
    expect(sectionOf(parseRoute('/items'))).toBe('items');
    expect(sectionOf(parseRoute('/items/123'))).toBe('items');
    expect(sectionOf(parseRoute('/warehouses'))).toBe('warehouses');
    expect(sectionOf(parseRoute('/warehouses/123'))).toBe('warehouses');
    expect(sectionOf(parseRoute('/shelves'))).toBe('shelves');
    expect(sectionOf(parseRoute('/unknown'))).toBeNull();
  });

  it('returns the correct safe collection path', () => {
    expect(safeCollectionPath(parseRoute('/items/123'))).toBe('/items');
    expect(safeCollectionPath(parseRoute('/warehouses/123'))).toBe(
      '/warehouses',
    );
    expect(safeCollectionPath(parseRoute('/shelves'))).toBe('/shelves');
    expect(safeCollectionPath(parseRoute('/unknown'))).toBe('/items');
  });

  it('checks overlay eligibility from route contracts', () => {
    expect(supportsOverlayPresentation(parseRoute('/items/new') as never))
      .toBe(true);
    expect(supportsOverlayPresentation(parseRoute('/items') as never))
      .toBe(false);
  });
});