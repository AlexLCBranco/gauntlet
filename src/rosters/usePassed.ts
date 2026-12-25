import { useEffect, useState } from "react";

/** Whether `tip` has passed; turns true by itself when it does. */
export function usePassed(tip: number): boolean {
  const [, look] = useState(0);
  const passed = tip > 0 && Date.now() >= tip;
  useEffect(() => {
    if (!tip || passed) return;
    let t: ReturnType<typeof setTimeout>;
    // a timer can't wait longer than about 24 days
    const wait = () => (t = setTimeout(() => (Date.now() >= tip ? look((n) => n + 1) : wait()), Math.min(tip - Date.now(), 86_400_000)));
    wait();
    // a sleeping computer's timers are late
    const seen = () => Date.now() >= tip && look((n) => n + 1);
    document.addEventListener("visibilitychange", seen);
    return () => {
      clearTimeout(t);
      document.removeEventListener("visibilitychange", seen);
    };
  }, [tip, passed]);
  return passed;
}
