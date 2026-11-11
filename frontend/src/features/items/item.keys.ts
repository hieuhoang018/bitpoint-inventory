export const itemKeys = {
    all: ["items"] as const,
    detail: (id: string) => ["items", "detail", id] as const
};