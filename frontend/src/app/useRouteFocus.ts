import { useEffect } from "react";

/** After each route change: update the document title, focus the page heading, scroll to top. */
export function useRouteFocus(pathname: string, pageTitle: string) {
  useEffect(() => {
    document.title = `${pageTitle} — BitPoint Inventory`;
    document.querySelector<HTMLElement>("main h1")?.focus();
    window.scrollTo(0, 0);
  }, [pathname, pageTitle]);
}
