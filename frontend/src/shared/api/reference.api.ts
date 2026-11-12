import {
  referenceCreateSchema,
  referenceReadSchema,
  type ReferenceKind,
  type ReferenceCreateValues,
} from "@/shared/utils/schemas/reference.schema";
import { requestApi, decodeResponse } from "./request";
import { ApiRequestError } from "./errors";

export async function getReferences(kind: ReferenceKind, signal?: AbortSignal) {
  return decodeResponse(
    referenceReadSchema.array(),
    await requestApi({
      path: `/${kind}`,
      method: "GET",
      expectedStatus: 200,
      response: "json",
      signal,
    }),
    `list ${kind}`,
  );
}
export async function createReference(
  kind: ReferenceKind,
  values: ReferenceCreateValues,
): Promise<void> {
  try {
    await requestApi({
      path: `/${kind}`,
      method: "POST",
      expectedStatus: 201,
      response: "ack",
      body: referenceCreateSchema.parse(values),
    });
  } catch (error) {
    if (
      error instanceof ApiRequestError &&
      error.failure.kind === "http" &&
      error.failure.status === 409
    ) {
      throw new ApiRequestError({
        ...error.failure,
        userMessage: "This name already exists. Choose another name.",
      });
    }
    throw error;
  }
}
