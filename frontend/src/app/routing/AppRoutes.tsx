import { Navigate, Route, Routes, useLocation } from "react-router";
import { InventoryPage } from "@/features/inventory";
import { WarehousesPage } from "@/features/warehouses";
import { FallbackPage } from "../FallbackPage";
import { ItemView, WarehouseView } from "@/shared/model";
import { ROUTES, hrefForRoute, matchAppRoute, toRouterPath } from "./routes";

interface AppRoutesProps {
    data: {
        items: readonly ItemView[];
        warehouses: readonly WarehouseView[]
    };
    title: string;
    description?: string;
}

export function AppRoutes({ data, title, description }: AppRoutesProps) {
    const location = useLocation();
    const currentRoute = matchAppRoute(location.pathname);

    //This block can be entered if URL path was directly entered and not through UI
    if (currentRoute.name === "invalid-id") {
        const resourceName = currentRoute.resource === "item"
            ? "Item"
            : "Warehouse";
        return (
            <FallbackPage 
                title={`Invalid ${resourceName} ID`}
                description={
                    `The ${currentRoute.resource} ID is invalid.
                    IDs must be integer text.`
                }
            />
        );
    }

    // Normal UI action routes
    return (
        <Routes>
            <Route
                path="/"
                element={
                    <Navigate to={hrefForRoute({name: "items"})} 
                    replace 
                />}
            />

            <Route
                path={ROUTES.items.path}
                element={
                    <InventoryPage
                        items={data.items}
                        warehouses={data.warehouses}
                        getItemHref={(id) => 
                            hrefForRoute({name: "item-detail",
                            itemId: id
                            })
                        }
                    />
                }
            />

            <Route
                path={toRouterPath(ROUTES.itemNew.path)}
                element={<div>New item</div>}
            />

            <Route
                path={toRouterPath(ROUTES.itemEdit.path)}
                element={<div>Edit item</div>}
            />

            <Route
                path={toRouterPath(ROUTES.itemDetail.path)}
                element={<div>Item details</div>}
            />

            <Route
                path={toRouterPath(ROUTES.warehouses.path)}
                element={
                    <WarehousesPage
                        items={data.items}
                        warehouses={data.warehouses}
                    />
            }
            />

            <Route
                path={toRouterPath(ROUTES.warehouseNew.path)}
                element={<div>New warehouse</div>}
            />

            <Route
                path={toRouterPath(ROUTES.warehouseEdit.path)}
                element={<div>Edit warehouse</div>}
            />

            <Route
                path={toRouterPath(ROUTES.warehouseDetail.path)}
                element={<div>Warehouse details</div>}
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
                        description={description || `The requested page for path "${location.pathname}"
                        does not exist.`}
                    />
                }
            />
        </Routes>
    );
}