import type { ReactNode } from "react";

export type FormIssue = { name: string; label: string; message?: string };

export function controlError(name: string, message?: string) {
  return {
    id: name,
    "aria-invalid": message ? true : undefined,
    "aria-describedby": message ? `${name}-error` : undefined,
  } as const;
}

export function FormField({
  name,
  label,
  error,
  children,
}: {
  readonly name: string;
  readonly label: string;
  readonly error?: string;
  readonly children: ReactNode;
}) {
  return (
    <div className="form-field">
      <label htmlFor={name}>{label}</label>
      {children}
      {error && (
        <p className="form-error" id={`${name}-error`}>
          {error}
        </p>
      )}
    </div>
  );
}

export function ErrorSummary({
  issues,
}: {
  readonly issues: readonly FormIssue[];
}) {
  const errors = issues.filter((issue) => issue.message);
  return errors.length > 0 ? (
    <div
      className="form-error-summary"
      tabIndex={-1}
      role="alert"
      data-error-summary
    >
      <p>
        <strong>Check the following fields</strong>
      </p>
      <ul>
        {errors.map((issue) => (
          <li key={issue.name}>
            <a
              href={`#${issue.name}`}
              onClick={(event) => {
                event.preventDefault();
                document.getElementById(issue.name)?.focus();
              }}
            >
              {issue.label}: {issue.message}
            </a>
          </li>
        ))}
      </ul>
    </div>
  ) : null;
}

export function focusErrorSummary() {
  requestAnimationFrame(() =>
    document.querySelector<HTMLElement>("dialog [data-error-summary]")?.focus(),
  );
}
