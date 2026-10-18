import { StrictMode } from "react";
import { createRoot } from "react-dom/client";
import { BrowserRouter } from "react-router";
import App from "@/app/App";
import { DemoInventoryProvider } from "@/demo/DemoInventoryProvider";
import "./index.css";

createRoot(document.getElementById("root")!).render(
  <StrictMode>
    <DemoInventoryProvider>
      <BrowserRouter>
        <App />
      </BrowserRouter>
    </DemoInventoryProvider>
  </StrictMode>,
);
