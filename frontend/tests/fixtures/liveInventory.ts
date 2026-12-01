export const liveWarehouse = {
  id: "9007199254740993",
  name: "Live parts store",
  location: "Tampere",
  itemCount: "1",
};

export const liveItem = {
  id: "9223372036854775807",
  name: "Live cable reel",
  barcode: "00123456789",
  price: "12345678901234567890.00100",
  serialNumber: "LIVE-001",
  unit: "kg",
  manufacturer: "Factory",
  deviceType: "Cable",
  description: null,
  nicknames: ["Copper wire"],
  images: ["reel photo.webp"],
  locations: [
    {
      id: "101",
      warehouseId: liveWarehouse.id,
      shelfRow: " A ",
      shelfBay: "03",
      shelfLocation: "02",
      quantity: "2.500",
    },
    {
      id: "102",
      warehouseId: "17",
      shelfRow: "B",
      shelfBay: "1",
      shelfLocation: "4",
      quantity: "0",
    },
  ],
};

export const locationlessItem = {
  id: "2",
  name: "Adapter without location",
  nicknames: null,
  images: null,
  locations: null,
};
