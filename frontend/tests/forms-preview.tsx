// Explicit local prerequisites/failure previews; never part of the production entry.
import { StrictMode } from "react";
import { createRoot } from "react-dom/client";
import { createMemoryRouter, RouterProvider } from "react-router";
import App from "../src/app/App";
import { DemoInventoryProvider } from "../src/demo/DemoInventoryProvider";
import { DemoInventoryContext } from "../src/demo/DemoInventoryContext";
import { useDemoInventory } from "../src/demo/useDemoInventory";
import "../src/index.css";

const params = new URLSearchParams(window.location.search);
const scenario = params.get("case");
const form = params.get("form");
const initialPath =
  form === "warehouse"
    ? "/warehouses/new"
    : form === "edit"
      ? "/warehouses/1/edit"
      : "/items/new";

function Preview() {
  const data = useDemoInventory();
  const reject = () => {
    throw new Error("Explicit development preview rejection");
  };
  return (
    <DemoInventoryContext.Provider
      value={
        scenario === "save-error"
          ? {
              ...data,
              actions: {
                ...data.actions,
                createItem: reject,
                createWarehouse: reject,
                updateWarehouse: reject,
              },
            }
          : data
      }
    >
      <p className="form-notice">
        Development preview:{" "}
        {scenario === "empty"
          ? "no warehouses"
          : scenario === "save-error"
            ? "local save rejection"
            : "normal demo"}
        . No HTTP request is simulated.
      </p>
      <App />
    </DemoInventoryContext.Provider>
  );
}

const router = createMemoryRouter([{ path: "*", element: <Preview /> }], {
  initialEntries: [initialPath],
});
createRoot(document.getElementById("root")!).render(
  <StrictMode>
    <DemoInventoryProvider
      initialData={
        scenario === "empty" ? { items: [], warehouses: [] } : undefined
      }
    >
      <RouterProvider router={router} />
    </DemoInventoryProvider>
  </StrictMode>,
);
