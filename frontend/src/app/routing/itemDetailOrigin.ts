import type { Location } from "react-router";

/** Captured only by an app-owned link; history state alone cannot create an origin. */
export interface ItemDetailOrigin {
  readonly session: string;
  readonly token: string;
  readonly itemPath: string;
  readonly url: string;
  readonly background: Location;
  readonly scrollX: number;
  readonly scrollY: number;
  readonly returnFocusId: string;
}

export function resolveItemDetailOrigin(
  state: unknown,
  session: string,
  knownOrigins: ReadonlyMap<string, ItemDetailOrigin>,
  pathname: string,
): ItemDetailOrigin | null {
  if (!state || typeof state !== "object" || !("itemDetailOrigin" in state))
    return null;
  const value = state.itemDetailOrigin;
  if (
    !value ||
    typeof value !== "object" ||
    !("session" in value) ||
    !("token" in value)
  )
    return null;
  if (value.session !== session || typeof value.token !== "string") return null;
  const origin = knownOrigins.get(value.token);
  // Return only our captured data, never URLs, coordinates or selectors from history.
  return origin?.session === session &&
    (origin.itemPath === pathname || `${origin.itemPath}/edit` === pathname)
    ? origin
    : null;
}
