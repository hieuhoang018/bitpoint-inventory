import { StrictMode } from "react";
import { createRoot } from "react-dom/client";
import { ScreenPreview } from "./ScreenPreview";
import "@/index.css";
import "./screens.css";

createRoot(document.getElementById("root")!).render(
  <StrictMode>
    <ScreenPreview />
  </StrictMode>,
);
