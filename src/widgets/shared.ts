import { useSyncExternalStore } from "react";

// Small values kept in this browser and shared by every widget on the page (GT-80, GT-81).

export function read<T>(key: string, or: T): T {
  try {
    return (JSON.parse(localStorage.getItem(key) ?? "null") as T | null) ?? or;
  } catch {
    return or;
  }
}
export function write(key: string, v: unknown) {
  try {
    localStorage.setItem(key, JSON.stringify(v));
  } catch {
    // Storage full: kept for this visit only.
  }
}

/** A value shared by every widget on the page. */
export function shared<T>(first: () => T) {
  let v: T | undefined;
  const subs = new Set<() => void>();
  const get = (): T => (v ??= first());
  return {
    get,
    set(next: T) {
      v = next;
      subs.forEach((f) => f());
    },
    use: () =>
      useSyncExternalStore((f) => {
        subs.add(f);
        return () => void subs.delete(f);
      }, get),
  };
}
