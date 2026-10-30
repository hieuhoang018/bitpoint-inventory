const collator = new Intl.Collator("en", {
  numeric: true,
  sensitivity: "base",
});

/** Numeric display order must not collapse distinct labels such as 03 and 3. */
export function compareInventoryLabels(left: string, right: string): number {
  return (
    collator.compare(left, right) || (left < right ? -1 : left > right ? 1 : 0)
  );
}
