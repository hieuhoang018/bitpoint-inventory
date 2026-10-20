import { useRef, useState, type MouseEvent } from "react";
import { useLocation, useNavigate } from "react-router";
import { isPlainLeftClick } from "@/shared/lib/isPlainLeftClick";
import { hrefForRoute, matchAppRoute } from "./routes";
import { resolveItemDetailOrigin, type ItemDetailOrigin } from "./itemDetailOrigin";

export function useItemDetailNavigation() {
  const location = useLocation();
  const navigate = useNavigate();
  const [session] = useState(() => crypto.randomUUID());
  const knownOrigins = useRef(new Map<string, ItemDetailOrigin>());
  const route = matchAppRoute(location.pathname);
  const origin = route.name === "item-detail" || route.name === "item-edit"
    ? resolveItemDetailOrigin(location.state, session, knownOrigins.current, location.pathname)
    : null;

  function openItem(event: MouseEvent<HTMLAnchorElement>, itemId: string) {
    if (!isPlainLeftClick(event) || event.currentTarget.hasAttribute("download") ||
        (event.currentTarget.target && event.currentTarget.target !== "_self")) return;
    // Only the implemented inventory collection can establish a background today.
    if (route.name !== "items") return;
    const itemPath = hrefForRoute({ name: "item-detail", itemId });
    const captured: ItemDetailOrigin = {
      session,
      token: crypto.randomUUID(),
      itemPath,
      url: location.pathname + location.search + location.hash,
      background: { ...location, state: null },
      scrollX: window.scrollX,
      scrollY: window.scrollY,
      returnFocusId: event.currentTarget.id,
    };
    // Keep a private snapshot; state may be forged, restored on reload, or edited.
    knownOrigins.current.set(captured.token, { ...captured, background: { ...captured.background } });
    event.preventDefault();
    void navigate(itemPath, { state: { itemDetailOrigin: captured } });
  }

  function closeItem() {
    if (origin) void navigate(-1);
    else void navigate("/items", { replace: true });
  }

  function editItem() {
    if (route.name !== "item-detail") return;
    void navigate(hrefForRoute({ name: "item-edit", itemId: route.itemId }), {
      replace: true, state: origin ? { itemDetailOrigin: origin } : null,
    });
  }

  function returnToDetail() {
    if (route.name !== "item-edit") return;
    void navigate(hrefForRoute({ name: "item-detail", itemId: route.itemId }), {
      replace: true, state: origin ? { itemDetailOrigin: origin } : null,
    });
  }

  return { location, origin, backgroundLocation: origin?.background ?? location, openItem, closeItem, editItem, returnToDetail };
}
