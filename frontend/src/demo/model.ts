import type {
  IdText,
  ItemView,
  LocationView,
  WarehouseView,
} from "@/shared/model";

export interface DemoInventoryData {
  readonly items: readonly ItemView[];
  readonly warehouses: readonly WarehouseView[];
}

/** Session high-water marks prevent reuse of IDs after deletion. */
export interface DemoInventoryState extends DemoInventoryData {
  readonly nextItemId: IdText;
  readonly nextWarehouseId: IdText;
}

/** Validated, normalized domain values, not raw form drafts or HTTP payloads. */
export type ItemScalarValues = Pick<
  ItemView,
  | "name"
  | "barcode"
  | "price"
  | "serialNumber"
  | "unit"
  | "manufacturerId"
  | "deviceTypeId"
>;
export type ItemScalarChanges = Partial<ItemScalarValues>;
export type NewDemoLocation = Omit<LocationView, "key" | "warehouseName">;
export type NewDemoItem = ItemScalarValues & {
  readonly description?: string;
  readonly nicknames: readonly string[];
  readonly locations: readonly NewDemoLocation[];
};
export type WarehouseValues = Pick<WarehouseView, "name" | "location">;
export type WarehouseChanges = Partial<WarehouseValues>;

export interface DemoInventoryActions {
  readonly createItem: (values: NewDemoItem) => IdText;
  readonly updateItem: (id: IdText, changes: ItemScalarChanges) => void;
  /** False means the item was already absent. */
  readonly deleteItem: (id: IdText) => boolean;
  readonly createWarehouse: (values: WarehouseValues) => IdText;
  readonly updateWarehouse: (id: IdText, changes: WarehouseChanges) => void;
  /** Throws for referenced warehouses or contradictory reported counts. */
  readonly deleteWarehouse: (id: IdText) => boolean;
}
