import type { ItemView, WarehouseView } from "@/shared/model";
import type { MouseEvent } from "react";
import { Link } from "react-router";
import { LocationList } from "./LocationList";

export interface InventoryTableRowProps {
  readonly item: ItemView;
  readonly warehouses: readonly WarehouseView[];
  readonly showDetailsColumn: boolean;
  /** Undefined leaves the details cell empty. */
  readonly href?: string;
  readonly otherLocationCount?: number;
  readonly onOpenItem?: (
    event: MouseEvent<HTMLAnchorElement>,
    itemId: string,
  ) => void;
}

export function InventoryTableRow({
  item,
  warehouses,
  showDetailsColumn,
  href,
  otherLocationCount = 0,
  onOpenItem,
}: InventoryTableRowProps) {
  const photographPath = item.photographPath;
  const itemHasImage = photographPath !== null && photographPath !== undefined;

  return (
    <tr role="row">
      <th scope="row" role="rowheader">
        <div className="inventory-table__item">
          {itemHasImage ? (
            <img
              className="inventory-table__image"
              src={photographPath}
              alt=""
              loading="lazy"
            />
          ) : (
            <span className="inventory-table__placeholder" aria-hidden="true">
              ▦
            </span>
          )}
          <div>
            <span className="inventory-table__name">{item.name}</span>
            <span className="inventory-table__metadata">Item ID {item.id}</span>
            {item.nicknames.length > 0 && (
              <span className="inventory-table__metadata">
                {item.nicknames.join(" · ")}
              </span>
            )}
            {item.serialNumber !== null && (
              <span className="inventory-table__metadata">
                Serial number: {item.serialNumber}
              </span>
            )}
          </div>
        </div>
      </th>
      <td role="cell">
        <span className="inventory-table__mobile-label" aria-hidden="true">
          Storage locations
        </span>
        <LocationList
          locations={item.locations}
          unit={item.unit}
          warehouses={warehouses}
        />
        {otherLocationCount > 0 && (
          <p className="inventory-table__metadata">
            {href ? (
              <Link
                id={`item-other-locations-link-${item.id}`}
                to={href}
                onClick={(event) => onOpenItem?.(event, item.id)}
                aria-label={`View all locations for ${item.name}`}
              >
                Other locations available ({otherLocationCount})
              </Link>
            ) : (
              `Other locations available (${otherLocationCount})`
            )}
          </p>
        )}
      </td>
      <td className="inventory-table__barcode inventory-table__narrow" role="cell">
        <span className="inventory-table__mobile-label" aria-hidden="true">
          Barcode
        </span>
        {item.barcode ?? "Not set"}
      </td>
      {showDetailsColumn && (
        <td className="inventory-table__narrow" role="cell">
          {href && (
            <Link
              id={`item-details-link-${item.id}`}
              to={href}
              aria-label={`View details for ${item.name}`}
              onClick={(event) => onOpenItem?.(event, item.id)}
            >
              View details
            </Link>
          )}
        </td>
      )}
    </tr>
  );
}
