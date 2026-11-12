import { useEffect, useState } from "react";
import type { ApiFailure } from "@/shared/model";

export type CollectionState =
  | { readonly phase: "loading" }
  | { readonly phase: "ready"; readonly data: readonly unknown[] }
  | { readonly phase: "error"; readonly error: ApiFailure };

/** Collection transport only. Feature tickets own record decoding and display. */
export function useCollection(url: string) {
  const [state, setState] = useState<CollectionState>({ phase: "loading" });
  const [attempt, setAttempt] = useState(0);

  useEffect(() => {
    const controller = new AbortController();
    const publish = (next: CollectionState) => {
      if (!controller.signal.aborted) setState(next);
    };
    const failureContext = {
      operation: `GET ${url}`,
      userMessage: "The records could not be loaded. Try again.",
    };

    async function load() {
      let response: Response;
      try {
        response = await fetch(url, { signal: controller.signal });
      } catch {
        publish({
          phase: "error",
          error: { ...failureContext, kind: "network" },
        });
        return;
      }

      if (!response.ok) {
        publish({
          phase: "error",
          error: { ...failureContext, kind: "http", status: response.status },
        });
        return;
      }

      try {
        const data: unknown = await response.json();
        if (!Array.isArray(data)) throw new Error("Expected a collection");
        publish({ phase: "ready", data });
      } catch {
        publish({
          phase: "error",
          error: { ...failureContext, kind: "decode", fieldPath: null },
        });
      }
    }

    void load();
    return () => controller.abort();
  }, [url, attempt]);

  function retry() {
    setState({ phase: "loading" });
    setAttempt((value) => value + 1);
  }

  return { state, retry };
}
