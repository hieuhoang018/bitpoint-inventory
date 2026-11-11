import { useWarehouses } from "@/features/warehouses/useWarehouses";
import { useCollection } from "@/shared/api/useCollection";
import { useItem } from "@/features/items/hooks/useItem";

/** Independent reads; failure or retry of one collection does not reset the other. */
export function useLiveInventory() {
  const items = useCollection("/api/items");
  const warehouses = useWarehouses();
  return { items, warehouses };
}
