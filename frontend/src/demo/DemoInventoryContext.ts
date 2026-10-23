import { createContext } from "react";
import type { DemoInventoryActions, DemoInventoryData } from "./model";

export interface DemoInventoryContextValue extends DemoInventoryData {
  readonly actions: DemoInventoryActions;
}

export const DemoInventoryContext =
  createContext<DemoInventoryContextValue | null>(null);
