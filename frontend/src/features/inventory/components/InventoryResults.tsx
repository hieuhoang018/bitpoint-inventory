import { useEffect, type MouseEvent, type ReactNode } from "react";
import { Link } from "react-router";
import type { ItemView, WarehouseView } from "@/shared/model";
import {
  StatusPanel,
  showsCollection,
  type StatusPanelProps,
} from "@/shared/ui";
import { InventoryTable } from "./InventoryTable";
import { useResultAnnouncement } from "../hooks/useResultAnnouncement";
import type { InventorySearchPresentation } from "./InventoryResults.types";
import "./InventoryResults.css";

export interface InventoryResultsProps {
  /** Distinct results, each containing its relevant locations only. */
  readonly items: readonly ItemView[];
  /** Complete collection for global emptiness and other-location links. */
  readonly allItems?: readonly ItemView[];
  readonly warehouses?: readonly WarehouseView[];
  readonly status?: StatusPanelProps;
  readonly search?: InventorySearchPresentation;
  readonly emptyActions?: ReactNode;
  readonly getItemHref?: (id: string) => string | undefined;
  readonly onOpenItem?: (
    event: MouseEvent<HTMLAnchorElement>,
    itemId: string,
  ) => void;
}

export function InventoryResults({
  items,
  allItems,
  warehouses,
  status,
  search,
  emptyActions,
  getItemHref,
  onOpenItem,
}: InventoryResultsProps) {
  const showItems = showsCollection(status);
  const countAvailable = showItems || status?.kind === "empty";
  const locationCount = items.reduce(
    (count, item) => count + item.locations.length,
    0,
  );
  const hasQuery = Boolean(search?.query.trim());
  const hasFilters = Boolean(search?.filters.length);
  const scope = search?.warehouseScope;
  const filtered = hasQuery || hasFilters || Boolean(scope);
  const globallyEmpty = allItems
    ? allItems.length === 0
    : !filtered && items.length === 0;
  const criteria = search
    ? [
        hasQuery ? `${search.modeLabel}: “${search.query}”` : "All items",
        ...(scope
          ? [`${scope.name ?? "Warehouse"} · Warehouse ID ${scope.id}`]
          : []),
        ...search.filters.map((filter) => `${filter.label}: “${filter.value}”`),
      ].join(" · ")
    : "All items";
  const counts = `${items.length} item record${items.length === 1 ? "" : "s"} · ${locationCount} matching location${locationCount === 1 ? "" : "s"}`;
  const announcement = useResultAnnouncement(
    countAvailable && status?.kind !== "error"
      ? `${counts}. ${criteria}.${search ? ` Sorted by name, ${search.sort === "name-asc" ? "A to Z" : "Z to A"}.` : ""}`
      : null,
  );
  const searchInputId = search?.searchInputId;

  useEffect(() => {
    if (!searchInputId) return;
    const focusSearch = (event: KeyboardEvent) => {
      const target = event.target instanceof Element ? event.target : null;
      if (
        event.key !== "/" ||
        event.defaultPrevented ||
        event.ctrlKey ||
        event.metaKey ||
        event.altKey ||
        event.shiftKey ||
        event.isComposing ||
        document.querySelector("dialog[open]") ||
        target?.closest(
          "input, textarea, select, [contenteditable]:not([contenteditable='false']), [role='textbox']",
        )
      )
        return;
      const input = document.getElementById(searchInputId);
      if (input) {
        event.preventDefault();
        input.focus();
      }
    };
    document.addEventListener("keydown", focusSearch);
    return () => document.removeEventListener("keydown", focusSearch);
  }, [searchInputId]);

  const reset = (action: () => void) => {
    action();
    if (searchInputId)
      document.getElementById(searchInputId)?.focus({ preventScroll: true });
  };
  const originalItems = new Map(
    (allItems ?? items).map((item) => [item.id, item]),
  );

  return (
    <>
      {search && (
        <div className="inventory-results__search panel">
          {search.controls}
          <p className="inventory-results__criteria text-muted">{criteria}</p>
          {(hasQuery || hasFilters) && (
            <div className="inventory-results__actions">
              {hasQuery && search.onClearSearch && (
                <button
                  type="button"
                  onClick={() => reset(search.onClearSearch!)}
                >
                  Clear search
                </button>
              )}
              {hasFilters && search.onClearFilters && (
                <button
                  type="button"
                  onClick={() => reset(search.onClearFilters!)}
                >
                  Clear filters
                </button>
              )}
              {(hasQuery && hasFilters) && (
                <button
                  type="button"
                  onClick={() => reset(search.onReset)}
                >
                  Clear search and filters
                </button>
              )}
            </div>
          )}
        </div>
      )}
      <section
        aria-labelledby="inventory-results-heading"
        aria-busy={
          status?.kind === "loading" ||
          (status?.kind === "error" && status.retrying)
        }
      >
        <div className="inventory-page__result-header">
          <h2 id="inventory-results-heading" tabIndex={-1}>
            Inventory
          </h2>
          {countAvailable && (
            <p className="inventory-page__count">
              {status?.kind === "error" ? "Previously loaded: " : ""}
              {counts}
            </p>
          )}
          {search && (
            <label className="inventory-results__sort" htmlFor="inventory-sort">
              Sort by
              <select
                id="inventory-sort"
                value={search.sort}
                onChange={(event) =>
                  search.onSortChange(
                    event.target.value === "name-desc"
                      ? "name-desc"
                      : "name-asc",
                  )
                }
              >
                <option value="name-asc">Name, A–Z</option>
                <option value="name-desc">Name, Z–A</option>
              </select>
            </label>
          )}
        </div>
        <p
          className="inventory-results__announcement"
          role="status"
          aria-live="polite"
          aria-atomic="true"
        >
          {announcement}
        </p>
        {status && <StatusPanel {...status} />}
        {showItems && warehouses === undefined && (
          <StatusPanel
            kind="banner"
            tone="warning"
            announcement="off"
            title="Warehouse names unavailable"
            message="Storage locations remain visible by warehouse ID. The warehouse total is unavailable."
          />
        )}
        {showItems &&
          status?.kind !== "error" &&
          items.length === 0 &&
          (globallyEmpty ? (
            <StatusPanel
              kind="empty"
              scope="collection"
              announcement="off"
              title="No items yet"
              message={
                warehouses?.length === 0
                  ? "Create a warehouse before adding your first item."
                  : "No item records have been added to the inventory."
              }
              actions={emptyActions}
            />
          ) : (
            <StatusPanel
              kind="empty"
              scope="filtered"
              announcement="off"
              title="No matching items"
              message={`${criteria}. ${hasQuery ? "Try another name, nickname, barcode, or serial number, or broaden your location filters." : "Matching items may exist outside the selected location. Broaden your location filters."}`}
              actions={
                search && (
                  <>
                    <button type="button" onClick={() => reset(search.onReset)}>
                      {scope
                        ? "Clear search and shelf filters"
                        : "Clear search and filters"}
                    </button>
                    {scope && search.browseAllItemsHref && (
                      <Link to={search.browseAllItemsHref}>
                        Browse all items
                      </Link>
                    )}
                  </>
                )
              }
            />
          ))}
        {showItems && items.length > 0 && (
          <InventoryTable
            items={items}
            warehouses={warehouses ?? []}
            labelledBy="inventory-results-heading"
            getItemHref={getItemHref}
            onOpenItem={onOpenItem}
            getOtherLocationCount={(item) =>
              Math.max(
                0,
                (originalItems.get(item.id)?.locations.length ??
                  item.locations.length) - item.locations.length,
              )
            }
          />
        )}
      </section>
    </>
  );
}
