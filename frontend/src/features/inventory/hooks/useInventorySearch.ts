import { useState } from "react";
import type { SearchMode } from "@/shared/ui/SearchControl/SearchControl";

export function useInventorySearch() {
    const [keyword, setKeyword] = useState("");
    const [mode, setMode] = useState<SearchMode>("contains");

    const handleCommit = () => {
        console.log("Search", keyword, mode);
        handleClear();
    }

    const handleClear = () => {
        setKeyword("");
    };

    return {
        keyword,
        mode,
        setKeyword,
        setMode,
        handleCommit,
        handleClear
    };
}