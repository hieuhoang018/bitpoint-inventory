import { SearchMode } from "@/app/routing/navigation.contract";
import { FilterOption } from "@/features/inventory";
import { WarehouseView } from "@/shared/model";
import "./SearchControl.css";

/**
 * Props for the SearchControl component
 * 
 * Provides search input, search mode selection, warehouse and
 * shelfrow filtering and controls for cleating search parameters.
 */
export interface SearchControlProps {
    /** Available warehouses for filtering inventory. */
    readonly warehouses?: readonly WarehouseView[]; 
    /** Available shelf rows for the selected warehouse. */
    readonly shelfRows?: readonly FilterOption[];

    /** ID of the selected warehouse or null if warehouse isn't selected. */
    readonly warehouseId: string | null;
    /** Selected shelf row value or null if shelf row isn't selected. */
    readonly shelfRow: string | null;
    /** Current text entered in search input. */
    readonly keyword: string;
    /** Committed/searched query used to determine whether a search is active */
    readonly query: string;
    /** Property used to search for items for example name or barcode. */
    readonly mode: SearchMode;
    /**  Sort order applied to inventory results. */
    readonly sort: "name-asc" | "name-desc";

    /** "Status" if a search operation is currently in progress. */
    readonly busy?: boolean;
    /** "Status" for determining if search controls are disabled */
    readonly disabled?: boolean;

    /** Upates the search input keyword. @param value New search keyword entered to input. */
    readonly onChange: (value: string) => void;
    /** Updates the property used to search for items. @param mode Selected property to search items for. */
    readonly onModeChange: (mode: SearchMode) => void;
    /** Updates the selected warehouse filter. @param warehouseId Warehouse id, or null to clear the filter. */
    readonly onWarehouseChange: (warehouseId: string | null) => void;
    /** Updates the selected row filter. @param shelfRow Shelf row value or null to clear the filter.*/
    readonly onShelfRowChange: (shelfRow: string | null) => void;
    
    /** Commits the current search keyword and executes search.*/
    readonly onCommit: () => void;
    
    /** Clears search input without committing/updating the search concretely. */
    readonly onClearInput: () => void;
    /** Clears warehouse filters, searchMode and resets the sort order*/
    readonly onClearFilters:() => void;
    /** Clears the searched keyword. */
    readonly onClearSearch: () => void;
    /** Clears all search related properties: search keyword and filters. */
    readonly onClearAll: () => void;
}

/**
 * Renders the inventory search controls.
 * 
 * Allows users to search inventory by a selected property, filter
 * results by warehouse and shelf row, sorting and clearing search
 * parameters.
 * 
 * The component is controlled by its parent through props and callbacks.
 * @param props - The search control configuration and event handlers.
 * @returns The rendered search controls.
 */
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
    const shelfRowDisabled = isDisabled || warehouseId == null;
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
                        disabled={shelfRowDisabled}
                        className={shelfRowDisabled ? "search-select-disabled": "select"}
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