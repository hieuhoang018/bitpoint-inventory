import { useState } from "react";
import { useLocation, useNavigate } from "react-router";
import { ManufacturerCreateModal } from "@/features/manufacturers/ManufacturerCreateModal";
import { DeviceTypeCreateModal } from "@/features/device-types/DeviceTypeCreateModal";
import { ApiRequestError } from "@/shared/api/errors";

export const referenceExamples = [
  "ready",
  "pending",
  "rejected",
  "uncertain",
] as const;

export function ReferenceFormsPreview({
  resource,
  example,
}: {
  readonly resource: "manufacturer" | "device type";
  readonly example: string;
}) {
  const { pathname, search } = useLocation();
  const navigate = useNavigate();
  const [savedName, setSavedName] = useState("");
  const Form =
    resource === "manufacturer"
      ? ManufacturerCreateModal
      : DeviceTypeCreateModal;
  return (
    <section className="panel stack">
      <h1>
        {resource === "manufacturer" ? "Manufacturer" : "Device type"} creation
      </h1>
      <p>
        Form preview only. Names are not saved to the server or added to item
        dropdowns.
      </p>
      <button
        className="form-button form-button--primary"
        type="button"
        onClick={() => {
          setSavedName("");
          navigate(`${pathname}?create=1`);
        }}
      >
        Add {resource}
      </button>
      {savedName && (
        <p role="status">“{savedName}” created in this preview only.</p>
      )}
      {new URLSearchParams(search).get("create") === "1" && (
        <Form
          onSave={async ({ name }) => {
            if (example === "pending")
              await new Promise((resolve) => setTimeout(resolve, 1500));
            if (example === "rejected") throw new Error("Preview rejection");
            if (example === "uncertain")
              throw new ApiRequestError(
                {
                  kind: "network",
                  operation: "referencePreview",
                  userMessage: "Confirmation was not received.",
                },
                true,
              );
            setSavedName(name);
          }}
          onSaved={() => navigate(pathname)}
          onCancel={() => navigate(pathname)}
          onReview={() => navigate(pathname)}
        />
      )}
    </section>
  );
}
