import type { ComponentProps } from "react";
import type { CatalogOption } from "@/features/reference-data/reference.queries";
export function ItemCatalogSelect({
  options,
  currentValue,
  currentName,
  ...props
}: ComponentProps<"select"> & {
  readonly options: readonly CatalogOption[];
  readonly currentValue?: string;
  readonly currentName?: string | null;
}) {
  const missing =
    currentValue && !options.some((option) => option.id === currentValue);
  return (
    <select {...props} value={currentValue ?? ""}>
      <option value="">
        {!currentValue && currentName
          ? `${currentName} (current selection unresolved)`
          : "Not set"}
      </option>
      {missing && (
        <option value={currentValue}>
          {currentName || "Current selection"} (unavailable)
        </option>
      )}
      {options.map((option) => (
        <option key={option.id} value={option.id}>
          {option.name}
        </option>
      ))}
    </select>
  );
}
