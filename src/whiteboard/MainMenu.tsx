import {
  AccessibilityMenu,
  ColorSchemeMenu,
  DefaultMainMenu,
  EditSubmenu,
  ExportFileContentSubMenu,
  InputModeMenu,
  KeyboardShortcutsMenuItem,
  LanguageMenu,
  TldrawUiButton,
  TldrawUiButtonLabel,
  TldrawUiDialogBody,
  TldrawUiDialogCloseButton,
  TldrawUiDialogFooter,
  TldrawUiDialogHeader,
  TldrawUiDialogTitle,
  TldrawUiMenuGroup,
  TldrawUiMenuItem,
  TldrawUiMenuSubmenu,
  ToggleDebugModeItem,
  ToggleDynamicSizeModeItem,
  ToggleEdgeScrollingItem,
  ToggleFocusModeItem,
  ToggleGridItem,
  TogglePasteAtCursorItem,
  ToggleSnapModeItem,
  ToggleToolLockItem,
  ToggleWrapModeItem,
  useDialogs,
  useEditor,
  useValue,
  ViewSubmenu,
  type Editor,
} from "tldraw";

import { lazy, Suspense } from "react";

import "./mainMenu.css";

import { openBoardPicker } from "../boards/AddBoard";
import { openMapPicker } from "../maps/AddMap";
import { IMPORT_EVENT, importExcalidrawFile } from "../import/excalidraw/importExcalidraw";
// GT-10: the archive code loads only when one of its menu items is used
const archive = () => import("../archive/archive");

import { tellBoardFile } from "../archive/BoardFileNotice";
import { MOVE_PAGE_EVENT } from "../library/keep";
import { OWN_BOARD } from "../games/ownBoard";
// GT-61: loaded when the menu item is picked (the whiteboard's start reads nothing of it).
const GameBoardsDialog = lazy(() => import("../games/GameBoardsDialog"));

/** GT-10: asks for a board file saved by "Save board to file" and opens it as a new page. */
function pickBoardFile(editor: Editor) {
  const input = document.createElement("input");
  input.type = "file";
  input.accept = ".json,application/json";
  input.dataset.testid = "open-board-file-input";
  input.style.display = "none";
  input.addEventListener("change", () => {
    const file = input.files?.[0];
    input.remove();
    if (!file) return;
    void file
      .text()
      .then(async (text) => (await archive()).openBoardFile(editor, text))
      .then(
        () => tellBoardFile({ title: "Board opened:", text: `"${editor.getCurrentPage().name}". Its widgets are frozen copies; "Go live" on one shows the live data.` }),
        (err: Error) => tellBoardFile({ title: "Couldn't open that file.", text: err.message, error: true }),
      );
  });
  document.body.append(input);
  input.click();
}

/** Asks for a .excalidraw file and imports it in the middle of the view
    (src/import/excalidraw/). */
function pickExcalidrawFile(editor: Editor) {
  const input = document.createElement("input");
  input.type = "file";
  input.accept = ".excalidraw,.json,application/vnd.excalidraw+json,application/json";
  input.dataset.testid = "import-excalidraw-input";
  input.style.display = "none";
  input.addEventListener("change", () => {
    const file = input.files?.[0];
    input.remove();
    if (!file) return;
    importExcalidrawFile(editor, file, editor.getViewportPageBounds().center).catch((err: Error) =>
      window.dispatchEvent(new CustomEvent(IMPORT_EVENT, { detail: { source: "file", count: 0, notConverted: [err.message] } })),
    );
  });
  document.body.append(input);
  input.click();
}

/** Deletes everything on the current page, as one undo step. */
export function clearPage(editor: Editor) {
  const ids = [...editor.getCurrentPageShapeIds()];
  if (ids.length === 0) return;
  editor.markHistoryStoppingPoint("clear page");
  editor.deleteShapes(ids);
}

function ClearPageDialog({ onClose }: { onClose: () => void }) {
  const editor = useEditor();
  const name = editor.getCurrentPage().name;
  const count = editor.getCurrentPageShapeIds().size;
  return (
    <>
      <TldrawUiDialogHeader>
        <TldrawUiDialogTitle>Clear page</TldrawUiDialogTitle>
        <TldrawUiDialogCloseButton />
      </TldrawUiDialogHeader>
      <TldrawUiDialogBody style={{ maxWidth: 360 }}>
        This deletes everything on “{name}” ({count} {count === 1 ? "thing" : "things"}). Other pages stay as they are.
        Ctrl+Z brings it back.
      </TldrawUiDialogBody>
      <TldrawUiDialogFooter className="tlui-dialog__footer__actions">
        <TldrawUiButton type="normal" onClick={onClose}>
          <TldrawUiButtonLabel>Cancel</TldrawUiButtonLabel>
        </TldrawUiButton>
        <TldrawUiButton
          type="danger"
          data-testid="clear-page-confirm"
          onClick={() => {
            clearPage(editor);
            onClose();
          }}
        >
          <TldrawUiButtonLabel>Clear page</TldrawUiButtonLabel>
        </TldrawUiButton>
      </TldrawUiDialogFooter>
    </>
  );
}

/**
 * The main menu (top left). GT-150 (owner: "theres a lot of trash here"): the Library first and highlighted, then
 * the boards of games and ladders, this page, adding an existing board or map (the toolbar's Board and Map buttons
 * make new ones), "Files" with what is rarely used, and tldraw's own lines.
 */
export function MainMenu() {
  const { addDialog } = useDialogs();
  return (
    <DefaultMainMenu>
      <TldrawUiMenuGroup id="gauntlet-library">
        <TldrawUiMenuItem
          id="library"
          label={"Library" as never}
          iconLeft="external-link"
          onSelect={() => {
            // GT-32: every page saved on its own, to look at (a new tab: the whiteboard stays open).
            window.open("/library/", "_blank", "noopener");
          }}
        />
      </TldrawUiMenuGroup>
      <TldrawUiMenuGroup id="gauntlet-boards">
        <TldrawUiMenuItem
          id="game-boards"
          label={"Game and ladder boards" as never}
          icon="external-link"
          onSelect={() => {
            addDialog({
              component: () => (
                <Suspense fallback={null}>
                  <GameBoardsDialog />
                </Suspense>
              ),
            });
          }}
        />
      </TldrawUiMenuGroup>
      <TldrawUiMenuGroup id="gauntlet-page">
        {/* GT-60, GT-137: a game's or a ladder's board: its pages never move to the Library */}
        {!OWN_BOARD && <KeepPageItem />}
        {!OWN_BOARD && <MovePageItem />}
        <TldrawUiMenuItem
          id="clear-page"
          label={"Clear page" as never}
          icon="trash"
          onSelect={() => {
            addDialog({ component: ClearPageDialog });
          }}
        />
      </TldrawUiMenuGroup>
      <TldrawUiMenuGroup id="gauntlet-add">
        <TldrawUiMenuItem id="add-existing-board" label={"Add existing board…" as never} icon="plus" onSelect={openBoardPicker} />
        <TldrawUiMenuItem id="add-existing-map" label={"Add existing map…" as never} icon="plus" onSelect={openMapPicker} />
      </TldrawUiMenuGroup>
      <TldrawUiMenuGroup id="gauntlet-files">
        <FilesSubmenu />
      </TldrawUiMenuGroup>
      {/* tldraw's own menu without "Insert embed…" and "Upload media…":
          the toolbar's ⋮ menu is the only way in (owner, 2026-10-22). */}
      <TldrawUiMenuGroup id="basic">
        <EditSubmenu />
        <ViewSubmenu />
        <PreferencesSubmenu />
        <KeyboardShortcutsMenuItem />
      </TldrawUiMenuGroup>
    </DefaultMainMenu>
  );
}

/** GT-150: "Files ›": the board as a file, files brought in, the backups and tldraw's export. */
function FilesSubmenu() {
  const editor = useEditor();
  return (
    <TldrawUiMenuSubmenu id="files" label={"Files" as never} size="small">
      <TldrawUiMenuGroup id="files-items">
        <TldrawUiMenuItem
          id="save-board-file"
          label={"Save board to file" as never}
          icon="download"
          onSelect={() => {
            archive().then((a) => a.saveBoardToFile(editor)).then(
              (name) => tellBoardFile({ title: "Board saved:", text: `this page, with its widgets' data, is in ${name}.` }),
              (err: Error) => tellBoardFile({ title: "Couldn't save the board.", text: err.message, error: true }),
            );
          }}
        />
        <TldrawUiMenuItem id="open-board-file" label={"Open board file…" as never} icon="file" onSelect={() => pickBoardFile(editor)} />
        <TldrawUiMenuItem
          id="import-excalidraw"
          label={"Import Excalidraw file…" as never}
          icon="file"
          onSelect={() => pickExcalidrawFile(editor)}
        />
        <TldrawUiMenuItem
          id="backup"
          label={"Backups" as never}
          icon="external-link"
          onSelect={() => {
            // A new tab: the whiteboard stays open.
            window.open("/backup/", "_blank", "noopener");
          }}
        />
        <ExportFileContentSubMenu />
      </TldrawUiMenuGroup>
    </TldrawUiMenuSubmenu>
  );
}

/** tldraw's own Preferences (its PreferencesGroup, 5.5.2) with the language inside it (GT-150). */
function PreferencesSubmenu() {
  return (
    <TldrawUiMenuSubmenu id="preferences" label="menu.preferences">
      <TldrawUiMenuGroup id="preferences-actions">
        <ToggleSnapModeItem />
        <ToggleToolLockItem />
        <ToggleGridItem />
        <ToggleWrapModeItem />
        <ToggleFocusModeItem />
        <ToggleEdgeScrollingItem />
        <ToggleDynamicSizeModeItem />
        <TogglePasteAtCursorItem />
        <ToggleDebugModeItem />
      </TldrawUiMenuGroup>
      <TldrawUiMenuGroup id="user-interface-submenus">
        <AccessibilityMenu />
        <InputModeMenu />
        <ColorSchemeMenu />
        <LanguageMenu />
      </TldrawUiMenuGroup>
    </TldrawUiMenuSubmenu>
  );
}

/**
 * GT-32 step 5: the whiteboard keeps its newest pages (7 since GT-51, a setting on the
 * Library page); older ones move to the Library on their own. A page
 * kept with this item never moves (its meta `keep`, saved with the page).
 */
function KeepPageItem() {
  const editor = useEditor();
  const page = useValue("page shown", () => editor.getCurrentPage(), [editor]);
  const kept = page.meta?.keep === true;
  return (
    <TldrawUiMenuItem
      id="keep-page"
      label={(kept ? "Let this page move to Library" : "Keep this page in the whiteboard") as never}
      icon={kept ? "unlock" : "lock"}
      onSelect={() => {
        editor.markHistoryStoppingPoint("keep page");
        editor.updatePage({ id: page.id, meta: { ...page.meta, keep: kept ? null : true } });
      }}
    />
  );
}

/**
 * GT-51: "Move to Library": the page shown leaves the whiteboard now
 * (saved and checked first when it needs it), with Undo (src/library/library.ts).
 */
function MovePageItem() {
  const editor = useEditor();
  return (
    <TldrawUiMenuItem
      id="move-page"
      label={"Move to Library" as never}
      icon="external-link"
      onSelect={() => void window.dispatchEvent(new CustomEvent(MOVE_PAGE_EVENT, { detail: editor.getCurrentPageId() }))}
    />
  );
}
