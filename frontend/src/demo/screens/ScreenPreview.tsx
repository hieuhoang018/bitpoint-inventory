import { useState } from "react";
import { useLocation, useNavigate } from "react-router";
import { demoItems, demoWarehouses } from "@/demo/fixtures";
import { InventoryPage, ItemDetailsContent } from "@/features/inventory";
import { WarehousesPage } from "@/features/warehouses";
import { AppShell, type StatusPanelProps } from "@/shared/ui";
import {
  ReferenceFormsPreview,
  referenceExamples,
} from "./ReferenceFormsPreview";
import { ItemEditPreview } from "./ItemEditPreview";
import {
  SearchResultsPreview,
  searchExamples,
  type SearchExample,
} from "./SearchResultsPreview";

type Example =
  | "ready"
  | "empty"
  | "loading"
  | "error"
  | "partial"
  | "stale"
  | "pending"
  | "rejected"
  | "uncertain";
type PreviewExample = Example | SearchExample;
const examples: readonly Example[] = [
  "ready",
  "empty",
  "loading",
  "error",
  "partial",
  "stale",
];

export function ScreenPreview() {
  const { pathname: page } = useLocation();
  const navigate = useNavigate();
  const [example, setExample] = useState<PreviewExample>("ready");
  const referenceResource =
    page === "/manufacturers"
      ? "manufacturer"
      : page === "/device-types"
        ? "device type"
        : undefined;
  const availableExamples: readonly PreviewExample[] = referenceResource
    ? referenceExamples
    : page === "/search-results"
      ? searchExamples
      : page === "/items/123/edit"
        ? [...examples, "pending", "rejected", "uncertain"]
        : examples;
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
      breadcrumbs={[
        { label: "Screen preview" },
        {
          label: referenceResource
            ? `Add ${referenceResource}`
            : page === "/items"
              ? "All items"
              : page === "/search-results"
                ? "Search results"
                : page === "/items/123"
                  ? "Item details"
                  : page === "/items/123/edit"
                    ? "Edit item"
                    : "Warehouses",
        },
      ]}
    >
      <fieldset className="screen-preview panel">
        <legend>Development previews</legend>
        <label htmlFor="preview-page">
          Screen
          <select
            id="preview-page"
            value={page}
            onChange={(event) => {
              setExample("ready");
              navigate(event.target.value);
            }}
          >
            <option value="/manufacturers">Manufacturer form</option>
            <option value="/device-types">Device type form</option>
            <option value="/items">All items</option>
            <option value="/search-results">Search results and feedback</option>
            <option value="/warehouses">Warehouses</option>
            <option value="/items/123">Item details</option>
            <option value="/items/123/edit">Edit item</option>
          </select>
        </label>
        <label htmlFor="preview-example">
          Presentation
          <select
            id="preview-example"
            value={example}
            onChange={(event) => {
              const value = availableExamples.find(
                (entry) => entry === event.target.value,
              );
              if (value) setExample(value);
            }}
          >
            {availableExamples.map((value) => (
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
      {referenceResource ? (
        <ReferenceFormsPreview
          key={`${referenceResource}-${example}`}
          resource={referenceResource}
          example={example}
        />
      ) : page === "/search-results" ? (
        <SearchResultsPreview
          key={example}
          example={searchExamples.find((entry) => entry === example) ?? "ready"}
        />
      ) : page === "/items" ? (
        <InventoryPage
          items={example === "empty" ? [] : demoItems}
          warehouses={example === "partial" ? undefined : demoWarehouses}
          status={status}
        />
      ) : page === "/items/123/edit" ? (
        <ItemEditPreview key={example} example={example} />
      ) : page === "/items/123" ? (
        <ItemDetailsContent
          itemId="123"
          titleId="preview-item-title"
          presentation="page"
          warehouses={example === "partial" ? undefined : demoWarehouses}
          state={
            example === "loading"
              ? { kind: "loading" }
              : example === "empty"
                ? { kind: "missing" }
                : status?.kind === "error"
                  ? {
                      kind: "error",
                      failure: status.failure,
                      onRetry: status.onRetry,
                      retrying: false,
                    }
                  : { kind: "ready", item: demoItems[0] }
          }
          onClose={() => navigate("/items")}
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
