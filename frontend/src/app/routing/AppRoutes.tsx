import { Navigate, Route, Routes, useLocation } from "react-router";
import { InventoryPage } from "@/features/inventory";
import { WarehousesPage } from "@/features/warehouses";
import { FallbackPage } from "../FallbackPage";
import { ItemView, WarehouseView } from "@/shared/model";
import { ROUTES, hrefForRoute, toRouterPath } from "./routes";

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