import { useId, useRef, useState, type KeyboardEvent } from 'react';
import type { AppShellProps, BreadcrumbsProps, PageHeaderProps, SidebarNavProps } from './shell';
import './shell.css';

export function SidebarNav({ activeSection, links }: SidebarNavProps) {
  return (
    <nav aria-label="Main navigation" className="sidebar-nav">
      {links.length === 0 ? (
        <p className="sidebar-nav__unavailable">Inventory pages are not available yet.</p>
      ) : (
        <ul className="sidebar-nav__list">
          {links.map((link) => (
            <li key={link.section}>
              <a
                className="sidebar-nav__link"
                href={link.href}
                aria-current={link.section === activeSection ? 'page' : undefined}
              >
                {link.label}
              </a>
            </li>
          ))}
        </ul>
      )}
    </nav>
  );
}

export function Breadcrumbs({ entries }: BreadcrumbsProps) {
  if (entries.length === 0) return null;

  return (
    <nav aria-label="Breadcrumb">
      <ol className="breadcrumbs">
        {entries.map((entry, index) => (
          <li key={`${index}:${entry.label}`}>
            {index > 0 && <span className="breadcrumbs__separator" aria-hidden="true">/</span>}
            {entry.href && index < entries.length - 1 ? (
              <a href={entry.href}>{entry.label}</a>
            ) : (
              <span aria-current={index === entries.length - 1 ? 'page' : undefined}>{entry.label}</span>
            )}
          </li>
        ))}
      </ol>
    </nav>
  );
}

export function PageHeader({ titleId, title, description, actions }: PageHeaderProps) {
  return (
    <div className="page-header">
      <div className="page-header__text">
        <h1 id={titleId} tabIndex={-1}>{title}</h1>
        {description && <p className="text-muted">{description}</p>}
      </div>
      {actions && <div className="page-header__actions">{actions}</div>}
    </div>
  );
}

/** Layout only: no route parsing, request ownership, or link interception. */
export function AppShell({ activeSection, links, breadcrumbs, children }: AppShellProps) {
  const navigationId = useId();
  const mainId = useId();
  const [navigationOpen, setNavigationOpen] = useState(false);
  const toggleRef = useRef<HTMLButtonElement>(null);

  function handleNavigationKeyDown(event: KeyboardEvent<HTMLElement>) {
    if (event.key === 'Escape' && navigationOpen) {
      event.stopPropagation();
      setNavigationOpen(false);
      toggleRef.current?.focus();
    }
  }

  return (
    <>
      <a className="skip-link" href={`#${mainId}`}>Skip to content</a>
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
            {navigationOpen ? 'Close navigation' : 'Menu'}
          </button>
        </div>
        <aside
          id={navigationId}
          className="app-shell__sidebar"
          onKeyDown={handleNavigationKeyDown}
        >
          <div className="app-shell__brand">
            <span className="app-shell__brand-mark" aria-hidden="true">BP</span>
            <span>BitPoint<br />Inventory</span>
          </div>
          <SidebarNav activeSection={activeSection} links={links} />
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
