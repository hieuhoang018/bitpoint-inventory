import type { DemoInventoryState } from "../model";

/** Remove the entire item, including every warehouse location and nickname. */
export function deleteItem(
  state: DemoInventoryState,
  id: string,
): DemoInventoryState {
  if (!state.items.some((item) => item.id === id)) return state;
  return { ...state, items: state.items.filter((item) => item.id !== id) };
}
