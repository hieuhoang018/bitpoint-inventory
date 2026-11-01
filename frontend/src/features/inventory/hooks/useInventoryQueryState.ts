import { useSearchParams } from "react-router";
import type { SearchMode } from "@/app/routing/navigation.contract";
import {
    SearchModeSchema,
    SortSchema,
    WarehouseIdSchema,
    ShelfRowSchema
} from "@/shared/utils/schemas/search-filter.schema";
import { useEffect } from "react";
import { buildInventorySearchParams } from "./buildInventorySearchParams";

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

    const warehouseIdRes = WarehouseIdSchema.safeParse(searchParams.get("warehouseId"));
    const warehouseId = warehouseIdRes.success ? warehouseIdRes.data : null;

    const shelfRowRes = ShelfRowSchema.safeParse(searchParams.get("shelfRow"));
    const shelfRow = shelfRowRes.success ? shelfRowRes.data : null;
    
    const searchMode: SearchMode = SearchModeSchema.parse(
        searchParams.get("searchMode")
    );

    const sort: InventoryQueryState["sort"] = SortSchema.parse(
        searchParams.get("sort")
    );

    useEffect(() => {
        const normalized = buildInventorySearchParams({
            q,
            warehouseId,
            shelfRow,
            searchMode,
            sort
        });

        if (normalized.toString() !== searchParams.toString()) {
            setSearchParams(normalized, { replace: true });
        }
    
    }, [q, warehouseId, shelfRow, searchMode, sort, searchParams, setSearchParams]);
   
    const update = (
        patch: Partial<InventoryQueryState>,
        replace = true,
    ) => {
        const nextState: InventoryQueryState = {
            q,
            warehouseId,
            shelfRow,
            searchMode,
            sort,
            ...patch
        };

        setSearchParams(
            buildInventorySearchParams(nextState), 
            { replace }
        );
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