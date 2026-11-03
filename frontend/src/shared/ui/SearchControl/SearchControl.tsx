import { SearchMode } from "@/app/routing/navigation.contract";
import { FilterOption } from "@/features/inventory";
import { WarehouseView } from "@/shared/model";

export interface SearchControlProps {
    readonly warehouses?: readonly WarehouseView[];
    readonly shelfRows?: readonly FilterOption[];

    readonly warehouseId: string | null;
    readonly shelfRow: string | null;
    readonly keyword: string;
    readonly query: string;
    readonly mode: SearchMode;
    readonly sort: "name-asc" | "name-desc";

    readonly busy?: boolean;
    readonly disabled?: boolean;

    readonly onChange: (value: string) => void; // Keyword change
    readonly onModeChange: (mode: SearchMode) => void; // SearchMode
    readonly onWarehouseChange: (warehouseId: string | null) => void;
    readonly onShelfRowChange: (shelfRow: string | null) => void;
    readonly onCommit: () => void; // Search clicked or entered
    
    readonly onClearInput: () => void; // Clear search input field only (not concrete search)
    readonly onClearFilters:() => void; // Clear warehouse related filters and sort
    readonly onClearSearch: () => void; // Clear search input and warehouse related filters and sort
    readonly onClearAll: () => void; // Clear search input and warehouse related filters and sort
}

export function SearchControl({
    warehouses,
    shelfRows,
    warehouseId,
    shelfRow,
    keyword,
    query,
    mode,
    sort,
    busy = false,
    disabled = false,
    onChange,
    onModeChange,
    onWarehouseChange,
    onShelfRowChange,
    onCommit,
    onClearInput,
    onClearFilters,
    onClearSearch,
    onClearAll
}: SearchControlProps) {
    const isDisabled = disabled || busy;
    const hasSearch = query?.trim() !== "";
    const hasFilters = 
        warehouseId !== null ||
        shelfRow !== null ||
        sort !== "name-asc" ||
        mode !== "all";

    return (
        <>
            <div id="search-component-div">
                <div id="search-component-top">
                    <button
                        aria-label="Search"
                        type="button"
                        onClick={onCommit}
                        disabled={isDisabled}
                    >
                        ⌕
                    </button>
                    <input
                        aria-label="Search text input"
                        id="search-input"
                        type="text"
                        value={keyword}
                        placeholder="Search by item, nickname, or barcode..."
                        onChange={(e) => onChange(e.target.value)}
                        onKeyDown={(e) => {
                            if (e.key === "Enter") {
                                onCommit();
                            }
                        }}
                    />
                    <button
                        type="button"
                        aria-label="Clear input"
                        onClick={onClearInput}
                        disabled={isDisabled}
                    >
                        x
                    </button>
                    <select
                        value={mode}
                        onChange={(e) => onModeChange(e.target.value as SearchMode)}
                    >
                        <option value="all">Search by all properties</option>
                        <option value="name">Search by name</option>
                        <option value="nickname">Search by nickname</option>
                        <option value="serial">Search by serial number</option>
                        <option value="barcode">Search by barcode</option>
                    </select>
                </div>
                <div id="search-component-mid">
                    <div id="search-mid-sort-label">
                        <label htmlFor="search-mid-sort">Sort by:</label>
                    </div>
                    <div id="search-mid-sort">
                        <select
                        value={warehouseId ?? ""}
                        onChange={(e) => 
                            onWarehouseChange(
                                e.target.value === "" ? null : e.target.value
                            )}
                    >
                        <option value ="">All warehouses</option>
                        
                        {warehouses?.map((warehouse) => (
                            <option key={warehouse.id} value={warehouse.id}>
                                {warehouse.name}
                            </option>
                        ))}
                    </select>
                    <select
                        value={shelfRow ?? ""}
                        disabled={warehouseId === null}
                        onChange={(e) =>
                            onShelfRowChange(
                                e.target.value === "" ? null : e.target.value
                            )
                        }
                    >
                        <option value="">All shelf rows</option>
                        
                        {shelfRows?.map((row) => (
                            <option key={row.value} value={row.value} disabled={row.unavailable}>
                                {row.label}
                            </option>
                        ))}
                    </select>
                    </div>
                </div>
                {(hasSearch || hasFilters) && (
                <div id="search-component-bot">                    
                        <div> 
                            <label htmlFor="search-sort-clears">Clear search parameters:</label>
                        </div>
                        <div id="search-sort-clears">
                            {(hasSearch && hasFilters) && (
                                <button
                                    type="button"
                                    onClick={() => onClearAll()}
                                >
                                    Clear search and filters
                                </button>
                            )}
                            {hasSearch && (
                                <button
                                    type="button"
                                    onClick={() => onClearSearch()}
                                >
                                    Clear search
                                </button>
                            )}
                            {hasFilters && (
                                <button
                                    type="button"
                                    onClick={() => onClearFilters()}
                                >
                                    Clear filters
                                </button>
                            )}
                        </div>
                </div>
                )}
            </div>
        </>
    );
}