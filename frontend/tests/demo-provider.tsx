// Browser-only React lifecycle checks, served by Vite; not a production entry.
import { act, StrictMode, useLayoutEffect } from "react";
import { createRoot } from "react-dom/client";
import { MemoryRouter, useLocation, useNavigate, type NavigateFunction } from "react-router";
import App from "../src/app/App";
import { DemoInventoryProvider } from "../src/demo/DemoInventoryProvider";
import { useDemoInventory } from "../src/demo/useDemoInventory";
import { DemoActionError } from "../src/demo/DemoActionError";
import type { NewDemoItem } from "../src/demo/model";
import "../src/index.css";

Object.assign(globalThis, { IS_REACT_ACT_ENVIRONMENT: true });
let inventory: ReturnType<typeof useDemoInventory>;
let navigate: NavigateFunction;
let pathname: string;
const completed: string[] = [];

function check(condition: boolean, message: string) {
  if (!condition) throw new Error(message);
  completed.push(message);
}

function Probe() {
  const value = useDemoInventory();
  const navigation = useNavigate();
  const location = useLocation();
  useLayoutEffect(() => {
    inventory = value;
    navigate = navigation;
    pathname = location.pathname;
  }, [value, navigation, location]);
  return null;
}

function Harness() {
  return (
    <StrictMode>
      <DemoInventoryProvider>
        <MemoryRouter initialEntries={["/items"]}>
          <Probe />
          <App />
        </MemoryRouter>
      </DemoInventoryProvider>
    </StrictMode>
  );
}

async function run() {
  const host = document.getElementById("root")!;
  let root = createRoot(host);
  try {
    await act(async () => root.render(<Harness />));
    const originalCount = inventory.items.length;
    const actions = inventory.actions;
    let firstId = "";
    let secondId = "";
    let warehouseId = "";
    await act(async () => {
      warehouseId = actions.createWarehouse({ name: "Browser warehouse", location: "Here" });
      const values: NewDemoItem = {
        name: "Browser item", barcode: "00123", price: "0", serialNumber: null,
        unit: null, nicknames: [],
        locations: [{ warehouseId, shelfRow: "A", shelfBay: "03", shelfLocation: "BIN", quantity: null }],
      };
      firstId = actions.createItem(values);
      secondId = actions.createItem(values);
      actions.updateItem(firstId, { name: "Edited in same event" });
      actions.updateWarehouse(warehouseId, { name: "Renamed in same event" });
      let guarded = false;
      try { actions.deleteWarehouse(warehouseId); }
      catch (error) { guarded = error instanceof DemoActionError && error.code === "warehouse-in-use"; }
      check(guarded, "Same-event deletion sees the newly added references");
    });
    check(firstId !== secondId && inventory.items.length === originalCount + 2, "Same-event creates allocate unique IDs without lost updates in StrictMode");
    check(host.textContent!.includes("Edited in same event"), "Inventory renders current edits");
    check(inventory.items.at(-1)!.locations[0].warehouseName === "Renamed in same event", "Warehouse rename updates item location metadata");
    check(inventory.actions === actions, "Callbacks retain stable identity across renders");

    const detailLink = host.querySelector<HTMLAnchorElement>(`a[href="/items/${firstId}"]`)!;
    await act(async () => {
      detailLink.dispatchEvent(new MouseEvent("click", { bubbles: true, cancelable: true, button: 0 }));
    });
    check(pathname === `/items/${firstId}`, "Item link uses client navigation");
    check(inventory.items.some((item) => item.id === firstId), "Records survive navigation to details");
    await act(async () => { await navigate(-1); });
    check(pathname === "/items" && host.textContent!.includes("Edited in same event"), "Back restores inventory with edits intact");
    await act(async () => { await navigate("/warehouses"); });
    check(host.textContent!.includes("Renamed in same event"), "Warehouse route sees the same current state");
    await act(async () => {
      check(actions.deleteItem(firstId), "Item delete reports removal");
      check(!actions.deleteItem(firstId), "Repeated delete reports already absent");
      actions.deleteItem(secondId);
      check(actions.deleteWarehouse(warehouseId), "Same-event warehouse delete sees removed references");
    });
    check(inventory.items.length === originalCount, "Global deletes update shared records");
    check(!host.textContent!.includes("Renamed in same event"), "Warehouse removal rerenders the collection");
    await act(async () => { actions.updateItem("123", { name: "Changed before remount" }); });
    await act(async () => root.unmount());
    root = createRoot(host);
    await act(async () => root.render(<Harness />));
    check(inventory.items[0].name === "Cordless Drill", "Fresh mount restores fixtures");
    document.getElementById("result")!.textContent = `PASS: ${completed.length} checks\n${completed.join("\n")}`;
  } finally {
    await act(async () => root.unmount());
  }
}

run().catch((error: unknown) => {
  document.getElementById("result")!.textContent = `FAIL: ${String(error)}\n${completed.join("\n")}`;
  console.error(error);
});
