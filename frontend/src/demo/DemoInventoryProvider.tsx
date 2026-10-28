import { useMemo, useRef, useState, type ReactNode } from "react";
import { DemoInventoryContext } from "./DemoInventoryContext";
import type {
  DemoInventoryActions,
  DemoInventoryData,
  DemoInventoryState,
} from "./model";
import { createDemoInventory } from "./lib/createDemoInventory";
import { createItem } from "./lib/createItem";
import { updateItem } from "./lib/updateItem";
import { deleteItem } from "./lib/deleteItem";
import { createWarehouse } from "./lib/createWarehouse";
import { updateWarehouse } from "./lib/updateWarehouse";
import { deleteWarehouse } from "./lib/deleteWarehouse";

export function DemoInventoryProvider({
  children,
  initialData,
}: {
  readonly children: ReactNode;
  /** Initial seed only; route changes and parent rerenders must not reset edits. */
  readonly initialData?: DemoInventoryData;
}) {
  const [data, setData] = useState(() => createDemoInventory(initialData));
  // Callbacks can run back-to-back before React renders. Keep their committed
  // snapshot here so IDs, prerequisite checks, and synchronous results stay current.
  const current = useRef(data);
  const actions = useMemo<DemoInventoryActions>(() => {
    const commit = (
      update: (state: DemoInventoryState) => DemoInventoryState,
    ) => {
      const next = update(current.current);
      current.current = next;
      setData(next);
      return next;
    };
    return {
      createItem(values) {
        const next = commit((state) => createItem(state, values));
        return next.items[next.items.length - 1].id;
      },
      updateItem(id, changes) {
        commit((state) => updateItem(state, id, changes));
      },
      deleteItem(id) {
        const previous = current.current;
        return commit((state) => deleteItem(state, id)) !== previous;
      },
      createWarehouse(values) {
        const next = commit((state) => createWarehouse(state, values));
        return next.warehouses[next.warehouses.length - 1].id;
      },
      updateWarehouse(id, changes) {
        commit((state) => updateWarehouse(state, id, changes));
      },
      deleteWarehouse(id) {
        const previous = current.current;
        return commit((state) => deleteWarehouse(state, id)) !== previous;
      },
    };
  }, []);
  const value = useMemo(
    () => ({ items: data.items, warehouses: data.warehouses, actions }),
    [data, actions],
  );

  return (
    <DemoInventoryContext.Provider value={value}>
      {children}
    </DemoInventoryContext.Provider>
  );
}
