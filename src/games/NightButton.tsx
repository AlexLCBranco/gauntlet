import { lazy, Suspense, useCallback, useEffect, useRef, useState } from "react";
import { createPortal } from "react-dom";
import type { Editor } from "tldraw";

import { kitReady } from "../slate/kit";
import { footyKitReady } from "../slate/sport/footyKit";
import { WidgetBoundary } from "../widgets/WidgetBoundary";

const NightList = lazy(async () => {
  await kitReady();
  return import("./NightList");
});

/** GT-145: the day's football matches, under the NBA's games. */
const NightMatches = lazy(async () => {
  await footyKitReady();
  return import("./NightMatches");
});

/** How long the mouse may be off the button and the list (the way from one to the other) before the list closes. */
const LEAVE_MS = 250;

/**
 * GT-108: "Slate" beside the game's name in a game board's bar: the mouse on it (or a click) opens the list of all that
 * day's games under it. The list goes when the mouse leaves both, on Escape and on a press elsewhere. It is outside the
 * bar (the bar cuts what sticks out of it).
 */
export function NightButton({ game, day, hideScore, editor }: { game: string; day: string; hideScore: boolean; editor: Editor }) {
  const [open, setOpen] = useState(false);
  const button = useRef<HTMLButtonElement>(null);
  const list = useRef<HTMLDivElement>(null);
  const leaving = useRef<ReturnType<typeof setTimeout>>(undefined);
  const stay = () => clearTimeout(leaving.current);
  const leave = () => {
    stay();
    leaving.current = setTimeout(() => setOpen(false), LEAVE_MS);
  };
  const enter = () => {
    stay();
    setOpen(true);
  };
  const close = useCallback(() => setOpen(false), []);
  useEffect(() => stay, []);

  const placed = useCallback(() => {
    const [b, el] = [button.current?.getBoundingClientRect(), list.current];
    if (b && el) el.style.left = `${Math.max(8, Math.min(b.left, document.documentElement.clientWidth - el.offsetWidth - 8))}px`;
  }, []);
  useEffect(() => {
    if (!open) return;
    placed();
    const press = (e: PointerEvent) => {
      const t = e.target as Node;
      if (!list.current?.contains(t) && !button.current?.contains(t)) setOpen(false);
    };
    const key = (e: KeyboardEvent) => {
      if (e.key !== "Escape") return;
      e.stopPropagation();
      setOpen(false);
    };
    window.addEventListener("pointerdown", press, true);
    window.addEventListener("keydown", key, true);
    return () => {
      window.removeEventListener("pointerdown", press, true);
      window.removeEventListener("keydown", key, true);
    };
  }, [open, placed]);

  // (the mouse only: a finger's tap is a click)
  const mouse = { onPointerEnter: (e: { pointerType: string }) => e.pointerType === "mouse" && enter(), onPointerLeave: (e: { pointerType: string }) => e.pointerType === "mouse" && leave() };
  return (
    <>
      <button ref={button} type="button" className="gs-bar-slate" data-testid="game-slate" aria-expanded={open} aria-label="Slate: all games of this day" onClick={enter} {...mouse}>
        Slate
      </button>
      {open &&
        createPortal(
          <div ref={list} className="gs-bar-night gs-night-list" data-testid="game-slate-list" {...mouse}>
            <WidgetBoundary kind="slate">
              <Suspense fallback={<p>Loading the games…</p>}>
                <NightList game={game} day={day} hideScore={hideScore} editor={editor} close={close} placed={placed} />
              </Suspense>
            </WidgetBoundary>
            <WidgetBoundary kind="slate">
              <Suspense fallback={null}>
                <NightMatches game={game} day={day} hideScore={hideScore} editor={editor} close={close} placed={placed} />
              </Suspense>
            </WidgetBoundary>
          </div>,
          document.body,
        )}
    </>
  );
}
