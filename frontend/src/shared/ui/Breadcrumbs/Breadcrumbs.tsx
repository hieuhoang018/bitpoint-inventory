import "./Breadcrumbs.css";

export interface Breadcrumb {
  readonly label: string;
  /** Omit for the final/current entry; ancestors use native links. */
  readonly href?: string;
}

export interface BreadcrumbsProps {
  readonly entries: readonly Breadcrumb[];
}

export function Breadcrumbs({ entries }: BreadcrumbsProps) {
  if (entries.length === 0) return null;

  return (
    <nav aria-label="Breadcrumb">
      <ol className="breadcrumbs">
        {entries.map((entry, index) => (
          <li key={`${index}:${entry.label}`}>
            {index > 0 && (
              <span className="breadcrumbs__separator" aria-hidden="true">
                /
              </span>
            )}
            {entry.href && index < entries.length - 1 ? (
              <a href={entry.href}>{entry.label}</a>
            ) : (
              <span
                aria-current={index === entries.length - 1 ? "page" : undefined}
              >
                {entry.label}
              </span>
            )}
          </li>
        ))}
      </ol>
    </nav>
  );
}
