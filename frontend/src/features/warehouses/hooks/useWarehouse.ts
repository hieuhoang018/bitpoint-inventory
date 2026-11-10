import { useEffect, useState } from "react";
import type { ApiFailure, WarehouseView } from "@/shared/model";
import { getWarehouse, WarehouseApiError } from "../api/warehouseApi";

type WarehouseState =
  | { readonly phase: "loading" }
  | { readonly phase: "ready"; readonly data: WarehouseView }
  | { readonly phase: "error"; readonly error: ApiFailure };

/** A form owns one fresh detail read; collection updates never reset its draft. */
export function useWarehouse(id: string) {
  const [state, setState] = useState<WarehouseState>({ phase: "loading" });
  const [attempt, setAttempt] = useState(0);
  useEffect(() => {
    const controller = new AbortController();
    void getWarehouse(id, controller.signal)
      .then((data) => {
        if (!controller.signal.aborted) setState({ phase: "ready", data });
      })
      .catch((error: unknown) => {
        if (!controller.signal.aborted)
          setState({
            phase: "error",
            error:
              error instanceof WarehouseApiError
                ? error.failure
                : {
                    kind: "decode",
                    operation: "readWarehouse",
                    fieldPath: null,
                    userMessage:
                      "The warehouse response could not be read. Try again.",
                  },
          });
      });
    return () => controller.abort();
  }, [id, attempt]);
  return {
    state,
    retry: () => {
      setState({ phase: "loading" });
      setAttempt((value) => value + 1);
    },
  };
}
