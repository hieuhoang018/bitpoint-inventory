import type { ComponentType } from "react";
import type { AppRoute } from "./routes";
import { itemFormRoutes } from "./itemFormRoutes";
import { warehouseFormRoutes } from "./warehouseFormRoutes";

export interface FormRouteProps {
  readonly route: AppRoute;
  readonly search: string;
  readonly onClose: () => void;
  readonly onSaved: (message: string) => void;
  readonly createWarehouseHref?: string;
}

export interface FormRouteDefinition {
  readonly name: "item-new" | "warehouse-new" | "warehouse-edit";
  readonly Component: ComponentType<FormRouteProps>;
}

// Ticket branches register their own screens, so neither enables an absent form.
const formRoutes: readonly FormRouteDefinition[] = [
  ...itemFormRoutes,
  ...warehouseFormRoutes,
];

export function isFormRoute(route: AppRoute) {
  return formRoutes.some((entry) => entry.name === route.name);
}

export function FormRoute(props: FormRouteProps) {
  const Component = formRoutes.find(
    (entry) => entry.name === props.route.name,
  )?.Component;
  const createWarehouseHref = formRoutes.some(
    (entry) => entry.name === "warehouse-new",
  )
    ? "/warehouses/new"
    : undefined;
  return Component ? (
    <Component {...props} createWarehouseHref={createWarehouseHref} />
  ) : null;
}
