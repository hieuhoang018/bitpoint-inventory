import { StrictMode } from "react";
import { createRoot } from "react-dom/client";
import { MemoryRouter } from "react-router";
import { ScreenPreview } from "./ScreenPreview";
import "@/index.css";
import "./screens.css";

createRoot(document.getElementById("root")!).render(
  <StrictMode>
    <MemoryRouter initialEntries={["/items"]}>
      <ScreenPreview />
    </MemoryRouter>
  </StrictMode>,
);
