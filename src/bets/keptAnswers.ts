// Pure but for localStorage; tested in betsDay.test.ts and ladder.test.ts. bettracker's last answers kept in this browser (a day's
// bets, GT-27; a ladder, GT-79), so a widget draws at once and still has something to show when bettracker does not answer.

/** The answer kept under `prefix` + `key`, whatever it is (the caller checks it), or null. */
export function keptAnswer(prefix: string, key: string, storage: Pick<Storage, "getItem"> = localStorage): unknown {
  try {
    const v = JSON.parse(storage.getItem(prefix + key) ?? "null") as { answer?: unknown } | null;
    return v && typeof v === "object" ? (v.answer ?? null) : null;
  } catch {
    return null;
  }
}

/** Keeps an answer; past `most` under this prefix, the ones kept longest ago are dropped. */
export function keepAnswer(prefix: string, key: string, answer: unknown, most: number, now: number = Date.now(), storage: Storage = localStorage): void {
  try {
    storage.setItem(prefix + key, JSON.stringify({ at: now, answer }));
    const keys: string[] = [];
    for (let i = 0; i < storage.length; i++) {
      const k = storage.key(i);
      if (k?.startsWith(prefix)) keys.push(k);
    }
    if (keys.length <= most) return;
    const at = (k: string) => {
      try {
        return Number((JSON.parse(storage.getItem(k) ?? "{}") as { at?: number }).at) || 0;
      } catch {
        return 0;
      }
    };
    const oldest = keys.map((k) => ({ k, at: at(k) })).sort((a, b) => a.at - b.at);
    for (const { k } of oldest.slice(0, keys.length - most)) storage.removeItem(k);
  } catch {
    // Storage full: the answer just isn't kept.
  }
}
