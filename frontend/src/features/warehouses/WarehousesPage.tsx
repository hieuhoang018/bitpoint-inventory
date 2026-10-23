import type { MouseEvent, ReactNode } from "react";
import type { ItemView, WarehouseView } from "@/shared/model";
import {
  PageHeader,
  StatusPanel,
  showsCollection,
  type StatusPanelProps,
} from "@/shared/ui";
import { WarehouseCard } from "./components/WarehouseCard";
import { getWarehouseCounts } from "./lib/getWarehouseCounts";
import "./WarehousesPage.css";

export interface WarehousesPageProps {
  readonly warehouses: readonly WarehouseView[];
  /** Omit when the complete inventory is unavailable; derived figures stay hidden. */
  readonly items?: readonly ItemView[];
  readonly status?: StatusPanelProps;
  readonly actions?: ReactNode;
  /** Supply only when the parent can render the warehouse destination. */
  readonly getWarehouseHref?: (id: string) => string | undefined;
  readonly getWarehouseEditHref?: (id: string) => string;
  readonly onEditWarehouse?: (
    event: MouseEvent<HTMLAnchorElement>,
    id: string,
  ) => void;
}

export function WarehousesPage({
  warehouses,
  items,
  status,
  actions,
  getWarehouseHref,
  getWarehouseEditHref,
  onEditWarehouse,
}: WarehousesPageProps) {
  const showWarehouses = showsCollection(status);
  return (
    <>
      <PageHeader
        titleId="warehouses-page-heading"
        title="Warehouses"
        description="Browse your warehouses and see where inventory is recorded."
        actions={actions}
      />
      <section aria-labelledby="warehouses-results-heading">
        <div className="warehouses-page__result-header">
          <h2 id="warehouses-results-heading">Your warehouses</h2>
          {(showWarehouses || status?.kind === "empty") && (
            <span className="warehouses-page__count">
              {warehouses.length} warehouses
            </span>
          )}
        </div>
        {status && <StatusPanel {...status} />}
        {showWarehouses &&
          status?.kind !== "error" &&
          warehouses.length === 0 && (
            <StatusPanel
              kind="empty"
              scope="collection"
              title="No warehouses yet"
              message="No warehouse records have been added."
            />
          )}
        {showWarehouses && warehouses.length > 0 && items === undefined && (
          <StatusPanel
            kind="banner"
            tone="warning"
            title="Inventory counts unavailable"
            message="Warehouse details and reported item counts are available. Distinct-item and shelf-row counts require the complete inventory."
          />
        )}
        {showWarehouses && warehouses.length > 0 && (
          <ul className="warehouse-grid">
            {warehouses.map((warehouse) => (
              <WarehouseCard
                key={warehouse.id}
                warehouse={warehouse}
                counts={
                  items === undefined
                    ? null
                    : getWarehouseCounts(items, warehouse.id)
                }
                href={getWarehouseHref?.(warehouse.id)}
                editHref={getWarehouseEditHref?.(warehouse.id)}
                onEdit={
                  onEditWarehouse
                    ? (event) => onEditWarehouse(event, warehouse.id)
                    : undefined
                }
              />
            ))}
          </ul>
        )}
      </section>
    </>
  );
}
