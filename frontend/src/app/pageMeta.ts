import type { AppRoute } from "./routing/routes";

export interface PageMeta {
  readonly title: string;
  /** Shown only on fallback pages; feature pages render their own header text. */
  readonly description?: string;
}

export function getPageMeta(route: AppRoute): PageMeta {
  switch (route.name) {
    case "manufacturers":
      return { title: "Manufacturers" };
    case "device-types":
      return { title: "Device types" };
    case "reference-data":
      return { title: "Manufacturers and device types" };
    case "root":
    case "items":
      return { title: "All items" };
    case "warehouses":
      return { title: "Warehouses" };
    case "item-detail":
      return { title: "Item details" };
    case "item-edit":
      return { title: "Edit item" };
    case "item-new":
      return { title: "Add item" };
    case "warehouse-new":
      return { title: "Add warehouse" };
    case "warehouse-edit":
      return { title: "Edit warehouse" };
    case "invalid-id":
      return {
        title: "Invalid link",
        description: "Item and warehouse links require an integer ID.",
      };
    case "not-found":
      return {
        title: "Page not found",
        description:
          "This address does not match a page in the inventory workspace.",
      };
    default:
      return {
        title: "Page not available",
        description: "This screen is not part of the current Sprint 1 demo.",
      };
  }
}
