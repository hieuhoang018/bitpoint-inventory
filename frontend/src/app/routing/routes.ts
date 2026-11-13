import type { IdText, NavigationSection } from "@/shared/model";
import { isValidId } from "@/shared/utils/idValidator";
import { matchPath } from "react-router";

/** IDs have passed route validation; a string annotation alone is not validation. */
export type PageRoute =
  | { readonly name: "reference-data" }
  | { readonly name: "manufacturers" }
  | { readonly name: "device-types" }
  | { readonly name: "items" }
  | { readonly name: "item-new" }
  | { readonly name: "item-detail"; readonly itemId: IdText }
  | { readonly name: "item-edit"; readonly itemId: IdText }
  | { readonly name: "warehouses" }
  | { readonly name: "warehouse-new" }
  | { readonly name: "warehouse-edit"; readonly warehouseId: IdText }
  | { readonly name: "shelves" };

export type AppRoute =
  | PageRoute
  | { readonly name: "root"; readonly redirectTo: "/items" }
  | {
      readonly name: "invalid-id";
      readonly resource: "item" | "warehouse";
      readonly rawId: string;
    }
  | { readonly name: "not-found"; readonly pathname: string };

export interface RouteContract {
  readonly name: PageRoute["name"] | "root";
  readonly path: string;
  readonly owner: "app" | "inventory" | "warehouses" | "shelves";
  readonly section: NavigationSection;
  readonly presentation: "page" | "overlay" | "redirect";
}

/**
 * Browser route declarations, not a parser or a list of enabled navigation links.
 * Fixed /new paths precede ID paths. See parseRoute for matching/validation;
 * useNavigation enables collection History changes without enabling future views.
 */
export const routeContracts = [
  {
    name: "manufacturers",
    path: "/manufacturers",
    owner: "app",
    section: "manufacturers",
    presentation: "page",
  },
  {
    name: "device-types",
    path: "/device-types",
    owner: "app",
    section: "device-types",
    presentation: "page",
  },
  {
    name: "reference-data",
    path: "/reference-data",
    owner: "app",
    section: "items",
    presentation: "page",
  },
  {
    name: "root",
    path: "/",
    owner: "app",
    section: "items",
    presentation: "redirect",
  },
  {
    name: "items",
    path: "/items",
    owner: "inventory",
    section: "items",
    presentation: "page",
  },
  {
    name: "item-new",
    path: "/items/new",
    owner: "inventory",
    section: "items",
    presentation: "overlay",
  },
  {
    name: "item-edit",
    path: "/items/{itemId}/edit",
    owner: "inventory",
    section: "items",
    presentation: "overlay",
  },
  {
    name: "item-detail",
    path: "/items/{itemId}",
    owner: "inventory",
    section: "items",
    presentation: "overlay",
  },
  {
    name: "warehouses",
    path: "/warehouses",
    owner: "warehouses",
    section: "warehouses",
    presentation: "page",
  },
  {
    name: "warehouse-new",
    path: "/warehouses/new",
    owner: "warehouses",
    section: "warehouses",
    presentation: "overlay",
  },
  {
    name: "warehouse-edit",
    path: "/warehouses/{warehouseId}/edit",
    owner: "warehouses",
    section: "warehouses",
    presentation: "overlay",
  },
  {
    name: "shelves",
    path: "/shelves",
    owner: "shelves",
    section: "shelves",
    presentation: "page",
  },
] as const satisfies readonly RouteContract[];

/**
 * Convert URL path to router path
 * @param path URL path to be transformed
 * @returns Path in router format
 * /warehouses/{warehouseId}/edit --> /warehouses/:warehouseId/edit
 */
export function toRouterPath(path: string) {
  return path
    .replace("{itemId}", ":itemId")
    .replace("{warehouseId}", ":warehouseId");
}

/**
 * Searches the defined routeContracts by name and returns contract object on match
 * @param name Name of route contract to be searched for e.g item-new
 * @returns Contract object that matches the given name
 */
export function getRouteContract(name: RouteContract["name"]) {
  const contract = routeContracts.find((route) => route.name === name);

  if (!contract) {
    throw new Error(`Unknown route ${name}`);
  }

  return contract;
}

/**
 * Exportable routes to get contract easy by the name given here.
 */
export const ROUTES = {
  items: getRouteContract("items"),
  itemNew: getRouteContract("item-new"),
  itemEdit: getRouteContract("item-edit"),
  itemDetail: getRouteContract("item-detail"),
  warehouses: getRouteContract("warehouses"),
  warehouseNew: getRouteContract("warehouse-new"),
  warehouseEdit: getRouteContract("warehouse-edit"),
  shelves: getRouteContract("shelves"),
} as const;

/**
 * Get href for PageRoute
 * @param route Route that is used for getting href
 * @returns Href/path for the given page route e.g warehouse-edit
 * --> `/warehouses/${route.warehouseId}/edit`
 */
export function hrefForRoute(route: PageRoute): string {
  switch (route.name) {
    case "reference-data":
      return "/reference-data";
    case "manufacturers":
      return "/manufacturers";
    case "device-types":
      return "/device-types";
    case "items":
      return "/items";

    case "item-new":
      return "/items/new";

    case "item-detail":
      return `/items/${route.itemId}`;

    case "item-edit":
      return `/items/${route.itemId}/edit`;

    case "warehouses":
      return "/warehouses";

    case "warehouse-new":
      return "/warehouses/new";

    case "warehouse-edit":
      return `/warehouses/${route.warehouseId}/edit`;

    case "shelves":
      return "/shelves";
  }
}

export function matchAppRoute(pathname: string): AppRoute {
  for (const contract of routeContracts) {
    const match = matchPath(
      { path: toRouterPath(contract.path), end: true },
      pathname,
    );
    if (match) {
      if (contract.name === "root") {
        return { name: "root", redirectTo: "/items" };
      }
      if (contract.name === "item-detail" || contract.name === "item-edit") {
        const itemId = match.params.itemId!;
        if (!isValidId(itemId)) {
          return { name: "invalid-id", resource: "item", rawId: itemId };
        }
        return { name: contract.name, itemId: itemId as IdText };
      }
      if (contract.name === "warehouse-edit") {
        const warehouseId = match.params.warehouseId!;
        if (!isValidId(warehouseId)) {
          return {
            name: "invalid-id",
            resource: "warehouse",
            rawId: warehouseId,
          };
        }
        return { name: contract.name, warehouseId: warehouseId as IdText };
      }
      return { name: contract.name } as AppRoute;
    }
  }
  return { name: "not-found", pathname };
}
