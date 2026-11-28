// Finnish collation keeps å, ä and ö as separate letters after z.
const collator = new Intl.Collator("fi", {
  numeric: true,
  sensitivity: "base",
});

/** Numeric display order must not collapse distinct labels such as 03 and 3. */
export function compareInventoryLabels(left: string, right: string): number {
  return (
    collator.compare(left, right) || (left < right ? -1 : left > right ? 1 : 0)
  );
}
