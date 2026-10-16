export function formatQuantity(
  quantity: string | null,
  unit: string | null,
): string {
  if (quantity === null) return "Not tracked";
  return unit ? `${quantity} ${unit}` : `${quantity} (unit not set)`;
}
