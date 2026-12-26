import { useEffect, useLayoutEffect, useMemo, useRef, useState, useSyncExternalStore, type DragEvent, type MouseEvent, type PointerEvent as ReactPointerEvent } from "react";
import { useDelaySvgExport, useEditor, useValue, type Editor } from "tldraw";

import { DrawBoundary } from "../bets/DrawBoundary";
import { fitWidget } from "../bets/fitWidget";
import { useInExport } from "../whiteboard/exportStyles";
import { CLICK_SLOP } from "../widgets/holdPick";
import { useRightClick, type MenuItem } from "../widgets/rightClick";
import { changeRotations, openChange } from "./AddRotations";
import { keepPicture, pictureOf, readPicture, usePicture } from "./pictures";
import { getRotaKit, loadRotaKit, subscribeRotaKit, type RotaKit } from "./rotaKit";
import { pictureKey, RANGE_WORDS, RANGES, shownOf, titleOf, type Choice, type KitState } from "./rotations";
import { readIfOld, readNow, useWaiting } from "./rotationsData";
import { ROTATIONS_TYPE, type RotationsShape } from "./RotationsShape";
import "../bets/bets.css";
import "./rotations.css";

// The Rotations widget's content (GT-124): loaded (lazily, by RotationsShape.tsx) with the first one a page shows. The
// kit's own widget fetches and draws; it says how that went in its `data-state`, read here. What it drew is kept as a
// picture (pictures.ts) and shown while the kit has nothing to draw: never an empty box.

/** What the kit made is looked at this long after its last change (ms). */
const SETTLED = 700;

/** GT-127: the mark of a widget sized for the kit's own whiteboard look (rotationkit RK-49, v0.31.0). */
const LOOK = { look: 2 };
/** Keeps the box the size of what is drawn. One sized for the look before (the site's block, much larger, so scaled far
    down) keeps its width instead of its scale, once: its text is then as large as that width allows. */
function fitRotations(editor: Editor, id: RotationsShape["id"], el: HTMLElement) {
  if (!el.querySelector(".rotakit-in")) return fitWidget(editor, id, el);
  const cur = editor.getShape<RotationsShape>(id);
  if (cur && cur.props.scale > 0 && cur.meta.look !== LOOK.look && el.offsetWidth > 0) {
    const scale = Math.max(cur.props.scale, cur.props.w / el.offsetWidth);
    editor.run(() => editor.updateShape<RotationsShape>({ id, type: ROTATIONS_TYPE, props: { scale }, meta: { ...cur.meta, ...LOOK } }), { history: "ignore" });
  }
  fitWidget(editor, id, el, { scale: 1, meta: LOOK });
}

export default function RotationsWidget({ shape }: { shape: RotationsShape }) {
  const editor = useEditor();
  const inExport = useInExport();
  const readonly = useValue("readonly", () => editor.getIsReadonly(), [editor]);
  const waiting = useWaiting();
  const ks = useSyncExternalStore(subscribeRotaKit, getRotaKit);
  useEffect(() => void loadRotaKit(), []);
  const kit = ks.status === "ready" ? ks.kit : null;
  const { view, player, team, game, name, range, scale } = shape.props;
  const key = pictureKey(shape.props);
  const picture = usePicture(key);
  const imageDone = useDelaySvgExport();
  useEffect(() => void readPicture(key).then(() => imageDone()), [key, imageDone]);

  const drawnAs = `${kit?.kitKey} ${key}`;
  // of another choice or kit: not this one's state
  const [said, setSaid] = useState<{ of: string; state: KitState }>({ of: "", state: null });
  const state = said.of === drawnAs ? said.state : null;
  const shown = inExport
    ? // a picture (PNG) of the page never waits for Hoop Rotations: it has what was drawn last
      ({ state: "ready", draw: kit && picture ? "picture" : null } as const)
    : shownOf(kit ? "ready" : ks.status === "failed" ? "failed" : "loading", state, picture === undefined ? undefined : picture !== null);

  // A game that has its chart never changes; anything else follows new games.
  const trouble = state === "old" || state === "failed";
  const follows = !inExport && (view !== "game" || state !== "ready");
  const now = useRef(trouble);
  now.current = trouble;
  useEffect(() => {
    if (!follows) return;
    const look = () => (getRotaKit().status === "failed" ? void loadRotaKit() : readIfOld(now.current));
    look();
    document.addEventListener("visibilitychange", look);
    return () => document.removeEventListener("visibilitychange", look);
  }, [follows]);

  const content = useRef<HTMLDivElement>(null);
  const drawn = shown.state !== "loading";
  useLayoutEffect(() => {
    const el = content.current;
    if (!drawn || !el || inExport || readonly) return;
    const measure = () => fitRotations(editor, shape.id, el);
    measure();
    const ro = new ResizeObserver(measure);
    ro.observe(el);
    return () => ro.disconnect();
  }, [editor, shape.id, drawn, inExport, readonly]);

  useRightClick(shape.id, !inExport && !readonly, {
    widget: () => [
      ...(view === "game" ? [] : RANGES.map((r): MenuItem => ({ id: `range-${r}`, label: `${r === range ? "✓ " : ""}${RANGE_WORDS[r]}`, run: () => changeRotations(editor, shape.id, { range: r }) }))),
      { id: "change", label: "Show something else…", run: () => openChange(shape.id) },
    ],
  });

  const own = (e: { stopPropagation: () => void; button?: number }) => {
    if (e.button === 2) return; // a right-click is not the button's (widgets/rightClick.tsx)
    e.stopPropagation();
    editor.markEventAsHandled(e as never);
  };
  const retry = kit ? readNow : () => void loadRotaKit();
  const live = kit && !inExport && (
    <div hidden={shown.draw !== "kit"}>
      <DrawBoundary key={drawnAs} from="Hoop Rotations" what="This" log={`The rotations widget could not draw ${key}`} retry={retry} waiting={waiting} own={own}>
        <Live kit={kit} view={view} player={player} team={team} game={game} name={name} range={range} pictureKey={key} say={(s) => setSaid({ of: drawnAs, state: s })} />
      </DrawBoundary>
    </div>
  );
  return (
    <div
      ref={content}
      className="gb-bets grt"
      data-testid="rotations-widget"
      data-view={view}
      data-state={shown.state}
      data-draw={shown.draw ?? undefined}
      data-kit-version={kit?.kitVersion}
      style={{ transform: `scale(${scale || 1})`, visibility: scale || !drawn ? "visible" : "hidden" }}
      {...useKitPress(() => editor.getCurrentToolId() === "select")}
    >
      {/* over the right end of the kit's own title line, which says who and which games (rotations.css) */}
      <div className={shown.draw ? "gb-head grt-over" : "gb-head"}>
        {!shown.draw && <b data-testid="rotations-title">{titleOf(shape.props)}</b>}
        {!inExport && !readonly && (
          <button type="button" className="gb-retry grt-change" data-testid="rotations-change" title="Show another player, team or game here" onPointerDown={own} onPointerUp={own} onClick={() => openChange(shape.id)}>
            Change
          </button>
        )}
        {!inExport && (
          <button
            type="button"
            className="gb-refresh"
            data-testid="rotations-refresh"
            data-waiting={waiting || undefined}
            title={waiting ? "Hoop Rotations was asked a moment ago. It is asked again in a few seconds, by itself." : "Get the newest from Hoop Rotations"}
            aria-label="Get the newest from Hoop Rotations"
            onPointerDown={own}
            onPointerUp={own}
            onClick={retry}
          >
            ⟳
          </button>
        )}
        {shown.state === "old" && (
          <span className="gb-old" data-testid="rotations-old" title="Hoop Rotations did not answer. This is the last picture it gave. There may be newer games.">
            Old: Hoop Rotations did not answer
          </span>
        )}
      </div>
      {live}
      {shown.draw === "picture" && <div data-testid="rotations-picture" dangerouslySetInnerHTML={{ __html: picture! }} />}
      {!shown.draw && (
        <div className="gb-msg" data-testid="rotations-message">
          {shown.state === "loading" && `Getting ${name || "the rotations"} from Hoop Rotations…`}
          {shown.state === "ready" && `${name || "Rotations"}: not drawn yet`}
          {shown.state === "failed" && (
            <>
              Hoop Rotations did not answer.
              {name && <span>This box shows: {name}</span>}
              <button type="button" className="gb-retry" data-testid="rotations-retry" disabled={waiting} onPointerDown={own} onPointerUp={own} onClick={retry}>
                {waiting ? "Trying again in a few seconds…" : "Try again"}
              </button>
            </>
          )}
        </div>
      )}
    </div>
  );
}

/** The kit's own widget. `say`: its state, each time it changes; what it drew is kept as a picture once it is still. */
function Live({ kit, view, player, team, game, range, pictureKey, say }: Choice & { kit: RotaKit; pictureKey: string; say: (s: KitState) => void }) {
  const box = useRef<HTMLDivElement>(null);
  const tell = useRef(say);
  tell.current = say;
  useLayoutEffect(() => {
    const el = box.current!;
    let last: KitState = null;
    let timer: ReturnType<typeof setTimeout> | undefined;
    const root = () => el.querySelector<HTMLElement>("[data-rotakit]");
    const keep = () => {
      const r = root();
      if (r?.dataset.state !== "ready") return;
      // under the mouse it has what the hover brings up
      if (el.matches(":hover")) timer = setTimeout(keep, SETTLED);
      else keepPicture(pictureKey, pictureOf(r));
    };
    const look = () => {
      const s = (root()?.dataset.state as KitState | undefined) ?? null;
      if (s !== last) tell.current((last = s));
      clearTimeout(timer);
      timer = setTimeout(keep, SETTLED);
    };
    look();
    const mo = new MutationObserver(look);
    mo.observe(el, { subtree: true, childList: true, characterData: true, attributes: true, attributeFilter: ["data-state"] });
    return () => {
      mo.disconnect();
      clearTimeout(timer);
    };
  }, [pictureKey]);
  // only what it shows draws it again, not a move or a resize of the box
  const drawing = useMemo(() => {
    const { PlayerBars, GameChart, FirstChange } = kit;
    const games = range === "season" ? range : range === "5" ? 5 : 10;
    if (view === "game") return <GameChart game={game} team={team || null} />;
    if (view === "player") return <PlayerBars player={player} range={games} />;
    return player ? <FirstChange player={player} range={games} /> : <FirstChange team={team} range={games} />;
  }, [kit, view, player, team, game, range]);
  return <div ref={box}>{drawing}</div>;
}

/**
 * The kit's links and rows on the whiteboard, which keeps the press (its click never reaches them): a press released
 * where it started is the click, a drag moves the widget. A row opens its own page, as on the site,
 * and a click on a chart pins its line there.
 */
function useKitPress(on: () => boolean) {
  const press = useRef<{ x: number; y: number; el: Element }>(undefined);
  useEffect(() => {
    const up = (e: PointerEvent) => {
      const p = press.current;
      press.current = undefined;
      if (p?.el.isConnected && Math.hypot(e.clientX - p.x, e.clientY - p.y) <= CLICK_SLOP) p.el.dispatchEvent(new PointerEvent("click", { bubbles: true, cancelable: true, clientX: e.clientX, clientY: e.clientY, pointerType: e.pointerType }));
    };
    const cancel = () => (press.current = undefined);
    window.addEventListener("pointerup", up, true);
    window.addEventListener("pointercancel", cancel, true);
    return () => {
      window.removeEventListener("pointerup", up, true);
      window.removeEventListener("pointercancel", cancel, true);
    };
  }, []);
  const target = (t: EventTarget): Element | null => {
    if (!(t instanceof Element) || !t.closest(".rotakit")) return null;
    return t.closest("a[href], button") ?? t.closest(".clickable")?.querySelector("a.link[href]") ?? t.closest(".gc-content");
  };
  return {
    onPointerDownCapture: (e: ReactPointerEvent) => {
      const el = e.button === 0 && !e.shiftKey && !e.ctrlKey && !e.metaKey && !e.altKey && on() ? target(e.target) : null;
      press.current = el ? { x: e.clientX, y: e.clientY, el } : undefined;
    },
    onDragStart: (e: DragEvent) => e.preventDefault(),
    // a mouse's own click, should one arrive: it was done on the release (Enter on a link has detail 0)
    onClickCapture: (e: MouseEvent) => {
      if (!e.isTrusted || e.detail === 0 || !target(e.target)) return;
      e.preventDefault();
      e.stopPropagation();
    },
  };
}
