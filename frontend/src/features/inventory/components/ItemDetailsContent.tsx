import { useId, type ReactNode } from "react";
import type { ItemView, WarehouseView } from "@/shared/model";
import { StatusPanel, type ErrorPanelProps } from "@/shared/ui";
import { isPlainLeftClick } from "@/shared/lib/isPlainLeftClick";
import { LocationList } from "./LocationList";
import { Photograph } from "./Photograph";
import { getItemImageUrl } from "../api/inventoryRead";
import "./ItemDetailsContent.css";

export type ItemDetailState =
  | { readonly kind: "ready"; readonly item: ItemView }
  | { readonly kind: "missing" }
  | { readonly kind: "loading" }
  | ({ readonly kind: "error" } & Pick<
      ErrorPanelProps,
      "failure" | "onRetry" | "retrying"
    >);

export interface ItemDetailsContentProps {
  readonly live?: boolean;
  readonly itemId: string;
  readonly state: ItemDetailState;
  readonly warehouses?: readonly WarehouseView[];
  readonly presentation: "page" | "dialog";
  readonly titleId: string;
  readonly onClose: () => void;
  readonly onEdit?: () => void;
  readonly editHref?: string;
  readonly feedback?: ReactNode;
  readonly onDelete?: () => void;
}

/**
 * Actual element responsbile for item details content.
 */
export function ItemDetailsContent({
  live = false,
  itemId,
  state,
  warehouses,
  presentation,
  titleId,
  onClose,
  onEdit,
  editHref,
  feedback,
  onDelete,
}: ItemDetailsContentProps) {
  const Heading = presentation === "page" ? "h1" : "h2";
  const SectionHeading = presentation === "page" ? "h2" : "h3";
  const locationsId = useId();
  const metadataId = useId();
  const unavailableId = useId();
  const item = state.kind === "ready" ? state.item : null;
  const title =
    item?.name ??
    (state.kind === "missing" ? "Item no longer exists" : "Item details");

  return (
    <article className={`item-details item-details--${presentation}`}>
      <header className="item-details__header">
        <div>
          <p className="item-details__id">Item ID {itemId}</p>
          <Heading id={titleId} tabIndex={-1}>
            {title}
          </Heading>
        </div>
        {presentation === "dialog" ? (
          <button
            className="item-details__button"
            type="button"
            onClick={onClose}
          >
            Close
          </button>
        ) : (
          <a
            className="item-details__button"
            href="/items"
            onClick={(event) => {
              if (isPlainLeftClick(event)) {
                event.preventDefault();
                onClose();
              }
            }}
          >
            Back to all items
          </a>
        )}
      </header>
      <div
        className="item-details__body"
        role="region"
        aria-label="Item details content"
        tabIndex={presentation === "dialog" ? 0 : undefined}
      >
        {feedback}
        {presentation === "dialog" && !live && (
          <p className="item-details__demo text-muted">
            Demo data — changes reset on reload
          </p>
        )}
        {state.kind === "loading" && (
          <StatusPanel
            kind="loading"
            label="Loading item details"
            variant="detail"
          />
        )}
        {state.kind === "error" && (
          <StatusPanel
            {...state}
            title="Unable to load item details"
            stale={false}
          />
        )}
        {state.kind === "missing" && (
          <p role="status">
            This item is not in the current inventory. Return to all items to
            continue browsing.
          </p>
        )}
        {item && (
          <>
            {item.images?.length ? (
              <section className="stack" aria-label="Photos">
                {item.images.map((filename) => (
                  <Photograph
                    key={filename}
                    path={getItemImageUrl(
                      item.id,
                      filename,
                      item.imageRevision,
                    )}
                    itemName={`${item.name} — ${filename}`}
                  />
                ))}
              </section>
            ) : (
              <Photograph path={item.photographPath} itemName={item.name} />
            )}
            {item.description?.trim() && (
              <section className="stack">
                <SectionHeading>Description</SectionHeading>
                <p className="item-details__description">{item.description}</p>
              </section>
            )}
            <section className="stack" aria-label="Nicknames">
              <SectionHeading>Nicknames</SectionHeading>
              {item.nicknames.length > 0 ? (
                <ul className="item-details__nicknames">
                  {item.nicknames.map((nickname) => (
                    <li key={nickname}>{nickname}</li>
                  ))}
                </ul>
              ) : (
                <p className="text-muted">Not set</p>
              )}
            </section>
            <section
              className="item-details__locations stack"
              aria-labelledby={locationsId}
            >
              <SectionHeading id={locationsId}>
                All storage locations
              </SectionHeading>
              {warehouses === undefined && (
                <p className="text-muted">
                  Warehouse names unavailable. Locations are shown by warehouse
                  ID.
                </p>
              )}
              <LocationList
                locations={item.locations}
                unit={item.unit}
                warehouses={warehouses ?? []}
              />
            </section>
            <section aria-labelledby={metadataId}>
              <SectionHeading id={metadataId}>Item information</SectionHeading>
              <dl className="item-details__metadata">
                <div>
                  <dt>Device type</dt>
                  <dd>{item.deviceType?.trim() || "Not set"}</dd>
                </div>
                <div>
                  <dt>Manufacturer</dt>
                  <dd>{item.manufacturer?.trim() || "Not set"}</dd>
                </div>
                <div>
                  <dt>Barcode</dt>
                  <dd>{item.barcode ?? "Not set"}</dd>
                </div>
                <div>
                  <dt>Serial number</dt>
                  <dd>{item.serialNumber ?? "Not set"}</dd>
                </div>
                <div>
                  <dt>Price</dt>
                  <dd>{item.price ?? "Not set"}</dd>
                </div>
                <div>
                  <dt>Quantity unit</dt>
                  <dd>{item.unit ?? "Not set"}</dd>
                </div>
              </dl>
            </section>
          </>
        )}
      </div>
      <footer className="item-details__footer">
        <div className="item-details__actions">
          <button
            type="button"
            className="item-details__button item-details__button--danger"
            disabled={!item || !onDelete}
            aria-describedby={!onDelete ? unavailableId : undefined}
            onClick={onDelete}
          >
            Delete item
          </button>
          {item && editHref && onEdit ? (
            <a
              className="item-details__button item-details__button--primary"
              href={editHref}
              onClick={(event) => {
                if (isPlainLeftClick(event)) {
                  event.preventDefault();
                  onEdit();
                }
              }}
            >
              Edit item
            </a>
          ) : (
            <button
              type="button"
              className="item-details__button item-details__button--primary"
              disabled={!item || !onEdit}
              aria-describedby={!onEdit ? unavailableId : undefined}
              onClick={onEdit}
            >
              Edit item
            </button>
          )}
        </div>
        {(!onEdit || !onDelete) && (
          <p id={unavailableId} className="text-muted">
            {!onEdit && !onDelete
              ? "Editing and deletion are not available yet."
              : !onEdit
                ? "Editing is not available yet."
                : "Deletion is not available yet."}
          </p>
        )}
      </footer>
    </article>
  );
}
