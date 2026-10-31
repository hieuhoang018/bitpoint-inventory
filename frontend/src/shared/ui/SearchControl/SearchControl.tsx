import { SearchMode } from "@/app/routing/navigation.contract";
import { WarehouseView } from "@/shared/model";

export interface SearchControlProps {
    readonly warehouses?: readonly WarehouseView[];
    readonly warehouseId: string;
    readonly shelfRow: string;
    readonly keyword: string;
    readonly mode: SearchMode;
    readonly busy?: boolean;
    readonly disabled?: boolean;

    readonly onChange: (value: string) => void; // Keyword change
    readonly onModeChange: (mode: SearchMode) => void; // SearchMode
    readonly onWarehouseChange: (warehouseId: string) => void;
    readonly onCommit: () => void; // Search clicked or entered
    readonly onClear: () => void; // Clear search and search criteria
}

export function SearchControl({
    warehouses,
    warehouseId,
    shelfRow,
    keyword,
    mode,
    busy = false,
    disabled = false,
    onChange,
    onModeChange,
    onWarehouseChange,
    onCommit,
    onClear
}: SearchControlProps) {
    const isDisabled = disabled || busy;

    return (
        <>
            <div id="search-component-div">
                <div id="search-component-top">
                    <button 
                        type="button"
                        onClick={onCommit}
                        disabled={isDisabled}
                    >
                        ⌕
                    </button>
                    <input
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
                        aria-label="Clear search"
                        onClick={onClear}
                        disabled={isDisabled}
                    >
                        x
                    </button>
                    <select>
                        <option>
                            Search by all properties
                        </option>
                        <option>
                            Search by name
                        </option>
                        <option>
                            Search by nickname
                        </option>
                        <option>
                            Search by serial number
                        </option>
                        <option>
                            Search by barcode
                        </option>
                    </select>
                </div>
                <div id="search-component-top">
                    <select
                        value={warehouseId}
                        onChange={(e) => onWarehouseChange(e.target.value)}
                    >
                        <option value ="">All warehouses</option>
                        
                        {warehouses?.map((warehouse) => (
                            <option key={warehouse.id} value={warehouse.id}>
                                {warehouse.name}
                            </option>
                        ))}
                    </select>
                    <select
                        value={shelfRow}
                    >
                        <option value="">All shelf rows</option>
                        {warehouses?.map((warehouse) => (
                            <option value="1">
                                Shelf row 1
                            </option>
                        ))}
                    </select>
                </div>
            </div>
        </>
    );
}