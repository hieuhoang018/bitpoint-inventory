import { Link, Navigate, Route, Routes, type Location } from "react-router";
import type { MouseEvent } from "react";
import { InventoryPageContainer } from "@/features/inventory";
import { LiveWarehousesPage } from "@/features/warehouses/LiveWarehousesPage";
import { FallbackPage } from "../FallbackPage";
import type { useCollection } from "@/shared/api/useCollection";
import type { WarehousesQuery } from "@/features/warehouses/useWarehouses";
import type { ItemView } from "@/shared/model";
import { decodeInventoryItems } from "@/features/inventory/api/inventoryRead";
import { ROUTES, hrefForRoute, matchAppRoute, toRouterPath } from "./routes";
import { StatusPanelProps } from "@/shared/ui";

type Collection = ReturnType<typeof useCollection>;

interface LiveAppRoutesProps {
  items: Collection;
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

  let decodedItems: readonly ItemView[] = [];
  let itemStatus: StatusPanelProps | undefined;
  
  if (itemCollection.isPending) {
    itemStatus = {
      kind: "loading",
      label: "Loading items",
      variant: "list"
    };
  } else if (itemCollection.isError) {
    itemStatus = {
      kind: "error",
      title: "Unable to load items",
      failure: itemCollection.error.failure,
      onRetry: () => void itemCollection.refetch(),
      retrying: itemCollection.isFetching,
      stale: false
    };
  } else {
    try {
      decodedItems = decodeInventoryItems(itemCollection.data);
    } catch {
      itemStatus = {
        kind: "error",
        title: "Unable to load items",
        failure: {
          kind: "decode",
          operation: "GET /api/items",
          fieldPath: null,
          userMessage:
            "The items response contained invalid records. Try loading it again.",
        },
        onRetry: () => void itemCollection.refetch(),
        retrying: itemCollection.isFetching,
        stale: false
      };
    }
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
          <InventoryPageContainer
            items={decodedItems}
            warehouses={warehouses.data}
            actions={
                <>
                    <Link
                      id="add-item"
                      className="form-button form-button--primary"
                      to="/items/new"
                      onClick={(event) => {console.log(event); onOpenForm(event, "/items/new")}}
                    >
                      + Add item
                    </Link>
                    <button
                        type="button"
                        className="form-button"
                        onClick={() => void itemCollection.refetch()}
                        disabled={itemCollection.isFetching}
                        >
                        Refresh inventory
                    </button>
                </>
            }
            onOpenItem={onOpenItem}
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
