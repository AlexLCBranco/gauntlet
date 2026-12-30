import {
  DefaultColorStyle,
  DefaultHelperButtons,
  Tldraw,
  type Editor,
  type TLAssetStore,
  type TldrawOptions,
  type TLComponents,
  type TLUiOverrides,
} from "tldraw";
import "tldraw/tldraw.css";
import { useRef, useState } from "react";

import { BoardPicker, boardToolItem } from "../boards/AddBoard";
import { WebEmbedDialog } from "../embed/WebEmbedDialog";
import { webEmbeds } from "../embed/WebEmbedShape";
import { ImportNotice } from "../import/excalidraw/ImportNotice";
import { BoardFileNotice } from "../archive/BoardFileNotice";
import { ourExcalidrawImport } from "../import/excalidraw/importExcalidraw";
import { picturesArriveInside } from "../pages/arrive";
import { takeBackEmptyNewBoards } from "../boards/emptyNewBoards";
import { BoardkitParts } from "../boards/BoardkitParts";
import { LassoOverlay } from "../lasso/LassoOverlay";
import { LinkBadges } from "../links/LinkBadges";
import { LINK_TRANSLATIONS } from "../links/LinkMenuItems";
import { LinkPrompt } from "../links/LinkPrompt";
import { TextBar } from "../text/TextBar";
import { watchTextColorVars } from "../text/colorVars";
import { textOptions } from "../text/textColor";
import { linkOpener } from "../links/opener";
import { editSelectedLink } from "../links/targets";
import { MapPicker, mapToolItem } from "../maps/AddMap";
import { appsTogether } from "../maps/appsTogether";
import { takeBackEmptyNewMaps } from "../maps/emptyNewMaps";
import { keepCopiesIndependent } from "../widgets/copies";
import { MapParts } from "../maps/linkkit";
import { betsToolItem } from "../bets/AddBets";
import { angleToolItem } from "../angle/AddAngle";
import { keepAngleBets } from "../angle/keepBets";
import { LadderPicker, ladderToolItem } from "../bets/AddLadder";
import { plannedToolItem } from "../bets/AddPlanned";
import { RotationsPicker, rotationsToolItem } from "../rotations/AddRotations";
import { injuriesToolItem } from "../injuries/AddInjuries";
import { linesToolItem } from "../lines/AddLines";
import { PlaysPicker, playsToolItem } from "../plays/AddPlays";
import { RostersPicker, rostersToolItem } from "../rosters/AddRosters";
import { pasteStats, StatsDialog, statsToolItem } from "../stats/AddStats";
import { onChangeStats } from "../stats/changeStats";
import { slateToolItem } from "../slate/AddSlate";
import { SlateKindPicker, toggleSlateKinds } from "../slate/SlateKinds";
import { LassoTool } from "../lasso/LassoTool";
import { markup, MARKUP_TOOL, MarkupTool, startMarkup } from "../markup/markup";
import { MarkupLayer } from "../markup/MarkupLayer";
import { markChanged, setAppSaveFailing } from "../backup/save";
import { keepPicturesOutOfRecords } from "../images/dataUrls";
import { smallerPictures } from "../images/smaller";
import { pasteMiddleOffPage, pasteWidgets } from "../widgets/pasteWidget";
import { AskCategory } from "../stamps/AskCategory";
import { StampLibrary } from "../stamps/StampLibrary";
import { StampsTray, stampsToolItem } from "../stamps/StampsTray";
import { trackPointerOverPage, WidgetPicker, widgetsToolItem } from "../widgets/WidgetPicker";
import { useSaveHealth } from "../boards/boardkit";
import { brushPastEdges, controlsYield, EdgeSelectionForeground, trackBoxKey } from "../pages/edges";
import { edgeWall } from "../pages/edgeWall";
import { PAGE_CAMERA, keepFilled, showPageStart, zoomTo100 } from "../pages/keepFilled";
import { keepInsideSheet } from "../pages/keepInside";
import { keepPageNames, keepPagesByDay } from "../pages/movePages";
import { PageArrows } from "../pages/PageArrows";
import { DayLine, keepSportBoards } from "../pages/DayLineBar";
import { DayLinkNote } from "../pages/DayLinkNote";
import { openDayLink } from "../pages/dayLink";
import { keepDayWishes, keepMadeDays, madeToday, pageDayOf } from "../pages/pageDayLive";
import { keepPictureDays, pictureDayPaste } from "../pages/pictureDay";
import { rememberPage } from "../pages/rememberPage";
import { followPageTitle } from "../pages/tabTitle";
import { SheetBackground } from "../pages/SheetBackground";
import { shapeUtils } from "./shapeUtils";
import { applyNextMeta, StylePanel } from "../style/StylePanel";
import { ContextMenu } from "./ContextMenu";
import { DragOutline } from "./DragOutline";
import { MainMenu } from "./MainMenu";
import { keepUnlinksUndoable } from "../boards/mapLink";
import { MapEditingBar, mapEditing } from "../maps/mapEditing";
import { hoverResize } from "./hoverResize";
import { noTextOnWidgets } from "./noTextOnWidgets";
import { straightLines } from "./straightLines";
import { Toolbar } from "./Toolbar";
import { KEYS, NBA_ONLY, REMOVED } from "./toolbarLayout";
import { keepPageHistory, pageRedo, pageUndo } from "./pageUndo";
import { keepFreeCardDrops } from "../cards/freeDrop";
import { keepCardPointer } from "../cards/cardPointer";
import { brushPicksCards } from "../cards/brush";
import { keepCardObjectsTrue } from "../cards/sync";
import { keepCardCopyDelete } from "../cards/copyDelete";
import { keepThingsOnCards } from "../cards/stick";
import { undoSkipsSelection } from "./undoSkipsSelection";
import { unsavedJournal } from "./unsavedJournal";
import { ZoomUndo } from "./ZoomUndo";
import { ShapeFailed } from "../widgets/WidgetBoundary";
import { hideStylePanelForEditing } from "../style/hideForEditing";
import { holdWidgetPicks } from "../widgets/holdPick";
import { rightClicks, ThingMenu } from "../widgets/rightClick";
import "./whiteboard.css";
import { dayLeft } from "../library/dayGone";
import { putFirstRosters } from "../games/firstRosters";
import { CURRENT_GAME, CURRENT_MATCH } from "../games/gameBoards";
import { OWN_BOARD, OWN_LADDER } from "../games/ownBoard";
import { LadderBar, ladderTabTitle } from "../games/LadderBar";
import { readLadderBoards } from "../games/ladderBoards";
import { putLadderPage } from "../games/rungPages";
import { GameBar, gameTabTitle } from "../games/GameBar";
import { dropOldGameCard } from "../games/oldCard";

/** tldraw keeps the whiteboard here (IndexedDB, per origin), and syncs it
    between open tabs. */
const MAIN_KEY = "gauntlet-whiteboard";
/** GT-60: a game board (`/?game=<id>`), and GT-137 a ladder's (`/?ladder=<id>`), is a tldraw document of its own; the main whiteboard's is never opened there. GT-145: so is a football match's (`/?match=<id>`). */
const PERSISTENCE_KEY = OWN_BOARD ?? MAIN_KEY;
// Pictures shown small are drawn from smaller copies (src/images/smaller.ts).
const pictures = smallerPictures(PERSISTENCE_KEY);
/** Set once the first-visit defaults (dark, wrap selection) are applied, so
    a choice changed later in the menu sticks. */
const DEFAULTS_KEY = "gauntlet:whiteboard:defaults";
/** Set once "Paste at cursor" was turned on (2026-11-05). */
const PASTE_AT_CURSOR_KEY = "gauntlet:paste-at-cursor";


const lassoIcon = (
  <div>
    <svg width="18" height="18" viewBox="0 0 18 18" fill="none" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round">
      <path d="M4.5 12.5C2.5 11 1.75 9 2.5 7c1.2-3.2 6-4.8 9.6-3.6 3.4 1.1 4.6 4 3 6.4-1.4 2.1-4.6 3-7.6 2.6" />
      <path d="M5.5 12.5c-.8 1.4-.6 2.9.8 3.5" strokeDasharray="1.6 1.8" />
    </svg>
  </div>
);

// Each tool's keys come from toolbarLayout.ts (KEYS): Excalidraw's where
// they don't clash with tldraw's, as the toolbar's hints show them.
const overrides: TLUiOverrides = {
  tools(editor, tools, helpers) {
    tools.lasso = {
      id: "lasso",
      label: "tool.lasso" as never,
      icon: lassoIcon,
      onSelect: () => editor.setCurrentTool("lasso"),
    };
    // Not on this whiteboard (owner, 2026-10-20 and 2026-10-22): no button,
    // menu item or key (toolbarLayout.ts). Shapes of those kinds already on
    // a page stay as they are.
    for (const id of REMOVED) delete tools[id];
    // Our own web embed (src/embed/): a preview first, the site on a click.
    if (tools.embed) tools.embed = { ...tools.embed, icon: "link", onSelect: () => helpers.addDialog({ component: WebEmbedDialog }) };
    // Markup replaces the laser pointer (src/markup/). While it's on, Arrow
    // and Line draw red markup arrows and lines instead.
    tools.markup = { id: "markup", label: "tool.markup" as never, icon: "tool-highlight", onSelect: () => startMarkup(editor, "pen") };
    for (const id of ["arrow", "line"] as const) {
      const own = tools[id];
      if (own) tools[id] = { ...own, onSelect: (source) => (editor.getCurrentToolId() === MARKUP_TOOL ? startMarkup(editor, id) : own.onSelect(source)) };
    }
    tools.widgets = widgetsToolItem(editor);
    tools.stamps = stampsToolItem(editor);
    tools.board = boardToolItem(editor);
    tools.map = mapToolItem(editor);
    // The Slate button asks which Slate (NBA, Football, both): src/slate/SlateKinds.tsx.
    tools.slate = { ...slateToolItem(editor), onSelect: () => toggleSlateKinds(editor) };
    // GT-27: the Bets button, next to Slate: a day's bets from bettracker (src/bets/).
    tools.bets = betsToolItem(editor);
    // GT-79: the Ladder button, next to Bets: a list of the open ladders in bettracker, one click puts one on the page.
    tools.ladder = ladderToolItem();
    // GT-105: the Planned button, next to Ladder: the page's day's planned picks from bettracker.
    tools.planned = plannedToolItem(editor);
    // GT-80: the Injuries button, next to Planned: who is hurt in the page's day's games (src/injuries/).
    tools.injuries = injuriesToolItem(editor);
    // GT-81: the Rosters button, next to Injuries: both teams of a game and who is out (src/rosters/).
    tools.rosters = rostersToolItem(editor);
    // GT-88: the Lines button, next to Rosters: lines typed by hand, each with its time (src/lines/).
    tools.lines = linesToolItem(editor);
    // GT-92: the Play check button, next to Lines: one player's assists (or rebounds, steals, blocks) to tick off (src/plays/).
    tools.plays = playsToolItem(editor);
    // GT-111: the Angle button, next to Play check, on a game's board only (src/angle/).
    if (CURRENT_GAME) tools.angle = angleToolItem(editor, CURRENT_GAME);
    // GT-35: the Stats button, next to Bets: a player's last games from ESPN as a small table (src/stats/).
    tools.stats = statsToolItem(() => helpers.addDialog({ component: StatsDialog }));
    // GT-125: a stats card's "Change" opens the same window, filled in.
    onChangeStats((change) => helpers.addDialog({ component: ({ onClose }) => <StatsDialog onClose={onClose} change={change} /> }));
    // GT-124: the Rotations button, next to Stats: Hoop Rotations' bars, game charts and first changes (src/rotations/).
    tools.rotations = rotationsToolItem();
    // GT-145: a football match's board has none of the NBA's: no button, no key
    if (CURRENT_MATCH) for (const id of NBA_ONLY) delete tools[id];
    for (const [id, { kbd }] of Object.entries(KEYS)) if (tools[id]) tools[id] = { ...tools[id], kbd };
    return tools;
  },
  // Shift+0 and the menu's "Reset zoom": back to 100% (tldraw's own
  // toggles to its fit when already there).
  actions(editor, actions) {
    // No tool lock (owner, 2026-10-22): not in the preferences, no Q key.
    delete actions["toggle-tool-lock"];
    // tldraw never registers the image tool's own keys (it listens to this
    // action's instead), so Insert image's keys (9 and Ctrl+U) go here too.
    if (actions["insert-media"]) actions["insert-media"] = { ...actions["insert-media"], kbd: KEYS.asset.kbd };
    if (actions["reset-zoom"]) actions["reset-zoom"] = { ...actions["reset-zoom"], onSelect: () => zoomTo100(editor) };
    // Ctrl+ / Ctrl- step 10% at once, as the buttons do: tldraw animates
    // them, and a key pressed again mid-animation stepped from the old
    // zoom, so quick presses got stuck one step up.
    const at = (cursor: boolean) => (cursor ? editor.inputs.getCurrentScreenPoint() : undefined);
    for (const [id, cursor] of [["zoom-in", false], ["zoom-in-on-cursor", true]] as const)
      if (actions[id]) actions[id] = { ...actions[id], onSelect: () => void editor.zoomIn(at(cursor)) };
    for (const [id, cursor] of [["zoom-out", false], ["zoom-out-on-cursor", true]] as const)
      if (actions[id]) actions[id] = { ...actions[id], onSelect: () => void editor.zoomOut(at(cursor)) };
    // One undo for the whole page, drawing and card edits in order
    // (pageUndo.ts). Ctrl+Y redoes too, as in Excalidraw on Windows.
    if (actions.undo) actions.undo = { ...actions.undo, onSelect: () => pageUndo(editor) };
    if (actions.redo) actions.redo = { ...actions.redo, kbd: "cmd+shift+z,ctrl+shift+z,ctrl+y", onSelect: () => pageRedo(editor) };
    // Ctrl+K: the selected item's link, on every kind of item (src/links/),
    // not only tldraw's shapes that have a link of their own.
    if (actions["edit-link"]) actions["edit-link"] = { ...actions["edit-link"], kbd: "cmd+k,ctrl+k", onSelect: () => editSelectedLink(editor) };
    return actions;
  },
  translations: { en: { "tool.lasso": "Lasso select", "tool.widgets": "Add widget", "tool.stamps": "Stamps","tool.board": "Board", "tool.map": "Map", "tool.slate": "Slate", "tool.bets": "Bets", "tool.ladder": "Ladder", "tool.planned": "Planned", "tool.injuries": "Injuries", "tool.rosters": "Rosters", "tool.lines": "Lines", "tool.plays": "Play check", "tool.angle": "Angle", "tool.stats": "Stats", "tool.rotations": "Rotations", "tool.markup": "Markup", "page-menu.create-new-page": "+ Empty page", ...LINK_TRANSLATIONS } },
};

/** tldraw's selection handles, with grab zones that work at the page's edge. */
const overlayUtils = [EdgeSelectionForeground];

/** Under the main menu (top left): the style panel, as in Excalidraw. */
function UnderMenu() {
  return (
    <>
      <StylePanel />
      <DefaultHelperButtons />
    </>
  );
}

function InFront() {
  return (
    <>
      <LassoOverlay />
      <MarkupLayer />
      <DragOutline />
      <BoardPicker />
      <MapPicker />
      <WidgetPicker />
      <SlateKindPicker />
      <LadderPicker />
      <RostersPicker />
      <PlaysPicker />
      <RotationsPicker />
      <StampsTray />
      <StampLibrary />
      <AskCategory />
      <ImportNotice />
      <BoardFileNotice />
      <DayLinkNote />
      <MapEditingBar />
      {/* Each linked item's link icon, and the link field (src/links/). */}
      <LinkBadges />
      <LinkPrompt />
      <ThingMenu />
    </>
  );
}

/** Excalidraw's layout: main menu top left with the style panel under it,
    tools top centre, zoom and undo/redo bottom left, page arrows bottom
    right (PageArrows). */
const components: TLComponents = {
  MainMenu,
  ContextMenu,
  // The page list opens from "2 / 4" at the bottom right (PageArrows).
  PageMenu: null,
  QuickActions: null,
  ActionsMenu: null,
  StylePanel: null,
  HelperButtons: UnderMenu,
  Toolbar: null,
  TopPanel: Toolbar,
  NavigationPanel: ZoomUndo,
  HelpMenu: null,
  Background: SheetBackground,
  InFrontOfTheCanvas: InFront,
  // A shape that fails outside a widget's own boundary (GT-1): a box that
  // says so, not tldraw's bare "Error".
  ShapeErrorFallback: ShapeFailed,
  // GT-40: the bar over picked words, with underline, strikethrough and colour (src/text/).
  RichTextToolbar: TextBar,
};

// tldraw's own "1–9 press the nth toolbar button" would override the
// Excalidraw number keys; `text`: the words' colour (GT-40, src/text/).
// `onClipboardPasteRaw`: a pasted NBA Cup table keeps its day (GT-56, src/pages/pictureDay.ts); tldraw pastes as usual.
const options: Partial<TldrawOptions> = {
  enableToolbarKeyboardShortcuts: false,
  text: textOptions,
  onClipboardPasteRaw: (info) => {
    pictureDayPaste(info.editor, info.source === "clipboard-read" ? info.clipboardItems : undefined);
  },
};

function setUp(editor: Editor) {
  try {
    if (!localStorage.getItem(DEFAULTS_KEY)) {
      // Dark by default (owner's rule). Box select picks only what is
      // wholly inside the box, as in Excalidraw.
      editor.user.updateUserPreferences({ colorScheme: "dark", isWrapMode: true });
      localStorage.setItem(DEFAULTS_KEY, "1");
    }
  } catch {
    editor.user.updateUserPreferences({ colorScheme: "dark", isWrapMode: true });
  }
  // Paste at the cursor (owner, Edges round item 4): tldraw's own "Paste
  // at cursor" preference, turned on once for everyone (it stays in the
  // main menu's Preferences); off the page, pasteAtCursor.ts uses the
  // middle of the view.
  try {
    if (!localStorage.getItem(PASTE_AT_CURSOR_KEY)) {
      editor.user.updateUserPreferences({ isPasteAtCursorMode: true });
      localStorage.setItem(PASTE_AT_CURSOR_KEY, "1");
    }
  } catch {
    editor.user.updateUserPreferences({ isPasteAtCursorMode: true });
  }
  // GT-122: every load starts in yellow (lines and texts share tldraw's colour style). A colour picked later is for
  // this load only: tldraw keeps the next shape's styles in memory. Not an undo step.
  editor.setStyleForNextShapes(DefaultColorStyle, "yellow", { history: "ignore" });
  // For the e2e tests (and the console).
  (window as unknown as { editor: Editor }).editor = editor;
  (window as unknown as { gauntletPictures: typeof pictures }).gauntletPictures = pictures;
  // Pictures: none kept as text inside a record; smaller copies made quietly.
  const stopDataUrls = keepPicturesOutOfRecords(editor);
  const stopPictures = pictures.attach(editor);
  // What was drawn just before a reload or tab close, not yet saved by tldraw.
  const stopJournal = unsavedJournal(editor, OWN_BOARD ?? "");
  // The page this tab was on before a reload.
  const stopPage = rememberPage(editor, OWN_BOARD ?? "");
  // GT-72: the game is in the bar on top; the card older boards have on page 1 goes
  if (CURRENT_GAME) dropOldGameCard(editor, CURRENT_GAME);
  // GT-132: a new game board starts with its rosters (one from before gets them from the bar: GameBarCard.tsx)
  if (CURRENT_GAME) putFirstRosters(editor, CURRENT_GAME, false);
  // GT-138: a new ladder board starts with the ladder and what comes next (its rungs' pages: LadderBarInfo.tsx)
  if (OWN_LADDER) putLadderPage(editor, OWN_LADDER, readLadderBoards()[OWN_LADDER]?.name ?? "");
  // A day in the address ("/?date=2026-11-24") wins over it (GT-23).
  // GT-43: found by each page's day (a guess from when it was saved does not count). New pages remember the day
  // they were made; days set in Saved boards ("Fix days", GT-45) come in.
  // GT-60: a game board's pages have the game's day, a ladder board's none: no page days, no day in the address.
  const noop = () => {};
  const own = !!OWN_BOARD;
  const stopMade = own ? noop : keepMadeDays(editor);
  // GT-139: the pages stay in order by day; on a board of its own, with no days, a page moved in the list is called by its place (GT-107).
  const stopPageOrder = own ? keepPageNames(editor) : keepPagesByDay(editor);
  const stopWishes = own ? noop : keepDayWishes(editor);
  const stopPictureDays = own ? noop : keepPictureDays(editor);
  // GT-163: a game's board says which sport boards its day has
  const stopSportBoards = own ? noop : keepSportBoards(editor);
  if (!own) openDayLink(
    editor,
    (id) => {
      const d = pageDayOf(editor, id);
      return d && d.from !== "saved" ? d.day : null;
    },
    // GT-49: a day whose page left for Saved boards opens there.
    (iso) => dayLeft(new Set(editor.getPages().map((p) => p.id as string)), iso),
  );
  // The tab title names the page shown (GT-15).
  const stopTitle = CURRENT_GAME ? (() => ((document.title = gameTabTitle(CURRENT_GAME)), noop))() : OWN_LADDER ? (() => ((document.title = ladderTabTitle(OWN_LADDER)), noop))() : followPageTitle(editor);
  // Size the page to the window (and what's on it); open it at 100%, top
  // left. A saved camera (from another window size) may sit outside it.
  showPageStart(editor);
  const stopInside = keepInsideSheet(editor);
  const stopWall = edgeWall(editor);
  // Resize an unselected item from its edge or corner, as in Excalidraw.
  const stopHoverResize = hoverResize(editor);
  // GT-55: a double-click on a widget never makes a text box (src/whiteboard/noTextOnWidgets.ts).
  const stopNoTextOnWidgets = noTextOnWidgets(editor);
  // Page edges and packed pages (src/pages/edges.ts): box select reaches
  // past an edge, the held C key starts a box on an item, the floating
  // controls give way to a selection's handles.
  const stopBrush = brushPastEdges(editor);
  // Widgets in 3 actions: the picker places at the cursor; a board, list or
  // map copied in its app pastes as that live widget (src/widgets/).
  const stopOverPage = trackPointerOverPage(editor);
  const stopPasteWidgets = pasteWidgets(editor);
  // GT-35: statmuse-builder's "Put on whiteboard" text pastes as a Stats widget (src/stats/AddStats.tsx).
  const stopPasteStats = pasteStats(editor);
  const stopPasteMiddle = pasteMiddleOffPage(editor);
  // The save status (src/backup/save.ts): the whiteboard's own edits, and
  // Boardkit's save health (a board write failing is "Not saved").
  const stopEdits = editor.store.listen(() => markChanged(), { source: "user", scope: "document" });
  setAppSaveFailing(useSaveHealth.getState().failing.length > 0);
  const stopHealth = useSaveHealth.subscribe((h) => setAppSaveFailing(h.failing.length > 0));
  const stopBoxKey = trackBoxKey();
  const stopYield = controlsYield(editor);
  // The style panel hides while a widget under it is edited (GT-12).
  const stopHideForEditing = hideStylePanelForEditing(editor);
  // GT-68: a click on a widget's card, note, chip or link does not pick the widget (no style panel flash).
  const stopHoldPicks = holdWidgetPicks(editor);
  // GT-84: a right-click on a thing inside a live widget opens that thing's menu, not the whiteboard's.
  const stopRightClicks = rightClicks(editor);
  // Lines and arrows drawn nearly level or upright come out straight.
  const stopStraight = straightLines(editor);
  // GT-40: coloured words follow dark / light mode (src/text/colorVars.ts).
  const stopTextColors = watchTextColorVars(editor);
  // Pasting a web address makes a web embed (src/embed/).
  const stopEmbeds = webEmbeds(editor);
  // Links in boards and maps only shown, not edited, open on a click (src/links/).
  const stopLinks = linkOpener(editor);
  // Red marks, never saved; cleared on leaving the page (src/markup/).
  const stopMarkup = markup(editor);
  // Editing a map: the whole page is its space (src/maps/mapEditing.tsx).
  const stopMapEditing = mapEditing(editor);
  // "Unlink map" on a board widget is one undo step (src/boards/mapLink.tsx).
  const stopUnlinks = keepUnlinksUndoable(editor);
  const stopNext = applyNextMeta(editor);
  const stopFilled = keepFilled(editor);
  const stopUndo = undoSkipsSelection(editor);
  const stopPageHistory = keepPageHistory(editor);
  // Cards are objects of their own: picked with one click, moved between
  // lists by a drag, picked one by one by a box (GT-6; src/cards/).
  const stopCards = keepCardPointer(editor);
  const stopCardBrush = brushPicksCards(editor);
  const stopCardObjects = keepCardObjectsTrue(editor);
  // A card off every list is dropped on a list again (GT-6 step 2).
  const stopFreeCards = keepFreeCardDrops(editor);
  // Delete, Ctrl+D, copy and paste work on cards (GT-6 step 3).
  const stopCardCopies = keepCardCopyDelete(editor);
  // Things dropped on a card stick to it and follow it (GT-19).
  const stopStick = keepThingsOnCards(editor);
  const stopTakeBack = takeBackEmptyNewBoards(editor);
  const stopTakeBackMaps = takeBackEmptyNewMaps(editor);
  const stopCopies = keepCopiesIndependent(editor);
  const stopAngleBets = keepAngleBets(editor);
  const stopApps = appsTogether();
  // Every page saves itself to the library in the save folder (GT-32; a lazy chunk: nothing of it slows the start).
  // GT-60: not a game's or a ladder's board: the 7-page rule and the move to Saved boards never touch it.
  let stopLibrary: (() => void) | null = null;
  let libraryGone = own;
  if (!own) void import("../library/library").then(({ keepLibrary }) => {
    if (!libraryGone) stopLibrary = keepLibrary(editor, `TLDRAW_DOCUMENT_v2${PERSISTENCE_KEY}`);
  });
  // "Send to whiteboard" from Saved boards, in another tab or before this one opened (GT-50, src/library/sends.ts).
  let stopSends: (() => void) | null = null;
  if (!own) void import("../library/sendsLive").then(({ keepSends }) => {
    if (!libraryGone) stopSends = keepSends(editor, `TLDRAW_DOCUMENT_v2${PERSISTENCE_KEY}`);
  });
  // Excalidraw pastes and .excalidraw files: our own import (src/import/excalidraw/).
  ourExcalidrawImport(editor);
  // Pasted or inserted pictures arrive inside the window (src/pages/arrive.ts).
  const stopArrive = picturesArriveInside(editor);
  return () => {
    stopArrive();
    stopCardCopies();
    stopStick();
    stopApps();
    libraryGone = true;
    stopLibrary?.();
    stopSends?.();
    stopTakeBackMaps();
    stopCopies();
    stopAngleBets();
    stopTakeBack();
    stopPageHistory();
    stopCards();
    stopCardBrush();
    stopCardObjects();
    stopFreeCards();
    stopUndo();
    stopJournal();
    stopPage();
    stopMade();
    stopPageOrder();
    stopSportBoards();
    stopWishes();
    stopPictureDays();
    stopTitle();
    stopInside();
    stopWall();
    stopHoverResize();
    stopNoTextOnWidgets();
    stopBrush();
    stopOverPage();
    stopPasteWidgets();
    stopPasteStats();
    stopPasteMiddle();
    stopEdits();
    stopHealth();
    stopBoxKey();
    stopYield();
    stopHideForEditing();
    stopHoldPicks();
    stopRightClicks();
    stopStraight();
    stopTextColors();
    stopEmbeds();
    stopLinks();
    stopMarkup();
    stopMapEditing();
    stopUnlinks();
    stopNext();
    stopFilled();
    stopDataUrls();
    stopPictures();
  };
}

export function Whiteboard() {
  // GT-72: the bar on top of a game board follows the whiteboard (its pop-ups close on a pan or zoom)
  const [barEditor, setBarEditor] = useState<Editor | null>(null);
  const mounted = useRef<Editor | null>(null);
  return (
    <>
    {CURRENT_GAME && <GameBar game={CURRENT_GAME} editor={barEditor} />}
    {OWN_LADDER && <LadderBar ladder={OWN_LADDER} editor={barEditor} />}
    <div className={OWN_BOARD ? "gauntlet-whiteboard gs-game-board" : "gauntlet-whiteboard"}>
      <Tldraw
        persistenceKey={PERSISTENCE_KEY}
        // Only `resolve`: tldraw lays what is given here over its own local
        // store (useLocalStore.ts spreads it last), so upload and remove
        // stay tldraw's. Its type asks for a whole store.
        assets={pictures.assets as TLAssetStore}
        licenseKey={import.meta.env.VITE_TLDRAW_LICENSE_KEY || undefined}
        shapeUtils={shapeUtils}
        overlayUtils={overlayUtils}
        tools={[LassoTool, MarkupTool]}
        overrides={overrides}
        components={components}
        cameraOptions={PAGE_CAMERA}
        options={options}
        // GT-117: the page list's "+ Empty page" is for no day
        onUiEvent={(name, data) => {
          if (name === "new-page" && data?.source === "page-menu" && mounted.current && !OWN_BOARD) madeToday(mounted.current, mounted.current.getCurrentPageId());
        }}
        onMount={(e) => {
          mounted.current = e;
          if (OWN_BOARD) setBarEditor(e);
          return setUp(e);
        }}
      >
        <PageArrows />
        {!OWN_BOARD && <DayLine />}
      </Tldraw>
      <BoardkitParts />
      <MapParts />
    </div>
    </>
  );
}
