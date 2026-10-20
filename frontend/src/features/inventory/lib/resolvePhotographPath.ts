/** Demo images use same-origin absolute paths; no external or active URL schemes. */
export function resolvePhotographPath(path: string | null): string | null {
  if (!path || !path.startsWith("/") || path.startsWith("//") || /[\\\u0000-\u001f\u007f]/.test(path)) return null;
  return path;
}
