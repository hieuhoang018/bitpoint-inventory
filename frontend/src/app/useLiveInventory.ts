import { useWarehouses } from "@/features/warehouses/useWarehouses";
import { useInventoryItems } from "@/features/inventory/hooks/useInventoryItems";

/** Independent reads; failure or retry of one collection does not reset the other. */
export function useLiveInventory() {
  const items = useInventoryItems();
  const warehouses = useWarehouses();
  return { items, warehouses };
}
