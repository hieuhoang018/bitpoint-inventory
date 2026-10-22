import { PageHeader } from "@/shared/ui";
import "./FallbackPage.css";
import { Link } from "react-router";
import { hrefForRoute } from "./routing/routes";

export interface FallbackPageProps {
  readonly title: string;
  readonly description?: string;
}

/** Local page for invalid IDs, unmatched paths, and declared but unfinished routes. */
export function FallbackPage({
  title,
  description }: FallbackPageProps) {
  return (
    <>
      <PageHeader
        titleId="fallback-heading"
        title={title}
        description={description}
      />
      <p className="app-fallback-links">
        <Link to={hrefForRoute({ name: "items"})}>All items</Link>
        <Link to={hrefForRoute({ name: "warehouses"})}>Warehouses</Link>
        <Link to={hrefForRoute({ name: "shelves"})}>Shelves</Link>
      </p>
    </>
  );
}
