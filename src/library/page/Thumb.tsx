import { useEffect, useState } from "react";

import { makeThumb, readThumb } from "../shelf";

/** Pictures still to be made: one at a time, so the list stays quick. */
let queue: Promise<unknown> = Promise.resolve();
const oneAtATime = <T,>(job: () => Promise<T>): Promise<T> => {
  const next = queue.then(job, job);
  queue = next.catch(() => {});
  return next;
};

/**
 * GT-44: a saved board's small picture, read from the save folder. A copy
 * with no picture yet gets one now (made here, written beside it); until
 * then, a plain dark tile with the day. A picture that can't be drawn (read
 * while the whiteboard was still writing it) shows the tile too.
 */
export function Thumb({ file, has, day }: { file: string; has: boolean; day: string }) {
  const [url, setUrl] = useState<string | null>(null);
  useEffect(() => {
    let gone = false;
    let made: string | null = null;
    void (has ? readThumb(file) : oneAtATime(() => (gone ? Promise.resolve(null) : makeThumb(file)))).then((blob) => {
      if (!blob || gone) return;
      made = URL.createObjectURL(blob);
      setUrl(made);
    });
    return () => {
      gone = true;
      if (made) URL.revokeObjectURL(made);
    };
  }, [file, has]);
  return url ? (
    <img className="lib-thumb" src={url} alt="" data-testid="saved-board-picture" data-state="picture" onError={() => setUrl(null)} />
  ) : (
    <span className="lib-thumb lib-thumb--tile" data-testid="saved-board-picture" data-state="tile">
      {day}
    </span>
  );
}
