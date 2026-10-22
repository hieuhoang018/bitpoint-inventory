import type { IdText } from "@/shared/model";
import { isValidId } from "@/shared/utils/idValidator";
import { 
    defaultInventoryQuery, type InventoryQuery,
    type InventorySort, type InventoryView,
    type SearchMode } 
    from "./navigation.contract";

const searchModes = [
    "all",
    "name",
    "nickname",
    "barcode",
    "serial"
] as const satisfies readonly SearchMode[];

const inventoryViews = [
    "list",
    "grid",
] as const satisfies readonly InventoryView[];

const inventorySorts = [
    "name-asc",
    "name-desc"
] as const satisfies readonly InventorySort[];

/**
 * Search for a value from allowed array and return it, if its in the array.
 * Returns fallback parameter if value was not in the array.
 * @param value Value that's searched in the allowed
 * @param allowed Array of allowed values 
 * @param fallback Value that's returned if given value was not in allowed array
 * @returns 
 */
function parseEnum<T extends string>(
    value: string | null,
    allowed: readonly T[],
    fallback: T 
): T {
    return value !== null && allowed.includes(value as T)
        ? (value as T)
        : fallback;
}

export function parseInventoryQuery(params: URLSearchParams): InventoryQuery {
    const searchMode = params.get("searchMode");
    const rawWarehouseId = params.get("warehouseId");
    const shelfRow = params.get("shelfRow");
    const shelfBay = params.get("shelfBay");
    const shelfLocation = params.get("shelfLocation");
    const view = params.get("view");
    const sort = params.get("sort");

    return {
        q: params.get("q") ?? "",
        searchMode: parseEnum(
            searchMode,
            searchModes,
            defaultInventoryQuery.searchMode
        ),
        warehouseId: isValidId(rawWarehouseId)
            ? (rawWarehouseId as IdText)
            : null,
        shelfRow: shelfRow,
        shelfBay: shelfBay,
        shelfLocation: shelfLocation,
        view: parseEnum(
            view,
            inventoryViews,
            defaultInventoryQuery.view
        ),
        sort: parseEnum(
            sort,
            inventorySorts,
            defaultInventoryQuery.sort
        )        
    };
}