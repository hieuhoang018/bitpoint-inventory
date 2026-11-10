import { z } from "zod";
import type { ApiFailure, WarehouseView } from "@/shared/model";
import {
  warehouseCreateSchema,
  warehouseIdSchema,
  warehousePatchSchema,
  warehouseReadSchema,
  type WarehouseRead,
} from "@/shared/utils/schemas/warehouse.schema";

export class WarehouseApiError extends Error {
  constructor(
    readonly failure: ApiFailure,
    readonly uncertain = false,
  ) {
    super(failure.userMessage);
    this.name = "WarehouseApiError";
  }
}

function toView(record: WarehouseRead): WarehouseView {
  return {
    id: record.id,
    name: record.name,
    location: record.location,
    reportedItemCount: record.itemCount,
  };
}

export function decodeWarehouseCollection(
  data: unknown,
): readonly WarehouseView[] {
  return z.array(warehouseReadSchema).parse(data).map(toView);
}

async function request(
  path: string,
  method: "GET" | "POST" | "PATCH",
  body?: unknown,
  signal?: AbortSignal,
): Promise<unknown> {
  const controller = new AbortController();
  const abort = () => controller.abort();
  signal?.addEventListener("abort", abort, { once: true });
  if (signal?.aborted) controller.abort();
  let timedOut = false;
  const timeout = window.setTimeout(() => {
    timedOut = true;
    controller.abort();
  }, 30_000);
  const context = {
    operation: `${method} warehouse`,
    userMessage:
      "The warehouse request could not be completed. Your entries have been kept.",
  };
  const writing = method !== "GET";
  try {
    let response: Response;
    try {
      response = await fetch(path, {
        method,
        signal: controller.signal,
        ...(body === undefined
          ? {}
          : {
              headers: { "Content-Type": "application/json" },
              body: JSON.stringify(body),
            }),
      });
    } catch {
      throw new WarehouseApiError(
        { ...context, kind: timedOut ? "timeout" : "network" },
        writing,
      );
    }
    const expected = method === "POST" ? 201 : 200;
    if (response.status !== expected) {
      throw new WarehouseApiError(
        { ...context, kind: "http", status: response.status },
        writing && (response.status >= 500 || response.ok),
      );
    }
    // An acknowledgement is enough; mutation responses need not contain a record.
    if (writing) return;
    try {
      return await response.json();
    } catch {
      throw new WarehouseApiError({
        ...context,
        kind: "decode",
        fieldPath: null,
      });
    }
  } finally {
    window.clearTimeout(timeout);
    signal?.removeEventListener("abort", abort);
  }
}

export async function getWarehouse(
  id: string,
  signal?: AbortSignal,
): Promise<WarehouseView> {
  const warehouseId = warehouseIdSchema.parse(id);
  const data = await request(
    `/api/warehouses/${warehouseId}`,
    "GET",
    undefined,
    signal,
  );
  const result = warehouseReadSchema.safeParse(data);
  if (!result.success || result.data.id !== warehouseId)
    throw new WarehouseApiError({
      kind: "decode",
      operation: "readWarehouse",
      userMessage: "The warehouse response was invalid. Try again.",
      fieldPath: null,
    });
  return toView(result.data);
}

export async function createWarehouse(values: unknown): Promise<void> {
  await request("/api/warehouses", "POST", warehouseCreateSchema.parse(values));
}

export async function updateWarehouse(
  id: string,
  values: unknown,
): Promise<void> {
  const warehouseId = warehouseIdSchema.parse(id);
  await request(
    `/api/warehouses/${warehouseId}`,
    "PATCH",
    warehousePatchSchema.parse(values),
  );
}
