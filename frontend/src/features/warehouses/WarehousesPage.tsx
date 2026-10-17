import type { ReactNode } from 'react';
import type { ItemView, WarehouseView } from '../../shared/model';
import { PageHeader, StatusPanel, type StatusPanelProps } from '../../shared/ui';
import { getWarehouseCounts } from '../../shared/utils/inventory';
import './warehouses.css';

export interface WarehousesPageProps {
  readonly warehouses: readonly WarehouseView[];
  /** Omit when the complete inventory is unavailable; derived figures stay hidden. */
  readonly items?: readonly ItemView[];
  readonly status?: StatusPanelProps;
  readonly actions?: ReactNode;
  /** Supply only when the parent can render the warehouse destination. */
  readonly getWarehouseHref?: (id: string) => string | undefined;
}

export function WarehousesPage({ warehouses, items, status, actions, getWarehouseHref }: WarehousesPageProps) {
  const showWarehouses = !status || status.kind === 'banner' || (status.kind === 'error' && status.stale);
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
          {(showWarehouses || status?.kind === 'empty') && <span className="warehouses-page__count">{warehouses.length} warehouses</span>}
        </div>
        {status && <StatusPanel {...status} />}
        {showWarehouses && status?.kind !== 'error' && warehouses.length === 0 && (
          <StatusPanel kind="empty" scope="collection" title="No warehouses yet" message="No warehouse records have been added." />
        )}
        {showWarehouses && warehouses.length > 0 && items === undefined && (
          <StatusPanel kind="banner" tone="warning" title="Inventory counts unavailable" message="Warehouse details and reported item counts are available. Distinct-item and shelf-row counts require the complete inventory." />
        )}
        {showWarehouses && warehouses.length > 0 && <ul className="warehouse-grid">
          {warehouses.map((warehouse) => {
            const counts = items === undefined ? null : getWarehouseCounts(items, warehouse.id);
            const href = getWarehouseHref?.(warehouse.id);
            return (
              <li key={warehouse.id} className="warehouse-card panel">
                <svg className="warehouse-card__icon" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.5" aria-hidden="true">
                  <path d="M3 10 12 3l9 7v11H3Z" />
                </svg>
                <p className="warehouse-card__id">Warehouse ID {warehouse.id}</p>
                <h3 className="warehouse-card__name">{warehouse.name}</h3>
                <p className="text-muted">{warehouse.location}</p>
                <dl className="warehouse-card__counts">
                  <div>
                    <dt>Reported item count</dt>
                    <dd>{warehouse.reportedItemCount}</dd>
                  </div>
                  {counts !== null && (
                    <>
                      <div>
                        <dt>Distinct items in inventory</dt>
                        <dd>{counts.itemCount}</dd>
                      </div>
                      <div>
                        <dt>Rows with stored items</dt>
                        <dd>{counts.rowCount}</dd>
                      </div>
                    </>
                  )}
                </dl>
                {href && (
                  <a className="warehouse-card__browse" href={href} aria-label={`Browse inventory in ${warehouse.name}`}>
                    Browse inventory <span aria-hidden="true">→</span>
                  </a>
                )}
              </li>
            );
          })}
        </ul>}
      </section>
    </>
  );
}
