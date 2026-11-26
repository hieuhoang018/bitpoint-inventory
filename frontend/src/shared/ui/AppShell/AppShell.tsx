import {
  useId,
  useRef,
  useState,
  type KeyboardEvent,
  type ReactNode,
} from "react";
import {
  Breadcrumbs,
  type Breadcrumb,
} from "@/shared/ui/Breadcrumbs/Breadcrumbs";
import {
  SidebarNav,
  type SidebarNavProps,
} from "@/shared/ui/SidebarNav/SidebarNav";
import "./AppShell.css";

export interface AppShellProps extends SidebarNavProps {
  readonly breadcrumbs: readonly Breadcrumb[];
  readonly children: ReactNode;
}

/** Layout only: no route parsing, request ownership, or link interception. */
export function AppShell({
  currentPath,
  catalogNavigation,
  breadcrumbs,
  children,
}: AppShellProps) {
  const navigationId = useId();
  const mainId = useId();
  const [navigationOpen, setNavigationOpen] = useState(false);
  const toggleRef = useRef<HTMLButtonElement>(null);

  function handleNavigationKeyDown(event: KeyboardEvent<HTMLElement>) {
    if (event.key === "Escape" && navigationOpen) {
      event.stopPropagation();
      setNavigationOpen(false);
      toggleRef.current?.focus();
    }
  }

  function handleMenuClose() {
    setNavigationOpen(false);
    if (navigationOpen) toggleRef.current?.focus();
  }

  return (
    <>
      <a className="skip-link" href={`#${mainId}`}>
        Skip to content
      </a>
      <div className="app-shell" data-navigation-open={navigationOpen}>
        <div className="app-shell__compact-header">
          <span className="app-shell__compact-brand">BitPoint Inventory</span>
          <button
            ref={toggleRef}
            className="app-shell__navigation-toggle"
            type="button"
            aria-expanded={navigationOpen}
            aria-controls={navigationId}
            onClick={() => setNavigationOpen((open) => !open)}
            onKeyDown={handleNavigationKeyDown}
          >
            {navigationOpen ? "Close navigation" : "Menu"}
          </button>
        </div>
        <aside
          id={navigationId}
          className="app-shell__sidebar"
          onKeyDown={handleNavigationKeyDown}
        >
          <div className="app-shell__brand">
            <span className="app-shell__brand-mark" aria-hidden="true">
              BP
            </span>
            <span>
              BitPoint
              <br />
              Inventory
            </span>
          </div>
          <SidebarNav
            catalogNavigation={catalogNavigation}
            currentPath={currentPath}
            onNavigate={handleMenuClose}
          />
        </aside>
        <div className="app-shell__workspace">
          <header className="app-shell__header">
            <Breadcrumbs entries={breadcrumbs} />
          </header>
          <main id={mainId} className="app-shell__main" tabIndex={-1}>
            {children}
          </main>
        </div>
      </div>
    </>
  );
}
