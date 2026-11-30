/** Text normalized by a validated adapter; aliases do not perform validation. */
export type IdText = string;
export type DecimalText = string;

export interface LocationView {
  /** Database location ID used when updating this stored position. */
  readonly id?: IdText;
  /** JSON.stringify([itemId, warehouseId, shelfRow, shelfBay, shelfLocation]). */
  readonly key: string;
  readonly warehouseId: IdText;
  /** Null means the name is unavailable; retain the ID and location. */
  readonly warehouseName: string | null;
  readonly shelfRow: string;
  readonly shelfBay: string;
  readonly shelfLocation: string;
  /** Null is untracked; "0", fractional and negative amounts remain distinct. */
  readonly quantity: DecimalText | null;
}

export interface ItemView {
  readonly id: IdText;
  readonly name: string;
  readonly description?: string | null;
  readonly nicknames: readonly string[];
  readonly barcode: string | null;
  readonly serialNumber: string | null;
  readonly manufacturer?: string | null;
  readonly deviceType?: string | null;
  readonly manufacturerId?: string | null;
  readonly deviceTypeId?: string | null;
  /** No assumed currency, price-per-unit meaning, or fixed decimal scale. */
  readonly price: DecimalText | null;
  readonly unit: string | null;
  /** Returned image reference; URL safety and image loading are separate concerns. */
  readonly photographPath: string | null;
  readonly images?: readonly string[];
  readonly imageRevision?: string;
  /** Every location is retained, including unresolved warehouse references. */
  readonly locations: readonly LocationView[];
}

export interface WarehouseView {
  readonly id: IdText;
  readonly name: string;
  readonly location: string;
  /** API itemCount, labeled "Reported item count"; never a derived item total. */
  readonly reportedItemCount: number;
}
