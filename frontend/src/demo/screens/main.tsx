import { StrictMode } from "react";
import { createRoot } from "react-dom/client";
import { createMemoryRouter, RouterProvider } from "react-router";
import { ScreenPreview } from "./ScreenPreview";
import "@/index.css";
import "./screens.css";

const router = createMemoryRouter([{ path: "*", element: <ScreenPreview /> }], {
  initialEntries: ["/items"],
});
createRoot(document.getElementById("root")!).render(
  <StrictMode>
    <RouterProvider router={router} />
  </StrictMode>,
);
