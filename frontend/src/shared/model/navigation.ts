export type NavigationSection =
  "items" | "warehouses" | "shelves" | "manufacturers" | "device-types";

export interface NavigationLink {
  readonly section: NavigationSection;
  readonly label: string;
  /** Real browser href; the app supplies only destinations with usable views. */
  readonly href: string;
}
