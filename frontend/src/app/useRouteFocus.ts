import { useEffect, useRef } from "react";
import type { Location } from "react-router";
import type { ItemDetailOrigin } from "./routing/itemDetailOrigin";

/** Keep modal focus intact and restore the origin; standalone entries focus their heading. */
export function useRouteFocus(
  location: Location,
  pageTitle: string,
  origin: ItemDetailOrigin | null,
  formOpen = false,
) {
  const previousOrigin = useRef<ItemDetailOrigin | null>(null);
  useEffect(() => {
    document.title = `${pageTitle} — BitPoint Inventory`;
  }, [pageTitle]);
  useEffect(() => {
    const previous = previousOrigin.current;
    previousOrigin.current = origin;
    if (origin || formOpen) return; // Native dialog owns its focus; leave the background in place.
    if (
      previous &&
      location.key === previous.background.key &&
      location.pathname + location.search + location.hash === previous.url
    ) {
      window.scrollTo(previous.scrollX, previous.scrollY);
      (
        document.getElementById(previous.returnFocusId) ??
        document.querySelector<HTMLElement>("main h1")
      )?.focus({ preventScroll: true });
    } else {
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
    formOpen,
  ]);
}
