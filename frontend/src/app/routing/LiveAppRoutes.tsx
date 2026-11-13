import { Navigate, Route, Routes, type Location } from "react-router";
import type { MouseEvent } from "react";
import { LiveWarehousesPage } from "@/features/warehouses/LiveWarehousesPage";
import { FallbackPage } from "../FallbackPage";
import type { WarehousesQuery } from "@/features/warehouses/useWarehouses";
import { ROUTES, hrefForRoute, matchAppRoute, toRouterPath } from "./routes";
import { InventoryItemsQuery } from "@/features/inventory/hooks/useInventoryItems";
import { LiveInventoryPage } from "@/features/inventory/LiveInventoryPage";

interface LiveAppRoutesProps {
  items: InventoryItemsQuery;
  warehouses: WarehousesQuery;
  title: string;
  description?: string;
  location: Location;
  onOpenItem: (event: MouseEvent<HTMLAnchorElement>, itemId: string) => void;
  onOpenForm: (event: MouseEvent<HTMLAnchorElement>, path: string) => void;
}

export function LiveAppRoutes({
  items: itemCollection,
  warehouses,
  title,
  description,
  location,
  onOpenItem,
  onOpenForm,
}: LiveAppRoutesProps) {
  const currentRoute = matchAppRoute(location.pathname);

  if (currentRoute.name === "invalid-id") {
    const resourceName =
      currentRoute.resource === "item" ? "Item" : "Warehouse";
    return (
      <FallbackPage
        title={`Invalid ${resourceName} ID`}
        description={`The ${currentRoute.resource} ID is invalid.
                    IDs must be integer text.`}
      />
    );
  }

  // Normal UI action routes
  return (
    <Routes location={location}>
      <Route
        path="/"
        element={<Navigate to={hrefForRoute({ name: "items" })} replace />}
      />

      <Route
        path={ROUTES.items.path}
        element={
          <LiveInventoryPage
            items={itemCollection}
            warehouses={warehouses}
            onOpenItem={onOpenItem}
            onOpenForm={onOpenForm}
            getItemHref={(id: string) => 
              hrefForRoute({ name: "item-detail", itemId: id })
            }
          />
        }
      />

      <Route
        path={toRouterPath(ROUTES.warehouses.path)}
        element={
          <LiveWarehousesPage
            collection={warehouses}
            items={itemCollection}
            onOpenForm={onOpenForm}
          />
        }
      />

      <Route
        path={toRouterPath(ROUTES.shelves.path)}
        element={<div>Shelves</div>}
      />

      <Route
        path="*"
        element={
          <FallbackPage
            title={title || "Page not found"}
            description={
              description ||
              `The requested page for path "${location.pathname}"
                        does not exist.`
            }
          />
        }
      />
    </Routes>
  );
}
