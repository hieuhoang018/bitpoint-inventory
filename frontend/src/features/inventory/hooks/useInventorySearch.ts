import { useState } from "react";
import { useInventoryQueryState } from "./useInventoryQueryState";

export function useInventorySearch() {
    const {
        q,
        searchMode,
        warehouseId,
        shelfRow,
        sort,
        update
    } = useInventoryQueryState();
    
    const [keyword, setKeyword] = useState(q);
    const [syncedQ, setSyncedQ] = useState(q);
    
    // Sync the keyword/input when URL's q changes (back/forward, clear, ...)
    if (q !== syncedQ) {
        setKeyword(q);
        setSyncedQ(q);
    }

    const handleCommit = () => {
        update(
            {
                q: keyword,
                searchMode,
            },
            false
        );
    };

    const handleClearInput = () => {
        setKeyword("");
    }

    const handleClearSearch = () => {
        setKeyword("");

        update(
            {
                q: ""
            },
            false
        );
    };

    const handleClearFilters = () => {
        update(
            {
                searchMode: "all",
                sort: "name-asc",
                warehouseId: null,
                shelfRow: null
            },
            false
        );
    };

    const handleClearAll = () => {
        setKeyword("");

        update(
            {
                q: "",
                searchMode: "all",
                sort: "name-asc",
                warehouseId: null,
                shelfRow: null
            },
            false
        );
    };

    const updateKeyword = (value: string) => {
        setKeyword(value);
    };

    return {
        keyword,
        query: q,
        mode: searchMode,
        warehouseId,
        shelfRow,
        sort,
        setKeyword: updateKeyword,
        setWarehouseId: (warehouseId: string | null) =>
            update({
                warehouseId,
                shelfRow: null
                }
            ),
        setShelfRow: (shelfRow: string | null) =>
            update({ shelfRow }),
        setSort: (sort: "name-asc" | "name-desc") =>
            update({ sort }),
        setMode: (mode: typeof searchMode) =>
            update({
                q,
                searchMode: mode
                },
                false
            ),
        handleCommit,
        handleClearInput,
        handleClearSearch,
        handleClearFilters,
        handleClearAll
    };
}