import { useSearchParams } from "react-router";
import type { SearchMode } from "@/app/routing/navigation.contract";

export interface InventoryQueryState {
    readonly q: string;
    readonly warehouseId: string | null;
    readonly shelfRow: string | null;
    //readonly shelfBay: string | null;
    //readonly shelfLocation: string | null;
    readonly searchMode: SearchMode;
    readonly sort: "name-asc" | "name-desc";
}

export function useInventoryQueryState(): InventoryQueryState & {
    update: (
        patch: Partial<InventoryQueryState>,
        replace?: boolean
    ) => void;
} {
    const [searchParams, setSearchParams] = useSearchParams();

    const q = searchParams.get("q") ?? "";
    const warehouseId = searchParams.get("warehouseId");
    const shelfRow = searchParams.get("shelfRow");

    const sort: InventoryQueryState["sort"] = searchParams.
        get("sort") === "name-desc"
            ? "name-desc"
            : "name-asc";
    const searchMode = (searchParams.get("searchMode")
        ?? "all") as SearchMode;

    const update = (
        patch: Partial<InventoryQueryState>,
        replace = true,
    ) => {
        const next = new URLSearchParams(searchParams);

        if (patch.q !== undefined) {
            patch.q === ""
                ? next.delete("q")
                : next.set("q", patch.q)
        }

        if (patch.searchMode !== undefined) {
            patch.searchMode === "all"
                ? next.delete("searchMode")
                : next.set("searchMode", patch.searchMode);
        }

        if (patch.warehouseId !== undefined) {
            patch.warehouseId === null
                ? next.delete("warehouseId")
                : next.set("warehouseId", patch.warehouseId);
        }

        if (patch.shelfRow !== undefined) {
            patch.shelfRow === null
                ? next.delete("shelfRow")
                : next.set("shelfRow", patch.shelfRow);
        }

        if (patch.sort !== undefined) {
            patch.sort === "name-asc"
                ? next.delete("sort")
                : next.set("sort", patch.sort);
        }

        setSearchParams(next, { replace });
    };

    return {
        q,
        warehouseId,
        shelfRow,
        sort,
        searchMode,
        update
    };
}