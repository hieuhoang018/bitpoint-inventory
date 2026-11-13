import {
  referenceCreateSchema,
  referenceIdSchema,
  referenceReadSchemas,
  type ReferenceKind,
  type ReferenceCreateValues,
} from "@/shared/utils/schemas/reference.schema";
import { requestApi, decodeResponse } from "./request";

export async function getReferences(kind: ReferenceKind, signal?: AbortSignal) {
  return decodeResponse(
    referenceReadSchemas[kind].array(),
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
  await requestApi({
    path: `/${kind}`,
    method: "POST",
    expectedStatus: 201,
    response: "ack",
    body: referenceCreateSchema.parse(values),
  });
}

export async function updateReference(
  kind: ReferenceKind,
  id: string,
  values: ReferenceCreateValues,
): Promise<void> {
  await requestApi({
    path: `/${kind}/${referenceIdSchema.parse(id)}`,
    method: "PATCH",
    expectedStatus: 200,
    response: "ack",
    body: referenceCreateSchema.parse(values),
  });
}
export async function deleteReference(
  kind: ReferenceKind,
  id: string,
): Promise<void> {
  await requestApi({
    path: `/${kind}/${referenceIdSchema.parse(id)}`,
    method: "DELETE",
    expectedStatus: 204,
    response: "ack",
  });
}
