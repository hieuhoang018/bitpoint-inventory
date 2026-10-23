import { useEffect, useRef } from "react";
import { useBlocker } from "react-router";

export function useItemEditGuard(dirty: boolean, protectedOperation: boolean) {
  const released = useRef(false);
  const returnFocus = useRef<HTMLElement | null>(null);
  const blocker = useBlocker(() => {
    const blocked = !released.current && (dirty || protectedOperation);
    if (blocked)
      returnFocus.current =
        document.activeElement instanceof HTMLElement
          ? document.activeElement
          : null;
    return blocked;
  });

  useEffect(() => {
    if (!dirty && !protectedOperation) return;
    const beforeUnload = (event: BeforeUnloadEvent) => {
      if (released.current) return;
      event.preventDefault();
      event.returnValue = "";
    };
    window.addEventListener("beforeunload", beforeUnload);
    return () => window.removeEventListener("beforeunload", beforeUnload);
  }, [dirty, protectedOperation]);

  return {
    blocker,
    returnFocus,
    release: () => {
      released.current = true;
    },
  };
}
