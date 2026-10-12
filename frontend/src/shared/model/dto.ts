/**
 * Read contracts from frontend-design.md §4.2 and APIDocs.md.
 * These describe decoded data, not validation of a fetch/JSON result.
 * String alternatives are defensive read compatibility, not write formats.
 */
export type ReadId = number | string;
export type ReadDecimal = number | string;
export type ReadCoordinate = number | string;

export interface LocationReadDto {
  readonly warehouseId: ReadId;
  readonly shelfRow: string;
  readonly shelfBay: ReadCoordinate;
  readonly shelfLocation: ReadCoordinate;
  readonly quantity?: ReadDecimal | null;
}

export interface ItemReadDto {
  readonly id: ReadId;
  readonly name: string;
  readonly barcode?: string | null;
  readonly price?: ReadDecimal | null;
  readonly serialNumber?: string | null;
  readonly photographPath?: string | null;
  readonly unit?: string | null;
  readonly nicknames: readonly string[];
  readonly locations: readonly LocationReadDto[];
}

export interface WarehouseReadDto {
  readonly id: ReadId;
  readonly name: string;
  readonly location: string;
  /** Safe, nonnegative integer; counting semantics still need backend agreement. */
  readonly itemCount: number;
}

export type ItemCollectionReadDto = readonly ItemReadDto[];
export type WarehouseCollectionReadDto = readonly WarehouseReadDto[];
