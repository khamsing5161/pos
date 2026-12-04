import { useEffect, useMemo, useState } from "react";

const KEY = "flowpos-notifications-v1";
/** A notification hides on its own this long after it first appeared. */
export const NOTIFICATION_TTL = 24 * 60 * 60 * 1000;

type Seen = Record<string, { at: number; read?: true }>;

const load = (): Seen => {
  try {
    const value = JSON.parse(localStorage.getItem(KEY) || "{}");
    return value && typeof value === "object" ? value : {};
  } catch {
    return {};
  }
};

/**
 * Remembers when each notification first appeared and whether it was opened.
 * `activeKeys` are the notifications whose condition is true right now. A notification is
 * shown until it is opened or 24 hours have passed. When its condition clears, its record is
 * dropped, so if the problem happens again later it shows up as a new notification.
 */
export default function useNotificationState(activeKeys: string[]) {
  const [seen, setSeen] = useState<Seen>(load);
  const [now, setNow] = useState(() => Date.now());

  // Re-check expiry every minute while the app is open.
  useEffect(() => {
    const timer = window.setInterval(() => setNow(Date.now()), 60_000);
    return () => window.clearInterval(timer);
  }, []);

  const signature = activeKeys.join("|");

  // Stamp new notifications and forget the ones whose condition has cleared.
  useEffect(() => {
    setSeen((prev) => {
      const at = Date.now();
      const next: Seen = {};
      let changed = false;
      for (const key of activeKeys) {
        next[key] = prev[key] ?? { at };
        if (!prev[key]) changed = true;
      }
      if (Object.keys(prev).length !== activeKeys.length) changed = true;
      return changed ? next : prev;
    });
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [signature]);

  useEffect(() => {
    try {
      localStorage.setItem(KEY, JSON.stringify(seen));
    } catch {
      // Storage full or blocked: notifications still work for this session.
    }
  }, [seen]);

  const isVisible = useMemo(
    () => (key: string) => {
      const record = seen[key];
      if (!record) return true; // just appeared, stamped on the next effect
      return !record.read && now - record.at < NOTIFICATION_TTL;
    },
    [seen, now]
  );

  const markRead = (keys: string[]) =>
    setSeen((prev) => {
      const next = { ...prev };
      for (const key of keys) next[key] = { at: prev[key]?.at ?? Date.now(), read: true };
      return next;
    });

  return { isVisible, markRead };
}
