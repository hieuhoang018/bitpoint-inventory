import { useEffect, useRef } from "react";
import { useBlocker } from "react-router";

export function useFormExit(dirty: boolean) {
  const completed = useRef(false);
  const blocker = useBlocker(() => dirty && !completed.current);
  useEffect(() => {
    if (!dirty) return;
    const beforeUnload = (event: BeforeUnloadEvent) => {
      if (completed.current) return;
      event.preventDefault();
      event.returnValue = "";
    };
    window.addEventListener("beforeunload", beforeUnload);
    return () => window.removeEventListener("beforeunload", beforeUnload);
  }, [dirty]);
  return {
    blocked: blocker.state === "blocked",
    keepEditing: () => blocker.reset?.(),
    discard: () => blocker.proceed?.(),
    complete: (navigate: () => void) => {
      completed.current = true;
      navigate();
    },
  };
}
