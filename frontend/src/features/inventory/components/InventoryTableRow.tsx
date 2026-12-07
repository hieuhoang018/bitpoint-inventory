import type { ItemView, WarehouseView } from "@/shared/model";
import type { MouseEvent } from "react";
import { Link } from "react-router";
import { isPlainLeftClick } from "@/shared/lib/isPlainLeftClick";
import { LocationList } from "./LocationList";

const interactiveSelector = "a, button, input, select, textarea, label";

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
  const detailsLinkId = `item-details-link-${item.id}`;
  const rowOpensDetails = Boolean(href) && showDetailsColumn;

  /**
   * Mouse shortcut for the "View details" link; keyboard and screen reader
   * users keep using the link itself, so the row needs no role or tab stop.
   */
  function handleRowClick(event: MouseEvent<HTMLTableRowElement>) {
    if (!isPlainLeftClick(event)) return;
    if ((event.target as Element).closest(interactiveSelector)) return;
    if (window.getSelection()?.toString()) return;
    document.getElementById(detailsLinkId)?.click();
  }

  return (
    <tr
      role="row"
      className={
        rowOpensDetails ? "inventory-table__row--clickable" : undefined
      }
      onClick={rowOpensDetails ? handleRowClick : undefined}
    >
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
      <td className="inventory-table__barcode" role="cell">
        <span className="inventory-table__mobile-label" aria-hidden="true">
          Barcode
        </span>
        {item.barcode ?? "Not set"}
      </td>
      {showDetailsColumn && (
        <td role="cell">
          {href && (
            <Link
              id={detailsLinkId}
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
