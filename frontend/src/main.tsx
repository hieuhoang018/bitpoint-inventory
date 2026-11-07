import { StrictMode } from "react";
import { createRoot } from "react-dom/client";
import { createBrowserRouter, RouterProvider } from "react-router";
import { LiveApp } from "@/app/LiveApp";
import "./index.css";

const router = createBrowserRouter([{ path: "*", element: <LiveApp /> }]);

createRoot(document.getElementById("root")!).render(
  <StrictMode>
    <RouterProvider router={router} />
  </StrictMode>,
);
