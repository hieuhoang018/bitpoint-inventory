import {
  referenceKeys,
  referenceListOptions,
  type CatalogOption,
} from "./reference.queries";
import { useId, useRef, useState } from "react";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import {
  createReference,
  updateReference,
  deleteReference,
} from "@/shared/api/reference.api";
import type { ReferenceKind } from "@/shared/utils/schemas/reference.schema";
import { FormModal } from "@/shared/ui/FormModal/FormModal";
import { useFormExit } from "@/shared/ui/FormModal/useFormExit";
import {
  ReferenceNameInput,
  type ReferenceDraftState,
} from "./ReferenceNameInput";
import { ApiRequestError } from "@/shared/api/errors";
import { ModalDialog } from "@/shared/ui";
import "./reference-data.css";

export function LiveReferenceDataPage({
  kind,
}: {
  readonly kind: ReferenceKind;
}) {
  const resource = kind === "manufacturers" ? "manufacturer" : "device type";
  const title = kind === "manufacturers" ? "Manufacturers" : "Device types";
  const client = useQueryClient();
  const queryKey = referenceKeys.list(kind);
  const query = useQuery(referenceListOptions(kind));
  const [drafts, setDrafts] = useState<Record<string, ReferenceDraftState>>({});
  const busy = Object.values(drafts).some((d) => d.busy);
  const [editing, setEditing] = useState<string | null>(null);
  const [deleting, setDeleting] = useState<CatalogOption | null>(null);
  const [deleteBusy, setDeleteBusy] = useState(false);
  const deleteLock = useRef(false);
  const [deleteError, setDeleteError] = useState("");
  const [deleteUncertain, setDeleteUncertain] = useState(false);
  const exit = useFormExit(
    Object.values(drafts).some((d) => d.dirty),
    busy || deleteBusy,
  );
  const deleteTitle = useId();
  const keepRef = useRef<HTMLButtonElement>(null);
  async function refresh() {
    await Promise.all([
      client.invalidateQueries({ queryKey }, { throwOnError: true }),
      client.invalidateQueries({ queryKey: ["items"] }, { throwOnError: true }),
      client.invalidateQueries({ queryKey: ["item"] }, { throwOnError: true }),
    ]).catch(() => {});
  }
  async function reviewName() {
    await client.fetchQuery({ ...referenceListOptions(kind), staleTime: 0 });
    // A fresh list lets the user review an uncertain operation without resending it.
    await Promise.all([
      client.invalidateQueries({ queryKey: ["items"] }, { throwOnError: true }),
      client.invalidateQueries({ queryKey: ["item"] }, { throwOnError: true }),
    ]).catch(() => {});
  }
  async function remove() {
    if (!deleting || deleteLock.current || deleteUncertain) return;
    deleteLock.current = true;
    setDeleteBusy(true);
    setDeleteError("");
    try {
      await deleteReference(kind, deleting.id);
      await refresh();
      setDeleting(null);
    } catch (error) {
      setDeleteUncertain(error instanceof ApiRequestError && error.uncertain);
      setDeleteError(
        "Could not delete this name. It may still be used by an item. Review the current collection before trying again.",
      );
    } finally {
      deleteLock.current = false;
      setDeleteBusy(false);
    }
  }
  return (
    <div className="stack">
      <h1>{title}</h1>
      <p>Manage the names available when creating and editing items.</p>
      <section className="panel stack" aria-label={title}>
        <ReferenceNameInput
          label={`New ${resource}`}
          buttonLabel={`Add ${resource}`}
          onSave={async (name) => {
            await createReference(kind, { name });
            await refresh();
          }}
          onReview={reviewName}
          onStateChange={(state) =>
            setDrafts((previous) => ({ ...previous, create: state }))
          }
        />
        {query.isPending && <p role="status">Loading {title.toLowerCase()}…</p>}
        {query.isError && (
          <div role="alert">
            <p>
              {query.data
                ? "Refresh failed. Previously loaded names are shown. Confirmed saves are still saved."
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
        <ul className="reference-list">
          {query.data?.map((record) => (
            <li key={record.id}>
              {editing === record.id ? (
                <ReferenceNameInput
                  label={`Rename ${resource}`}
                  buttonLabel="Save name"
                  initialName={record.name}
                  onSave={async (name) => {
                    await updateReference(kind, record.id, { name });
                    await refresh();
                    setEditing(null);
                  }}
                  onReview={async () => {
                    await reviewName();
                    setEditing(null);
                  }}
                  onStateChange={(state) =>
                    setDrafts((previous) => ({
                      ...previous,
                      [record.id]: state,
                    }))
                  }
                  onCancel={() => {
                    setEditing(null);
                    setDrafts((previous) => ({
                      ...previous,
                      [record.id]: { dirty: false, busy: false },
                    }));
                  }}
                />
              ) : (
                <>
                  <span>{record.name}</span>
                  <div className="reference-name__controls">
                    <button
                      type="button"
                      className="form-button"
                      aria-label={`Rename ${record.name}`}
                      disabled={busy || editing !== null}
                      onClick={() => setEditing(record.id)}
                    >
                      Rename
                    </button>
                    <button
                      type="button"
                      className="form-button"
                      aria-label={`Delete ${record.name}`}
                      disabled={busy || editing !== null}
                      onClick={() => {
                        setDeleteError("");
                        setDeleteUncertain(false);
                        setDeleting(record);
                      }}
                    >
                      Delete
                    </button>
                  </div>
                </>
              )}
            </li>
          ))}
        </ul>
      </section>
      {exit.blocked && (
        <FormModal
          title="Unsaved catalog name"
          exit={exit}
          onCancel={exit.keepEditing}
        >
          {null}
        </FormModal>
      )}
      {deleting && (
        <ModalDialog
          open
          title={`Delete ${resource}`}
          titleId={deleteTitle}
          initialFocusRef={keepRef}
          busy={deleteBusy}
          closePolicy={deleteBusy ? "blocked" : "allow"}
          onRequestClose={() => setDeleting(null)}
        >
          <div className="reference-delete">
            <h2 id={deleteTitle}>Delete {deleting.name}?</h2>
            <p>
              Items using this name must be updated before it can be deleted.
            </p>
            {deleteError && (
              <p role="alert" className="form-error">
                {deleteError}
              </p>
            )}
            <div className="reference-name__controls">
              <button
                ref={keepRef}
                type="button"
                className="form-button"
                disabled={deleteBusy}
                onClick={() => setDeleting(null)}
              >
                Keep name
              </button>
              {deleteUncertain ? (
                <button
                  type="button"
                  className="form-button"
                  onClick={async () => {
                    await query.refetch();
                    setDeleting(null);
                  }}
                >
                  Review collection
                </button>
              ) : (
                <button
                  type="button"
                  className="form-button"
                  disabled={deleteBusy}
                  onClick={() => void remove()}
                >
                  {deleteBusy ? "Deleting…" : "Delete"}
                </button>
              )}
            </div>
          </div>
        </ModalDialog>
      )}
    </div>
  );
}
