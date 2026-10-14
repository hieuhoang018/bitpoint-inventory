import type { ReactNode } from 'react';
import type { ItemView, WarehouseView } from '../../shared/model';
import { PageHeader } from '../../shared/ui';
import { formatQuantity, getWarehouseName } from '../../shared/utils/inventory';
import './inventory.css';

export interface InventoryPageProps {
  readonly items: readonly ItemView[];
  readonly warehouses: readonly WarehouseView[];
  readonly actions?: ReactNode;
  /** Supply only when the parent can render item details at the returned URL. */
  readonly getItemHref?: (id: string) => string | undefined;
}

export function InventoryPage({ items, warehouses, actions, getItemHref }: InventoryPageProps) {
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
          <dd>{items.length}</dd>
        </div>
        <div>
          <dt>Warehouses</dt>
          <dd>{warehouses.length}</dd>
        </div>
        <div>
          <dt>Location tracking</dt>
          <dd className="inventory-summary__description">Multiple locations supported</dd>
        </div>
      </dl>
      <section aria-labelledby="inventory-results-heading">
        <div className="inventory-page__result-header">
          <h2 id="inventory-results-heading">Inventory</h2>
          <span className="inventory-page__count">{items.length} item records</span>
        </div>
        <div className="inventory-page__table-scroll" role="region" aria-label="Inventory table" tabIndex={0}>
          <table className="inventory-table" aria-labelledby="inventory-results-heading">
            <thead>
              <tr>
                <th scope="col">Item</th>
                <th scope="col">Storage locations</th>
                <th scope="col">Barcode</th>
                {getItemHref && <th scope="col">Details</th>}
              </tr>
            </thead>
            <tbody>
              {items.map((item) => {
                const href = getItemHref?.(item.id);
                return (
                  <tr key={item.id}>
                    <th scope="row">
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
                    <td>
                      {item.locations.length === 0 ? (
                        <p className="text-muted">No storage locations recorded</p>
                      ) : (
                        <ul className="inventory-locations">
                          {item.locations.map((location) => {
                            const warehouseName = getWarehouseName(location.warehouseId, warehouses);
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
                    <td className="inventory-table__barcode">{item.barcode ?? 'Not set'}</td>
                    {getItemHref && (
                      <td>{href && <a href={href} aria-label={`View details for ${item.name}`}>View details</a>}</td>
                    )}
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      </section>
    </>
  );
}
