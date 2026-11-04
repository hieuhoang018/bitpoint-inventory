import { useState } from "react";
import { useInventoryQueryState } from "./useInventoryQueryState";

/**
 * Manages inventory search state and URL query parameters.
 * 
 * Provides the current search keyword, committed query, search mode,
 * location filters and sorting.
 * 
 * Exposes handlers for updating search parameters, committing searches
 * and clearing search input or filters.
 * @returns The inventory search state and its update handlers.
 */
export function useInventorySearch() {
    /** Search parameters and update function synchronized with the URL.
     * Includes the committed query q, searchMode, warehouse filters
     * and sorting. */
    const {
        q,
        searchMode,
        warehouseId,
        shelfRow,
        sort,
        update
    } = useInventoryQueryState();
    
    /** Current value displayed in the search input. */
    const [keyword, setKeyword] = useState(q);
    /** Tracks the last URL query synchronized with the search input.
     * Used to detect external changes to the URL, such as browser back/
     * forward navigation or clearing the search. */ 
    const [syncedQ, setSyncedQ] = useState(q);
    
    /** Synchronizes the search input with the URL query when it changes
     * outside the input interaction with the textbox. Updates both the
     * keyword (inp value) and syncedQ (last synced query). */
    if (q !== syncedQ) {
        setKeyword(q);
        setSyncedQ(q);
    }

    /** Commits the current search params to the URL. Disabled automatic
     * navigation behavior while updating the query. */
    const handleCommit = () => {
        update(
            {
                q: keyword,
                searchMode,
            },
            false
        );
    };

    /** Clear only the search input. Doesnt commit just handles inp value clearance. */
    const handleClearInput = () => {
        setKeyword("");
    }

    /** Clears search inp and committed search query. Preserves other params. */
    const handleClearSearch = () => {
        setKeyword("");

        update(
            {
                q: ""
            },
            false
        );
    };

    /** Resets all filters and sorting to default values. Preserves search query. */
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

    /** Clears all search params: input, committed query and filters. */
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

    /** Updates the search input keyword without committing the search.
     * @param value - The new search keyword. */
    const updateKeyword = (value: string) => {
        setKeyword(value);
    };

    return {
        /** Current unsearched search input value. */
        keyword,
        /** Commmitted search query from the URL. */
        query: q,
        /** Current selected search mode. */
        mode: searchMode,
        /** Current selected warehouse filter. */
        warehouseId,
        /** Current selected shelf row filter. */
        shelfRow,
        /** Current selected sorting style */
        sort,

        /** Updates the search input without committing search. */
        setKeyword: updateKeyword,
        /** Updates the warehouse filters and clears the shelf row
         * filter. @param warehouseId - Warehouse ID or null to clear
         * the filter. */
        setWarehouseId: (warehouseId: string | null) =>
            update({
                warehouseId,
                shelfRow: null
                }
            ),
        /** Updates the selected shelf row filter. @param shelfRow -
         * Shelf row value or null to clear the filter. */
        setShelfRow: (shelfRow: string | null) =>
            update({ shelfRow }),
        /** Updates the inventory sorting preference. @param sort -
         * Selected sorting order. */
        setSort: (sort: "name-asc" | "name-desc") =>
            update({ sort }),
        /** Updates the searchmode while preserving the current query.
         * @param mode - The search mode selected for searching items. */
        setMode: (mode: typeof searchMode) =>
            update({
                q,
                searchMode: mode
                },
                false
            ),
        /** Commits the current search input. */
        handleCommit,
        /** Clears the search input. */
        handleClearInput,
        /** Clears the search input and committed query. */
        handleClearSearch,
        /** Resets location filters, search mode and sorting. */
        handleClearFilters,
        /** Resets all search params to defaults. */
        handleClearAll
    };
}