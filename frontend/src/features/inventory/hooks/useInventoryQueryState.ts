import { useSearchParams } from "react-router";
import type { SearchMode } from "@/app/routing/navigation.contract";

export interface InventoryQueryState {
    readonly q: string;
    readonly searchMode: SearchMode;
}

export function useInventoryQueryState() {
    const [searchParams, setSearchParams] = useSearchParams();

    const q = searchParams.get("q") ?? "";
    const searchMode = (searchParams.get("searchMode") ??
        "all") as SearchMode;

    const update = (patch: Partial<InventoryQueryState>) => {
        const next = new URLSearchParams(searchParams);

        if (patch.q !== undefined) {
            patch.q === ""
                ? next.delete("q")
                : next.set("q", patch.q)
        }

        if (patch.searchMode !== undefined) {
            next.set("searchMode", patch.searchMode);
        }

        setSearchParams(next, {
            replace: true
        });
    };

    return {
        q,
        searchMode,
        update
    };
}