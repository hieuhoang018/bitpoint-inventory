export type DemoActionErrorCode =
  | "item-not-found"
  | "warehouse-not-found"
  | "location-required"
  | "warehouse-in-use"
  | "warehouse-count-conflict";

/** Local prerequisite failures only; these do not model backend rejections. */
export class DemoActionError extends Error {
  constructor(
    readonly code: DemoActionErrorCode,
    message: string,
  ) {
    super(message);
    this.name = "DemoActionError";
  }
}
