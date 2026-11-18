// Browser lifecycle checks for RHF, native dialogs and Data Router navigation.
import { act, StrictMode, useLayoutEffect, useState } from "react";
import { createRoot } from "react-dom/client";
import { createMemoryRouter, RouterProvider } from "react-router";
import App from "../src/app/App";
import { DemoInventoryProvider } from "../src/demo/DemoInventoryProvider";
import { useDemoInventory } from "../src/demo/useDemoInventory";
import { demoItems, demoWarehouses } from "../src/demo/fixtures";
import { ItemEditForm } from "../src/features/inventory";
import type { ItemView } from "../src/shared/model";
import type { ItemScalarChanges } from "../src/shared/lib/buildItemChanges";
import "../src/index.css";

Object.assign(globalThis, { IS_REACT_ACT_ENVIRONMENT: true });
const completed: string[] = [];
function check(condition: boolean, message: string) {
  if (!condition) throw new Error(message);
  completed.push(message);
}
let inventory: ReturnType<typeof useDemoInventory>;
function Probe() {
  const value = useDemoInventory();
  useLayoutEffect(() => {
    inventory = value;
  }, [value]);
  return null;
}
const host = document.getElementById("root")!;
const root = createRoot(host);
function input(name: string) {
  return host.querySelector<HTMLInputElement>(`input[name="${name}"]`)!;
}
async function fill(name: string, value: string) {
  await act(async () => {
    const field = input(name);
    Object.getOwnPropertyDescriptor(
      HTMLInputElement.prototype,
      "value",
    )!.set!.call(field, value);
    field.dispatchEvent(new Event("input", { bubbles: true }));
  });
}
function button(text: string) {
  const element = [...host.querySelectorAll<HTMLElement>("button, a")].find(
    (node) =>
      node.textContent?.trim() === text && node.getClientRects().length > 0,
  );
  if (!element) throw new Error(`Missing visible action: ${text}`);
  return element;
}
async function click(text: string) {
  await act(async () => button(text).click());
}
function unloadPrevented() {
  const event = new Event("beforeunload", { cancelable: true });
  window.dispatchEvent(event);
  return event.defaultPrevented;
}
function openDialogs() {
  return host.querySelectorAll("dialog[open]").length;
}

let updateSource: (item: ItemView) => void;
let setOperation: (operation: "pending" | "uncertain" | undefined) => void;
let rejectSave = false;
const writes: ItemScalarChanges[] = [];
let acknowledged = 0;
function FormProbe() {
  const [item, setItem] = useState(demoItems[0]);
  const [operation, changeOperation] = useState<"pending" | "uncertain">();
  useLayoutEffect(() => {
    updateSource = setItem;
    setOperation = changeOperation;
  }, []);
  return (
    <ItemEditForm
      item={item}
      warehouses={demoWarehouses}
      overlay={false}
      operation={operation}
      onSave={async (changes) => {
        if (rejectSave) throw new Error("test rejection");
        writes.push(changes);
      }}
      onSaved={() => {
        acknowledged++;
      }}
      onClose={() => {}}
      onCancel={() => {}}
    />
  );
}

async function run() {
  let router = createMemoryRouter(
    [
      {
        path: "*",
        element: (
          <>
            <Probe />
            <App />
          </>
        ),
      },
    ],
    {
      initialEntries: ["/warehouses", "/items?q=drill"],
      initialIndex: 1,
    },
  );
  await act(async () =>
    root.render(
      <StrictMode>
        <DemoInventoryProvider>
          <RouterProvider router={router} />
        </DemoInventoryProvider>
      </StrictMode>,
    ),
  );
  await act(async () =>
    host.querySelector<HTMLAnchorElement>("#item-details-link-123")!.click(),
  );
  await click("Edit item");
  check(
    router.state.location.pathname === "/items/123/edit" && openDialogs() === 1,
    "details replace with one route-backed edit dialog",
  );
  check(!unloadPrevented(), "clean forms have no unload protection");
  await fill("price", "149.900");
  check(
    (button("Save changes") as HTMLButtonElement).disabled && unloadPrevented(),
    "equivalent decimal edits disable no-op Save while raw dirty drafts remain protected",
  );
  await fill("price", "149.9");
  check(
    !unloadPrevented(),
    "restoring the original raw values removes unload protection",
  );
  await fill("name", "  ");
  await fill("price", "-");
  await click("Save changes");
  check(
    host.querySelectorAll("input[aria-invalid='true']").length === 2 &&
      document.activeElement?.classList.contains("item-edit__errors") === true,
    "invalid submission retains inputs and focuses linked summary",
  );
  await click("Price: Use a decimal number with a dot as the separator.");
  check(
    document.activeElement === input("price"),
    "summary link focuses the correct field",
  );
  await fill("name", "Updated drill");
  await fill("price", "0");
  check(
    host.querySelectorAll("input[aria-invalid='true']").length === 0,
    "failed fields revalidate while typing",
  );
  await fill("unit", "boxes");
  check(unloadPrevented(), "dirty forms install best-effort unload protection");
  await click("Cancel");
  check(
    openDialogs() === 1 &&
      document.activeElement?.textContent === "Keep editing",
    "discard replaces content in the same dialog and focuses Keep editing",
  );
  await click("Keep editing");
  check(
    input("name").value === "Updated drill" && input("price").value === "0",
    "Keep editing retains all draft fields",
  );
  await act(async () =>
    host
      .querySelector("dialog[open]")!
      .dispatchEvent(new Event("cancel", { cancelable: true })),
  );
  check(
    host.textContent?.includes("Discard unsaved changes?") === true &&
      openDialogs() === 1,
    "Escape uses the same discard flow",
  );
  await click("Keep editing");
  const locations = inventory.items[0].locations;
  await click("Save changes");
  check(
    router.state.location.pathname === "/items/123" &&
      inventory.items[0].name === "Updated drill",
    "save updates shared state and returns to details without a discard prompt",
  );
  check(
    inventory.items[0].unit === "boxes" &&
      inventory.items[0].price === "0" &&
      inventory.items[0].locations === locations,
    "unit and zero-price save preserve every location and quantity",
  );
  check(
    !unloadPrevented() &&
      host.textContent?.includes("Item changes saved in demo.") === true,
    "successful local save announces feedback and removes unload guard",
  );
  await click("Close");
  check(
    router.state.location.pathname + router.state.location.search ===
      "/items?q=drill" &&
      document.activeElement?.id === "item-details-link-123",
    "close restores origin query and initiating link focus",
  );
  await act(async () => {
    await router.navigate(-1);
  });
  check(
    router.state.location.pathname === "/warehouses",
    "edit/save replacement creates no duplicate history entry",
  );
  await act(async () => {
    await router.navigate(1);
  });
  await act(async () => {
    await router.navigate("/items/123/edit");
  });
  check(
    openDialogs() === 1 &&
      input("name").value === "Updated drill" &&
      !!host.querySelector("table"),
    "direct edit opens over inventory and reads current demo state",
  );
  check(
    host.querySelector("dialog[open]")?.contains(document.activeElement) ===
      true,
    "direct edit keeps focus in the modal",
  );
  await click("Cancel");
  check(
    router.state.location.pathname === "/items/123" && openDialogs() === 1,
    "direct edit cancel replaces the form with a detail modal",
  );
  await click("Edit item");
  await fill("name", "Saved from direct edit");
  await click("Save changes");
  check(
    router.state.location.pathname === "/items/123" &&
      openDialogs() === 1 &&
      host
        .querySelector("dialog[open]")
        ?.textContent?.includes("Item changes saved in demo.") === true,
    "direct edit save returns to a detail modal with visible feedback",
  );
  await click("Edit item");
  await fill("barcode", "000999");
  await act(async () => {
    await router.navigate(-1);
  });
  await click("Keep editing");
  check(
    router.state.location.pathname === "/items/123/edit" &&
      input("barcode").value === "000999",
    "Back then Keep editing retains route and draft",
  );
  await act(async () => {
    await router.navigate(-1);
  });
  await click("Discard changes");
  check(
    router.state.location.pathname === "/items" &&
      inventory.items[0].barcode === "00123456789",
    "Back then Discard proceeds without changing stored records",
  );
  await act(async () => {
    await router.navigate(1);
  });
  await fill("name", "Pending link edit");
  await act(async () =>
    host.querySelector<HTMLAnchorElement>('nav a[href="/warehouses"]')!.click(),
  );
  await click("Discard changes");
  check(
    router.state.location.pathname === "/warehouses",
    "sidebar link exits share the discard guard",
  );
  await act(async () => {
    await router.navigate("/items/invalid/edit");
  });
  check(
    host.textContent?.includes("Invalid Item ID") === true &&
      !host.querySelector("form"),
    "invalid edit IDs show local recovery without a form",
  );
  await act(async () => {
    await router.navigate("/items/999/edit");
  });
  check(
    host
      .querySelector("dialog[open]")
      ?.textContent?.includes("Item not found for editing") === true &&
      !host.querySelector("dialog form"),
    "missing edit items show modal recovery without an edit form",
  );
  await click("Back to all items");
  check(
    router.state.location.pathname === "/items" && openDialogs() === 0,
    "missing direct edits close to the inventory collection",
  );

  await act(async () => {
    await router.navigate("/warehouses?sort=name");
  });
  await act(async () =>
    host.querySelector<HTMLAnchorElement>("#add-warehouse")!.click(),
  );
  check(
    router.state.location.pathname === "/warehouses/new" && openDialogs() === 1,
    "warehouse creation retains its route-backed dialog",
  );
  await fill("name", "Merge regression warehouse");
  await fill("location", "West wing");
  await click("Save warehouse");
  const warehouse = inventory.warehouses.find(
    (record) => record.name === "Merge regression warehouse",
  )!;
  check(
    Boolean(warehouse) &&
      router.state.location.search === "?sort=name" &&
      document.activeElement?.id === "add-warehouse",
    "warehouse creation restores collection query and focus",
  );
  await act(async () =>
    host
      .querySelector<HTMLAnchorElement>(`#edit-warehouse-${warehouse.id}`)!
      .click(),
  );
  await fill("location", "East wing");
  await click("Save warehouse");
  check(
    inventory.warehouses.find((record) => record.id === warehouse.id)
      ?.location === "East wing" && openDialogs() === 0,
    "warehouse editing saves and closes without a discard prompt",
  );

  await act(async () => {
    await router.navigate("/items?sort=name");
  });
  await act(async () =>
    host.querySelector<HTMLAnchorElement>("#add-item")!.click(),
  );
  check(
    router.state.location.pathname === "/items/new" && openDialogs() === 1,
    "item creation coexists with detail and edit routes",
  );
  await fill("name", "Merge regression item");
  await fill("price", "0.0001234567890123456789");
  await act(async () => {
    const field = host.querySelector<HTMLSelectElement>(
      'select[name="locations.0.warehouseId"]',
    )!;
    field.value = warehouse.id;
    field.dispatchEvent(new Event("change", { bubbles: true }));
  });
  await fill("locations.0.shelfRow", "01");
  await fill("locations.0.shelfBay", "02");
  await fill("locations.0.shelfLocation", "03");
  await fill("locations.0.quantity", "-0.0001234567890123456789");
  await click("Save item");
  const created = inventory.items.find(
    (record) => record.name === "Merge regression item",
  )!;
  check(
    created?.price === "0.0001234567890123456789" &&
      created.locations[0].quantity === "-0.0001234567890123456789",
    "item creation preserves precise decimal text in shared demo state",
  );
  check(
    router.state.location.pathname + router.state.location.search ===
      "/items?sort=name" && document.activeElement?.id === "add-item",
    "item creation restores its collection query and focus",
  );
  await act(async () =>
    host
      .querySelector<HTMLAnchorElement>(`#item-details-link-${created.id}`)!
      .click(),
  );
  await click("Edit item");
  await fill("name", "Edited after creation");
  await click("Save changes");
  const edited = inventory.items.find((record) => record.id === created.id)!;
  check(
    edited.name === "Edited after creation" &&
      edited.price === created.price &&
      edited.locations === created.locations &&
      openDialogs() === 1,
    "newly created items can be edited without rounding prices or replacing locations",
  );
  await click("Close");
  check(
    router.state.location.pathname + router.state.location.search ===
      "/items?sort=name" &&
      document.activeElement?.id === `item-details-link-${created.id}`,
    "created item details retain origin restoration after editing",
  );

  await act(async () => root.render(null));
  router.dispose();
  router = createMemoryRouter([{ path: "*", element: <FormProbe /> }], {
    initialEntries: ["/items/123/edit"],
  });
  await act(async () =>
    root.render(
      <StrictMode>
        <RouterProvider router={router} />
      </StrictMode>,
    ),
  );
  await fill("name", "My draft");
  await act(async () =>
    updateSource({ ...demoItems[0], name: "Changed source" }),
  );
  check(
    input("name").value === "My draft" &&
      host.textContent?.includes("This item has changed") === true,
    "background updates retain the fixed dirty baseline and show a stale notice",
  );
  await click("Reload and discard");
  check(
    input("name").value === "Changed source" && !unloadPrevented(),
    "explicit reload resets to the new baseline and clears dirtiness",
  );
  await fill("barcode", "000777");
  rejectSave = true;
  await click("Save changes");
  check(
    input("barcode").value === "000777" &&
      host.querySelector("[role=alert]") !== null &&
      acknowledged === 0,
    "failed local save retains draft and persistent failure without success",
  );
  rejectSave = false;
  await act(async () => setOperation("pending"));
  check(
    input("name").matches(":disabled") &&
      (button("Saving…") as HTMLButtonElement).disabled &&
      unloadPrevented(),
    "pending presentation disables editing and protects departure",
  );
  await act(async () => setOperation("uncertain"));
  await act(async () => {
    await router.navigate("/items");
  });
  check(
    openDialogs() === 1 &&
      host.textContent?.includes("Save still needs attention") === true &&
      ![...host.querySelectorAll("button")].some(
        (node) => node.textContent === "Discard changes",
      ),
    "uncertain outcomes prevent silent departure and offer no destructive discard",
  );
  await click("Keep editing");
  await act(async () => setOperation(undefined));
  await act(async () => {
    const form = host.querySelector("form")!;
    form.requestSubmit();
    form.requestSubmit();
  });
  check(
    writes.length === 1 && acknowledged === 1 && writes[0].barcode === "000777",
    "same-tick duplicate submissions perform exactly one scalar write",
  );
  await act(async () => root.unmount());
  router.dispose();
  check(!unloadPrevented(), "unmount cleans up unload listeners");
}

run()
  .then(() => {
    document.getElementById("result")!.textContent =
      `PASS (${completed.length} checks)\n${completed.join("\n")}`;
  })
  .catch((error: unknown) => {
    document.getElementById("result")!.textContent =
      `FAIL after ${completed.length} checks\n${completed.join("\n")}\n${error instanceof Error ? error.stack : String(error)}`;
  });
