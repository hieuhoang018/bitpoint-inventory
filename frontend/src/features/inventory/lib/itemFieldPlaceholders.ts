/** Example values shown in empty item form fields; shared by create and edit. */
export const itemFieldPlaceholders = {
  name: "e.g. Dell Latitude 5440",
  barcode: "e.g. 6417182001234",
  unit: "e.g. pcs, m, box",
  price: "e.g. 49.90",
  serialNumber: "e.g. SN-12345",
  description: "Notes about condition, accessories or usage",
  nickname: "e.g. Office laptop",
  shelfRow: "e.g. A",
  shelfBay: "e.g. 03",
  shelfLocation: "e.g. rack-west",
  quantity: "e.g. 1",
} as const;

export const referencePlaceholders = {
  manufacturer: "e.g. Dell",
  deviceType: "e.g. Laptop",
} as const;
