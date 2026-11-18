import { StrictMode } from "react";
import { createRoot } from "react-dom/client";
import { createMemoryRouter, RouterProvider } from "react-router";
import App from "@/app/App";
import { DemoInventoryProvider } from "./DemoInventoryProvider";
import "@/index.css";

// Keep preview navigation inside this entry, including after a reload.
const router = createMemoryRouter([{ path: "*", element: <App /> }], {
  initialEntries: ["/items"],
});

createRoot(document.getElementById("root")!).render(
  <StrictMode>
    <DemoInventoryProvider>
      <RouterProvider router={router} />
    </DemoInventoryProvider>
  </StrictMode>,
);
