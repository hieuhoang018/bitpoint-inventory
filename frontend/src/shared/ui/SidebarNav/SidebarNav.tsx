import { Link } from "react-router";
import type { ReactNode } from "react";
import type { NavigationLink } from "@/shared/model";
import "./SidebarNav.css";

interface SidebarLink extends NavigationLink {
  readonly icon: ReactNode;
}

const sidebarLinks: readonly SidebarLink[] = [
  { section: "items", label: "All items", href: "/items", icon: "▦" },
  {
    section: "warehouses",
    label: "Warehouses",
    href: "/warehouses",
    icon: "⌂",
  },
];

const catalogLinks: readonly SidebarLink[] = [
  {
    section: "manufacturers",
    label: "Manufacturers",
    href: "/manufacturers",
    icon: (
      <svg
        width="20"
        height="20"
        viewBox="0 0 24 24"
        fill="none"
        stroke="currentColor"
        strokeWidth="1.5"
      >
        <path d="M3 21V10l6 3V8l6 3V4h5v17H3Z" />
        <path d="M7 17h2m4 0h2" />
      </svg>
    ),
  },
  {
    section: "device-types",
    label: "Device types",
    href: "/device-types",
    icon: (
      <svg
        width="20"
        height="20"
        viewBox="0 0 24 24"
        fill="none"
        stroke="currentColor"
        strokeWidth="1.5"
      >
        <rect x="3" y="4" width="13" height="11" rx="1" />
        <path d="M6 20h8m-4-5v5" />
        <rect x="17" y="10" width="4" height="10" rx="1" />
      </svg>
    ),
  },
];
export interface SidebarNavProps {
  readonly catalogNavigation?: boolean;
  readonly currentPath: string;
  readonly onNavigate?: () => void;
}

export function SidebarNav({
  currentPath,
  onNavigate,
  catalogNavigation = false,
}: SidebarNavProps) {
  return (
    <nav aria-label="Main navigation" className="sidebar-nav">
      {[...sidebarLinks, ...(catalogNavigation ? catalogLinks : [])].map(
        (link) => (
          <Link
            key={link.href}
            to={link.href}
            onClick={onNavigate}
            className="sidebar-nav__link"
            aria-current={currentPath === link.href ? "page" : undefined}
          >
            <span
              className={`sidebar-nav__icon${link.section === "warehouses" ? " sidebar-nav__icon--warehouse" : ""}`}
              aria-hidden="true"
            >
              {link.icon}
            </span>
            <span className="sidebar-nav__label">{link.label}</span>
          </Link>
        ),
      )}
    </nav>
  );
}
