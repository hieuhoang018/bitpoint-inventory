import type { ReactNode } from 'react';
import type { ItemView, WarehouseView } from '../../shared/model';
import { PageHeader, StatusPanel, type StatusPanelProps } from '../../shared/ui';
import { formatQuantity, getWarehouseName } from '../../shared/utils/inventory';
import './inventory.css';

export interface InventoryPageProps {
  readonly items: readonly ItemView[];
  /** Omit when warehouse metadata is unavailable; location IDs remain visible. */
  readonly warehouses?: readonly WarehouseView[];
  readonly status?: StatusPanelProps;
  readonly actions?: ReactNode;
  /** Supply only when the parent can render item details at the returned URL. */
  readonly getItemHref?: (id: string) => string | undefined;
}

export function InventoryPage({ items, warehouses, status, actions, getItemHref }: InventoryPageProps) {
  const showItems = !status || status.kind === 'banner' || (status.kind === 'error' && status.stale);
  const countAvailable = showItems || status?.kind === 'empty';
  return (
    <>
      <PageHeader
        titleId="inventory-page-heading"
        title="All items"
        description="Find what you need and every recorded storage location."
        actions={actions}
      />
      <dl className="inventory-summary panel">
        <div>
          <dt>Item records</dt>
          <dd>{countAvailable ? items.length : 'Unavailable'}</dd>
        </div>
        <div>
          <dt>Warehouses</dt>
          <dd>{warehouses === undefined ? 'Unavailable' : warehouses.length}</dd>
        </div>
        <div>
          <dt>Location tracking</dt>
          <dd className="inventory-summary__description">Multiple locations supported</dd>
        </div>
      </dl>
      <section aria-labelledby="inventory-results-heading">
        <div className="inventory-page__result-header">
          <h2 id="inventory-results-heading">Inventory</h2>
          {countAvailable && <span className="inventory-page__count">{items.length} item records</span>}
        </div>
        {status && <StatusPanel {...status} />}
        {showItems && warehouses === undefined && (
          <StatusPanel kind="banner" tone="warning" title="Warehouse names unavailable" message="Storage locations remain visible by warehouse ID. The warehouse total is unavailable." />
        )}
        {showItems && status?.kind !== 'error' && items.length === 0 && (
          <StatusPanel kind="empty" scope="collection" title="No items yet" message="No item records have been added to the inventory." />
        )}
        {showItems && items.length > 0 && <div className="inventory-page__table-scroll">
          <table className="inventory-table" role="table" aria-labelledby="inventory-results-heading">
            <thead role="rowgroup">
              <tr role="row">
                <th scope="col">Item</th>
                <th scope="col">Storage locations</th>
                <th scope="col">Barcode</th>
                {getItemHref && <th scope="col">Details</th>}
              </tr>
            </thead>
            <tbody role="rowgroup">
              {items.map((item) => {
                const href = getItemHref?.(item.id);
                return (
                  <tr key={item.id} role="row">
                    <th scope="row" role="rowheader">
                      <div className="inventory-table__item">
                        <span className="inventory-table__placeholder" aria-hidden="true">▦</span>
                        <div>
                          <span className="inventory-table__name">{item.name}</span>
                          <span className="inventory-table__metadata">Item ID {item.id}</span>
                          {item.nicknames.length > 0 && (
                            <span className="inventory-table__metadata">{item.nicknames.join(' · ')}</span>
                          )}
                          {item.serialNumber !== null && (
                            <span className="inventory-table__metadata">Serial number: {item.serialNumber}</span>
                          )}
                        </div>
                      </div>
                    </th>
                    <td role="cell">
                      <span className="inventory-table__mobile-label" aria-hidden="true">Storage locations</span>
                      {item.locations.length === 0 ? (
                        <p className="text-muted">No storage locations recorded</p>
                      ) : (
                        <ul className="inventory-locations">
                          {item.locations.map((location) => {
                            const warehouseName = getWarehouseName(location.warehouseId, warehouses ?? []);
                            return (
                              <li key={location.key}>
                                <span className="inventory-locations__warehouse">
                                  {warehouseName !== null && <strong>{warehouseName}</strong>}
                                  <span>Warehouse ID {location.warehouseId}</span>
                                </span>
                                {warehouseName === null && <span className="text-muted">Warehouse name unavailable</span>}
                                <span>Row {location.shelfRow} · Bay {location.shelfBay} · Position {location.shelfLocation}</span>
                                <span>Quantity: {formatQuantity(location.quantity, item.unit)}</span>
                              </li>
                            );
                          })}
                        </ul>
                      )}
                    </td>
                    <td className="inventory-table__barcode" role="cell">
                      <span className="inventory-table__mobile-label" aria-hidden="true">Barcode</span>
                      {item.barcode ?? 'Not set'}
                    </td>
                    {getItemHref && (
                      <td role="cell">{href && <a href={href} aria-label={`View details for ${item.name}`}>View details</a>}</td>
                    )}
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>}
      </section>
    </>
  );
}
