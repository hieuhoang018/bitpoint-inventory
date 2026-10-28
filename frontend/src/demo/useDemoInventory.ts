import { useContext } from "react";
import { DemoInventoryContext } from "./DemoInventoryContext";

/** Route containers select records/callbacks and pass props to feature components. */
export function useDemoInventory() {
  const inventory = useContext(DemoInventoryContext);
  if (!inventory)
    throw new Error("useDemoInventory requires DemoInventoryProvider.");
  return inventory;
}
