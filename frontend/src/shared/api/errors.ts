import type { ApiFailure } from "@/shared/model";

export class ApiRequestError extends Error {
  constructor(
    readonly failure: ApiFailure,
    readonly uncertain = false,
  ) {
    super(failure.userMessage);
    this.name = "ApiRequestError";
  }
}
