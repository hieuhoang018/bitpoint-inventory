import type { ReactNode } from "react";
import type { SearchMode } from "@/app/routing/navigation.contract";
import "./SearchControl.css";

export interface SearchControlProps {
  readonly keyword: string;
  readonly query: string;
  readonly mode: SearchMode;
  readonly filters?: ReactNode;
  readonly hasFilters?: boolean;
  readonly warehouseScoped?: boolean;
  readonly busy?: boolean;
  readonly disabled?: boolean;
  readonly onChange: (value: string) => void;
  readonly onModeChange: (mode: SearchMode) => void;
  readonly onCommit: () => void;
  readonly onClearInput: () => void;
  readonly onClearFilters: () => void;
  readonly onClearSearch: () => void;
  readonly onClearAll: () => void;
}

/** Search controls and a slot for feature-owned location filters. */
export function SearchControl({
  keyword,
  query,
  mode,
  filters,
  hasFilters = false,
  warehouseScoped = false,
  busy = false,
  disabled = false,
  onChange,
  onModeChange,
  onCommit,
  onClearInput,
  onClearFilters,
  onClearSearch,
  onClearAll,
}: SearchControlProps) {
  const isDisabled = disabled || busy;
  const hasSearch = query.trim() !== "";
  const reset = (action: () => void) => {
    action();
    document.getElementById("search-input")?.focus({ preventScroll: true });
  };

  return (
    <div className="search-control">
      <form
        className="search-control__search"
        onSubmit={(event) => {
          event.preventDefault();
          onCommit();
        }}
      >
        <label htmlFor="search-input">
          Search items
          <input
            id="search-input"
            aria-label="Search text input"
            type="text"
            value={keyword}
            disabled={isDisabled}
            placeholder="Name, nickname, barcode or serial number"
            onChange={(event) => onChange(event.target.value)}
          />
        </label>
        <label htmlFor="search-mode">
          Search by
          <select
            id="search-mode"
            value={mode}
            disabled={isDisabled}
            onChange={(event) => onModeChange(event.target.value as SearchMode)}
          >
            <option value="all">All properties</option>
            <option value="name">Name</option>
            <option value="nickname">Nickname</option>
            <option value="serial">Serial number</option>
            <option value="barcode">Barcode</option>
          </select>
        </label>
        <button type="submit" disabled={isDisabled}>
          Search
        </button>
        <button
          type="button"
          disabled={isDisabled}
          onClick={() => reset(onClearInput)}
        >
          Clear input
        </button>
      </form>
      {filters}
      <div className="search-control__actions">
        {hasSearch && (
          <button
            type="button"
            disabled={isDisabled}
            onClick={() => reset(onClearSearch)}
          >
            Clear search
          </button>
        )}
        {hasFilters && !warehouseScoped && (
          <button
            type="button"
            disabled={isDisabled}
            onClick={() => reset(onClearFilters)}
          >
            Clear filters
          </button>
        )}
        {(hasSearch || hasFilters || mode !== "all") && (
          <button
            type="button"
            disabled={isDisabled}
            onClick={() => reset(onClearAll)}
          >
            {warehouseScoped
              ? "Clear search and shelf filters"
              : "Clear search and filters"}
          </button>
        )}
      </div>
    </div>
  );
}
