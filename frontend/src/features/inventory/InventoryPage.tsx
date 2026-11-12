import { type ReactNode } from "react";
import { PageHeader, showsCollection } from "@/shared/ui";
import { InventorySummary } from "./components/InventorySummary";
import {
  InventoryResults,
  type InventoryResultsProps,
} from "./components/InventoryResults";

/** Props for the InventoryPage component.
 *
 * Extends InventoryResultsProps with an optional action element
 * displayed in the page header. */
export interface InventoryPageProps extends InventoryResultsProps {
  readonly actions?: ReactNode;
  readonly title?: string;
  readonly description?: string;
}

/**
 * Renders the InventoryPage.
 *
 * Combines the page header, inventory summary and inventory results
 * into a single page.
 *
 * Displays the total number of inventory items and warehouses when
 * the corresponding data is available.
 * @param props - Inventory data, search configuration and item interaction
 * handlers.
 * @returns The rendered inventory page.
 */
export function InventoryPage({
  items,
  allItems,
  warehouses,
  status,
  actions,
  search,
  emptyActions = actions,
  getItemHref,
  onOpenItem,
  title = "All items",
  description = "Find what you need and every recorded storage location.",
}: InventoryPageProps) {
  const showItems = showsCollection(status);
  const countAvailable = showItems || status?.kind === "empty";

  return (
    <>
      <PageHeader
        titleId="inventory-page-heading"
        title={title}
        description={description}
        actions={actions}
      />

      <InventorySummary
        itemCount={
          allItems === null
            ? null
            : (allItems?.length ?? (countAvailable ? items.length : null))
        }
        warehouseCount={warehouses === undefined ? null : warehouses.length}
      />

      <InventoryResults
        items={items}
        allItems={allItems}
        warehouses={warehouses}
        status={status}
        search={search}
        emptyActions={emptyActions}
        getItemHref={getItemHref}
        onOpenItem={onOpenItem}
      />
    </>
  );
}
