import { StrictMode } from "react";
import { createRoot } from "react-dom/client";
import { createBrowserRouter, RouterProvider } from "react-router";
import App from "@/app/App";
import { DemoInventoryProvider } from "@/demo/DemoInventoryProvider";
import "./index.css";

const router = createBrowserRouter([{ path: "*", element: <App /> }]);

createRoot(document.getElementById("root")!).render(
  <StrictMode>
    <DemoInventoryProvider>
      <RouterProvider router={router} />
    </DemoInventoryProvider>
  </StrictMode>,
);
