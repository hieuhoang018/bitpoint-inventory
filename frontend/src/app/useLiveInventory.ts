import { useCollection } from "@/shared/api/useCollection";

/** Independent reads; failure or retry of one collection does not reset the other. */
export function useLiveInventory() {
  const items = useCollection("/api/items");
  const warehouses = useCollection("/api/warehouses");
  return { items, warehouses };
}
