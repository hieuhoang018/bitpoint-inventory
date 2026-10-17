import type { ItemView, WarehouseView } from "@/shared/model";
import { InventoryTableRow } from "./InventoryTableRow";
import "./InventoryTable.css";

export interface InventoryTableProps {
  readonly items: readonly ItemView[];
  /** Used only to resolve warehouse names; empty when metadata is unavailable. */
  readonly warehouses: readonly WarehouseView[];
  /** ID of the heading that names the table. */
  readonly labelledBy: string;
  readonly getItemHref?: (id: string) => string | undefined;
}

export function InventoryTable({
  items,
  warehouses,
  labelledBy,
  getItemHref,
}: InventoryTableProps) {
  return (
    <div className="inventory-page__table-scroll">
      <table
        className="inventory-table"
        role="table"
        aria-labelledby={labelledBy}
      >
        <thead role="rowgroup">
          <tr role="row">
            <th scope="col">Item</th>
            <th scope="col">Storage locations</th>
            <th scope="col">Barcode</th>
            {getItemHref && <th scope="col">Details</th>}
          </tr>
        </thead>
        <tbody role="rowgroup">
          {items.map((item) => (
            <InventoryTableRow
              key={item.id}
              item={item}
              warehouses={warehouses}
              showDetailsColumn={getItemHref !== undefined}
              href={getItemHref?.(item.id)}
            />
          ))}
        </tbody>
      </table>
    </div>
  );
}
