import { useEffect, useRef } from "react";
import { useBlocker } from "react-router";

export function useFormExit(dirty: boolean, locked = false) {
  const completed = useRef(false);
  const blocker = useBlocker(() => (dirty || locked) && !completed.current);
  const currentBlocker = useRef(blocker);
  useEffect(() => {
    currentBlocker.current = blocker;
  }, [blocker]);
  useEffect(() => {
    if (!dirty && !locked) return;
    const beforeUnload = (event: BeforeUnloadEvent) => {
      if (completed.current) return;
      event.preventDefault();
      event.returnValue = "";
    };
    window.addEventListener("beforeunload", beforeUnload);
    return () => window.removeEventListener("beforeunload", beforeUnload);
  }, [dirty, locked]);
  return {
    locked,
    blocked: blocker.state === "blocked",
    keepEditing: () => blocker.reset?.(),
    discard: () => {
      if (!locked) blocker.proceed?.();
    },
    complete: (navigate: () => void) => {
      completed.current = true;
      currentBlocker.current.reset?.();
      navigate();
    },
  };
}
