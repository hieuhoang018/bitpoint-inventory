export type NavigationSection = "items" | "warehouses" | "shelves";

export interface NavigationLink {
  readonly section: NavigationSection;
  readonly label: string;
  /** Real browser href; the app supplies only destinations with usable views. */
  readonly href: string;
}
