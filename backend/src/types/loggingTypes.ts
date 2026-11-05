enum LogEntityType {
  ITEM = "Item",
  WAREHOUSE = "Warehouse",
}

type FieldChange = {
  field: string;
  oldValue: unknown;
  newValue: unknown;
};

export { LogEntityType, FieldChange };
