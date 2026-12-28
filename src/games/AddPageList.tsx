import { useEffect, useRef, useState, type PointerEvent as ReactPointerEvent } from "react";
import { PageRecordType, useEditor, useValue, type Editor, type TLPage, type TLPageId } from "tldraw";

import { barGame } from "./barGame";
import { addHalftimePage, addHalftimeWidgets, halftimeGame, hasHalftimeWidgets } from "./halftime";
import { CURRENT_MATCH } from "./gameBoards";
import { HALFTIME, MATCH_PAGE_NAMES, PAGE_NAMES, pageNamed, sameName } from "./pageNames";

// GT-130: on a game board, "+ Add a page" offers the names the owner uses, and so does a page's own menu in the page list.

const NAMES = CURRENT_MATCH ? MATCH_PAGE_NAMES : PAGE_NAMES;
const NOT_YET = "This works once the game shows in the bar on top";

type Go = (id: TLPageId) => void;

/** One undo step: a page with this name after the last one, and on to it. */
function addNamedPage(editor: Editor, name: string, go: Go) {
  const id = PageRecordType.createId();
  editor.markHistoryStoppingPoint("new page");
  editor.createPage({ id, name });
  if (editor.getPage(id)) go(id);
}

export function AddPageList({ go, addBlank, keepFocus }: { go: Go; addBlank: () => void; keepFocus: (e: ReactPointerEvent) => void }) {
  const editor = useEditor();
  const [open, setOpen] = useState(false);
  const box = useRef<HTMLSpanElement>(null);
  const pages = useValue("pages", () => editor.getPages(), [editor]);
  barGame.use();
  const game = halftimeGame();

  useEffect(() => {
    if (!open) return;
    const away = (e: PointerEvent) => {
      if (!box.current?.contains(e.target as Node)) setOpen(false);
    };
    const key = (e: KeyboardEvent) => {
      if (e.key !== "Escape") return;
      e.stopPropagation();
      setOpen(false);
    };
    window.addEventListener("pointerdown", away, true);
    window.addEventListener("keydown", key, true);
    return () => {
      window.removeEventListener("pointerdown", away, true);
      window.removeEventListener("keydown", key, true);
    };
  }, [open]);

  const pick = (act: () => void) => () => {
    setOpen(false);
    act();
    editor.focus();
  };
  return (
    <span ref={box} className="gauntlet-pages__names-box">
      <button type="button" className="gauntlet-pages__add" data-testid="add-page" aria-haspopup="menu" aria-expanded={open} title="Make a new page for this game" onPointerDown={keepFocus} onClick={() => setOpen(!open)}>
        + Add a page
      </button>
      {open && (
        <span className="gauntlet-pages__names" role="menu" aria-label="Add a page" data-testid="add-page-list">
          {NAMES.map(({ name, when }) => {
            const used = pageNamed(pages, name);
            const wait = !used && name === HALFTIME && !game;
            return (
              <button
                key={name}
                type="button"
                role="menuitem"
                data-name={name}
                data-used={used ? "" : undefined}
                disabled={wait}
                title={wait ? NOT_YET : undefined}
                onPointerDown={keepFocus}
                onClick={pick(() => (used ? go(used.id) : name === HALFTIME ? game && addHalftimePage(editor, game, go) : addNamedPage(editor, name, go)))}
              >
                {name}
                <small>{used ? "✓ You have it. Go there" : when}</small>
              </button>
            );
          })}
          <button type="button" role="menuitem" data-name="" onPointerDown={keepFocus} onClick={pick(addBlank)}>
            Blank page
            <small>An empty page</small>
          </button>
        </span>
      )}
    </span>
  );
}

/** What a page's menu gets: "Rename to…" with the names, and the halftime widgets for a page that only has the name. */
function menuPart(editor: Editor, page: TLPage, go: Go, close: () => void): HTMLElement {
  const group = document.createElement("div");
  group.className = "tlui-menu__group gauntlet-rename";
  group.setAttribute("role", "group");
  group.setAttribute("aria-label", "Rename to…");
  group.dataset.testid = "page-rename-to";
  const item = (words: string, act: (() => void) | null, title = "") => {
    const b = document.createElement("button");
    b.type = "button";
    b.className = "tlui-button tlui-button__menu";
    b.setAttribute("role", "menuitem");
    b.disabled = !act;
    b.title = title;
    const label = document.createElement("span");
    label.className = "tlui-button__label";
    label.textContent = words;
    b.append(label);
    b.addEventListener("click", () => {
      close();
      act?.();
    });
    group.append(b);
    return b;
  };
  if (sameName(page.name, HALFTIME) && !hasHalftimeWidgets(editor, page.id)) {
    const game = halftimeGame();
    item("Add the halftime widgets", game && (() => addHalftimeWidgets(editor, page.id, game, go)), game ? (CURRENT_MATCH ? "Puts your bets on this match on this page" : "Puts a list for the lines, your bets on this game and links to the box score on this page") : NOT_YET).dataset.testid = "add-halftime-widgets";
  }
  const head = document.createElement("p");
  head.textContent = "Rename to…";
  group.append(head);
  for (const { name, when } of NAMES) {
    const used = pageNamed(editor.getPages(), name);
    const act = () => {
      editor.markHistoryStoppingPoint("rename page");
      editor.renamePage(page.id, name);
    };
    item(used ? `${name} ✓` : name, used ? null : act, used ? (used.id === page.id ? "This page has this name" : "Another page has this name") : when).dataset.name = name;
  }
  return group;
}

/**
 * The page list and each page's menu are tldraw's own, with no way to add to them: once a page's menu is open, our lines
 * are put in it as plain elements (not a React portal: the menu would take a press on one as a press outside it, and close).
 */
export function RenameToMenu({ go }: { go: Go }) {
  const editor = useEditor();
  const menu = useValue("a page's menu", () => editor.menus.getOpenMenus().find((m) => m.startsWith("page item submenu ")) ?? "", [editor]);
  useEffect(() => {
    const at = /^page item submenu (\d+)/.exec(menu)?.[1];
    if (at === undefined) return;
    const page = editor.getPages()[Number(at)];
    let part: HTMLElement | undefined;
    let frame = 0;
    let tries = 60;
    const put = () => {
      const content = document.querySelector('[data-testid="page-menu.rename"]')?.closest(".tlui-menu");
      if (content && page) {
        part = menuPart(editor, page, go, () => editor.menus.deleteOpenMenu(`page item submenu ${at}`));
        content.append(part);
      } else if (tries--) frame = requestAnimationFrame(put);
    };
    put();
    return () => {
      cancelAnimationFrame(frame);
      part?.remove();
    };
    // `go` is a new function on each drawing, and always the same one
    // oxlint-disable-next-line react-hooks/exhaustive-deps
  }, [editor, menu]);
  return null;
}
