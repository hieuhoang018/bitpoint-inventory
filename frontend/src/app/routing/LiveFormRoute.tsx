import type { AppRoute } from "./routes";
import { LiveWarehouseFormRoute } from "@/features/warehouses/LiveWarehouseFormRoute";
//import { LiveItemFormRoute } from "@/features/warehouses/LiveItemFormRoute";

type FormRoute = Extract<
    AppRoute,
    {
        name:
            | "item-new"
            | "item-edit"
            | "warehouse-new"
            | "warehouse-edit";
    }
>;

interface LiveFormRouteProps {
    route: AppRoute;
    onClose: () => void;
    onReview: () => void;
    onSaved: (message: string) => void;
}

export function LiveFormRoute({
    route,
    onClose,
    onReview,
    onSaved
}: LiveFormRouteProps) {
    
    // Do nothing but return return corresponding form for route name
    switch (route.name) {
        // Warehouse edit and create, move deciding to child
        case "warehouse-new":
        case "warehouse-edit":
            return (
                <LiveWarehouseFormRoute
                    key={location.pathname}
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
        case "item-new":
    }
}