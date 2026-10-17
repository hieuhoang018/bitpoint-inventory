import type { MouseEvent } from "react";
import { isPlainLeftClick } from "@/shared/lib/isPlainLeftClick";
import { PageHeader } from "@/shared/ui";
import "./FallbackPage.css";

export interface FallbackPageProps {
  readonly title: string;
  readonly description?: string;
  readonly onNavigate: (href: string) => void;
}

/** Local page for invalid IDs, unmatched paths, and declared but unfinished routes. */
export function FallbackPage({
  title,
  description,
  onNavigate,
}: FallbackPageProps) {
  function handleLinkClick(event: MouseEvent<HTMLAnchorElement>) {
    if (!isPlainLeftClick(event)) return;
    event.preventDefault();
    onNavigate(event.currentTarget.href);
  }

  return (
    <>
      <PageHeader
        titleId="fallback-heading"
        title={title}
        description={description}
      />
      <p className="app-fallback-links">
        <a href="/items" onClick={handleLinkClick}>
          All items
        </a>
        <a href="/warehouses" onClick={handleLinkClick}>
          Warehouses
        </a>
      </p>
    </>
  );
}
