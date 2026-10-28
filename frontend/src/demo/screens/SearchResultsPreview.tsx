import { useState } from "react";
import { Link } from "react-router";
import {
  InventoryPage,
  type InventorySearchPresentation,
} from "@/features/inventory";
import type { StatusPanelProps } from "@/shared/ui";
import { demoItems, demoWarehouses } from "../fixtures";

export type SearchExample =
  | "ready"
  | "no-results"
  | "filters-only"
  | "warehouse"
  | "empty"
  | "loading"
  | "error"
  | "partial"
  | "stale"
  | "stale-empty";

export const searchExamples: readonly SearchExample[] = [
  "ready",
  "no-results",
  "filters-only",
  "warehouse",
  "empty",
  "loading",
  "error",
  "partial",
  "stale",
  "stale-empty",
];

export function SearchResultsPreview({
  example,
}: {
  readonly example: SearchExample;
}) {
  const initialEmpty =
    example === "no-results" ||
    example === "filters-only" ||
    example === "warehouse" ||
    example === "stale-empty";
  const [resetDone, setResetDone] = useState(false);
  const [query, setQuery] = useState(
    example === "no-results"
      ? "No matching item"
      : example === "filters-only" ||
          example === "warehouse" ||
          example === "empty"
        ? ""
        : "00123456789",
  );
  const [mode, setMode] = useState(
    example === "no-results" ? "all" : "barcode",
  );
  const [sort, setSort] = useState<"name-asc" | "name-desc">("name-asc");
  const [filters, setFilters] = useState<
    InventorySearchPresentation["filters"]
  >(
    example === "filters-only" || example === "warehouse"
      ? [{ label: "Shelf row", value: "Z" }]
      : [],
  );
  const [recovered, setRecovered] = useState(false);
  const [committed, setCommitted] = useState("");
  const scope =
    example === "warehouse" ? { id: "1", name: "Main Warehouse" } : undefined;
  const allItems = example === "empty" ? [] : demoItems;
  const matchingItems =
    initialEmpty && !resetDone
      ? []
      : query || scope
        ? [
            { ...demoItems[1], locations: [demoItems[1].locations[0]] },
            { ...demoItems[0], locations: [demoItems[0].locations[0]] },
          ]
        : [demoItems[1], demoItems[0], demoItems[3], demoItems[2]];
  const items =
    example === "empty"
      ? []
      : sort === "name-asc"
        ? matchingItems
        : [...matchingItems].reverse();
  const status: StatusPanelProps | undefined =
    !recovered && example === "loading"
      ? { kind: "loading", label: "Searching inventory…", variant: "list" }
      : !recovered &&
          (example === "error" ||
            example === "stale" ||
            example === "stale-empty")
        ? {
            kind: "error",
            title:
              example === "error"
                ? "Search could not be completed"
                : "Search refresh failed",
            failure: {
              kind: "network",
              operation: "searchPreview",
              userMessage: "Your search and filters have been kept. Try again.",
            },
            onRetry: () => {
              setRecovered(true);
              setResetDone(true);
            },
            retrying: false,
            ...(example === "error"
              ? { stale: false }
              : { stale: true, fetchedAt: Date.UTC(2026, 9, 28, 8) }),
          }
        : undefined;
  const reset = () => {
    setQuery("");
    setMode("all");
    setFilters([]);
    setResetDone(true);
  };
  const modeLabels: Record<string, string> = {
    all: "All fields",
    name: "Name",
    nickname: "Nickname",
    barcode: "Barcode",
    serial: "Serial number",
  };

  return (
    <>
      <p className="screen-preview__notice text-muted">
        Presentation preview: the selected example supplies results. Search
        input demonstrates callbacks; local matching and URL integration are
        separate tickets.
      </p>
      <InventoryPage
        items={items}
        allItems={allItems}
        warehouses={
          example === "partial"
            ? undefined
            : example === "empty"
              ? []
              : demoWarehouses
        }
        status={status}
        getItemHref={(id) => `/items/${id}`}
        emptyActions={
          example === "empty" ? (
            <Link to="/warehouses">Add a warehouse</Link>
          ) : undefined
        }
        search={{
          query,
          modeLabel: modeLabels[mode],
          filters,
          warehouseScope: scope,
          browseAllItemsHref: "/items",
          searchInputId: "preview-search",
          sort,
          onSortChange: setSort,
          onReset: reset,
          onClearSearch: () => {
            setQuery("");
            setMode("all");
            setResetDone(true);
          },
          onClearFilters: () => {
            setFilters([]);
            setResetDone(true);
          },
          controls: (
            <form
              role="search"
              aria-label="Inventory search"
              onSubmit={(event) => {
                event.preventDefault();
                setCommitted(
                  `Applied ${modeLabels[mode].toLowerCase()} input: ${query || "all items"}.`,
                );
              }}
            >
              <label htmlFor="preview-search">
                Search inventory
                <input
                  id="preview-search"
                  type="search"
                  value={query}
                  onChange={(event) => setQuery(event.target.value)}
                  autoComplete="off"
                  spellCheck={false}
                  aria-describedby="preview-search-hint"
                />
              </label>
              <label htmlFor="preview-search-mode">
                Search in
                <select
                  id="preview-search-mode"
                  value={mode}
                  onChange={(event) => setMode(event.target.value)}
                >
                  {Object.entries(modeLabels).map(([value, label]) => (
                    <option key={value} value={value}>
                      {label}
                    </option>
                  ))}
                </select>
              </label>
              <button type="submit">Search</button>
              <p id="preview-search-hint" className="text-muted">
                Type or use a keyboard barcode scanner, then press Enter. Press
                / outside a field to focus search.
              </p>
              {committed && <p data-testid="preview-commit">{committed}</p>}
            </form>
          ),
        }}
      />
    </>
  );
}
