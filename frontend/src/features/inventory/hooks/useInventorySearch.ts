import { useState } from "react";
import { useInventoryQueryState } from "./useInventoryQueryState";

export function useInventorySearch() {
    const { q, searchMode, update } = useInventoryQueryState();
    const [query, setQuery] = useState(q);
    const [keyword, setKeyword] = useState(q);
    const [warehouseId, setWarehouseId] = useState("");
    const [shelfRow, setShelfRow] = useState("");

    const handleCommit = () => {
        setQuery(keyword);

        update({
            q: keyword,
            searchMode,
        });
    };

    const handleClear = () => {
        setKeyword("");
        setQuery("");

        update({
            q: ""
        });
    };

    const updateKeyword = (value: string) => {
        setKeyword(value);

        /** 
        update({
            q: value
        });*/
    };

    console.log(warehouseId);
    console.log(shelfRow);

    return {
        keyword,
        query,
        mode: searchMode,
        warehouseId,
        shelfRow,
        setKeyword: updateKeyword,
        setWarehouseId,
        setShelfRow,
        setMode: (mode: typeof searchMode) => update({ searchMode: mode}),
        handleCommit,
        handleClear
    };
}