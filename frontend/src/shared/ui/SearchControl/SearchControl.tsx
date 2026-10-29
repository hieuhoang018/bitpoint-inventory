export type SearchMode = "contains" | "startsWith" | "exact";

export interface SearchControlProps {
    readonly keyword: string;
    readonly mode: SearchMode;
    readonly busy?: boolean;
    readonly disabled?: boolean;

    readonly onChange: (value: string) => void; // Keyword change
    readonly onModeChange: (mode: SearchMode) => void; // SearchMode
    readonly onCommit: () => void; // Search clicked or entered
    readonly onClear: () => void; // Clear search and search criteria
}

export function SearchControl({
    keyword,
    mode,
    busy = false,
    disabled = false,
    onChange,
    onModeChange,
    onCommit,
    onClear
}: SearchControlProps) {
    const isDisabled = disabled || busy;

    return (
        <>
            <div id="search section">
                <button 
                    type="button"
                    onClick={onCommit}
                    disabled={isDisabled}
                >
                    ⌕
                </button>
                <input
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
            </div>
        </>
    );
}