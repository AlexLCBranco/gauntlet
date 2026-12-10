import { lazy, type ComponentType, type LazyExoticComponent } from "react";

// GT-36: a widget's code, loaded with the first widget of its kind a page shows, that can be loaded again.
// React's lazy() keeps a failed load for good, so its widget's "Try again" drew the same crash forever. `get()`
// gives the component; `retry()` (the crash screen's "Try again") starts a new load when the last one failed.
//
// Why loads fail (found for GT-36, 2026-12-10): each deploy gives the widgets' code files new names, and the live
// site keeps only the newest. A tab opened before a deploy asks for the old name, gets 404, and the widget fails.
// Only a reload of the page fixes that: isOldCode() tells the crash screen to say so (WidgetBoundary.tsx).

// eslint-disable-next-line @typescript-eslint/no-explicit-any -- React.lazy takes any component
export interface RetryableLazy<T extends ComponentType<any>> {
  get(): LazyExoticComponent<T>;
  /** After a failed load: the next get() loads it again. Nothing when it loaded (or is loading). */
  retry(): void;
}

// eslint-disable-next-line @typescript-eslint/no-explicit-any -- as above
export function retryableLazy<T extends ComponentType<any>>(load: () => Promise<{ default: T }>): RetryableLazy<T> {
  let failed = false;
  const make = () =>
    lazy(() =>
      load().catch((e: unknown) => {
        failed = true;
        throw e;
      }),
    );
  let cur = make();
  return {
    get: () => cur,
    retry() {
      if (!failed) return;
      failed = false;
      cur = make();
    },
  };
}

/** The error of a page whose code is older than the site's (a code file that is gone): only a reload helps. */
export function isOldCode(error: unknown): boolean {
  const text = error instanceof Error ? `${error.name} ${error.message}` : String(error);
  return /dynamically imported module|Importing a module script failed|Unable to preload CSS|Failed to load module script|ChunkLoadError/i.test(text);
}
