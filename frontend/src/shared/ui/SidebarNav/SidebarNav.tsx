import { isPlainLeftClick } from "@/shared/lib/isPlainLeftClick";
import type { NavigationLink } from "@/shared/model";
import "./SidebarNav.css";

interface SidebarLink extends NavigationLink {
  readonly icon: string;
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

export interface SidebarNavProps {
  readonly currentPath: string;
  readonly onNavigate: (href: string) => void;
}

export function SidebarNav({ currentPath, onNavigate }: SidebarNavProps) {
  return (
    <nav aria-label="Main navigation" className="sidebar-nav">
      {sidebarLinks.map((link) => (
        <a
          key={link.href}
          href={link.href}
          onClick={(event) => {
            if (!isPlainLeftClick(event)) return;
            event.preventDefault();
            onNavigate(link.href);
          }}
          className="sidebar-nav__link"
          aria-current={currentPath === link.href ? "page" : undefined}
        >
          <span className="sidebar-nav__icon" aria-hidden="true">
            {link.icon}
          </span>
          <span className="sidebar-nav__label">{link.label}</span>
        </a>
      ))}
    </nav>
  );
}
