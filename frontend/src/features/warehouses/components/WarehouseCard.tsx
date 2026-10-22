import type { WarehouseView } from "@/shared/model";
import type { MouseEvent } from "react";
import { Link } from "react-router";
import { WarehouseIcon } from "./WarehouseIcon";
import "./WarehouseCard.css";

export interface WarehouseCardProps {
  readonly warehouse: WarehouseView;
  /** Null when the complete inventory is unavailable; derived figures stay hidden. */
  readonly counts: {
    readonly itemCount: number;
    readonly rowCount: number;
  } | null;
  readonly href?: string;
  readonly editHref?: string;
  readonly onEdit?: (event: MouseEvent<HTMLAnchorElement>) => void;
}

export function WarehouseCard({
  warehouse,
  counts,
  href,
  editHref,
  onEdit,
}: WarehouseCardProps) {
  return (
    <li className="warehouse-card panel">
      <WarehouseIcon className="warehouse-card__icon" />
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
      {editHref && (
        <Link
          id={`edit-warehouse-${warehouse.id}`}
          className="warehouse-card__browse"
          to={editHref}
          onClick={onEdit}
          aria-label={`Edit ${warehouse.name}`}
        >
          Edit warehouse
        </Link>
      )}
      {href && (
        <Link
          className="warehouse-card__browse"
          to={href}
          aria-label={`Browse inventory in ${warehouse.name}`}
        >
          Browse inventory <span aria-hidden="true">→</span>
        </Link>
      )}
    </li>
  );
}
