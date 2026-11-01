import type { SearchMode } from "@/app/routing/navigation.contract";

interface InventorySearchParamsState {
    readonly q: string;
    readonly warehouseId: string | null;
    readonly shelfRow: string | null;
    readonly searchMode: SearchMode;
    readonly sort: "name-asc" | "name-desc";
}

export function buildInventorySearchParams(
    state: InventorySearchParamsState
): URLSearchParams {
    const params = new URLSearchParams();
    
    if (state.q !== "") {
        params.set("q", state.q);
    }

    if (state.searchMode !== "all") {
        params.set("searchMode", state.searchMode);
    }

    if (state.sort !== "name-asc") {
        params.set("sort", state.sort);
    }

    if (state.warehouseId !== null) {
        params.set("warehouseId", state.warehouseId);

        if (state.shelfRow !== null) {
            params.set("shelfRow", state.shelfRow);
        }
    }

    return params;
}