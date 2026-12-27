import { Fragment, useEffect, useRef } from "react";
import { atom, TldrawUiMenuGroup, TldrawUiMenuItem, useEditor, useValue, type Editor, type TLShapeId } from "tldraw";

import { Pop, useGoneWithPage } from "./Pop";

// GT-84: right-click menus inside live widgets, in one place for all of them. A widget says what its things and itself
// offer (`useRightClick`); the rest is here, the same everywhere:
// - a right-click on a thing in a widget (a player) opens that thing's menu and nothing else: not the whiteboard's
//   menu, no pick of the widget (so no style box), no move;
// - a right-click on the rest of a widget (its title, its edge) is the whiteboard's, with the widget's items on top
//   (`WidgetMenuItems`, in ../whiteboard/ContextMenu.tsx);
// - a right-drag still moves the page, also from a thing: the whiteboard gets the press, and only its answer to a
//   right-click that stayed put (its own `contextmenu` event, sent on the release) is taken over.

export interface MenuItem {
  readonly id: string;
  readonly label: string;
  /** The label in pieces, some of them dim (GT-134); without it: `label`. */
  readonly words?: readonly { readonly text: string; readonly dim: boolean }[];
  /** What it does, in the tooltip. */
  readonly tip?: string;
  /** Opens in a new tab. */
  readonly href?: string;
  readonly run?: () => void;
  /** One of several choices, and whether it is the one now. */
  readonly on?: boolean;
  /** A thin line above it; a text: with these words under the line. */
  readonly apart?: boolean | string;
}
export interface Thing {
  /** What the menu is about ("Josh Hart"). */
  readonly title: string;
  readonly items: readonly MenuItem[];
}
interface Menus {
  /** The thing drawn at `el` (the element right-clicked); null: none, so the click is on the widget. */
  readonly thing?: (el: Element) => Thing | null;
  /** The widget's own items. */
  readonly widget?: () => readonly MenuItem[];
}

const widgets = new Map<TLShapeId, { readonly current: Menus }>();

/** What a right-click on a widget offers; asked only when one happens. `on`: false where it is drawn for a picture. */
export function useRightClick(id: TLShapeId, on: boolean, menus: Menus) {
  const now = useRef(menus);
  now.current = menus;
  useEffect(() => {
    if (!on) return;
    widgets.set(id, now);
    return () => {
      if (widgets.get(id) === now) widgets.delete(id);
    };
  }, [id, on]);
}

/** The one menu that is open. */
const open = atom<{ id: TLShapeId; x: number; y: number; thing: Thing } | null>("widget thing menu", null);
const close = () => open.set(null);

/** The element of a live widget under an event, and the widget. */
function widgetAt(e: MouseEvent): { id: TLShapeId; el: Element } | null {
  let el = e.target instanceof Element ? e.target : null;
  // the whiteboard's menu is open: tldraw lays a sheet over the page that takes the press
  if (el?.closest(".tlui-menu-click-capture")) el = document.elementsFromPoint(e.clientX, e.clientY).find((x) => !x.closest(".tlui-menu-click-capture")) ?? null;
  const id = el?.closest<HTMLElement>(".tl-shape")?.dataset.shapeId as TLShapeId | undefined;
  return el && id && widgets.has(id) ? { id, el } : null;
}

/** Starts listening for right-clicks on the things in widgets; returns its stop. */
export function rightClicks(editor: Editor): () => void {
  let pressed: ReturnType<typeof widgetAt> = null;
  const down = (e: PointerEvent) => {
    pressed = widgetAt(e);
  };
  const menu = (e: MouseEvent) => {
    // The browser's own event after a mouse press: tldraw drops it and sends its own on the release (none after a drag).
    if (e.isTrusted && e.button === 2) return;
    // tldraw's own event comes from its canvas; a menu key or a long press, from the element itself
    const at = e.isTrusted ? widgetAt(e) : pressed;
    pressed = null;
    if (!at?.el.isConnected) return;
    // tldraw has picked what was right-clicked: something else means it lies over the widget, and the click is its
    const picked = editor.getSelectedShapeIds();
    if (picked.length && !picked.some((s) => s === at.id || editor.hasAncestor(at.id, s))) return;
    const thing = widgets.get(at.id)?.current.thing?.(at.el);
    if (!thing?.items.length) return;
    e.preventDefault();
    e.stopImmediatePropagation();
    editor.menus.clearOpenMenus();
    editor.complete();
    editor.selectNone();
    open.set({ id: at.id, x: e.clientX, y: e.clientY, thing });
  };
  // while a menu is open, the chips under the pointer open no pop-up over it (GT-85: the Slates')
  const over = (e: MouseEvent) => {
    if (open.get() && !(e.target instanceof Element && e.target.closest(".gw-pop"))) e.stopImmediatePropagation();
  };
  window.addEventListener("mouseover", over, true);
  window.addEventListener("pointerdown", down, true);
  window.addEventListener("contextmenu", menu, true);
  return () => {
    close();
    window.removeEventListener("mouseover", over, true);
    window.removeEventListener("pointerdown", down, true);
    window.removeEventListener("contextmenu", menu, true);
  };
}

/** The open thing's menu, drawn once for the whole whiteboard: never two. */
export function ThingMenu() {
  const editor = useEditor();
  const m = useValue(open);
  // the widget went away under it (undone, deleted in another tab)
  const gone = useValue("right-clicked widget gone", () => !!m && !editor.getShape(m.id), [editor, m]);
  useEffect(() => {
    if (gone) close();
  }, [gone]);
  if (!m || gone) return null;
  return (
    // a press in it leaves the keys with the whiteboard
    <Pop key={`${m.id} ${m.x} ${m.y}`} editor={editor} at={m} close={close} label={m.thing.title} testid="thing-menu">
      <p>{m.thing.title}</p>
      {m.thing.items.map((i) => (
        <Fragment key={i.id}>
          {i.apart && <hr />}
          {typeof i.apart === "string" && <p>{i.apart}</p>}
          {i.href ? (
            <a role="menuitem" href={i.href} target="_blank" rel="noopener" title={i.tip} data-testid={`thing-${i.id}`} onMouseDown={(e) => e.preventDefault()} onClick={close}>
              {i.words ? (
                <span>
                  {i.words.map((w, n) => (
                    <Fragment key={n}>
                      {n > 0 && " "}
                      <span className={w.dim ? "gw-pop-dim" : undefined}>{w.text}</span>
                    </Fragment>
                  ))}{" "}
                  ↗
                </span>
              ) : (
                <>{i.label} ↗</>
              )}
            </a>
          ) : (
            <button
              type="button"
              role={i.on === undefined ? "menuitem" : "menuitemradio"}
              aria-checked={i.on}
              title={i.tip}
              data-testid={`thing-${i.id}`}
              onMouseDown={(e) => e.preventDefault()}
              onClick={() => {
                close();
                i.run?.();
              }}
            >
              {i.label}
            </button>
          )}
        </Fragment>
      ))}
    </Pop>
  );
}

/** The right-clicked widget's own items, on top of the whiteboard's menu (copy, paste, layers). */
export function WidgetMenuItems() {
  const editor = useEditor();
  const id = useValue("right-clicked widget", () => editor.getOnlySelectedShapeId(), [editor]);
  const items = (id && widgets.get(id)?.current.widget?.()) || [];
  return items.length ? <WidgetGroup editor={editor} items={items} /> : null;
}
function WidgetGroup({ editor, items }: { editor: Editor; items: readonly MenuItem[] }) {
  useGoneWithPage(editor, () => editor.menus.clearOpenMenus(), (t) => t instanceof Element && !!t.closest('[role="menu"]'));
  return (
    <TldrawUiMenuGroup id="gauntlet-widget">
      {items.map((i) => (
        <TldrawUiMenuItem
          key={i.id}
          id={`widget-${i.id}`}
          label={(i.href ? `${i.label} ↗` : i.label) as never}
          onSelect={() => {
            if (i.href) window.open(i.href, "_blank", "noopener");
            else i.run?.();
          }}
        />
      ))}
    </TldrawUiMenuGroup>
  );
}
