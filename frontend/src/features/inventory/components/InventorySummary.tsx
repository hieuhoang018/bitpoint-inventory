import "./InventorySummary.css";

export interface InventorySummaryProps {
  /** Null when the count is unavailable; never shown as zero. */
  readonly itemCount: number | null;
  readonly warehouseCount: number | null;
}

export function InventorySummary({
  itemCount,
  warehouseCount,
}: InventorySummaryProps) {
  return (
    <dl className="inventory-summary panel">
      <div>
        <dt>Item records</dt>
        <dd>{itemCount ?? "Unavailable"}</dd>
      </div>
      <div>
        <dt>Warehouses</dt>
        <dd>{warehouseCount ?? "Unavailable"}</dd>
      </div>
      <div>
        <dt>Location tracking</dt>
        <dd className="inventory-summary__description">
          Multiple locations supported
        </dd>
      </div>
    </dl>
  );
}
