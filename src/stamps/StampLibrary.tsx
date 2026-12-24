import { memo, useCallback, useEffect, useLayoutEffect, useMemo, useRef, useState } from "react";
import { atom, useEditor, useValue, type Editor } from "tldraw";

import { InLayer } from "../slate/popLayer";
import { Pop } from "../widgets/Pop";
import { addSelectionAndAsk, CategoryChoice } from "./AskCategory";
import { dropPoint, pressTile, putDown, usePicturesInto } from "./put";
import { canRename, categoryAt, categoryOf, deleteCategory, keyOf, NAME_MAX, renameCategory, sections, toCategory, withName, withoutPin, withPin } from "./shelf";
import { changeShelf, deleteStamp, loadStamps, moveStamp, shelf, stamps, type Stamp } from "./store";
import "./stamps.css";

// GT-120: "All stamps", the library: a big panel over the page. Left, the
// categories (Pinned first, Unsorted last), each with its count: a click
// goes to it. Right, every stamp under its category, scrolling down only.
// A click on a stamp puts it on the page and closes the library. A drag puts
// it next to another stamp or in another category; taken off the panel, the
// panel gets out of the way and the stamp lands where it is let go.

/** Open: the page point a click puts a stamp at, and the section to show first. */
const openLibrary = atom<{ at: { x: number; y: number }; section?: string } | null>("stamps library", null);
export const showLibrary = (at: { x: number; y: number }, section?: string) => openLibrary.set({ at, section });

type Menu = { kind: "stamp" | "category"; id: string; at: { x: number; y: number }; step: "list" | "rename" | "move" };
type Press = (e: React.PointerEvent, stamp: Stamp) => void;
type OpenMenu = (e: React.MouseEvent, kind: Menu["kind"], id: string) => void;

const Tile = memo(function Tile({ stamp, name, pinned, press, menu, put }: { stamp: Stamp; name: string; pinned: boolean; press: Press; menu: OpenMenu; put: (s: Stamp) => void }) {
  return (
    <div
      className="gs-tile"
      data-tile={stamp.id}
      data-testid="library-stamp"
      role="button"
      tabIndex={0}
      aria-label={name || "Stamp"}
      title={`${name ? `${name}\n` : ""}Click: put it on the page\nDrag: move it`}
      onPointerDown={(e) => press(e, stamp)}
      onContextMenu={(e) => menu(e, "stamp", stamp.id)}
      onKeyDown={(e) => e.key === "Enter" && e.target === e.currentTarget && put(stamp)}
    >
      <span className="gs-tile-pic">{stamp.thumbUrl ? <img src={stamp.thumbUrl} alt="" draggable={false} loading="lazy" decoding="async" /> : "?"}</span>
      {name && <span className="gs-tile-name">{name}</span>}
      <button type="button" className="gs-tile-pin" data-testid="library-pin" aria-pressed={pinned} aria-label={pinned ? "Unpin" : "Pin"} title={pinned ? "Unpin" : "Pin: keep it first"} onClick={() => void changeShelf((s) => (pinned ? withoutPin(s, stamp.id) : withPin(s, stamp.id)))}>
        📌
      </button>
      <button type="button" className="gs-tile-more" data-testid="library-more" aria-label="More" title="More" onClick={(e) => menu(e, "stamp", stamp.id)}>
        ⋮
      </button>
    </div>
  );
});

/** A name to change: kept when the box closes, however it closes. */
function Rename({ start, label, ok, save, done }: { start: string; label: string; ok: (v: string) => boolean; save: { current: () => void }; done: (v: string) => void }) {
  const [text, setText] = useState(start);
  const field = useRef<HTMLInputElement>(null);
  useEffect(() => field.current?.select(), []);
  save.current = () => {
    if (text !== start && ok(text)) done(text);
  };
  return (
    <>
      <input ref={field} type="text" className="gw-pop-text" data-testid="library-rename" aria-label={label} placeholder={label} maxLength={NAME_MAX} value={text} onChange={(e) => setText(e.target.value)} />
      {text.trim() !== "" && !ok(text) && <div className="gw-pop-note">That name is used already. Type another one.</div>}
    </>
  );
}

function LibraryMenu({ editor, menu, step, close }: { editor: Editor; menu: Menu; step: (s: Menu["step"]) => void; close: () => void }) {
  const info = useValue(shelf);
  const save = useRef(() => {});
  const done = () => {
    save.current();
    close();
  };
  const { id } = menu;
  const pinned = info.pins.includes(id);
  const stamp = menu.kind === "stamp";
  const and = (f: () => Promise<void>) => () => {
    void f();
    close();
  };
  return (
    <Pop editor={editor} at={menu.at} close={done} label={stamp ? "This stamp" : id} testid="library-menu">
      {menu.step === "rename" && (
        // Enter keeps the name too
        <div onKeyDown={(e) => e.key === "Enter" && !e.nativeEvent.isComposing && done()}>
          <Rename
            start={stamp ? (info.of[id]?.name ?? "") : id}
            label={stamp ? "Name of this stamp" : "Name of this category"}
            ok={(v) => stamp || canRename(info, id, v)}
            save={save}
            done={(v) => void changeShelf((s) => (stamp ? withName(s, id, v) : renameCategory(s, id, v)))}
          />
        </div>
      )}
      {menu.step === "move" && (
        <>
          <p>Move it to which category?</p>
          <CategoryChoice picked={categoryOf(info, id)} choose={(c) => and(() => changeShelf((s) => toCategory(s, [id], c)))()} />
        </>
      )}
      {menu.step === "list" && (
        <>
          {stamp && (
            <button type="button" role="menuitem" onClick={and(() => changeShelf((s) => (pinned ? withoutPin(s, id) : withPin(s, id))))}>
              {pinned ? "Unpin" : "Pin"}
            </button>
          )}
          <button type="button" role="menuitem" onClick={() => step("rename")}>
            Rename…
          </button>
          {stamp && (
            <button type="button" role="menuitem" onClick={() => step("move")}>
              Move to…
            </button>
          )}
          <hr />
          <button type="button" role="menuitem" className="gs-delete" onClick={and(() => (stamp ? deleteStamp(id) : changeShelf((s) => deleteCategory(s, id))))}>
            Delete
          </button>
          {!stamp && <p>Its stamps go to Unsorted.</p>}
        </>
      )}
    </Pop>
  );
}

export function StampLibrary() {
  const open = useValue(openLibrary);
  return open ? <Library key={open.section ?? ""} at={open.at} section={open.section} /> : null;
}

function Library({ at, section }: { at: { x: number; y: number }; section?: string }) {
  const editor = useEditor();
  const list = useValue(stamps);
  const info = useValue(shelf);
  const picked = useValue("something is selected", () => editor.getSelectedShapeIds().length > 0, [editor]);
  const [search, setSearch] = useState("");
  const [menu, setMenu] = useState<Menu | null>(null);
  const [dragging, setDragging] = useState<Stamp | null>(null);
  const root = useRef<HTMLDivElement>(null);
  const panel = useRef<HTMLDivElement>(null);
  const scroller = useRef<HTMLDivElement>(null);
  const ghost = useRef<HTMLDivElement>(null);
  const field = useRef<HTMLInputElement>(null);

  const close = useCallback(() => {
    openLibrary.set(null);
    editor.getContainer().focus({ preventScroll: true });
  }, [editor]);
  const put = useCallback(
    (stamp: Stamp, point = at) => {
      openLibrary.set(null);
      putDown(editor, stamp, point);
    },
    [editor, at],
  );

  const byId = useMemo(() => new Map(list.map((s) => [s.id, s])), [list]);
  const parts = useMemo(() => sections([...byId.keys()], info, search), [byId, info, search]);

  const goTo = useCallback((key: string) => {
    const el = [...(scroller.current?.children ?? [])].find((x) => (x as HTMLElement).dataset.section === key);
    el?.scrollIntoView({ block: "start" });
  }, []);
  const loaded = list.length > 0;
  useLayoutEffect(() => {
    if (loaded && section) goTo(section);
  }, [loaded, section, goTo]);
  useEffect(() => {
    void loadStamps();
    field.current?.focus({ preventScroll: true });
  }, []);
  usePicturesInto(editor, panel, true);

  // The keys are the library's while it is open: none reaches the whiteboard under it (Delete, a tool's letter).
  useEffect(() => {
    const key = (e: KeyboardEvent) => {
      const small = document.querySelector(".gw-pop");
      if (e.key === "Escape" && !small && !e.defaultPrevented) {
        e.preventDefault();
        e.stopPropagation();
        close();
      } else if (!root.current?.contains(e.target as Node) && !small?.contains(e.target as Node)) e.stopPropagation();
    };
    window.addEventListener("keydown", key, true);
    return () => window.removeEventListener("keydown", key, true);
  }, [close]);

  const openMenu: OpenMenu = useCallback((e, kind, id) => {
    e.preventDefault();
    e.stopPropagation();
    setMenu({ kind, id, at: { x: e.clientX, y: e.clientY }, step: "list" });
  }, []);

  const press: Press = useCallback(
    (e, stamp) => {
      if (e.button !== 0 || (e.target as Element).closest("button")) return;
      const from = (e.target as Element).closest<HTMLElement>("[data-section]")?.dataset.section;
      let mark: HTMLElement | null = null;
      /** Where it would go: a section, and the stamp it lands beside. */
      let to: { key: string; target: string | null; after: boolean } | null = null;
      let last: PointerEvent | null = null;
      let out = false;
      let frame = 0;
      const setMark = (el: HTMLElement | null, how: string) => {
        if (mark && mark !== el) delete mark.dataset.drop;
        mark = el;
        if (el) el.dataset.drop = how;
      };
      const look = (x: number, y: number) => {
        const under = document.elementFromPoint(x, y);
        const tile = under?.closest<HTMLElement>("[data-tile]") ?? null;
        const place = under?.closest<HTMLElement>("[data-section], [data-go]") ?? null;
        const key = place?.dataset.section ?? place?.dataset.go;
        if (!place || key === undefined || !root.current?.contains(place)) {
          to = null;
          return setMark(null, "");
        }
        if (!tile || tile.dataset.tile === stamp.id) {
          to = key === from ? null : { key, target: null, after: false };
          return setMark(to ? place : null, "in");
        }
        const r = tile.getBoundingClientRect();
        const after = x > r.left + r.width / 2;
        to = { key, target: tile.dataset.tile!, after };
        setMark(tile, after ? "after" : "before");
      };
      // Held near the top or the bottom, the list scrolls.
      const roll = () => {
        const r = scroller.current?.getBoundingClientRect();
        if (r && last && !out && last.clientX > r.left) {
          const by = last.clientY < r.top + 40 ? -12 : last.clientY > r.bottom - 40 ? 12 : 0;
          if (by) {
            scroller.current!.scrollTop += by;
            look(last.clientX, last.clientY);
          }
        }
        frame = requestAnimationFrame(roll);
      };
      pressTile(e, {
        click: () => put(stamp),
        move: (m) => {
          if (!last) {
            setDragging(stamp);
            frame = requestAnimationFrame(roll);
          }
          last = m;
          if (ghost.current) ghost.current.style.transform = `translate(${m.clientX}px, ${m.clientY}px) translate(-50%, -50%)`;
          const r = panel.current?.getBoundingClientRect();
          if (!out && r && (m.clientX < r.left || m.clientX > r.right || m.clientY < r.top || m.clientY > r.bottom)) {
            out = true;
            root.current!.dataset.out = "";
            to = null;
            setMark(null, "");
          }
          if (!out) look(m.clientX, m.clientY);
        },
        drop: (u) => {
          if (out) {
            const point = dropPoint(editor, u.clientX, u.clientY);
            if (point) put(stamp, point);
            return;
          }
          if (!to) return;
          const { key, target, after } = to;
          const category = categoryAt(key);
          void (async () => {
            if (category === null) {
              if (target || !shelf.get().pins.includes(stamp.id)) await changeShelf((s) => withPin(s, stamp.id, target, after));
              return;
            }
            if (categoryOf(shelf.get(), stamp.id) !== category) await changeShelf((s) => toCategory(s, [stamp.id], category));
            if (target) await moveStamp(stamp.id, target, after);
          })();
        },
        end: () => {
          cancelAnimationFrame(frame);
          setMark(null, "");
          if (root.current) delete root.current.dataset.out;
          setDragging(null);
        },
      });
    },
    [editor, put],
  );

  const found = parts.some((p) => p.ids.length > 0);
  return (
    <InLayer>
      <div ref={root} className="gs-library" data-testid="stamps-library-root" onKeyDown={(e) => e.stopPropagation()}>
        <div className="gs-library-back" data-testid="stamps-library-back" onPointerDown={close} onContextMenu={(e) => e.preventDefault()} />
        <div ref={panel} className="gs-library-panel gauntlet-island" role="dialog" aria-label="All stamps" data-testid="stamps-library">
          <div className="gs-library-head">
            <b>All stamps</b>
            <input ref={field} type="text" className="gw-search" data-testid="library-search" aria-label="Search stamps" placeholder="Search names and categories" value={search} onChange={(e) => setSearch(e.target.value)} />
            <button type="button" className="gs-tray-add" data-testid="library-add-selection" disabled={!picked} title={picked ? "Keep what is selected as a stamp" : "First select something on the page"} onClick={() => void addSelectionAndAsk(editor)}>
              + Add selection
            </button>
            <button type="button" className="gs-library-close" aria-label="Close" title="Close (Esc)" onClick={close}>
              ×
            </button>
          </div>
          <div className="gs-library-body">
            <nav className="gs-library-nav" aria-label="Categories">
              {parts.map((p) => {
                const category = categoryAt(p.key);
                return (
                  <div key={p.key} className="gs-library-go" data-go={p.key} data-testid="library-category" onContextMenu={(e) => (category ? openMenu(e, "category", category) : e.preventDefault())}>
                    <button type="button" title={p.title} onClick={() => goTo(p.key)}>
                      <span>{p.title}</span>
                      <small>{p.ids.length}</small>
                    </button>
                    {category && (
                      <button type="button" className="gs-library-go-more" data-testid="library-category-more" aria-label={`Change ${category}`} title="Rename or delete" onClick={(e) => openMenu(e, "category", category)}>
                        ⋮
                      </button>
                    )}
                  </div>
                );
              })}
            </nav>
            <div ref={scroller} className="gs-library-list" data-testid="library-list">
              {list.length === 0 && <p className="gs-library-empty">No stamps yet. Right-click something on the page and pick “Add to stamps”.</p>}
              {list.length > 0 && !found && <p className="gs-library-empty">No stamp has “{search.trim()}” in its name or category.</p>}
              {parts.map((p) =>
                list.length === 0 || (search.trim() && !p.ids.length) ? null : (
                  <section key={p.key} data-section={p.key} aria-label={p.title}>
                    <h3>{p.title}</h3>
                    {p.ids.length === 0 && <p className="gs-library-empty">{p.key === "pinned" ? "Click a stamp’s 📌 to keep it here." : "Nothing here. Drag a stamp here."}</p>}
                    <div className="gs-library-grid">
                      {p.ids.map((id) => (
                        <Tile key={id} stamp={byId.get(id)!} name={info.of[id]?.name ?? ""} pinned={info.pins.includes(id)} press={press} menu={openMenu} put={put} />
                      ))}
                    </div>
                  </section>
                ),
              )}
            </div>
          </div>
        </div>
        <div ref={ghost} className="gs-library-ghost" data-on={dragging ? "" : undefined}>
          {dragging?.thumbUrl && <img src={dragging.thumbUrl} alt="" />}
        </div>
      </div>
      {menu && <LibraryMenu key={`${menu.kind} ${menu.id} ${menu.at.x} ${menu.at.y}`} editor={editor} menu={menu} step={(step) => setMenu({ ...menu, step })} close={() => setMenu(null)} />}
    </InLayer>
  );
}

/** The section of a category ("" is Unsorted), for `showLibrary`. */
export { keyOf as sectionOf };
