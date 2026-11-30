/** Item images use same-origin absolute paths; no external or active URL schemes. */
export function resolvePhotographPath(path: string | null): string | null {
  if (
    !path ||
    !path.startsWith("/") ||
    path.startsWith("//") ||
    // eslint-disable-next-line no-control-regex -- rejecting control characters is the point
    /[\\\u0000-\u001f\u007f]/.test(path)
  )
    return null;
  return path;
}
