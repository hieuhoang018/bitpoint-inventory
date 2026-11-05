/** Common utility functions used across the app */

/**
 *
 * @param id id as string
 * @returns True for valid ID, false for invalid ID.
 */
function isValidId(id: string): boolean {
  return typeof id === "string" && /^[1-9]\d*$/.test(id);
}


export {
    isValidId
}