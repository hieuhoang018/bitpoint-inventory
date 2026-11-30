import { demoItemCatalogs } from "@/demo/catalogs";
import { useState } from "react";
import { useNavigate } from "react-router";
import { ItemEditForm } from "@/features/inventory";
import { StatusPanel } from "@/shared/ui";
import { demoItems, demoWarehouses } from "../fixtures";

export function ItemEditPreview({ example }: { readonly example: string }) {
  const navigate = useNavigate();
  const [item, setItem] = useState(demoItems[0]);
  const [saved, setSaved] = useState(false);
  if (saved)
    return (
      <section className="panel stack">
        <h1>Item saved</h1>
        <p role="status">Item changes saved in demo preview.</p>
        <button type="button" onClick={() => setSaved(false)}>
          Edit again
        </button>
      </section>
    );
  if (example === "loading" || example === "error" || example === "empty") {
    return (
      <section className="panel stack">
        <h1 tabIndex={-1}>Edit item</h1>
        {example === "loading" ? (
          <StatusPanel
            kind="loading"
            label="Loading item for editing"
            variant="detail"
          />
        ) : example === "empty" ? (
          <p>
            Item no longer exists. Return to all items to continue browsing.
          </p>
        ) : (
          <StatusPanel
            kind="error"
            title="Unable to load item for editing"
            stale={false}
            retrying={false}
            failure={{
              kind: "network",
              operation: "editPreview",
              userMessage: "The item could not be loaded.",
            }}
            onRetry={() => navigate("/items/123")}
          />
        )}
        <button type="button" onClick={() => navigate("/items")}>
          Back to all items
        </button>
        <button type="button" disabled>
          Save changes
        </button>
      </section>
    );
  }
  return (
    <>
      {example === "stale" && (
        <button
          type="button"
          onClick={() => setItem({ ...item, name: "Updated source name" })}
        >
          Update source record to preview stale baseline
        </button>
      )}
      <ItemEditForm
        catalogs={demoItemCatalogs}
        item={item}
        warehouses={example === "partial" ? undefined : demoWarehouses}
        overlay={false}
        operation={
          example === "pending" ||
          example === "rejected" ||
          example === "uncertain"
            ? example
            : undefined
        }
        onSave={async (changes) => {
          if (example === "rejected") throw new Error("Preview rejection");
          const { locations: _locationChanges, ...scalarChanges } = changes;
          setItem({ ...item, ...scalarChanges });
        }}
        onSaved={() => setSaved(true)}
        onClose={() => navigate("/items")}
        onCancel={() => navigate("/items/123")}
      />
    </>
  );
}
