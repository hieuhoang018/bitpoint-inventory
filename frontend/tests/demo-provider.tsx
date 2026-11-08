// Browser-only React lifecycle checks, served by Vite; not a production entry.
import { act, StrictMode, useLayoutEffect } from "react";
import { createRoot } from "react-dom/client";
import {
  createMemoryRouter,
  RouterProvider,
  useLocation,
  useNavigate,
  type NavigateFunction,
} from "react-router";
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

function Harness({
  router,
}: {
  router: ReturnType<typeof createMemoryRouter>;
}) {
  return (
    <StrictMode>
      <DemoInventoryProvider>
        <RouterProvider router={router} />
      </DemoInventoryProvider>
    </StrictMode>
  );
}

const routes = [
  {
    path: "*",
    element: (
      <>
        <Probe />
        <App />
      </>
    ),
  },
];

async function run() {
  const host = document.getElementById("root")!;
  let root = createRoot(host);
  let router = createMemoryRouter(routes, { initialEntries: ["/items"] });
  try {
    await act(async () => root.render(<Harness router={router} />));
    const originalCount = inventory.items.length;
    const actions = inventory.actions;
    let firstId = "";
    let secondId = "";
    let warehouseId = "";
    await act(async () => {
      warehouseId = actions.createWarehouse({
        name: "Browser warehouse",
        location: "Here",
      });
      const values: NewDemoItem = {
        name: "Browser item",
        barcode: "00123",
        price: "0",
        serialNumber: null,
        unit: null,
        nicknames: [],
        locations: [
          {
            warehouseId,
            shelfRow: "A",
            shelfBay: "03",
            shelfLocation: "BIN",
            quantity: null,
          },
        ],
      };
      firstId = actions.createItem(values);
      secondId = actions.createItem(values);
      actions.updateItem(firstId, { name: "Edited in same event" });
      actions.updateWarehouse(warehouseId, { name: "Renamed in same event" });
      let guarded = false;
      try {
        actions.deleteWarehouse(warehouseId);
      } catch (error) {
        guarded =
          error instanceof DemoActionError && error.code === "warehouse-in-use";
      }
      check(guarded, "Same-event deletion sees the newly added references");
    });
    check(
      firstId !== secondId && inventory.items.length === originalCount + 2,
      "Same-event creates allocate unique IDs without lost updates in StrictMode",
    );
    check(
      host.textContent!.includes("Edited in same event"),
      "Inventory renders current edits",
    );
    check(
      inventory.items.at(-1)!.locations[0].warehouseName ===
        "Renamed in same event",
      "Warehouse rename updates item location metadata",
    );
    check(
      inventory.actions === actions,
      "Callbacks retain stable identity across renders",
    );

    await act(async () => {
      await navigate("/items?q=drill&shelfBay=03#results");
    });
    const detailLink = host.querySelector<HTMLAnchorElement>(
      `a[href="/items/${firstId}"]`,
    )!;
    const backgroundTable = host.querySelector("table");
    detailLink.focus({ preventScroll: true });
    window.scrollTo(0, 200);
    const savedScroll = window.scrollY;
    await act(async () => {
      detailLink.dispatchEvent(
        new MouseEvent("click", { bubbles: true, cancelable: true, button: 0 }),
      );
    });
    check(pathname === `/items/${firstId}`, "Item link uses client navigation");
    check(
      inventory.items.some((item) => item.id === firstId),
      "Records survive navigation to details",
    );
    let dialog = host.querySelector<HTMLDialogElement>("dialog")!;
    check(
      dialog.open && host.querySelectorAll("dialog").length === 1,
      "Details open as exactly one native modal",
    );
    check(
      document.activeElement?.id === dialog.getAttribute("aria-labelledby"),
      "Dialog title receives initial focus",
    );
    check(
      host.querySelector("table") === backgroundTable,
      "The origin collection remains mounted behind details",
    );
    check(
      dialog.textContent!.includes("All storage locations") &&
        dialog.textContent!.includes("Renamed in same event"),
      "Dialog selects complete current records and warehouse names",
    );
    const sections = Array.from(
      dialog.querySelector(".item-details__body")!.children,
    );
    check(
      sections
        .slice(1)
        .every(
          (section, index) =>
            section.getBoundingClientRect().top >=
            sections[index].getBoundingClientRect().bottom,
        ),
      "Scrolling detail sections never overlap the photograph",
    );
    await act(async () => {
      actions.updateItem(firstId, { name: "Updated while details are open" });
    });
    check(
      dialog.textContent!.includes("Updated while details are open"),
      "Open details react to shared-state edits",
    );
    await act(async () => {
      await navigate(-1);
    });
    check(
      pathname === "/items" &&
        host.textContent!.includes("Updated while details are open"),
      "Back restores inventory with edits intact",
    );
    check(
      router.state.location.search === "?q=drill&shelfBay=03" &&
        router.state.location.hash === "#results",
      "Origin query and hash survive closing",
    );
    check(
      document.activeElement === detailLink && window.scrollY === savedScroll,
      "Back restores the initiating link and original scroll",
    );
    check(
      !host.querySelector("dialog") &&
        document.body.style.overflow !== "hidden",
      "Closing cleans up the modal and body scroll lock",
    );
    await act(async () => {
      await navigate(1);
    });
    dialog = host.querySelector<HTMLDialogElement>("dialog")!;
    check(
      dialog.open,
      "Forward restores the known dialog without another history entry",
    );
    await act(async () => {
      dialog.dispatchEvent(new Event("cancel", { cancelable: true }));
    });
    check(
      pathname === "/items" && !host.querySelector("dialog"),
      "Native Escape cancellation closes through the router",
    );
    await act(async () => {
      detailLink.click();
    });
    dialog = host.querySelector<HTMLDialogElement>("dialog")!;
    await act(async () => {
      dialog.querySelector<HTMLButtonElement>("button")!.click();
    });
    check(
      pathname === "/items" && document.activeElement === detailLink,
      "Close returns to the origin and restores focus",
    );

    // Removing the initiating record while open must produce missing feedback and
    // restore focus to the collection heading, rather than a detached DOM node.
    await act(async () => {
      detailLink.click();
    });
    await act(async () => {
      actions.deleteItem(firstId);
    });
    dialog = host.querySelector<HTMLDialogElement>("dialog")!;
    check(
      dialog.textContent!.includes("Item no longer exists"),
      "An open detail reflects a record removed from current demo state",
    );
    await act(async () => {
      dialog.querySelector<HTMLButtonElement>("button")!.click();
    });
    check(
      document.activeElement?.id === "inventory-page-heading",
      "Missing initiating links fall back to the collection heading",
    );
    await act(async () => {
      await navigate("/warehouses");
    });
    check(
      host.textContent!.includes("Renamed in same event"),
      "Warehouse route sees the same current state",
    );
    await act(async () => {
      check(
        !actions.deleteItem(firstId),
        "Repeated delete reports already absent",
      );
      check(actions.deleteItem(secondId), "Item delete reports removal");
      check(
        actions.deleteWarehouse(warehouseId),
        "Same-event warehouse delete sees removed references",
      );
    });
    check(
      inventory.items.length === originalCount,
      "Global deletes update shared records",
    );
    check(
      !host.textContent!.includes("Renamed in same event"),
      "Warehouse removal rerenders the collection",
    );
    await act(async () => {
      actions.updateItem("123", { name: "Changed before remount" });
    });
    await act(async () => {
      await navigate("/items");
    });
    await act(async () => {
      host.querySelector<HTMLAnchorElement>('a[href="/items/123"]')!.click();
    });
    const reloadedEntry = router.state.location;
    await act(async () => root.unmount());
    router.dispose();
    root = createRoot(host);
    router = createMemoryRouter(routes, { initialEntries: [reloadedEntry] });
    await act(async () => root.render(<Harness router={router} />));
    check(
      inventory.items[0].name === "Cordless Drill",
      "Fresh mount restores fixtures",
    );
    check(
      host.querySelectorAll("dialog[open]").length === 1 &&
        !!host.querySelector("table"),
      "Reloaded history state opens details over the inventory collection",
    );
    dialog = host.querySelector<HTMLDialogElement>("dialog[open]")!;
    check(
      dialog.querySelector("h2")?.textContent === "Cordless Drill" &&
        document.activeElement?.id === dialog.getAttribute("aria-labelledby"),
      "Reloaded detail focuses its modal heading",
    );
    check(
      dialog.textContent!.includes("Secondary Warehouse"),
      "Reloaded details retain every warehouse location",
    );
    const photo = dialog.querySelector<HTMLImageElement>(
      ".item-photograph img",
    );
    if (photo)
      await act(async () => {
        photo.dispatchEvent(new Event("error"));
      });
    check(
      !!dialog.querySelector('.item-photograph [role="img"]') &&
        dialog.textContent!.includes("All storage locations"),
      "Broken photographs fall back locally without hiding metadata",
    );
    await act(async () => {
      dialog
        .querySelector<HTMLButtonElement>(".item-details__header button")!
        .click();
    });
    check(
      pathname === "/items" &&
        !host.querySelector("dialog") &&
        document.activeElement === host.querySelector("h1"),
      "Reloaded modal closes to the collection and focuses its heading",
    );
    await act(async () => {
      await navigate("/items/99999");
    });
    check(
      host.querySelector("dialog[open] h2")?.textContent ===
        "Item no longer exists",
      "Missing direct item IDs show modal recovery",
    );
    await act(async () => {
      await navigate("/items/not-an-id");
    });
    check(
      host.querySelector("h1")?.textContent === "Invalid Item ID",
      "Invalid direct IDs remain local invalid-link views",
    );
    document.getElementById("result")!.textContent =
      `PASS: ${completed.length} checks\n${completed.join("\n")}`;
  } finally {
    await act(async () => root.unmount());
    router.dispose();
  }
}

run().catch((error: unknown) => {
  document.getElementById("result")!.textContent =
    `FAIL: ${String(error)}\n${completed.join("\n")}`;
  console.error(error);
});
