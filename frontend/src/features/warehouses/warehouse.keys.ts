export const warehouseKeys = {
<<<<<<< HEAD
    all: ["warehouses"] as const,
    list: ["warehouses", "list"] as const,
    detail: (id: string) => ["warehouses", "detail", id] as const
=======
    list: ["warehouses"],
    detail: (id: string) => ["warehouse", id]
>>>>>>> feat/s4-fe-api-item-details
};