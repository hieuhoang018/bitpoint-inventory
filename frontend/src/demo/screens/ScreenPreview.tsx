import { useState } from "react";
import { demoItems, demoWarehouses } from "@/demo/fixtures";
import { InventoryPage } from "@/features/inventory";
import { WarehousesPage } from "@/features/warehouses";
import { AppShell, type StatusPanelProps } from "@/shared/ui";

type Example = "ready" | "empty" | "loading" | "error" | "partial" | "stale";
const examples: readonly Example[] = [
  "ready",
  "empty",
  "loading",
  "error",
  "partial",
  "stale",
];

export function ScreenPreview() {
  const [page, setPage] = useState("/items");
  const [example, setExample] = useState<Example>("ready");
  const status: StatusPanelProps | undefined =
    example === "loading"
      ? {
          kind: "loading",
          label: page === "/items" ? "Loading inventory" : "Loading warehouses",
          variant: page === "/items" ? "list" : "grid",
        }
      : example === "error" || example === "stale"
        ? {
            kind: "error",
            title:
              example === "stale" ? "Refresh failed" : "Unable to load records",
            failure: {
              kind: "network",
              operation: "screenPreview",
              userMessage: "The records could not be loaded. Try again.",
            },
            onRetry: () => setExample("ready"),
            retrying: false,
            ...(example === "stale"
              ? { stale: true, fetchedAt: Date.UTC(2026, 9, 16, 8) }
              : { stale: false }),
          }
        : undefined;

  return (
    <AppShell
      currentPath={page}
      onNavigate={(href) => {
        if (href === "/items" || href === "/warehouses") setPage(href);
      }}
      breadcrumbs={[
        { label: "Screen preview" },
        { label: page === "/items" ? "All items" : "Warehouses" },
      ]}
    >
      <fieldset className="screen-preview panel">
        <legend>Development previews</legend>
        <label htmlFor="preview-page">
          Screen
          <select
            id="preview-page"
            value={page}
            onChange={(event) => setPage(event.target.value)}
          >
            <option value="/items">All items</option>
            <option value="/warehouses">Warehouses</option>
          </select>
        </label>
        <label htmlFor="preview-example">
          Presentation
          <select
            id="preview-example"
            value={example}
            onChange={(event) => {
              const value = examples.find(
                (entry) => entry === event.target.value,
              );
              if (value) setExample(value);
            }}
          >
            {examples.map((value) => (
              <option key={value} value={value}>
                {value}
              </option>
            ))}
          </select>
        </label>
        <p className="text-muted">
          Presentation examples only. Retry restores the ready example; it makes
          no network request.
        </p>
      </fieldset>
      <p className="screen-preview__notice text-muted">
        Demo data — changes reset on reload
      </p>
      {page === "/items" ? (
        <InventoryPage
          items={example === "empty" ? [] : demoItems}
          warehouses={example === "partial" ? undefined : demoWarehouses}
          status={status}
        />
      ) : (
        <WarehousesPage
          warehouses={example === "empty" ? [] : demoWarehouses}
          items={example === "partial" ? undefined : demoItems}
          status={status}
        />
      )}
    </AppShell>
  );
}
