import type { ReactNode } from 'react';

export type NavigationSection = 'items' | 'warehouses' | 'shelves';

export interface NavigationLink {
  readonly section: NavigationSection;
  readonly label: string;
  /** Real browser href; the app supplies only destinations with usable views. */
  readonly href: string;
}

export interface Breadcrumb {
  readonly label: string;
  /** Omit for the final/current entry; ancestors use native links. */
  readonly href?: string;
}

export interface SidebarNavProps {
  readonly activeSection: NavigationSection | null;
  readonly links: readonly NavigationLink[];
}

export interface BreadcrumbsProps {
  readonly entries: readonly Breadcrumb[];
}

export interface AppShellProps extends SidebarNavProps {
  readonly breadcrumbs: readonly Breadcrumb[];
  readonly children: ReactNode;
}

export interface PageHeaderProps {
  /** Stable target for route focus restoration; the heading has tabIndex=-1. */
  readonly titleId: string;
  readonly title: string;
  readonly description?: string;
  readonly actions?: ReactNode;
}
