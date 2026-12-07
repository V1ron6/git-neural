import { useCallback, useState } from "react";

/** useState persisted to localStorage (JSON). Falls back silently when storage is unavailable. */
export function usePref<T>(key: string, initial: T): [T, (v: T | ((prev: T) => T)) => void] {
  const [value, setValue] = useState<T>(() => {
    try {
      const raw = localStorage.getItem(key);
      return raw === null ? initial : (JSON.parse(raw) as T);
    } catch {
      return initial;
    }
  });
  const set = useCallback(
    (next: T | ((prev: T) => T)) => {
      setValue((prev) => {
        const v = typeof next === "function" ? (next as (p: T) => T)(prev) : next;
        try {
          localStorage.setItem(key, JSON.stringify(v));
        } catch {
          /* storage unavailable */
        }
        return v;
      });
    },
    [key],
  );
  return [value, set];
}

/** True when the viewport is narrower than Tailwind's `md` breakpoint (evaluated once). */
export const isNarrowViewport = () => typeof window !== "undefined" && window.innerWidth < 768;
