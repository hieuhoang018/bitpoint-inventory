import type { ReactNode } from "react";
import "./PageHeader.css";

export interface PageHeaderProps {
  /** Stable target for route focus restoration; the heading has tabIndex=-1. */
  readonly titleId: string;
  readonly title: string;
  readonly description?: string;
  readonly actions?: ReactNode;
}

export function PageHeader({
  titleId,
  title,
  description,
  actions,
}: PageHeaderProps) {
  return (
    <div className="page-header">
      <div className="page-header__text">
        <h1 id={titleId} tabIndex={-1}>
          {title}
        </h1>
        {description && <p className="text-muted">{description}</p>}
      </div>
      {actions && <div className="page-header__actions">{actions}</div>}
    </div>
  );
}
