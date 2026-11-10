export const warehouseKeys = {
    all: ["warehouses"] as const,
    list: ["warehouses", "list"] as const,
    detail: (id: string) => ["warehouses", "detail", id] as const
};