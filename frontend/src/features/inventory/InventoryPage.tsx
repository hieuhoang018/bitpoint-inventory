import { type ReactNode } from "react";
import { PageHeader, showsCollection } from "@/shared/ui";
import { InventorySummary } from "./components/InventorySummary";
import { InventoryResults, type InventoryResultsProps } from "./components/InventoryResults";

export interface InventoryPageProps extends InventoryResultsProps {
  readonly actions?: ReactNode;
}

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
}: InventoryPageProps) {
  const showItems = showsCollection(status);
  const countAvailable = showItems || status?.kind === "empty";

  console.log(warehouses);
  console.log(showItems);
  console.log(countAvailable);
  console.log("items", items.length);
  console.log("allItems", allItems?.length);

  return (
    <>
      <PageHeader
        titleId="inventory-page-heading"
        title="All items"
        description="Find what you need and every recorded storage location."
        actions={actions}
      />

      <InventorySummary
        itemCount={
            allItems?.length ??
            (countAvailable ? items.length : null)
        }   
        warehouseCount={
            warehouses === undefined ? null : warehouses.length
        }     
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