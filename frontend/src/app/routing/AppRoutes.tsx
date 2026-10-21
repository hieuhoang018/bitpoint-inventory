import { Link, Navigate, Route, Routes, type Location } from "react-router";
import type { MouseEvent } from "react";
import { InventoryPage } from "@/features/inventory";
import { WarehousesPage } from "@/features/warehouses";
import { FallbackPage } from "../FallbackPage";
import type { DemoInventoryData } from "@/demo/model";
import { ROUTES, hrefForRoute, matchAppRoute, toRouterPath } from "./routes";
import { ItemDetailRoute } from "./ItemDetailRoute";
import { ItemEditRoute } from "./ItemEditRoute";

interface AppRoutesProps {
    data: DemoInventoryData;
    title: string;
    description?: string;
    location: Location;
    onOpenItem: (event: MouseEvent<HTMLAnchorElement>, itemId: string) => void;
    onCloseItem: () => void;
    onEditItem: () => void;
    onCancelEdit: () => void;
    onSavedItem: () => void;
    onOpenForm: (event: MouseEvent<HTMLAnchorElement>, path: string) => void;
    onDelete: () => void;
}

export function AppRoutes({ data, title, description, location, onOpenItem, onCloseItem, onOpenForm, onEditItem, onCancelEdit, onSavedItem, onDelete }: AppRoutesProps) {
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
        <Routes location={location}>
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
                        actions={<Link id="add-item" className="form-button form-button--primary" to="/items/new" onClick={(event) => onOpenForm(event, "/items/new")}>+ Add item</Link>}
                        onOpenItem={onOpenItem}
                        getItemHref={(id) => 
                            hrefForRoute({name: "item-detail",
                            itemId: id
                            })
                        }
                    />
                }
            />

            <Route
                path={toRouterPath(ROUTES.itemEdit.path)}
                element={currentRoute.name === "item-edit"
                    ? <ItemEditRoute itemId={currentRoute.itemId} overlay={false} onClose={onCloseItem} onCancel={onCancelEdit} onSaved={onSavedItem} onDelete={onDelete}/>
                    : null}
            />

            <Route
                path={toRouterPath(ROUTES.itemDetail.path)}
                element={currentRoute.name === "item-detail"
                    ? <ItemDetailRoute itemId={currentRoute.itemId} overlay={false} onClose={onCloseItem} onEdit={onEditItem} onDelete={onDelete}/>
                    : null}
            />

            <Route
                path={toRouterPath(ROUTES.warehouses.path)}
                element={
                    <WarehousesPage
                        items={data.items}
                        warehouses={data.warehouses}
                        actions={<Link id="add-warehouse" className="form-button form-button--primary" to="/warehouses/new" onClick={(event) => onOpenForm(event, "/warehouses/new")}>+ Add warehouse</Link>}
                        getWarehouseEditHref={(id) => hrefForRoute({ name: "warehouse-edit", warehouseId: id })}
                        onEditWarehouse={(event, id) => onOpenForm(event, hrefForRoute({ name: "warehouse-edit", warehouseId: id }))}
                    />
            }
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
