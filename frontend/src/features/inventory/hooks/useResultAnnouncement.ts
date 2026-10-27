import { useEffect, useState } from "react";

/** Debounce announcements only; local results can render immediately. */
export function useResultAnnouncement(message: string | null): string {
  const [announcement, setAnnouncement] = useState("");
  useEffect(() => {
    const timer = window.setTimeout(() => setAnnouncement(message ?? ""), 300);
    return () => window.clearTimeout(timer);
  }, [message]);
  return message === null ? "" : announcement;
}
