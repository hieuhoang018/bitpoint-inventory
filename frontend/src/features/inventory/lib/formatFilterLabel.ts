/** Make otherwise invisible exact labels distinguishable in controls and criteria. */
export function formatFilterLabel(value: string): string {
  return value === "" || value.trim() !== value ? JSON.stringify(value) : value;
}
