import { useEffect, useRef } from "react";
import "./DeleteConfirmation.css";

export interface DeleteConfirmationProps {
    readonly itemName: string;
    readonly itemId: string;
    readonly locationCount: number;
    readonly pending: boolean;
    readonly error: string | null;
    readonly needsReconciliation: boolean;
    readonly onKeep: () => void;
    readonly onConfirm: () => void;
    readonly onReconcile: () => void;
}

export function deleteConfirmation({
    itemName,
    itemId,
    locationCount,
    pending,
    error,
    needsReconciliation,
    onKeep,
    onConfirm,
    onReconcile
}: DeleteConfirmationProps) {
    const keepButtonRef = useRef<HTMLButtonElement>(null);

    // Focus keep button on default when window opens
    useEffect(() => {
        keepButtonRef.current?.focus({ preventScroll: true });
    }, []);

    return (
        <section
            className="delete-confirmation"
            aria-labelledby="delete-confirmation-title"
            aria-busy={pending || undefined}
        >
            <header className="delete-confirmation-__header">
                <p className="delete-confirmation__eyebrow">
                    Item ID {itemId}
                </p>
                <h2 id="delete-confirmation-title">
                    Delete item?
                </h2>
            </header>

            <dl className="delete-confirmation__metadata">
                <div>
                    <dt>Item</dt>
                    <dd>{itemName}</dd>
                </div>
                <div>
                    <dt>Recorded storage locations</dt>
                    <dd>{locationCount}</dd>
                </div>
            </dl>

            <p className="delete-confirmation__warning">
                Delete this item and all its recorded storage
                locations? This action has no undo in this
                interface.
            </p>

            {error && (
                <p className="delete-confirmation__error" role="alert">
                    {error}
                </p>
            )}

            {needsReconciliation && !pending && (
                <p role="status">
                    The previous request may have completed.
                    Check the item's current status before
                    trying to delete it again.
                </p>
            )}

            <footer className="delete-confirmation__actions">
                <button
                    ref={keepButtonRef}
                    type="button"
                    disabled={pending}
                    onClick={onKeep}
                >
                    Keep item
                </button>

                {needsReconciliation ? (
                    <button
                        type="button"
                        disabled={pending}
                        onClick={onReconcile}
                    >
                        Check item status
                    </button>
                ) : (
                    <button
                        type="button"
                        className="delete-confirmation__delete"
                        disabled={pending}
                        onClick={onConfirm}
                    >
                        {pending ? "Deleting..." : "Delete item"}
                    </button>
                )}
            </footer>
        </section>
    )
}