import { useEffect, useRef } from "react";
import type { Location } from "react-router";
import type { ItemDetailOrigin } from "./routing/itemDetailOrigin";

/** Keep modal focus intact and restore the origin; pages focus their heading. */
export function useRouteFocus(
  location: Location,
  pageTitle: string,
  origin: ItemDetailOrigin | null,
  modalOpen = false,
) {
  const previousOrigin = useRef<ItemDetailOrigin | null>(null);
  const previousPage = useRef<{ pathname: string; modalOpen: boolean } | null>(
    null,
  );
  useEffect(() => {
    document.title = `${pageTitle} — BitPoint Inventory`;
  }, [pageTitle]);
  useEffect(() => {
    const previous = previousOrigin.current;
    const page = previousPage.current;
    previousOrigin.current = origin;
    previousPage.current = { pathname: location.pathname, modalOpen };
    if (origin || modalOpen) return; // Native dialog owns its focus; leave the background in place.
    if (
      previous &&
      location.pathname + location.search + location.hash === previous.url
    ) {
      window.scrollTo(previous.scrollX, previous.scrollY);
      (
        document.getElementById(previous.returnFocusId) ??
        document.querySelector<HTMLElement>("main h1")
      )?.focus({ preventScroll: true });
    } else {
      // Committing filters/sorting or traversing their history keeps control focus
      // and scroll. Page entries and returns from direct modals still focus h1.
      if (page?.pathname === location.pathname && !page.modalOpen) return;
      document
        .querySelector<HTMLElement>("main h1")
        ?.focus({ preventScroll: true });
      window.scrollTo(0, 0);
    }
  }, [
    location.key,
    location.pathname,
    location.search,
    location.hash,
    origin,
    modalOpen,
  ]);
}
