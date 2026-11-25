import axios from "axios";
import type { ZodType } from "zod";
import { api } from "./client";
import { ApiRequestError } from "./errors";

interface RequestOptions {
  readonly path: string;
  readonly method: "GET" | "POST" | "PATCH" | "DELETE";
  readonly expectedStatus: number;
  readonly response: "json" | "ack";
  readonly body?: unknown;
  readonly params?: URLSearchParams;
  readonly signal?: AbortSignal;
}

export async function requestApi(options: RequestOptions): Promise<unknown> {
  const { path, method, expectedStatus, body, signal } = options;
  const operation = `${method} ${path}`;
  const context = {
    operation,
    userMessage: "The request could not be completed. Please try again.",
  };
  const writing = method !== "GET";
  let response;
  try {
    response = await api.request<string>({
      url: path,
      method,
      data: body,
      // Suppress Axios's default content type so the browser supplies the boundary.
      headers: body instanceof FormData ? { "Content-Type": false } : undefined,
      params: options.params,
      signal,
      responseType: "text",
      transformResponse: [(text: string) => text],
    });
  } catch (error) {
    if (!writing && axios.isCancel(error)) throw error;
    if (axios.isAxiosError(error) && error.response) {
      throw new ApiRequestError(
        { ...context, kind: "http", status: error.response.status },
        writing && error.response.status >= 500,
      );
    }
    const timeout =
      axios.isAxiosError(error) &&
      ["ECONNABORTED", "ETIMEDOUT"].includes(error.code ?? "");
    throw new ApiRequestError(
      { ...context, kind: timeout ? "timeout" : "network" },
      writing,
    );
  }
  if (response.status !== expectedStatus) {
    throw new ApiRequestError(
      { ...context, kind: "http", status: response.status },
      writing,
    );
  }
  if (options.response === "ack") return;
  try {
    return JSON.parse(response.data) as unknown;
  } catch {
    throw invalidResponse(operation);
  }
}

export function invalidResponse(operation: string): ApiRequestError {
  return new ApiRequestError({
    kind: "decode",
    operation,
    fieldPath: null,
    userMessage: "The server response was invalid. Try again.",
  });
}

export function decodeResponse<T>(
  schema: ZodType<T>,
  data: unknown,
  operation: string,
): T {
  const result = schema.safeParse(data);
  if (!result.success) throw invalidResponse(operation);
  return result.data;
}
