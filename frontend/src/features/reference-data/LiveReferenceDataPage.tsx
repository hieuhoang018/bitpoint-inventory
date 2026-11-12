import { useState } from "react";
import { useLocation, useNavigate } from "react-router";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { createReference, getReferences } from "@/shared/api/reference.api";
import type {
  ReferenceCreateValues,
  ReferenceKind,
} from "@/shared/utils/schemas/reference.schema";
import { ManufacturerCreateModal } from "@/features/manufacturers/ManufacturerCreateModal";
import { DeviceTypeCreateModal } from "@/features/device-types/DeviceTypeCreateModal";

function Collection({
  kind,
  title,
  resource,
}: {
  readonly kind: ReferenceKind;
  readonly title: string;
  readonly resource: string;
}) {
  const { pathname, search } = useLocation();
  const navigate = useNavigate();
  const client = useQueryClient();
  const queryKey = ["reference-data", kind];
  const query = useQuery({
    queryKey,
    queryFn: ({ signal }) => getReferences(kind, signal),
    retry: false,
    staleTime: 30_000,
  });
  const [saved, setSaved] = useState(false);
  const create = useMutation({
    mutationFn: (values: ReferenceCreateValues) =>
      createReference(kind, values),
    retry: false,
    networkMode: "always",
    onSuccess: async () => {
      await client
        .invalidateQueries({ queryKey }, { throwOnError: true })
        .catch(() => {});
    },
  });
  const open = new URLSearchParams(search).get("create") === kind;
  const Form =
    kind === "manufacturers" ? ManufacturerCreateModal : DeviceTypeCreateModal;
  function close() {
    void navigate(pathname, { replace: true });
  }
  return (
    <section className="panel stack">
      <h2>{title}</h2>
      <button
        className="form-button form-button--primary"
        type="button"
        onClick={() => {
          setSaved(false);
          void navigate(`${pathname}?create=${kind}`);
        }}
      >
        Add {resource}
      </button>
      {saved && (
        <p role="status">
          {resource === "manufacturer" ? "Manufacturer" : "Device type"} created
          and saved to the server.
        </p>
      )}
      {query.isPending && <p role="status">Loading {title.toLowerCase()}…</p>}
      {query.isError && (
        <div role="alert">
          <p>
            {query.data
              ? "Refresh failed. Previously loaded names are shown. Any confirmed save is still saved."
              : `Could not load ${title.toLowerCase()}.`}
          </p>
          <button
            type="button"
            className="form-button"
            disabled={query.isFetching}
            onClick={() => void query.refetch()}
          >
            Retry {title.toLowerCase()}
          </button>
        </div>
      )}
      {query.isSuccess && query.data.length === 0 && (
        <p>No {title.toLowerCase()} yet.</p>
      )}
      {query.data && query.data.length > 0 && (
        <ul>
          {query.data.map((record) => (
            <li key={record.id} style={{ overflowWrap: "anywhere" }}>
              {record.name}
            </li>
          ))}
        </ul>
      )}
      {open && (
        <Form
          onSave={(values) => create.mutateAsync(values)}
          onSaved={() => {
            setSaved(true);
            close();
          }}
          onCancel={close}
          onReview={() => {
            void client.invalidateQueries({ queryKey });
            close();
          }}
        />
      )}
    </section>
  );
}

export function LiveReferenceDataPage() {
  return (
    <div className="stack">
      <h1>Manufacturers and device types</h1>
      <Collection
        kind="manufacturers"
        title="Manufacturers"
        resource="manufacturer"
      />
      <Collection
        kind="device-types"
        title="Device types"
        resource="device type"
      />
    </div>
  );
}
