import { InventoryItemsQuery } from "@/features/inventory/hooks/useInventoryItems";
import type { AppRoute } from "./routes";
import { LiveWarehouseFormRoute } from "@/features/warehouses/LiveWarehouseFormRoute";
import { WarehousesQuery } from "@/features/warehouses/useWarehouses";
import { LiveItemFormRoute } from "@/features/inventory/LiveItemFormRoute";
import { ItemDetailRoute } from "./ItemDetailRoute";

type FormRoute = Extract<
    AppRoute,
    {
        name:
            | "item-detail"
            | "item-new"
            | "item-edit"
            | "warehouse-new"
            | "warehouse-edit";
    }
>;

interface LiveFormRouteProps {
    route: FormRoute;
    items: InventoryItemsQuery;
    warehouses: WarehousesQuery;
    onClose: () => void;
    onReview: () => void;
    onSaved: (message: string) => void;
    onCancel: () => void;
    onEdit: () => void;
    onDelete: () => void;
}

export function LiveFormRoute({
    route,
    items,
    warehouses,
    onClose,
    onReview,
    onSaved,
    onCancel,
    onEdit,
    onDelete
}: LiveFormRouteProps) {
    console.log(route);
    // Do nothing but return return corresponding form for route name
    switch (route.name) {
        // Warehouse edit and create, move deciding to child
        case "warehouse-new":
        case "warehouse-edit":
            return (
                <LiveWarehouseFormRoute
                    key={
                        route.name === "warehouse-edit"
                            ? `warehouse-edit-${route.warehouseId}`
                            : "warehouse-new"
                    }
                    warehouseId={
                        route.name === "warehouse-edit"
                        ? route.warehouseId
                        : undefined
                    }
                    onClose={onClose}
                    onReview={onReview}
                    onSaved={onSaved}
                />
            );
        
        case "item-detail":
            return (
                <ItemDetailRoute
                    itemId={route.itemId}
                    onClose={onClose}
                    onEdit={onEdit}
                    onDelete={onDelete}
                />
            );

        // Item create and edit, move deciding to child
        case "item-new":
        case "item-edit":
            return (
                <LiveItemFormRoute
                    key={
                        route.name === "item-edit"
                            ? `item-edit-${route.itemId}`
                            : "item-new"
                    }
                    itemId={
                        route.name === "item-edit"
                        ? route.itemId
                        : undefined
                    }
                    collection={items}
                    warehouses={warehouses}
                    onClose={onClose}
                    onCancel={onCancel}
                    onSaved={onSaved}
                />
            )
    }
}