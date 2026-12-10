INSTRUCTIONS FOR EVERY SESSION (read first)
1. PROJECT.md (this document) is the plan. Every session starts by reading
   PROJECT.md, then HANDOFF.md.
2. Build ONE PHASE at a time (see section 6). Do not start the next phase
   or anything else, even if it looks easy or related.
3. When a phase is done and its automatic tests pass, STOP. Tell me in
   plain words (I'm not a developer):
   - what was built,
   - what I should try by hand to check how it feels,
   - anything that didn't work or that you had to change from this plan.
   Then wait for me to say "go to phase N".
4. Follow the HANDOFF RULES (section 7) in every session.

GAUNTLET HOME — WHAT I WANT

The idea: the home page IS the app. It's a whiteboard with live widgets.
Boardkit (lists + cards) and Linkkit (boxes + arrows maps) are not websites
shown on the whiteboard; they are kinds of objects you place on it, like
Excalidraw's rectangle tool. Today I can only bring them into Excalidraw as
screenshots. That's the problem this solves.

0. Foundation
   - Build on the tldraw SDK (tldraw.dev), not Excalidraw's code and not
     from scratch. Reason: boards and maps must be real canvas objects that
     scale, stay editable, and take arrows to single cards. tldraw is built
     for custom objects; Excalidraw treats outside things as embedded windows.
   - License: free in development. For the live site, use the free hobby
     license (non-commercial, keeps the "made with tldraw" watermark).
     If this ever becomes a paid product, it needs a commercial license.
   - I'm used to Excalidraw. Make it FEEL like Excalidraw: same kind of
     toolbar, same keyboard shortcuts where possible, same simple look.
   - Write automatic tests for everything that can be tested automatically.
     I only want to check by hand how it feels.

1. Floor: everything Excalidraw does
   Drawing, shapes, arrows, text, selecting, smooth zoom and pan.
   - LASSO selection is required from day one: draw a free loop around
     things to select them, in addition to the normal box drag-select.
     If tldraw doesn't have it built in, build it in phase 1. Adding it
     later has been a pain every time.
   - Lasso and box selection must work on everything, including cards
     inside boards and boxes inside maps.

2. Pages
   - Not infinite. In Excalidraw you get a default page and can scroll up
     and down forever. In the gauntlet a page is BOUNDED: at 100% it is at
     least the window's size and it grows only with what is on it; you
     can't scroll or drag anything past its edges (DECISIONS 2026-10-19).
   - If I want more space, I go to a new page. Two arrow buttons in the
     bottom-right corner: previous page and next page.
   - Pressing "next" on the last page creates a new empty page.
   - Each page is its own sheet. Nothing sits across two pages.
   - Each page is a unit: I can name it, jump to it and reorder it (from
     the page list that "2 / 4" opens). No present mode (DECISIONS
     2026-10-20).

3. Boards and maps on the whiteboard
   - Think "LIVE SCREENSHOT": a board or map sits on the page like a pasted
     image, but everything inside it is real and editable.
   - I resize it like an image by dragging its corners; the whole thing
     scales up or down, content included.
   - I edit the content right there: add, rename, move, and delete cards
     and boxes without opening anything.
   - It's part of the drawing, not a window. No frame with its own
     scrollbar, nothing hidden inside. It zooms with everything else.
   - A board and its synced map are ONE object that flips between list view
     and map view. I can split it to show both side by side when I want.

4. Cards can go anywhere
   - Drag a card into another board, into a map (it becomes a box), or loose
     onto the whiteboard (like a sticky note), and back again.
   - Dragging MOVES the card. Holding a key while dragging makes a copy.
   - If a card leaves a board that's synced with a map, it leaves the map too.

5. Better than Excalidraw (all required)
   a. Notes stick to things: a note attached to a card follows it when it moves.
   b. Arrows connect to anything (a single card inside a board, a single box
      inside a map) and stay attached when things move.
   c. Templates: build a layout once (e.g. a game + tv tag + notes box) and
      stamp it out many times, or for each new page.
   d. Snap and align into clean columns and grids, no hand-nudging.
   e. Live data instead of screenshots (schedules, scores, injury reports).
   f. Agent: paste a screenshot and it becomes real cards on the page.

6. Build order (each phase must be usable on a real page before the next)
   STATUS 2026-11-21: this list is history. Phases 1, 2, 2.5, 3 and the
   speed session are done. The plan is FEATURE_BACKLOG.md: phase 4 is
   GT-6 (cards go anywhere) plus GT-18, GT-19, GT-20 (Held); "notes stick
   to cards" became "anything can be attached to a card" (the Note tool
   was removed in phase 2.5). Phase 5 is IDEAS.md I-2 and I-3. Phase 6:
   live data started early as the Slate widgets; the screenshot agent is
   I-4. "A card dragged into a map becomes a box" (section 4) is I-5.
   Phase 1 — The floor: whiteboard, drawing tools, box select + lasso,
             zoom and pan, fixed pages, next/previous arrows.
             Test: I can rebuild my 20/10 betting page by hand in it.
   Phase 2 — Boardkit as a live object: resize from the corners, edit cards
             in place. My existing boards move over from gauntlet-home.
   Phase 3 — Linkkit as a live object, plus the synced board/map object
             that flips and splits.
   Phase 2.5 — Polish round: docs/PHASE-2.5.md, a fixed list. When it's
             done, phase 3 starts.
   Speed session — after phase 3, a dedicated session with boards and maps
             together on a realistic page. Zoom's worst frames are 50-67 ms
             today; measure where the time goes before changing anything.
             No speed work before then.
   Phase 4 — Things connect: cards go anywhere, notes stick to cards,
             arrows attach to single cards and boxes (5a, 5b).
             Owner's decision (2026-10-20): cards become real whiteboard
             objects: directly clickable, draggable, selectable by box and
             lasso, with no double-click to enter a board first. A board
             works like a frame: a named container, moved and resized as a
             whole by its title bar or by selecting it. No interim "two
             clicks" mode is to be built.
   Phase 5 — Speed: templates and snap/align (5c, 5d).
   Phase 6 — Outside world: live data and the screenshot agent (5e, 5f).
             Each is its own project; don't start before phases 1–5 are solid.

7. HANDOFF RULES (I switch between Claude and other agents when I run out
   of credits; a session can be cut off at ANY moment without warning)
   - ONE agent works on this repo at a time. Never two at once.
   - PROJECT.md is the single source of truth. Read it fully before
     touching anything, then read HANDOFF.md.
   - Keep a file called HANDOFF.md and update it AFTER EVERY STEP, not
     just at the end, because the session may stop mid-task. It contains:
       * current phase and what's done in it,
       * what's half-done and exactly where it stopped,
       * what's broken or known to be wrong,
       * the next concrete step,
       * any decision made that changes this plan, and why.
   - Work in small steps. Save each step with a clear description as soon
     as it works, so a cut-off never loses more than the current step and
     a bad change can be undone alone.
   - HANDOFF.md never exceeds 100 lines. When a task is done, move its
     entry to docs/HISTORY.md. Open items, broken things, deadlines and the
     next step never leave HANDOFF while still true. If 100 lines is truly
     too tight, say so in the report instead of going over.
   - Keep a DECISIONS section in PROJECT.md. Any change to the plan gets
     written there; never change the plan silently.
   - Any decision the owner makes goes into DECISIONS in the same commit as
     the code, never only into HANDOFF.
   - Phase 2.5 = docs/PHASE-2.5.md, a fixed list. When it's done, phase 3
     starts. During a phase, a new ask from the owner is done right away
     only if it blocks daily use (data loss, something broken or
     unusable); anything else goes to the IDEAS section at the end of
     PROJECT.md, and the agent tells the owner so instead of building it.
   - Before saving a step, run the automatic tests. If something is left
     broken, say so at the top of HANDOFF.md.
   - Code must be organized so each part (whiteboard, pages, boards, maps,
     connections) lives in its own clearly named area, and a new agent
     can understand one part without reading everything.

How I use it: a page holds items (like a game) each with my notes next to
them, packed densely in columns, plus my lists. Everything should feel fast
and fluid; that matters more than features.

DECISIONS

Changes to the plan, newest last. Each says what and why.

- (replaced by 2026-10-20, the whiteboard IS the gauntlet) 2026-10-18 — During phase 1 the whiteboard lives at /whiteboard, not the
  home page. The home page (/) still shows the older iframe canvas
  ("stones"): it holds the owner's current layout and Linkkit's e2e tests
  use it. The whiteboard takes over / when it can replace it (to decide
  with the owner, at the latest when boards move over in phase 2). The
  older canvas is documented in docs/GAUNTLET-PLAN.md and in git history
  (PROJECT.md before 2026-10-18).
- 2026-10-18 — The live site needs the owner's free tldraw hobby license
  key. Without one, tldraw hides the editor on the live site after 5 s (it
  works on localhost without a key). The key goes into the build as
  VITE_TLDRAW_LICENSE_KEY.
- (replaced by 2026-10-19, page size) 2026-10-18 — tldraw 5.5.2. Page size: one 1920 x 1080 sheet per page
  (16:9, so a page is also a slide). You can zoom in, not out past the
  whole sheet, and can't pan past its edges.
- 2026-10-18 — tldraw has no lasso, so phase 1 adds one (key W, toolbar
  button next to Select). It selects what is wholly inside the loop. Box
  select was also set to "wholly inside", as in Excalidraw. Excalidraw's
  number keys 1-0 pick the tools in Excalidraw's order; D is the diamond
  and P the pen (tldraw uses D for the pen).
- (replaced by 2026-10-20, page controls) 2026-10-18 — "Present as a slide" (section 2) is done in phase 1, since
  it belongs to pages: full screen, read-only, arrow keys go page to page.
  Naming, jumping to and reordering pages use tldraw's own page menu (top
  left).
- 2026-10-18 — Phase 2: a board on the whiteboard IS the Boardkit board
  (owner's choice). The whiteboard object reads and writes the same
  `boardkit:board:<id>` record /boardkit uses (same origin, merged by
  `rev`), so an edit shows in both, a linked Linkkit map keeps following,
  and Boardkit's folder backups keep covering it. "Moving my boards over"
  therefore means placing them; nothing is copied, and /boardkit keeps
  working. Deletes go to Boardkit's own trash.
- 2026-10-18 — Phase 2: lasso and box select pick a whole board. Picking
  single cards inside a board comes with phase 4, when cards become
  things that move anywhere (section 1 asks for it; it needs the same work).
- (backgrounds part replaced by 2026-10-19, no board background; undo part
  replaced by 2026-10-20, one undo for the page)
  2026-10-18 — Phase 2, how a board behaves. It is drawn at its natural
  size (Boardkit's list widths, every card shown, no scrollbar) and scaled
  as a whole: dragging a corner sets the scale, aspect kept. Its box follows
  the content (more cards, taller board) but never past the sheet: a board
  that would overflow shrinks to fit. Double-click (or Enter) edits it in
  place: click a title to rename, drag a card to move it, x deletes it into
  Boardkit's trash, "+ Add a card" adds (Enter keeps adding). Escape or a
  click outside ends editing. While editing, Ctrl+Z / Ctrl+Shift+Z undo and
  redo that board's card edits; outside, Ctrl+Z is the whiteboard's (moves,
  resizes). Boardkit's pregame/postgame thots stay hidden, as Boardkit shows
  them by default; background images aren't drawn (colour backgrounds are).
  A full trash refuses a delete instead of forgetting the oldest card.
- 2026-10-18 — tldraw key is a temporary evaluation key, expires Nov 1
  2026; swap for the permanent hobby key when it arrives. It is stored only
  in Vercel (project `gauntlet-home` → Settings → Environment Variables →
  `VITE_TLDRAW_LICENSE_KEY`, Production and Preview), not in the code, so
  swapping is one change: edit that value, then redeploy (Vite bakes it
  into the build). Steps are in HANDOFF.md. The evaluation key shows no
  "made with tldraw" watermark; the hobby key will.
- (replaced by 2026-10-19, page size) 2026-10-18 — Owner's phase 1 fix list (HANDOFF.md). "100%" is the page
  filling the window edge to edge, and nothing outside the page ever
  shows. A window that isn't 16:9 can't show the whole page at once
  without showing outside it, so the page fills the window and its other
  axis runs past: at 100% it pans along that one axis only, up to the
  page's edge. (Present on a 16:9 screen shows the whole page.)
- 2026-10-18 — The style panel is our own, after Excalidraw's (left under
  the main menu), shown only while something is selected (owner: "close
  when nothing is selected"; Excalidraw also shows it while a drawing tool
  is on). Styles tldraw lacks are kept in each shape's `meta`: font size
  apart from stroke width (two sizes smaller than tldraw's smallest) and a
  background colour apart from the outline.
- (replaced by 2026-10-19, page size) 2026-10-18 — Replaces the "100%" part of the fix-list entry above
  (owner's decision after the re-test): "100%" shows the WHOLE page,
  centred; a window that isn't 16:9 gets dark bars at the sides (or top
  and bottom). At 100% nothing scrolls, on any screen. Zoomed in, you pan
  only up to the page's edges (along an axis where the page is still
  narrower than the window it stays centred).
- 2026-10-18 — Undo and redo skip steps that only change the selection, as
  in Excalidraw: one Ctrl+Z undoes a shape just drawn, even after Escape
  (tldraw made deselecting its own undo step). Ctrl+Y also redoes.
- 2026-10-19 — Owner: phase 2 goes live only after (1) the owner has
  tested it by hand AND (2) the owner's real Boardkit and Linkkit data on
  gauntlet-home.vercel.app has a backup the owner can restore. The backup
  is set up before anything goes live.
- (replaced by 2026-10-20, the whiteboard IS the gauntlet) 2026-10-19 — Owner: the old home page (/) stays for now; revisit
  replacing it with the whiteboard after phase 3.
- 2026-10-19 — Page size (owner, phase 2 go-live round, after the
  `fullscreen-page` hand test; was only in HANDOFF). The page is at least
  the window's size at 100% and grows with its content; no bars. A smaller
  window (e.g. snapped to half the screen) keeps the zoom and the content's
  size and place, shows part of the page, and you pan to the rest, up to
  its edges. Zoom out only while the page still covers the window. 100% =
  one page unit per screen pixel. Why: Excalidraw-like fullscreen; the
  dark bars wasted the screen and a resize must never move or rescale
  content.
- 2026-10-19 — Edge wall (was only in HANDOFF). While dragging or
  resizing, the item stops at the page's edge and slides along it (a
  resize handle stops there; a line end or pen stroke too, while drawing).
  Anything else past an edge (paste, nudge) is pulled back after. Why:
  the page is bounded, and pulling things back only after the drop made
  them jump.
- 2026-10-19 — Naming (owner; was only in HANDOFF): things placed on the
  whiteboard (boards, maps, ...) are "widgets", not "stones", in
  comments, docs and reports. Why: "stones" was the old iframe canvas's
  word.
- 2026-10-19 — Boards on the whiteboard show no board background (owner;
  was only in HANDOFF): no panel, colour or picture behind the lists; a
  background set in Boardkit shows only in /boardkit. Why: a board should
  sit on the whiteboard like part of the drawing.
- 2026-10-19 — Vercel previews open without a Vercel login (owner's
  request, so the owner can test without the terminal): project
  `gauntlet-home` → Deployment Protection → Vercel Authentication is off
  (`vercel project protection disable gauntlet-home --sso`). Production
  was already public. To turn it back on:
  `vercel project protection enable gauntlet-home --sso`. Boardkit
  (v0.0.95) runs on these previews, without automatic folder backups, so
  a preview's test boards never reach the real backup folder.
- 2026-10-19 — The backup the owner asked for (entry above) is one page,
  gauntlet-home.vercel.app/backup/, not each app's own export. "Save a
  backup" downloads ONE file with everything this site keeps in the
  browser: every localStorage key (Boardkit, Linkkit, the home page) and
  every IndexedDB database (Boardkit's background pictures, the
  whiteboard's pages). Why: the owner needs one file and one restore for
  both apps; a copy of the storage itself also keeps what the apps'
  exports leave out (Boardkit's trash, a Linkkit map linked to a board,
  settings) and needs no change when an app adds a key. "Restore from a
  backup file…" puts the browser back exactly as in the file, after
  downloading a copy of what is there now (so a restore can be undone);
  only a picked backup folder can't go in a file, and a restore leaves it
  as it is. Boardkit's and Linkkit's own exports and folder backups stay
  as they are.
- 2026-10-19 — Owner: automatic backups go live on their own, before
  phase 2. They are added to the /backup/ page (same file format), not a
  second page: on opening the home page, the whiteboard or /backup/, and
  every 10 min, the same backup "Save a backup" downloads is kept in this
  browser (IndexedDB `gauntlet-auto-backups`) if anything changed; the
  page lists them with "Restore this" and "Download". Kept: newest 30 +
  one a day for 90 days, within a budget: backups use at most 20% of the
  site's storage quota, and none is kept if the site would then use more
  than 60% of it, so Boardkit's pictures and the whiteboard always have
  room. A backup that can't be kept shows a warning on the page (and on
  /backup/). They live in the same browser storage as the data: clearing
  the browser's data loses them too; only a saved file protects against
  that.
- (undo part replaced by 2026-10-20, empty new boards) 2026-10-20 — "+ New board" in the whiteboard's Board picker makes a real
  Boardkit board through Boardkit's own code (`createWhiteboardBoard`):
  empty, as Boardkit's own "+ New board" makes one, named "Untitled"
  (owner's wording; Boardkit's own dialog suggests "Untitled board N" but
  lets two boards share a name, so two untitled boards are both
  "Untitled"). Undo takes the widget off the whiteboard and leaves the
  board in Boardkit's list, as deleting a board widget does: Boardkit has
  no board trash, and deleting a board there is permanent. Redo puts the
  same board back. Such boards are deleted at /boardkit if unwanted.
- 2026-10-20 — Widgets inserted from the Board menu go in the middle of the
  current view. Picking an existing board used the page's middle, which a
  zoomed-in view may not show; now it is placed as "+ New board" is (same
  code): in the view's middle, kept inside the page, selected.
- 2026-10-20 — Automatic backups are also written to a folder the owner
  picks on /backup/ (File System Access), same file, same keep rule (30
  newest + 1/day for 90 days); only gauntlet-auto-*.json files are ever
  deleted. A banner on / and /whiteboard/ shows when no folder is picked
  or the browser needs permission again (Reconnect button). Why:
  in-browser backups die with the browser's data.
- 2026-10-20 — Page controls (owner, phase 2.5 item 13). Top left only the
  main menu (tldraw’s page menu is gone from there). Bottom right only
  "‹ 2 / 4 ›": the arrows and the position, never a page name.
  Clicking "2 / 4" opens tldraw’s own page list (jump, rename, reorder,
  duplicate, delete, add), just above it. The control sits on the
  watermark’s row, directly to its left (never over it: the hobby
  license needs it visible); with no watermark, in the corner. Present mode
  is removed entirely. Keys: ←/→ go to the previous/next page when
  nothing is selected and no text is edited (→ never makes a page); with
  a selection they nudge it. The on-screen › and PageDown on the last
  page still make a new page. Laser, sticky note and frame tools are gone
  too (toolbar, overflow menu, keys); such shapes already drawn stay.
  Zoom buttons and Ctrl+/Ctrl- go in 10% steps up to 800%.
- 2026-10-20 — The whiteboard IS the gauntlet: '/' is the whiteboard. The
  stones canvas was a failed attempt and is deleted; nothing is built on
  it. "/whiteboard" and "/whiteboard/" redirect to "/" (old links keep
  working); automatic backups start on "/". Deleted: src/canvas/,
  src/domain/, its e2e (canvas.e2e.ts), and in Linkkit the e2e that only
  tested Linkkit inside the canvas's frames (embed.e2e.ts, the "Add a
  stone" step of boardname.e2e.ts). Linkkit's embed mode itself
  (`?embed=1`) stays: the real-data and read-only tests still open maps
  that way. The old canvas's saved data (localStorage `gauntlet:canvas`,
  `gauntlet:scroll`) is left in place until the owner says to delete it.
- 2026-10-20 — Board widget polish (owner, phase 2.5 items 15-20), in
  Boardkit's whiteboard mode only; standalone /boardkit unchanged. Add
  buttons are found by fixed markers (`data-add`), never their text. "+ Add
  a list" is a slim "+" on the last list's right edge, shown while the
  pointer is over the board or it is selected; "+ Add a card" a slim "+"
  on a list's bottom edge, shown only on the list the pointer is over.
  Neither takes room: the widget's box hugs the lists. A board with no
  lists, and an empty list, keep the full buttons. A list header shows its
  title and count; its other controls only while the pointer is over that
  header. The header's x is gone: "⋯" opens the list's menu, with "Delete
  list…" (undo brings the list back). The board's name shows on hover or
  while selected (its room kept; in phase 4 it becomes the handle). Lists
  are as tall as their content. A press on a showing slim "+" starts
  editing and opens that field.
- 2026-10-20 — Failed board saves on the whiteboard are no longer silent
  (owner, item 21): Boardkit's own save health drives a banner on the
  whiteboard ("Board changes aren't being saved", "Try again") and the
  browser's "Leave site?" prompt while any board write fails.
- 2026-10-20 — One undo for the whole whiteboard page (owner, item 22):
  Ctrl+Z, Ctrl+Y, Ctrl+Shift+Z, the bottom-left buttons and the menu undo
  and redo the latest thing done on the page, a drawing change or a card
  edit, in order, whether or not a board is being edited (a text field
  being typed in keeps its own undo). tldraw and Boardkit keep their own
  histories; the page keeps the order (`src/whiteboard/pageUndo.ts`).
  Each board's history is kept while another board is edited. Edits made
  in /boardkit in another tab are not part of this page's history.
- 2026-10-20 — Empty new boards (owner, item 23; replaces the undo part of
  the "+ New board" entry): a board made with "+ New board" that is still
  empty (no lists, nothing in its trash, never renamed) is deleted from
  Boardkit too when its widget leaves the whiteboard (creation undone,
  widget deleted, page cleared), unless another widget still shows it or
  it is the last board in Boardkit's list (Boardkit never deletes its last
  board). Redo, or undoing the delete, puts the same board back, same id.
  A board with any content is never deleted this way: the widget goes,
  the board stays in Boardkit.
- 2026-10-21 — Owner: delete the old canvas's saved data. Opening the
  whiteboard removes localStorage `gauntlet:canvas` and `gauntlet:scroll`
  if present (`src/whiteboard/oldCanvasKeys.ts`). Backups made before
  still hold them.
- 2026-10-21 — Board widget look after the owner's hand test (replaces
  the look of items 16-17 in the 2026-10-20 board widget entry; when
  things show stays the same). "+ Add a card": a faint full-width row
  inside the list at its bottom, in room the list always keeps (so showing
  it never makes the list taller), only on the list under the pointer,
  stronger when pointed at. "+ Add a list": a faint ghost column right of
  the last list, as tall as it, its "+" in line with the list titles,
  outside the widget's box. The header's card count sits at its right end;
  the other controls appear just before it without the title or count
  moving. No "+" or control sits on a border (a list's or the box's).
- (click-away part replaced by 2026-10-21, click away saves) 2026-10-21 — Owner: a new list confirmed with Enter opens its "Add a
  card" field at once, focused, for its first card; Enter keeps adding,
  Escape or an empty Enter closes it (opened this way only; a field opened
  by hand still adds a blank card on an empty Enter). The add-a-list field
  closes after adding. A click elsewhere still adds no list and opens
  nothing; renaming a list with Enter only saves the name. In Boardkit
  itself and on the whiteboard (same list code).
- 2026-10-21 — Phase 3 (owner, docs/PHASE-3.md). A map on the whiteboard
  behaves like a board does now ("live screenshot"): scaled from the
  corners as a whole, double-click (or Enter) to edit in place, Escape or a
  click outside ends editing. In phase 4, boards and maps both become
  frames with real objects together.
- 2026-10-21 — Phase 3 (owner). A board that has a linked Linkkit map is
  ONE widget with a small "List | Map | Both" switch next to its name
  label, shown on hover or selection (like the label). "Both" shows list
  and map side by side inside the same widget, moved and scaled as one.
- 2026-10-21 — Phase 3 (owner). A map always fits its widget: no zoom or
  scrolling inside it; you make it bigger or smaller by scaling the widget.
  Linkkit's own zoom controls are hidden on the whiteboard.
- (band and empty-map parts replaced by 2026-10-21, map editing on the
  whole page) 2026-10-21 — Phase 3, how a map widget is built (agent's decisions,
  within the owner's above). A map is drawn by Linkkit's own components
  (Linkkit's new `src/app/whiteboard/` entry, as Boardkit's), reading and
  writing Linkkit's own records: an edit shows in /linkkit and back. Its
  natural size is the part of Linkkit's page its boxes cover, 16 px round
  them (a bracket from the page's corner, with room for its Champion box);
  an empty map is 320 x 160 ("Empty map"). When the boxes reach further
  left or up, the widget grows that way and the boxes stay where they are
  on the whiteboard. While a map is edited, a band of dotted paper 120 px
  wide shows round its boxes, outside the widget's box, to add boxes on
  (double-click) and drag them onto; a click past it ends editing. In
  Both, that band reaches only 24 px back towards the list. Placing or
  showing a map writes nothing (the bracket pitfall: a map lays out to the
  page it was last tidied on, never the window). "+ New map" makes the map
  as Linkkit's own "New map" does ("Untitled map", numbered when taken);
  Linkkit's own rule then names an untitled map after its first box.
  React Flow's attribution link is hidden on the whiteboard (MIT licence;
  many maps at once). Linkkit's own automatic backups don't run on the
  whiteboard (gauntlet's own backups cover everything).
- 2026-10-21 — Phase 3, the linked board widget (agent's decisions). The
  switch's choice is an undo step. In Both, the half double-clicked is the
  one edited (Enter: the list); while one half is edited, a press on the
  other edits that one. Edits cross between list and map at once on the
  page: each app tells the other of its own writes (the browser's storage
  event only reaches other tabs).
- 2026-10-21 — Click away saves (owner, hand-test fixes; replaces "a
  click elsewhere still adds no list and opens nothing" above). Wherever
  text is typed in Boardkit or Linkkit (on the whiteboard and in /boardkit
  and /linkkit): a new list or card, renaming a list, a card or a board, a
  map box's name, an arrow's label, any other inline field, a click or
  press anywhere outside the field saves what was typed, as Enter does,
  and the press still does what it does. A new-item field left empty just
  closes: no blank list, card or box. Escape still cancels. A new list
  saved by a click away does not open its card field (only Enter does).
- 2026-10-21 — One click, not two (owner, hand-test fixes). On the
  whiteboard, a board's controls that show on hover (the card "+" row, the
  list "+" column, the full "+ Add a list" / "+ Add a card" buttons, a list
  header's buttons, "⋯" included) work on the first click even when the
  board isn't being edited: that click starts editing and does the
  control's part at once. Found by Boardkit's markers (`data-add`,
  `data-control`). A click on plain board space still just selects the
  board. Map widgets have no such controls of their own (a box's buttons
  show only while the map is edited).
- 2026-10-21 — Excalidraw parity (owner): what still kept the owner on
  Excalidraw, done before the rest of the queue. Item 0, no leftover
  windows: every test and script runs headless unless asked
  (`HEADED=1` or `--headed`) and closes what it opens, also on failure or
  Ctrl+C; `scripts/local-e2e.mjs` checks after each run that no test
  browser is left (`scripts/leftovers.mjs`) and stops any it finds.
- 2026-10-21 — Dark and custom colours (owner, Excalidraw parity item 1).
  Stroke, Background and Text colour each get, after tldraw's colours
  (all kept): black, dark grey, dark red, brown, olive, dark green, dark
  blue, dark purple, then the last 5 custom colours used (one list for
  all three rows, kept in this browser: localStorage
  `gauntlet:recent-colors`), then a custom colour picker (colour area, hue,
  hex field; applied on letting go or Enter, one undo step each). These
  are exact colours, the same in dark and light mode: kept as hex in the
  shape's meta (`strokeHex`, `fillHex`, `textHex`, src/style/colors.ts)
  and drawn through tldraw's display values; picking a tldraw colour
  clears the exact one. A text's one colour is its Stroke (tldraw's way);
  a note's Stroke is its paper. Agent's choices: the dark shades' values
  (after Excalidraw's darkest), "Tint" fill of an exact colour drawn at
  35%.
- 2026-10-21 — Excalidraw paste and import (owner, Excalidraw parity item
  2). Pasting copied Excalidraw content, dropping a .excalidraw file on the
  whiteboard and the main menu's "Import Excalidraw file…" all go through
  our own converter (src/import/excalidraw/), not tldraw's. Kept: position,
  size, rotation, stroke width (exact, in meta `strokePx`) and style
  (Excalidraw's sketchy solid stays tldraw's sketchy "draw", roughness 0
  is plain solid), corner roundness (Excalidraw's radius, `roundPx`),
  opacity, exact colours (item 1), arrows' ends, heads and bindings (an
  arrow with more than 3 points is drawn as one curve through its middle
  point and listed), lines and freehand point by point, frames with their
  children, groups (nested too), pictures with their crop and flip.
  Fonts: hand-drawn (Virgil, Excalifont) -> tldraw's draw font, code
  (Cascadia, Comic Shanns) -> mono, every other -> tldraw's sans; exact
  font size and line height (`fontPx`, `lineHeight`), alignment, and
  Excalidraw's own line breaks; where our font runs wider, a text box is
  widened (its aligned edge kept) and a label's padding shrinks, so no
  line breaks where Excalidraw's didn't and text stays inside its box.
  Pictures become whiteboard assets before anything is drawn. Anything
  else (embeds, an unreadable colour, a picture whose data isn't in the
  paste) is a visible placeholder or listed; a notice after each paste or
  import lists everything not converted exactly (it stays until closed;
  with nothing to list it goes after 5 s). The drawing lands centred on
  the pointer (else the view; a drop where it is dropped; the menu in the
  view's middle), kept inside the page; one bigger than the page starts at
  its edge and the page grows. One undo step. Shapes' labels have no halo
  in the page's colour any more (Excalidraw has none; it showed as a light
  rim on dark fills). Why today's paste lost pictures: tldraw's converter
  creates each picture empty and fills it in afterwards, and the picture
  on the page never picked up the late data, so it stayed on tldraw's
  dotted "loading" box until a reload.
- 2026-10-21 — Crop in the style panel (owner, Excalidraw parity item 3).
  With one unlocked picture selected, the panel's Actions row has "Crop"
  (tooltip "Crop"), which starts tldraw's own crop mode exactly as the
  floating bar's crop button (kept) does; a picture imported from
  Excalidraw starts from its imported crop. Done and cancel are tldraw's:
  Enter, the floating bar's done button or a click away keeps the crop,
  as one undo step; Escape cancels the whole crop session.

- 2026-10-21 — Imported Excalidraw colours follow Excalidraw's dark mode
  (owner, hand-test round item 1). Excalidraw files store light-mode
  colours; Excalidraw's dark mode draws each element's colour through
  "invert(93%) hue-rotate(180deg)" (its applyDarkModeFilter, ported exactly
  into src/style/colors.ts `excalidrawDark`), pictures untouched. Shapes
  imported from Excalidraw (meta `excalidrawId`, so ones imported before
  too) keep the stored colours in meta and are drawn through that
  transform in dark mode, as stored in light mode. A colour the owner picks
  on such a shape afterwards is his own (meta `ownHex` lists it): the same
  in both modes, as every other exact colour (2026-10-21, dark and custom
  colours).

- (replaced by 2026-10-22, toolbar rework) 2026-10-21 — Toolbar no bigger than Excalidraw's (owner, hand-test round
  item 2). Excalidraw's toolbar measured on excalidraw.com (Edge, 1400, 1915
  and 1920 px windows): 542 x 44 px at every width. Ours: 13 tools on the
  row (Excalidraw's select, hand, rectangle, diamond, ellipse, arrow, line,
  draw, text, image, eraser, then Board and Map) and the "more" button, 37
  px each, 520 x 44. Lasso and highlighter are only in "more" (tldraw's
  slot that shows the last tool picked from there is kept off the row;
  the "more" button lights up while one is on); every key is unchanged.
  tldraw's tool-lock button, shown while a drawing tool is on, sits left
  of the row instead of above it, so the toolbar never moves down.

- 2026-10-21 — Resize from the edge without selecting first (owner,
  hand-test round item 3). Over an edge or corner of an unselected item
  (rectangle, ellipse, diamond, text, picture, board, map, note, frame,
  group, embed) the matching resize cursor shows at once; a press-and-drag
  there selects it and resizes it in the same drag (src/whiteboard/
  hoverResize.ts, edgeHit.ts). Agent's choices: the edge counts 6 screen px
  either side of it, a corner 12 px along each edge from it; a filled item
  hides the edges below it, an outline-only one doesn't; lines, arrows and
  freehand strokes keep resizing from their selection only; a widget's own
  buttons and fields (Boardkit's `data-add`/`data-control`) keep their
  click; Shift/Ctrl/Alt presses are tldraw's as before. The cursor is set
  straight on the canvas (as tldraw does), not through tldraw's instance
  state, which cost 1-2 frames at every edge crossed.

- 2026-10-21 — Leftover windows (owner, hand-test round item 4): the
  ~35 Linkkit/Boardkit tiles in Alt+Tab are not windows: no top-level
  window (visible, hidden or cloaked) carries those titles, so nothing can
  be closed. They look like browser tabs Windows keeps in Alt+Tab (title
  and site icon, no picture). Current test runs add none (checked after a
  run). scripts/leftovers.mjs now also lists test-browser windows with
  those titles and stale Playwright profile folders (--kill removes the
  folders). Not touched, the owner decides: 41 `MicrosoftEdgeAutoLaunch_*`
  entries in HKCU…Run (each starts Edge at sign-in) and restarting
  Explorer to clear the tiles.

- 2026-10-21 — The 27 live failures (owner, hand-test round item 5). They
  were tests 1-27 of the run in a row (~1.5 min at its start, 20:06), all
  waiting for /boardkit's "Switch board"; every one of the 135 later tests
  passed. No deploy overlapped (gauntlet-home 19:56 and 20:20, Boardkit
  19:07). /boardkit measured live today in fresh profiles
  (scripts/boardkit-load.mjs): one at a time median 389 ms, max 532 ms
  (15 visits); 2 at once median 498, max 1233 (24); 6 at once median 1197,
  max 1776 (24); 8 at once median 1386, max 1852 (80); no failure; the
  page is 3 requests, 247 KB. Boardkit's first-visit dialog never hides
  the button. So not slow visits and not too many workers: a short outage
  of /boardkit at that moment, not reproduced. Test setup fixed, the app
  unchanged: against a deployed site, a global setup (e2e/global-setup.ts)
  first waits until /boardkit and /linkkit work (up to 2 min, says how
  long and what the page showed), and failing tests keep a screenshot.
- 2026-10-21 — No dot grid behind maps (owner, hand-test round item 6):
  gone in map widgets (shown and edited) and in /linkkit (Linkkit
  v0.0.111); positions and snapping unchanged.
- 2026-10-21 — Map editing: the whole page is the map's space, and it's
  obvious you're editing one (owner, hand-test round item 7, a first
  version to try; replaces the 120 px band of the phase 3 widget entry).
  While a map widget, or a board's linked map, is edited
  (src/maps/mapEditing.tsx, Linkkit v0.0.111): a double-click anywhere
  on empty page space adds a box to it there, or at the nearest spot that
  overlaps no box; the widget grows to it in any direction and the other
  boxes stay where they are on the page (past the map's own page corner
  Linkkit shifts everything and keeps how far, `LinkMap.shift`; the
  widget's crop counts it, so undo keeps them in place too). A box drags
  anywhere; dragged over another it may overlap. Everything else on the
  page is dimmed (25%), the map is outlined, and a fixed label under the
  toolbar says "Editing map “<name>” — double-click anywhere to add a box
  · Esc to finish". Editing ends with Escape, a click on another item
  (selects it, even one with text, which tldraw would otherwise start
  editing), or one click on empty space once 500 ms pass without a second
  click (Windows' double-click time), so double-clicking empty space
  always adds a box. The name sits above the map, never on it (the band
  pulled the map up over it). An empty map is 260 x 48, its hint "Double-
  click anywhere to add a box", centred.
- 2026-10-21 — Linked boards made visible (owner, hand-test round item
  8). The Board picker marks a board with a linked map (map icon,
  "+ map"); the Map picker marks a map linked to a board (board icon,
  "+ board", the agent's reading of "same"). On a board widget without a
  map, a hover control "Add map view" (one click, also when not selected)
  makes a new Linkkit map linked to the board, as Linkkit's "Map from a
  Boardkit board…" does (Linkkit v0.0.111 `createLinkedWhiteboardMap`);
  the widget then has its List | Map | Both switch. On a linked one, "⋯"
  beside the switch has "Unlink map" (Linkkit's own "Unlink from
  Boardkit": the map keeps a copy, the board stays as it is), one undo
  step: Ctrl+Z puts the map's record back, linked, with the view it had
  (src/boards/mapLink.tsx). Not built: linking an existing map from a
  short list. Linkkit can only link a map to a board it makes from that
  map, or make a new map from a board: an existing map's boxes would have
  to become the board's lists and cards, which neither app does.
- 2026-10-21 — List | Map | Both on one click (owner, hand-test round item
  9): checked by e2e (from a board neither selected nor edited, one click
  on each of List, Map, Both switches at once). It already passed: the
  switch takes its own presses (ViewSwitch.tsx); nothing changed.
- 2026-10-22 — Owner: the 41 `MicrosoftEdgeAutoLaunch_*` entries in
  HKCU…CurrentVersionRun are removed (each started Edge at sign-in).
  Backup of the whole Run key before: Documents/edge-run-entries-2026-10-22.reg
  (double-click it to put them back). Edge may add one again for its own
  profile if its "Startup boost" is on; that one is Edge's, not ours.
  After the owner's reboot the Alt+Tab tiles were gone (owner, 2026-10-22):
  those Edge launches at sign-in were what brought them back.
- 2026-10-22 — Move cursor over items, as in Excalidraw (owner). With
  the select tool at rest, the four-arrow `move` cursor shows over the
  body of any unlocked item, selected or not, every time; a resize edge
  or handle keeps its resize cursor (it wins); text being edited shows
  the text cursor; empty canvas, locked items, the hand tool and the
  drawing tools keep their own (src/whiteboard/hoverResize.ts,
  `moveCursor`; e2e/movecursor.e2e.ts). Set through tldraw's own cursor
  state (`editor.setCursor`) from a reactor, and it only ever swaps
  "default" and "move", so tldraw's other cursors (selection handles,
  space-bar panning, other tools) are never overridden. Agent's choices:
  "over an item" is what tldraw hovers (its own hit test, the one a press
  uses) or anywhere inside the current selection; so an unselected
  outline-only rectangle shows default inside (nothing there to grab, as
  in Excalidraw) and move once selected; a widget's own buttons and
  fields keep their cursor.
- 2026-10-22 — Hand test of the hand-test round passed (owner; list in
  docs/HISTORY.md). Item 8's "link an existing map from a short list" is
  dropped (owner): neither app can turn an existing map into a board's
  lists and cards, and a converter only for this picker isn't worth it.
  Moved to IDEAS with that blocker.
- 2026-10-22 — Map fixes from the owner's hand test (Linkkit v0.0.112;
  e2e/mapfixes.e2e.ts, each fails on the old code).
  1. While a map is edited the rest of the page is dimmed as one layer: a
     sheet in the page's colour (75%) in tldraw's shape layer, just under
     the edited widget, which is raised over every other item meanwhile
     (src/maps/mapEditing.tsx). Cause: each item got opacity 0.25, so a
     filled box let what lay under it show through. Items keep opacity 1;
     the label and the edited map stay bright.
  2. The editing label says what adds a box under the map's rules
     (Linkkit `useWhiteboardMapAdding`): tree rules on, "use a box’s + or
     drag its dot to add a box"; off, "double-click anywhere to add a box";
     a bracket, how to fill it in. With tree rules on, a double-click
     anywhere (inside the map or out) shows Linkkit's "every box needs a
     parent" hint where it was. Cause: the label was one fixed text, and
     the hint outside the map was cut off with the map.
  3. A box's dot dragged past the map's edge: the dashed arrow follows
     anywhere, and let go on bare page (on the page, no item there, not on
     a toolbar) it adds a child (gauntlet tells Linkkit where:
     `onBarePage`). In a tree the child then settles into the tree's
     layout, as on Linkkit's paper (agent's choice: tree rules keep every
     box in the layout; it doesn't stay at the drop point). Cause: the map
     was cut off 64 px past its area (this morning's toolbar fix), and a
     drop counted only over Linkkit's own paper. Now only React Flow's own
     layer is cut to the area (plus those 64 px), the previews and hints
     over it are not. Dropping on bare paper inside the map's area worked
     before (checked on the old code).
  4. A board's Map and Both views showed a map from "Add map view" piled
     up and cut off: it was stored with every box still at the page's
     corner, never laid out (nothing opened it in Linkkit). Linkkit now
     tidies such a tree (`neverLaidOut`) before it shows, shown or edited.
     fit.ts unchanged. Known, not changed: Linkkit's tree layout lets long
     card names overlap their neighbours, same in Linkkit's own page.
- 2026-10-22 — Hover speed (perf.e2e.ts:193) was a real slowdown, from
  resize-from-the-edge (2026-10-21, `7af6c09`) and a little more from the
  move cursor: each cursor change re-styled every element of every item
  (tldraw's `--tl-cursor` is inherited: 8 ms with 400 items), and a DOM
  lookup ran on every hover over an item. Measured over 400 items: edge
  resize off 0% frames missed, on 1.6-5.1% (p95 flips to 2 frames past
  5%). Fixed (src/whiteboard/hoverResize.ts `canvasCursor`): the canvas
  shows the cursor as its own `cursor`, the items' layer doesn't inherit
  it, `--tl-cursor` is registered as not inherited, and the one item
  element under the pointer that takes it gets the same cursor; the
  control lookup runs only over widgets. Now 0.3-0.8% missed, p95 one
  frame in every run; the limit (1.5 frames) is kept, it fits this PC.
- 2026-10-22 — clickaway.e2e.ts:298 hanging 5 minutes in a full run: a
  test race, not the app. On the whiteboard one click on empty page ends
  map editing 500 ms later (by design); the test's next step still found
  it editing, went to a box's "Add a child" just as the map turned back
  into a picture (inert), and the click waited for the test's whole 5
  minutes. Reproduced on purpose; the test now waits for editing to end.
- 2026-10-22 — Toolbar rework, step 1 of 4 (owner; the IDEAS item
  "Toolbar redesign", asked for now). The bar, left to right: Select,
  Rectangle, Arrow, Line | Board, Map, then ⋮ "More tools" at the far
  right. The ⋮ menu: Insert image, Web embed, Lasso selection, Markup,
  Text, Draw. Our own row (src/whiteboard/Toolbar.tsx, toolbarLayout.ts),
  not tldraw's: it never moves tools into an overflow, at any window size.
  Gone everywhere (button, menu, keyboard-shortcuts list, key): hand,
  diamond, ellipse, eraser, highlighter, laser, note, frame, tldraw's
  other geo tools, and the tool lock (button, Preferences item, Q).
  Shapes of those kinds already drawn stay. Board and Map make a new one
  at once; adding an existing board or map moved to the main menu ("Add
  existing board…", "Add existing map…"). Markup is greyed out in the
  menu until step 4 builds it. tldraw 5.5.2 has no draw-to-shape, bucket
  fill or AI items, so nothing to remove there. Toolbar names are the
  owner's, in English (tldraw's own labels follow the browser language).
- 2026-10-22 — Owner, after step 1: tldraw's own "Insert embed…" and
  "Upload media…" are gone from the main menu (the ⋮ items are the only
  way in). Live tests: Vercel's security checkpoint blocked the test
  browser (403 on every path). Never change Vercel's firewall or bot
  protection for it; the live e2e and the deploy check
  (scripts/wait-deploy.mjs) send Vercel's "Protection Bypass for
  Automation" secret as the x-vercel-protection-bypass header, only to
  the deployed site (scripts/bypass.mjs; e2e/test.ts routes it onto every
  request to that origin, never another host). The secret lives in the
  environment or in the git-ignored .env.e2e, never in git. The deploy
  check polls GitHub's Vercel status every 30 s and hits the site once.
  Update (owner, same day): Vercel offers that secret only with
  Deployment Protection on, and gauntlet-home has none (fully public), so
  there is no secret; with none, nothing is sent and every run carries on.
  The 403 was the firewall/bot checks, most likely the burst. Live runs
  use 2 browsers at once; a 403 from the site stops the run (the rest
  skipped), never retried. boardkit-load.mjs and drag-feel.mjs follow the
  same bypass rule.
- 2026-10-22 — Toolbar rework, step 2 (owner): the bar and the ⋮ menu
  look as Excalidraw's, dark only, with its own values copied from its
  source (commit 1d4dc2c; each value's file named in
  src/whiteboard/toolbar.css) and checked on excalidraw.com: 36 px
  buttons, 16 px icons, 4 px padding and gap, 8 px corners, #232329
  island and its shadow, selected #403e6a / #e0dfff, hover #2e2d39, key
  hint 10 px #7a7a7a 2 px from the bottom, 3 px from the right; menu 8 px
  padding, 32 px entries, keys on the right at half opacity. Excalidraw's
  icons (MIT) for its tools; Board, Map, Markup drawn in its style.
  Keys (toolbarLayout.ts KEYS, also the hints): V R A L as before; ours,
  none clashing: B Board (Draw keeps P, X, 7), M Map, I Web embed, W
  Lasso; 9 Insert image now really works (tldraw ignored the image
  tool's keys; it was dead before). Markup's K comes with its tool.
  Its UI font, Assistant Regular, is self-hosted (src/whiteboard/fonts/,
  Excalidraw's copy; owner, same day). Third-party licences (Excalidraw
  MIT, Tabler MIT, Assistant SIL OFL 1.1): THIRD_PARTY_LICENSES.
- 2026-10-22 — Toolbar rework, step 3 (owner): the toolbar is arranged by
  dragging. A tool dragged from the open ⋮ menu onto the bar is pinned
  where it's dropped; a bar tool dropped into the menu, or on ⋮ (which
  opens the menu), is unpinned; tools reorder within the bar and the
  menu. The menu stays open during and after a drag; a drag never picks
  the tool; Escape mid-drag, or a drop elsewhere, changes nothing. Select
  never leaves the bar; the separator isn't dragged and shows only
  between two tools. The layout is kept in this browser's localStorage
  ("gauntlet:toolbar", so backups carry it; no key = default) and follows
  other open tabs. "Reset toolbar to default" is last in the ⋮ menu,
  under Excalidraw's menu separator (src/whiteboard/toolbarLayout.ts,
  toolbarStore.ts, Toolbar.tsx useToolDrag).
- 2026-10-22 — Owner, after step 3. (1) The dragged icon showed far from
  the pointer: our toolbar's centring transform (and tldraw's layout,
  contain: strict) made position: fixed relative to them. The icon and
  the drop line now render on the page's body. (2) The bar never
  overflows: everything pinned is 533 px, which fits from about 630 px
  windows (640 included). Agent's choice: a pin that wouldn't fit at the
  current width is refused, with "No room on the bar at this window
  width" under the bar for 2.5 s; if the window is later narrower than
  the owner's bar, its last pinned tools (never Select) show in the ⋮
  menu until it's wide enough again, and the stored layout doesn't
  change. Why: refusing keeps the promise at the moment of the drag
  without moving anything on its own; moving tools for good on a
  resize would lose the arrangement, and clipping would break the
  promise (toolbarLayout.ts fitBar).
- 2026-10-22 — The flaky Delete (unsaved.e2e.ts:142, owner: find out why)
  was an app quirk, not a lost key: tldraw stores the selection 350 ms
  after a change, and a reload cut that off, so the page came back with
  an OLDER selection. A click on that still-selected shape then opened its
  text (tldraw edits a selected shape's text on a click) and the Delete
  went into it. Caught by logging focus and keys in a live run; 0 misses
  in 360 plain click→Delete tries at any speed. Now the selection is kept
  in the tab's sessionStorage at once, as the current page already was,
  and put back on open (src/pages/rememberPage.ts). The big-map zoom
  speed test judges the median of 5 runs (same limits).
- 2026-10-22 — The script test that failed once (owner: find out which):
  the leftover-windows check (scripts/leftovers.mjs). It ran while an e2e
  run was going (started in parallel by the agent) and caught a real but
  HIDDEN window, "Gauntlet - <profile> - Microsoft Edge", that a headless
  test browser keeps while it runs; IsWindowVisible false in 60 samples.
  6 of 10 runs failed that way. Now only windows on screen count; a test
  launches a headless Edge on a page titled Gauntlet and expects none.
- 2026-10-22 — Toolbar rework, step 4 (owner). (1) Lines and arrows
  drawn within 5° of horizontal or vertical come out exactly straight, no
  key (src/whiteboard/straightLines.ts; ends attached to a shape are left
  alone); Shift keeps tldraw's 15° steps. (2) Panning: no hand tool; the
  bounded page already pans only when bigger than the window, clamped;
  e2e now proves a page that fits never moves (wheel, Shift+wheel,
  Space/middle/right drag, keys). (3) Group and Ungroup at the top of the
  right-click menu (src/whiteboard/ContextMenu.tsx). (4) Web embeds
  (src/embed/): a pasted address, or ⋮ Web embed (I), makes a preview
  card (title, picture, site) from this site's own /api/unfurl (a Vercel
  function, api/unfurl.js; the local proxy and dev server answer it too;
  private addresses refused on Vercel); "Load site" loads the live page;
  a site whose headers refuse frames gets "Open in new tab"; a reload or
  leaving the page puts it back to the preview; other pages' embeds are
  never drawn, so never load. (5) Markup (K, src/markup/): red marks kept
  in memory only, never in tldraw's store; while it's on, A and L draw
  red markup arrows and lines (straightened too); any other tool leaves
  it, marks stay; cleared on leaving the page or a reload; "Clear markup"
  and "Keep marks" (into red drawings, one undo) under the toolbar.
- 2026-10-23 — Leftover windows, hidden ones too (owner, links round
  step 1): ignoring hidden windows hid a headless browser left behind.
  Now every window titled Linkkit/Boardkit/Gauntlet of a test browser
  counts, hidden or not, unless its run is still going: the node process
  that launched the browser (first non-browser up the parent chain) still
  lives and is older than it (a reused pid doesn't count)
  (scripts/leftovers.mjs `finishedRun`, `leftoverWindows`). Tests: an
  orphaned headless Edge's hidden window is reported; one held by the
  running test is seen but not reported.
- 2026-10-23 — Links on everything (owner, links round step 2). Every
  object can hold a web link, set and used the same way everywhere:
  whiteboard items (rectangles, text, arrows, lines, pictures, web embed
  cards, groups, map widgets: the shape's `meta.url`), boards, lists and
  cards (Boardkit's record `url`, so /boardkit shows them too; Boardkit
  v0.0.105) and map boxes (Linkkit's `url`; Linkkit v0.0.113; a linked
  map's card and list boxes share the item's link). Right-click → "Add
  link…" / "Edit link…" / "Remove link" (on the whiteboard the menu says
  what it acts on: "Add link to card…" for the card under the pointer in a
  board only shown); Ctrl+K on the selected item (on the whiteboard; in
  Boardkit a focused card or list header, the board's name or one picked
  card, else Ctrl+K still searches; in Linkkit one selected box). A small
  field takes the link: only http and https, a bare address gets https://,
  a host must have a dot (or be localhost or an IP), anything else is
  refused with a short message (the same rule in all three:
  `src/links/url.ts`, Boardkit's and Linkkit's `domain/url.ts`). Opening:
  a click on the item still only selects it; the link opens only from its
  icon (or a link in its text), always in a new tab, noopener. Icons:
  whiteboard items get a screen-sized icon just above the top-right corner,
  clear of the resize and rotate handles (src/links/LinkBadges.tsx); a
  card's and list's icon sits after its title, a box's on its bottom-right
  corner. A board or map only shown ignores the pointer, so presses on its
  icons and text links are found by where they are drawn
  (src/links/opener.ts). Pasting an address while typing in a text, card or
  box makes a link in that text (tldraw's text: TipTap's autolink; Boardkit
  and Linkkit titles now show addresses as links); on empty page it is
  still a web embed. tldraw's own link prop (a rectangle imported from
  Excalidraw) shows through the same icon; editing it moves it to
  `meta.url`. Agent's choices: a card's right-click (it used to toggle its
  thots) is now a menu whose first item is "Show / Hide thots"; a stored
  non-web link (a hand-edited `javascript:`) is dropped on load.
- 2026-10-31 — Slate widget (owner): calendarkit's Slate (one night of NBA
  games as cards, game info + note box) becomes a live widget on the
  whiteboard. A SEPARATE TRACK, "Slate widget, steps 1-5", not phase 4
  (phase 4 stays not started): 1 (calendarkit, done) the Slate as a
  self-contained part, calendarkit under /calendar; 2 static widget; 3 ←/→
  change its date, arrow keys vs nudging, the ↗ icon and tooltips; 4 typing
  notes, ⇄, notes in the backups; 5 final scores, card changes reaching the
  widget, tests across both repos. Owner's rules: a widget is PINNED to a
  date (inserting one uses today in America/Sao_Paulo; it never follows
  "today" by itself; only step 3 changes it); it shows its date's games
  from the live schedule (the shape stores the date and its size, never
  the games); notes belong to the GAME (calendarkit's localStorage
  `ck:notes:v1`, shared, same site).
  Step 2 as built (src/slate/; agent's choices within the owner's):
  calendarkit is a package pinned to a commit (codeload tarball, as
  Boardkit and Linkkit; e125a19, v1.28.1; `scripts/sync-calendarkit.mjs`
  for local work); only `src/slate/calendarkit.ts` imports it, and only the
  lazy SlateWidget.tsx imports that, so a page without a Slate never loads
  it. Toolbar: "Slate" right after Map (key S), a click puts today's night
  on the current page, selected, one undo step. With every tool pinned
  the bar is now 573 px (was 533): it fits windows from about 670 px (was
  630); narrower, the 2026-10-22 rule applies (last pins wait in ⋮). The
  widget draws
  calendarkit's copy layout (SlateCopy: cards 914 px wide, the width they
  have in calendarkit's 1920 px window, 24 px apart, nothing behind or
  between them; note boxes as static text with their PRE/LIVE/POST label;
  no ↗, no ⇄). Its columns follow the copies' "largest cards" rule for the
  page, chosen once when inserted and kept (shape prop `cols`), so a note
  growing a card never reflows the night under the drawings; the whole
  night is fitted to the page then. Shape `calendarkit-slate`: date, w, h,
  scale, cols. Scaled from the corners (and from an unselected edge) like a
  board: CSS scale of real text. Tip-off times in America/Sao_Paulo.
  Schedule fetched and parsed once per page, shared by every widget
  (calendarkit's loadCalendarData); notes through calendarkit's one store
  per page (one `storage` listener), read only. Can't load: the widget
  keeps its place and size and shows the date, "Schedule unavailable" and
  "Try again"; a date without games shows the date and "No games".
  calendarkit's stylesheet names its font at "/fonts/…" (its own root);
  a PostCSS step in vite.config.ts points it at /calendar/fonts/ (nothing
  copied). The visual check against calendarkit's copy is exact for the
  layout (every card's and note box's place and size, 0.01 px) and the
  text, but NOT pixel for pixel as round 10 compared copies with copies:
  a copy is drawn through html-to-image's SVG and the widget live on the
  whiteboard, and card heights are fractional, so text and logo edges
  rasterize differently on 1.7-2.4% of card pixels; those are held under
  5%. Tooling: scripts/local-e2e.mjs now also serves calendarkit's build
  (its `npm run preview`, port 4180) for /calendar; dev-proxy.mjs no longer
  dies when an app server cuts a reply after its headers (it crashed a run).

- 2026-11-05 — Edges round (owner; request word for word in
  docs/ROUND-EDGES.md). Item 0, calendarkit pin: v1.40.1 (7c606c6). The
  widget gets the tight round-14 cards, the season-series chip and ESPN
  moneyline odds (calendarkit's own odds store, /calendar/api/odds through
  the /calendar rewrite); widgets showing the same night share one load,
  so one request per night per page shown (calendarkit's store alone asked
  again per widget). Note boxes stay (2 columns of 914 px cards in
  calendarkit's window; its "3 columns" is with notes hidden); notes format
  unchanged. Teams stay plain text (team links are Slate step 3). tsconfig
  no longer sets erasableSyntaxOnly (calendarkit uses a parameter
  property).
- 2026-11-05 — Edges round item 1, page edges and packed pages
  (src/pages/edges.ts). Causes found: (a) a selected item's resize zones
  were 6 px either side of its border (3 on small items), so at the
  window's edge half was off screen, and a press on the inner half that
  landed on the item's own picture/text element was a move (tldraw checks
  its handles first only on bare canvas); (b) the toolbar, main menu, page
  arrows, zoom/undo, the style panel and tldraw's picture toolbar float
  over the page and took the press; (c) our "resize an unselected item
  from its edge" ran before tldraw's handle check, so a touching
  neighbour's edge beat the selected item's handle, and among unselected
  items a neighbour's outer zone beat the item the pointer was inside;
  (d) tldraw's box test is strict (inside means past the border) and the
  pointer can't pass the screen's last pixel; (e) no way to start a box on
  an item. Now: selected zones are 8 px out and 8 px in (corners 11, at
  most a fifth of the item), wholly inside on a border at the window's
  edge; a selected item's handle wins over any element and any neighbour;
  among unselected items the one the pointer is inside wins; corners reach
  at most a quarter along a side. Floating controls dim while a
  selection's handles lie under them and let a press through on a handle
  zone (they work as always elsewhere). The tldraw watermark is never
  moved, dimmed or made click-through: its hobby licence wants it
  "visible, unobscured, and available to user-interaction"; a corner
  zone it covers reaches past it instead. Box select and lasso: a pointer
  within 8 px of a page edge counts as past it. Hold C (no tldraw use) and
  drag to start a box anywhere, even on an item; the Select tooltip says
  so.
- 2026-11-05 — Edges round item 2, one clear save (src/backup/save.ts,
  SaveStatus.tsx). One status in the page arrows' island (bottom right,
  covers nothing new): Saved / Saving… / red Not saved / Click to
  reconnect folder / Choose a save folder; hover says when and where. A few
  seconds after any change (whiteboard, any app's storage, other tabs) the
  whole site is written to the picked folder as one file,
  gauntlet-save.json; the dated copies are the automatic backups
  (gauntlet-auto-…, every 10 min when changed, plus one per Ctrl+S), kept
  30 newest + one a day for 90 days (up to ~120 files: the last few hours
  in 10-minute steps, and any day of the last 3 months). Ctrl+S saves at
  once with a dated copy ("Saved to folder"). Boardkit's failing saves
  show as Not saved. The status's Restore list shows every copy (folder
  and browser), newest first, "Today 20:41 · 14 pages · 6 boards · 2
  maps"; one click keeps a copy of now (listed "before a restore") and
  restores through /backup/ (which no app holds open), then back to the
  whiteboard. The folder banner no longer shows on the whiteboard (the
  status says it); /backup/, browser backups and the apps' own exports
  stay as they were.

- 2026-11-05 — Edges round item 3, widgets in 3 actions or fewer
  (src/widgets/). Toolbar "Add widget" (key E; E was Excalidraw's eraser,
  gone here), right after the separator: a picker for every kind, search
  focused: "+ New board / map / Slate (tonight)" first, then boards (▸
  opens a board's lists), maps and Slate nights (last night, tonight,
  tomorrow), most recently used first (localStorage
  gauntlet:widget-recent, 30). A click places it with its top-left corner
  at the cursor when the picker was opened by E over the page; from the
  button (the cursor is on the toolbar) in the middle of the view; a widget
  too big to fit from there is pulled back inside the page. Counts: board,
  map, night, new anything: 2 (E, click); a list: 3 (E, ▸, the list) or E,
  type, Enter. A single list is its own LIVE widget: a board widget with
  meta.listId, drawn by Boardkit with only that list (Boardkit v0.0.106,
  branch edges-round, WhiteboardBoard listId), same record, so edits show
  both ways; no map views. Copy in the app, paste on the whiteboard:
  Ctrl+C in /boardkit with no card picked and no text highlighted copies
  the board, or the list under the pointer, as /boardkit/?board=&list=
  (Boardkit v0.0.106); Ctrl+C in /linkkit with no box picked copies
  /linkkit/?map= (Linkkit v0.0.114, branch edges-round, listed in its
  shortcuts dialog); Ctrl+V on the whiteboard places that live widget at
  the cursor (2 actions). Pasted elsewhere it is just a link. The toolbar
  is 613 px with everything pinned (fits from ~710 px windows).
- 2026-11-05 — Edges round item 4, paste at the cursor: tldraw's own "Paste
  at cursor" preference (it existed; Preferences menu), turned on once for
  everyone (gauntlet:paste-at-cursor). The copied items keep their layout.
  With the cursor off the page (a toolbar, outside the window) the paste
  goes to the middle of the view (tldraw's remembered pointer is set there
  for that paste: a tldraw internal). Cards copied in a board still paste
  into the list under the pointer (parity K2 test, passes).

- 2026-11-05 — Edges round item 5, the style panel (src/style/panelPlace.ts):
  a fixed column under the toolbar's row (top 56 px) and ending 64 px above
  the bottom, so it covers neither the toolbar nor the bottom controls, on
  the side the owner picks (⇥/⇤ in its header), collapsible to a small
  "› Style" tab at that screen edge (‹ in its header; the tab opens it);
  stays collapsed whatever is selected until opened; both kept in
  localStorage gauntlet:style-panel. It never moves by itself. Where its
  own selection's handles lie under it, it fades and the handle takes the
  press (item 1's rule). Also fixed: the save status had been squeezed to
  30 px by the page arrows' button rule and its text ran over the arrows
  and the watermark.

- 2026-11-05 — Edges round item 6, the stamps tray v0 (src/stamps/; IDEAS
  of 19/10, asked for now). Toolbar "Stamps" (key Y, no tldraw or
  Excalidraw key) opens and closes a small tray at the right, under the
  toolbar's row, 24 px from the window's edge (and it gives way to handles
  under it). Add: "+ Add selection" in the tray or right-click → "Add to
  tray" (anything selected: pictures, text, groups, labelled boxes), or a
  picture pasted (pointer over the tray) or dropped onto it. Use: a click
  puts a normal, independent copy where the pointer last was on the page
  (its middle there; else the middle of the view), a drag puts it where it
  is let go; one undo step each. Same tray on every page, kept apart from
  pages in IndexedDB gauntlet-stamps (pictures as data: addresses, so a
  sticker stands on its own), so the backup file, restore and the folder
  save carry it. Manage: × deletes, a drag within the tray reorders.
  Nothing else (no folders, search, names). The toolbar is 653 px with
  everything pinned (fits from ~750 px windows).

- 2026-11-05 — Edges round item 7, the case switcher (src/style/textCase.ts):
  a "Case" row in the style panel, Aa (as typed) / AA / aa, for texts, box
  labels and arrow labels, one or several at once, one undo step. A display
  style kept in meta.textCase, like the font size (and like it, it carries
  on to the next items drawn); the typed text never changes. Drawn,
  measured (a text in caps is widened, not wrapped) and exported (copy as
  image, page images) in the shown case; typing shows the text as typed.
  Whiteboard only.

- 2026-11-05 — Edges round item 8, two-way sync as a rule for every widget:
  an e2e per widget type and direction (e2e/sync.e2e.ts, plus the ones
  already in boards, maps, widgets and slate .e2e.ts): board, list and map
  widgets both ways with the app open in another tab and with only one side
  open; the Slate, /calendar → widget both ways of opening (its notes are
  read only on the whiteboard until Slate step 4). No case failed: nothing
  to fix.

- 2026-11-05 — Edges round item 9, GIF / video / sound check, REPORT ONLY
  (e2e/media.e2e.ts records it; nothing built). An animated GIF pasted:
  animates (tldraw marks it animated). An mp4 with sound dropped: a video
  that plays at once, looping, MUTED, no controls; a double-click opens it
  and the browser's own controls show (when it is at least 110 px wide on
  screen), with the speaker button: sound can be turned on. No slowdown
  measured (frame p95 17-18 ms at rest and zooming, with and without
  them). Both survive a reload and a backup restored into a fresh browser.
  Moved to IDEAS: a sound on/off button on a video without opening it.

- 2026-11-12 — Speed session, Part 1: saving that scales (owner; request
  word for word in docs/SPEED-SESSION.md; numbers in docs/HISTORY.md).
  Cause measured in Part 0: every save (2.5 s after any change) and every
  automatic backup re-read and re-encoded every picture into one file (76
  screenshots: 87 MB read, a 117 MB file, stalls up to 0.5 s). Owner's
  choices: design B, and the rules below.
  * Split save (src/backup/format.ts, version 2). A save in the folder is a
    small file with everything but pictures (gauntlet-save.json and the
    dated gauntlet-auto-… copies); each picture is a file of its own in the
    folder's "gauntlet-images", written once and shared by every copy. A
    picture's file name comes from where it is stored, its size, type and
    three 4 KB samples of it, so "already in the folder" is "a file of that
    name is there" and a small edit reads no picture whole.
  * Reading the site for a save runs in a worker (src/backup/worker.ts,
    snapshot.ts, client.ts), never on the page; if the worker can't start
    it runs on the page rather than not saving. The folder writes stay on
    the page (a picture is handed over as it is stored, not read there).
  * A failed save never reads "Saved": any error while reading the site or
    writing the file shows the red "Not saved" until a save works.
  * In-browser automatic backups hold everything but pictures (owner: the
    pictures are already in this browser; the folder is the real backup).
    So they fit: at the fixture's size the browser used to refuse them.
  * A picture file is deleted only when no save left in the folder uses it
    (every .json there is asked; if one can't be read, nothing is deleted;
    only files this code named are ever deleted). It happens when old
    dated copies go.
  * Restore: the backup page lists the folder's saves, each with "Restore
    this": the save and its pictures in one action (src/backup/restore.ts).
    Pictures are looked for in the folder, then in this browser, all read
    before anything is changed; if one is missing the restore is refused
    whole and says which and where it looked.
  * "Save a backup" (and the copy downloaded before a restore, and
    "Download" on an automatic backup) stays ONE complete file, pictures
    inside (version 1), made on demand in the worker.
  * Every older backup still restores (one-file saves, dated copies,
    in-browser ones): e2e with a file made before the change
    (e2e/fixtures/backup-v1-before-split.json).
  * Before a folder's first split save, if it already holds saves, one
    complete backup in the old format is written there first
    (gauntlet-full-backup-<date>.json, never deleted by this code).
  Agent's notes: two tabs never write the folder at once (a browser lock);
  undoing a restore from the in-browser "before a restore" copy needs the
  pictures it had to still be in the browser or in the folder (with no
  folder picked and a restore that removed pictures, use the complete file
  the backup page downloads before a restore).

- 2026-11-12 — Speed session, Part 2: images on the page (owner; numbers
  in docs/HISTORY.md). How tldraw 5.5.2 holds pictures under
  persistenceKey (read in its source, useLocalStore.ts and Editor.ts): a
  pasted or dropped file is a Blob in the whiteboard's IndexedDB (store
  "assets", key = the asset's id); the asset record's src is "asset:<id>";
  to draw one tldraw asks the store's resolve(asset, context), whose own
  answer is always the original.
  * No picture as data: text in a document record. Checked: pasted and
    dropped files, the Excalidraw import and pasted tldraw content already
    stored their bytes as Blobs. Fixed: the stamps tray kept each sticker's
    pictures and its thumbnail as data: text (so inside every save file);
    it now keeps them as Blobs (the folder save writes each once, as a
    file), an old tray is converted when read, and a placed sticker's
    picture is stored as a pasted file is before it is drawn. Safety net
    (src/images/dataUrls.ts): any asset record found holding data: text,
    when the whiteboard opens or later, is moved out (bytes stored first,
    then the record pointed at them; not an undo step).
  * A picture shown small is drawn from a smaller copy (src/images/
    smaller.ts): tldraw's own hook for it is resolve's context (how big
    the picture is on screen), passed as <Tldraw assets={{ resolve }}>.
    Copies at 1/2, 1/4, 1/8 of the original, made in a worker, kept in this
    browser in a database of their own (gauntlet-picture-cache: a cache,
    never in a backup, remade when missing). The original is used when the
    picture shows bigger than half (also on a denser screen), when zoomed
    in, for copies, exports and stickers, and for animated, vector and
    small (under 0.6 megapixel) pictures and videos. Agent's choices: a
    copy that isn't made yet never delays a picture (the original shows,
    the copy from the next page change or zoom); half-size copies are made
    quietly after a picture arrives and after opening; PNG stays PNG, JPEG
    stays JPEG.
  * Only the current page's shapes are mounted: confirmed (4 of 76 shapes
    and 4 <img> in the page on the fixture), now asserted by tests.
- 2026-11-13 — Speed session, Part 3: nothing arrives too big (owner).
  A pasted, dropped or inserted picture or video, a new Slate, board or
  map arrives with all four corners inside the window at 100% zoom
  (src/pages/arrive.ts). Agent's choices: "inside" means within 90% of the
  window, centred where it was put and pulled in by the spare 5% on each
  side (clear of the toolbar and page arrows); a picture keeps its shape,
  is shrunk only when bigger, in the paste's own undo step; the rule is for
  things placed new (a board or map already on a page, copied or pasted
  inside the whiteboard, keeps its size: Part 6's subject); zoomed in past
  the thing's size it lands at the view's corner, still inside the page.
  Replaces "a new board starts at 90% of the page" (2026-10-18): the page
  can be far bigger than the window. A new Slate starts at a third of the
  window's width (owner: fitted to the page was far too big), at most 90%
  of its height, in calendarkit's column rule applied to that room. A new
  map's size waits for Linkkit's map to be laid out (it first draws a
  ~260 x 72 box, which fixed big maps at full size), 3 s at most.
- 2026-11-13 — Speed session, Part 4: Slate step 3 (owner: hovering a
  Slate feels like hovering it in /calendar, same popups, no selecting
  first; never clipped or covered; reading size at any scale; calendarkit's
  own component). calendarkit v1.63.0 (`cce027b`, pin moved from v1.40.1):
  SlateCopy takes a gameLink; teamCalendarUrl and the team-link context
  are exported. Built (src/slate/hover.tsx, SlateWidget.tsx DateBar,
  barPlace.ts; agent's choices within the owner's):
  * Hover: calendarkit's useTooltip, useStreakPopup and useSeriesPopup,
    the hooks /calendar's CalendarView uses. The cards take the pointer
    (the gaps stay the page's); a press still goes to the whiteboard.
    The popups are drawn in one layer on the page itself, outside the
    canvas (`.gs-slate-pops`, z 550): fixed to the window, above every
    item, at calendarkit's size. A pan/zoom or a press elsewhere closes
    them. The layer sets line-height normal (the whiteboard's body sets
    21 px, which made popup rows taller than in /calendar).
  * Links: ↗ (hoopsjunkie), a final score and team names (that team's
    /calendar Team Calendar on the widget's night) open in a NEW tab on a
    click; a press that moves still moves the widget (a team name is a
    big part of a card). Links in the popups behave the same.
  * ← / →, arrow keys vs nudging: while ONE Slate is selected (nothing
    else), ← / → step its night one calendar day (calendarkit's rule:
    game-less days included, kept within the season), one undo step each;
    Shift+arrows and ↑ / ↓ still nudge it; with anything else selected,
    or several items, the arrows nudge as always; with nothing selected
    they still turn pages. The widget keeps its columns and scale; its
    height follows the night's games.
  * Date bar: "‹ Thu, Nov 13, 2026 ›" while one Slate is selected, at
    reading size in the popups' layer, 14 px above the widget's top-left
    (clear of its resize zones); under it, or just inside its top, when
    above would leave the window or cover a floating control (toolbar,
    style panel…).
  * Found on the way: a click on a toolbar button leaves the keyboard focus
    on that button, and tldraw ignores keys while a button has it (no
    nudge, no Delete until the page is clicked); tldraw's editor.focus()
    does nothing while it counts itself focused. Fixed for the Slate
    (insert and the bar's ‹ › give the focus back); the other one-click
    inserts (Board, Map…) still have it (reported).
- 2026-11-14 — Speed session, Part 9: page export draws widgets as the
  screen does (owner, done first by his order change of 2026-11-14).
  * Cause: tldraw's export (pinned 5.5.2, @tldraw/editor exports/
    StyleEmbedder.ts, cssRules.ts), not Boardkit. It copies each element's
    styles into the picture but leaves some out, guessing wrong in four
    places: an inherited style equal to an ancestor's (buttons and fields
    have the browser's own font, line-height, centred text); a style equal
    to the tag's default when the parent's differs; a 0-wide border (a
    button's 2 px default border shows: the white edit boxes); and every
    ::before / ::after style (written as "0: ;1: ;…"). Boardkit's list
    titles and card texts are buttons; the Slate's note box sizes itself
    with an ::after (its rows came out taller; the owner had not noticed).
  * Fix in the whiteboard, public tldraw API only (src/whiteboard/
    exportStyles.tsx): each widget (board, map, Slate, web embed), when
    drawn for an export, works out tldraw's same decisions and puts the
    screen's value of every style the picture would get wrong in a style
    sheet in the picture (as tldraw adds its fonts). Boardkit unchanged
    (no pin bump). Drawn for an export, widgets no longer measure and
    resize their live shape.
  * Test: e2e/export.e2e.ts, a board, a map and a Slate exported as
    "Export as PNG" does it, each compared with a screenshot (pixels off
    by more than 64 on a channel: under 2%).
  * Relies on tldraw's export internals as above (StyleEmbedder's rules):
    a tldraw update must re-run e2e/export.e2e.ts.
- 2026-11-14 — calendarkit pin v1.63.0 -> v1.65.1 (`0a6cb17`; owner, after
  Part 9: /calendar served v1.65.1 and the Slate tests failed live).
  v1.64-1.65 put the notes under the team rows and the PRE/LIVE/POST label
  in the card's top-right corner, and make copies with notes on narrower
  cards (slateCopyCardWidth). The widget's cards now use that same copy
  width (src/slate/SlateWidget.tsx), so they wrap as the copies do; its
  columns still follow the Part 3 rule (a third of the window). Tests: the
  slot label is read from the card; the copy comparison sets the widget to
  the copy's columns first.
- 2026-11-14 — Speed session, Part 5: widget parity on hover (owner).
  * Checked by hovering in /boardkit, /linkkit and on the whiteboard with
    nothing selected. Working already: a board's "+ Add a card" / "+ Add
    a list" and its list-header controls (Boardkit's pointer marks).
  * Fixed (small): a board's card gets /boardkit's hover look and its four
    buttons, and one press on a button does its part (move opens its menu;
    Boardkit v0.0.107, src/boards/BoardShape.tsx); a map's box gets
    Linkkit's hover look and its notes preview (Linkkit v0.0.118). Tests:
    boardwidget.e2e.ts "speed session Part 5", hoverparity.e2e.ts.
  * Left on purpose: a title's rename highlight (a click on the whiteboard
    selects; renaming is a double-click, so it would mislead); a map box's
    dots and toolbar (editing: not redesigned, Part 5's own rule).
  * Not done, with sizes: (1) the browser's own tooltips (a link's address,
    a button's name, Linkkit's "N hidden", "Has notes") need a tooltip
    layer of the whiteboard's own, as the Slate's popups: ~half a day for
    both apps. (2) Hover looks of a card's link, check circle, thots
    toggle, a collapsed list's strip, a map's arrow label and its ×: ~1 h
    for the looks, ~1-2 h more for one-press actions on them. (3) A box's
    link icon (opens the address): ~1 h with its one-press action.
- 2026-11-14 — Speed session, Part 6: copies are independent (owner).
  * A board or map widget copied inside the whiteboard (Ctrl+C / Ctrl+V,
    Ctrl+D, Alt-drag, a page duplicated, a stamp dropped) shows a new board
    or map, made by Boardkit's and Linkkit's own code ("X (copy)"); a
    linked board and map are copied as a new linked pair from either
    widget (src/widgets/copies.ts; Boardkit v0.0.108, Linkkit v0.0.119).
  * A copy = a widget made while another widget shows that board or map.
    Never: one placed from a picker or "+ New", pasted from /boardkit or
    /linkkit (the live one), brought back by undo/redo, or cut with Ctrl+X
    and pasted (it moves).
  * One Ctrl+Z removes the copy and its data, if the data is as copied
    (a map's layout aside: Linkkit lays a map out again when drawn);
    Ctrl+Y puts both back, same ids. Deleting an untouched copy's widget
    takes its data too; a copy with changes keeps it, as any board.
  * A copied Slate keeps its own night and size (its props); games live.
  * Test: e2e/copies.e2e.ts (5).
- 2026-11-16 — GT-7: the Slate looks like calendarkit's copy-paste (owner).
  Replaces 2026-10-31's "columns chosen once at insert".
  * Always 2 columns (a one-game night: its one card). The `cols` prop is
    gone; `hideNotes` (false = shown, a new Slate's) comes. A props
    migration moves saved Slates and backups to it as they load.
  * Notes shown: calendarkit's SlateCopy with notes, its copy card width
    (slateCopyCardWidth). Hidden: SlateCopy without notes, its info-only
    card width (slateCardWidth), as its copySlate does with hideNotes (the
    backlog's "wide cards"; they are narrower than the cards with notes).
  * "Hide notes" / "Show notes" in the date bar (one Slate selected): one
    undo step; the box follows the cards at the same scale (text keeps its
    size, the box grows or shrinks from its top-left corner). Notes in
    `ck:notes:v1` are never touched.
  * The wider bar no longer fits inside a small Slate (it covered the
    right resize edge, edges.e2e.ts): there it goes beside the Slate, or
    over a control rather than the Slate's own edge (barPlace.ts).
  * Tests: e2e/slate.e2e.ts (visual check per state, toggle, migration),
    barPlace.test.ts.
- 2026-11-16 — GT-8: calendarkit pin v1.65.1 -> v1.74.0 (`e525f54`; owner).
  * CK-7's tight grid on the whiteboard: cards touch, one 1 px shared
    border, square corners, 12 px transparent margin round the night. No
    widget code changed: SLATE_CARD_WIDTH follows SLATE_GRID_GAP (now -1).
  * Also brings CK-6 (popups close on leave; GT-9 tests it here).
  * Tests: the GT-7 visual checks against calendarkit v1.74.0's copy (a
    600 px tall window for the notes-hidden one, where its copy is 2
    columns). The odds-request check now picks a night not over.
- 2026-11-17 — GT-9: Slate popups close on leave (CK-6) on the whiteboard.
  * CK-6 is calendarkit's (pinned v1.74.0): 80 ms grace after leaving, one
    popup at a time across every widget (its popupGate).
  * Ours: a pan, zoom or press elsewhere closes the open popup at once
    (claimPopup with a no-op, hover.tsx), not through the hooks' grace:
    the browser re-hovers under a still pointer after a camera change and
    that cancelled the grace (the flaky slatehover zoom check).
  * Tests: e2e/slatehover.e2e.ts "GT-9" (5), times measured in the page.
- 2026-11-17 — GT-4: notes typed on the whiteboard (owner).
  * Owner's choices (asked 2026-11-17): click to edit (a note looks like
    the copy until clicked); Enter adds a line, as in /calendar.
  * calendarkit v1.75.0 (`448cd3c`, made for this): SlateCopy `editNotes`,
    NoteLive: the copy's note until clicked, then calendarkit's field with
    ⇄ in the same box, uncapped; saved as typed (its 400 ms) and at once on
    leaving (click away, Escape, Tab). Each note follows its own game.
  * Ours (hover.tsx): tldraw takes a press on a card, so a note opens on a
    release within 4 px (like the links); a drag still moves the widget.
    Presses in the open field and on ⇄ stay out of tldraw; a press
    anywhere else blurs the field (saves). The widget passes calendarkit's
    real store (localNotesStore); notes are in `ck:notes:v1`, so backups
    (localStorage) carry them. Hidden notes (GT-7) have no box to type in.
  * Tests: e2e/slate.e2e.ts "GT-4" (3); calendarkit tests/notelive.test.tsx.
- 2026-11-17 — GT-5: Slate step 5, live scores and changes (owner).
  * Owner's choices (asked 2026-11-17): same-night final scores from ESPN,
    like the odds; "changes" = new schedule data, scores and odds updating,
    AND calendarkit code updates reaching the whiteboard without a new pin.
  * calendarkit v1.76.0 (made for this): /calendar/api/odds also sends the
    night's `finals` (ESPN scoreboard: scores, periods → "Final/OT") and
    `live`; its store asks every 2 min while a game is on (CDN 2 min too),
    10 min otherwise; SlateCopy/SlateDay show the finals (`withFinals`).
    `refreshCalendarData` re-reads the snapshot (no-cache) when asked. Its
    build also makes the Slate kit: /calendar/slatekit/ (one ES module,
    stylesheet, manifest {api, version, js, css}, no-cache); React comes
    from the page (`globalThis.__calendarkitHost`).
  * Ours (src/slate/kit.ts, manifest.ts): the widget loads the kit named by
    the manifest (API 1, calendarkit's own /calendar/ files only), its
    stylesheet first in <head> so calendarkit.css still overrides it; no
    usable kit → the pinned copy (its stylesheet inline, same place). While
    a Slate is on screen: every 5 min and when the tab comes back, a newer
    kit is loaded (widgets redraw: `key`), then a newer snapshot. The shape
    still stores only date and size.
  * Tests: e2e/slatelive.e2e.ts (4); unit manifest.test.ts; calendarkit
    tests/odds, refresh, slatekit; e2e slate.spec "ESPN".
- 2026-11-17 — GT-10: a board kept as a file, frozen (owner).
  * Owner's choices (asked 2026-11-17): the file is the CURRENT PAGE; it
    opens as a NEW PAGE ("<name> (archive)"); frozen boards and maps are
    listed in /boardkit and /linkkit as "<name> (archive d/m)" (no change
    to either app); edits reach the file only by saving it again.
  * The file (src/archive/format.ts, "gauntlet-archive" v1): the page's
    tldraw content (pictures inlined), Boardkit boards (and linked maps),
    Linkkit maps, and per Slate snapshot a bundle: schedule.json as served,
    that night's odds answer (odds + ESPN finals), its notes. Embeds keep
    their link. Each widget's shape meta `frozen` {kind, savedAt, liveId
    | bundle}. Saved again, a frozen widget saves its frozen data.
  * Opening: Boardkit/Linkkit copies via their own write functions; Slate
    bundles in IndexedDB `gauntlet-archives` (backups carry it); a frozen
    Slate draws with calendarkit's calendarDataFromRaw (v1.77.0) and the
    kit's own notes/odds stores over its bundle. Badge "Frozen d/m" + "Go
    live" (one undo step; meta.frozen set to null: tldraw merges meta).
  * Not frozen: a board's background picture (Boardkit keeps it apart, by
    id: still shown while that picture exists); a web embed (only a link).
  * Speed (perf.e2e.ts Slate hover p95): tldraw's useToasts() in MainMenu
    made the always-mounted menu draw again on pointer moves (+5-10 ms,
    with or without Slates): results show in our own BoardFileNotice
    (a window event). Live widgets render nothing of the archive (Frozen
    renders null; the badge and archive code are lazy chunks).
  * Tests: e2e/archive.e2e.ts (4); unit src/archive/format.test.ts.
- 2026-11-18 — GT-11: Slate notes box fixed at 3 lines (owner).
  * Owner's choice (asked 2026-11-18): copied pictures keep each note whole;
    only the live boxes (/calendar's Slate; the whiteboard's widget, shown
    and open) are 3 lines with their own scroll bar.
  * calendarkit v1.78.0: notes.css height = 3 lines (--ck-note-box-h) for
    the on-screen box and for the copy layout when a host lets notes be
    typed (data-editable, SlateCopy editNotes); NOTE_LINES = 3.
  * Ours: SlateWidget keeps the wheel over an open note's field (a native
    listener stops it reaching tldraw), so a long note scrolls there.
  * Tests: e2e/slate.e2e.ts "GT-11"; the copy pixel check lays the copy out
    with 3-line boxes (TWO_COLS_HEIGHT shown 1100); calendarkit
    e2e/notes-cap.spec.ts.
- 2026-11-18 — GT-12: the style panel hides for an edited widget under it.
  * src/style/hideForEditing.ts: while a board, map or web embed is in
    tldraw's edit mode, or a Slate note's field has the focus, and that
    widget's box on screen overlaps .gk-style-panel, the panel gets
    data-hidden-for-editing (visibility hidden, pointer through); its state
    is kept. Nothing edited: no work on camera steps (perf).
  * Tests: e2e/stylepanel.e2e.ts "GT-12" (2).
- 2026-11-21 — GT-6 step 1: cards are whiteboard objects (owner; plan and
  answers in docs/GT-6-PLAN.md).
  * Owner's answers: a double-click on a card types in its title; a card
    taken out of a scaled board stays that size (step 2).
  * src/cards/. Every card a board widget draws has a tldraw shape of its
    own, `boardkit-card` (CardShape.tsx), a CHILD of the board shape, with
    a fixed id per (board widget, card). It draws nothing: the board still
    draws its cards (Boardkit's code); sync.ts keeps each card shape where
    its card is drawn (after every change of the board's DOM or scale;
    never an undo step). Card shapes are saved with the page like any shape.
  * cardPointer.ts takes a press on a card (select tool) before tldraw and
    Boardkit: click = pick, Shift = add/remove, drag = move (lifted copy,
    landing line, target list lit; Escape or a drop off every list cancels),
    double-click = Boardkit's title field (BoardShape.editCardTitle). A
    press on a card's own button stays the board's (BoardShape.controlAt).
    tldraw never moves a card shape itself.
  * The move is made in Boardkit's data by Boardkit (v0.0.109,
    app/whiteboard/cards.ts moveWhiteboardCards: placeCards in one board;
    insertCards + removeCards across two, a moved card is NOT in the trash
    of the board it left). pageUndo.ts `together()` makes the steps of one
    action one step of the page (kind "group"): two boards, one Ctrl+Z.
  * Guards (sync.ts keepCardObjectsTrue): tldraw can't delete, duplicate or
    paste a card shape (steps 3); a board removed by undo takes its card
    shapes along. brush.ts: a box holding a whole board picks the board,
    else the cards it holds. No style panel, no handles for cards only.
  * Kept: a double-click on a board's non-card part still opens it for
    editing (the only way to drag a list). Arrows still attach to the
    board as a whole (CardShapeUtil.canBind false; GT-18).
  * Boardkit bug fixed on the way: opening a board again with its undo
    history kept counted as a new step (history.ts), which would have
    added a phantom step to the page's undo.
  * Tests: e2e/cards.e2e.ts (9), src/cards/cards.test.ts; Boardkit:
    app/whiteboard/cards.test.ts, domain/ordering.test.ts (placeCards).
- 2026-11-21 — GT-6 step 2: cards leave their list (owner: "Start gt-6
  step 2"; docs/GT-6-PLAN.md, "Step 2 as built").
  * A card off every list is a shape of its own type, `boardkit-free-card`
    (src/cards/FreeCardShape.tsx), a child of the PAGE, with the card's
    whole Boardkit record in `props.card` (so page saves, backups, archive
    files and exports carry it) and `props.scale` (the size it had on the
    board it left; owner 2026-11-21). Not the list card's type: a list
    card only mirrors what its board draws and is never tldraw's to move,
    delete or copy (sync.ts guards); a free card is the page's own item,
    moved by tldraw like a picture. It draws itself with Boardkit's
    `WhiteboardCard` (the same CardItem, one-card read-only store, inert)
    and keeps `h` at what that needs (not an undo step).
  * Out: cardPointer.ts, a drag let go off every board (`dropOnPage`).
    Boardkit `takeWhiteboardCards` (v0.0.110: off the board, not to its
    trash, one board step) then the free shapes are made; `together()`
    makes it one page step [board, drawing]. Several cards: stacked.
    Escape still cancels; a full list still takes nothing.
  * In: freeDrop.ts. tldraw's own drag (select.translating) moves free
    cards; while it does, the same landing line and lit list. On release
    over a list: the shapes are deleted FIRST (same tldraw undo span as
    the drag: a board step ends the span), then `putWhiteboardCards`.
    `together(action, { withDrawingBefore: true })` (pageUndo.ts) takes
    the drag's own page step into the group, so drag + drop is one Ctrl+Z
    and the card comes back where it was before the drag. Inside
    `together` the drawing interceptor now looks at the group's own last
    step (it looked at the page's: a create after a board step could be
    left out of the group).
  * The card on another board keeps its id unless that board has it. A
    linked map loses the card's box by itself (it follows the board's
    record). Kept from outside, `props.card` is not trusted: Boardkit
    reads it as a saved board's card (readWhiteboardCards).
  * Open (owner decides): typing in a card on the page; step 3 says what
    Delete / Ctrl+D / copy do to one (tldraw's own for now).
  * Tests: e2e/freecards.e2e.ts (6), src/cards/cards.test.ts
    (landingOrder); Boardkit: app/whiteboard/cards.test.ts (6 new).
- 2026-12-06 — GT-6 step 3: copy and delete (owner: "GT-6, your defaults";
  the three defaults are in docs/GT-6-PLAN.md, "Step 3 as built" too).
  * src/cards/copyDelete.ts wraps four editor methods on the instance
    (tldraw is pinned for them): deleteShapes, duplicateShapes,
    getContentFromCurrentPage, putContentOntoCurrentPage. Every way tldraw
    deletes, duplicates, copies, cuts and pastes goes through them (the
    keys are native clipboard events, not actions), so the cards among
    what is picked are done in Boardkit's data and the rest goes on as
    before, `together()` making it one page step. sync.ts's guards stay:
    a card object is still never tldraw's to delete or make.
  * Delete (select tool only, so not the eraser): Boardkit
    `deleteWhiteboardCards` (v0.0.111: to the board's trash, one undo
    step for many). Ctrl+D: `copyWhiteboardCards` (new ids) then
    `putWhiteboardCards` right under the original (drop.ts copyPlaces).
  * Copy: a list card in the copied content becomes a FREE card record
    holding a copy of the card, with `meta.gcFrom` = where it came from.
    Paste: a free card with gcFrom whose original is in a list drawn on
    this page lands under it (never made as a shape); otherwise it is
    pasted as a card on the page, gcFrom taken off. Not for
    `preservePosition` pastes (archive files put things back in place).
    A card copied with its board is still the board's (not a root shape).
  * Alt-drag: cardPointer.ts, `drag.copy` follows e.altKey; copies land
    in the list (the dragged cards count: dropTargetAt `more`) or on the
    page; the dragged cards are not dimmed.
  * A card on the page: tldraw's own delete, Ctrl+D, copy, Alt-drag. A
    double-click types in it (FreeCardShape.tsx: canEdit, a textarea laid
    on the card's title, the card drawn with the draft so it grows). Its
    keys are taken at the window, in the capture phase: tldraw's own
    listeners sit under React's root and would see Escape and Enter first.
  * Tests: e2e/cardcopies.e2e.ts (5), src/cards/cards.test.ts (copyPlaces,
    cardsAlone); Boardkit: app/whiteboard/cards.test.ts (4 new). The e2e
    waits 0.7 s between clicks on one card: faster is a double-click.
- 2026-12-07 — GT-6 step 4: speed and clean-up (owner: "go", 2026-12-06).
  GT-6 is finished (BUILT.md).
  * Measured: a page of 6 boards, 4 lists x 15 cards each (360 card
    objects), all in the window, against the big board's limits
    (e2e/perf.e2e.ts, last test; median of 3 runs): pan, zoom, a board
    dragged by a gap, a card dragged over three boards (Escape), the
    pointer swept over the cards, a selection box over everything.
  * Result: nothing got slower. Pan, both drags and the selection box
    take one screen refresh a frame (17 ms; box p95 33-50); the sweep
    p95 33; zoom median 17-33, p95 67-100 (limit 108), the same as the
    big board alone. All inside the limits.
  * Do the card objects cost anything? Checked on that page, zoom
    measured 6 times each way in turn: with the objects' (empty)
    elements laid out and with them switched off by CSS. No difference
    (median 17 both; p95 67-100 both). Zoom's median flips between one
    and two refreshes from run to run whatever is done: single runs
    showed "33 with, 17 without" and it was noise. So no speed change
    was made to the app (a CSS switch-off was tried and taken back out).
  * Clean-up: sync.ts `syncCards` no longer exported (only used there),
    its stale "Delete does nothing" comment rewritten; an unused type in
    WebEmbedShape.tsx and an unused import in e2e/freecards.e2e.ts gone.
    No other dead code found (every export in src/ is used; every class
    in cards.css and boards.css is used). Kept on purpose: the board's
    "edited" mode for a double-click off the cards (the only way to drag
    a list).
- 2026-12-08 — GT-19: things stick to a card (owner: "Drop it on the
  card"; src/cards/stick.ts, stuck.ts; e2e/stick.e2e.ts).
  * A stuck thing stays an item of the page. Its `meta.gcOn` holds
    {card: the Boardkit card id, dx, dy: from the card's corner to the
    thing's, s: the card's scale then}. Not a child of the card object:
    that object is remade (another id) on every move to another board
    or out on the page, and tldraw deletes children with their parent.
  * After every store change (operation-complete side effect): a stuck
    thing the owner moved gets its new dx, dy (same undo step); every
    other one is put at card + (dx, dy) and resized by s_now / s
    (history "ignore": an undo moves the card back and the thing
    follows). While its card has no object (between boards, not drawn)
    a thing waits where it is.
  * Sticking and letting go happen when a drag ends (select.translating):
    the card under the MIDDLE of the thing, or none. Claude's choice,
    not asked: independent of where the thing is grabbed.
  * Deleting: copyDelete.ts's deleteShapes also takes the things of the
    cards deleted (list cards, cards on the page, cards of a deleted
    board); freeDrop.ts wraps its own delete in `keepingThings`.
  * tldraw facts used: a shape partial's meta is laid over the old one
    (a key is cleared with null, not by leaving it out); a pointermove
    reaches window before tldraw moves the dragged shape.
  * Not covered: a card deleted by Boardkit's own "×" or in /boardkit
    leaves its things on the page (still marked: they follow again if
    the card comes back).
- 2026-12-10 — GT-32 step 5: pages past the newest 30 leave the
  whiteboard (src/library/keep.ts, library.ts moveOldPages, MainMenu.tsx
  KeepPageItem, SavedList.tsx KeepSetting; e2e/keeppages.e2e.ts).
  * "Oldest" = the page list's order (first = oldest; a put-back page is
    made the last). Looked at after every library pass (8 s after opening,
    20 s after a change, and 2 s after the number changes, any tab).
  * A page leaves only when its copy is checked AND up to date (the note's
    print = the page's print now); one that isn't waits, and no newer page
    leaves in its place. The page shown now never leaves. Not an undo step
    (it is in Saved boards; "Put back" brings it back). A note says which.
  * The number: localStorage "gauntlet:library:keep" (this browser; 30 when
    unset), set on the Saved boards page. Keeping a page: main menu "Keep
    this page in the whiteboard" / "Let this page move to Saved boards",
    page meta `keep: true` (saved and backed up with the page; one undo).
  * Known: a page leaving takes its widgets off the whiteboard, so the
    whiteboard's usual rules apply to their data: an empty "+ New board"
    board, and a copied board or map still exactly as copied, leave
    Boardkit/Linkkit (speed session Part 6). The copy holds them: "Put
    back" writes them again, same ids.
  * GT-10's "Save board to file" / "Open board file…" still there: the
    owner says if they go.
- 2026-12-10 — GT-32 step 4: "Put back in the whiteboard" (src/library/
  putBack.ts; e2e/putback.e2e.ts).
  * The saved board's bar sends the tab to "/?putback=<file>" (its marks
    written first); the whiteboard (the only place its pages live) reads
    the copy and its marks from the folder, then drops the address's
    "putback" (a reload doesn't do it again); a note says the outcome.
  * The page keeps its own ids (page, shapes, bindings): the library goes
    on writing the same copy, and the saved board never shows a mark twice
    (withMarks drops a mark the copy now has). It is made the LAST page of
    the list (the newest: never among the oldest that step 5 moves out).
    Records are brought up to today's schema (migrateStoreSnapshot).
  * Its marks come along as ordinary drawings (the owner's writing on it).
  * What the browser no longer has comes from the copy: a Boardkit board
    or Linkkit map deleted since (same id, as saved), a picture missing
    from tldraw's store (from gauntlet-images), an NBA night the live
    schedule lacks (the copy's bundle kept in the archive store; that Slate
    shows the archive badge there, as a GT-10 file's). A board or map still
    there is left as it is now (live wins).
  * A page still in the whiteboard: only shown ("already in the
    whiteboard"), nothing added.
- 2026-12-10 — GT-32 step 3: "Add changes" on an opened saved board
  (src/library/marks.ts, page/marking.ts; e2e/savedmarks.e2e.ts).
  * Marks = pen, red marker (the pen in red: the "red marks that stay"),
    arrow, line, highlight, text: new shapes of those kinds on the page.
    Anything else made there (a paste of a picture or widget) is taken
    away again.
  * Kept BESIDE the copy, gauntlet-library/marks/<same name>.json (format
    "gauntlet-library-marks" v1), never inside it: step 1 rewrites the copy
    whenever the page changes on the whiteboard, and that must never lose a
    mark. Written 0.5 s after the last change, read back to check. The
    whiteboard never reads them. A marks file that can't be read: a note,
    the marks aren't shown and "Add changes" is hidden (never overwritten).
  * The copy's things while marking: locked (tldraw's own lock: can't be
    picked, typed in or erased), outside undo, unlocked on "Done" (a thing
    locked on the whiteboard stays locked); store guards hold for any key
    or code: they never move, turn, change stack place or fade, are never
    deleted or picked. Their props/meta may change (widgets update their
    own look, as when only looked at).
  * Opening: the copy's records first; a mark whose id the copy now has is
    dropped, an arrow's end on a thing the copy no longer has comes loose.
- 2026-12-10 — GT-32 step 2: the "Saved boards" page (src/library/page/,
  list.ts, open.ts, shelf.ts; e2e/savedboards.e2e.ts).
  * Its own address, /library/ (a third Vite page; vercel.json redirects
    /library to /library/); the whiteboard's main menu has "Saved boards"
    (a new tab). "/library/?open=<file>" opens one; Back goes to the list.
  * The list reads every copy in the save folder's library (reads only);
    a copy is listed under the day its name says, else the day it was
    saved (Sao Paulo), newest first; the search matches every word against
    the name and the day ("2026-12-08", "8/12", "Tuesday 8 December 2026").
  * An opened copy is the whiteboard itself (whiteboard/shapeUtils.ts, the
    same list) in a store of that tab only (loadSnapshot, no persistence):
    nothing is written anywhere. tldraw's read-only mode: hovers and link
    clicks (linkOpener, LinkBadges) work; nothing moves, is edited or
    deleted. Pictures are read from gauntlet-images (the copy's pictures).
  * Widgets show the LIVE boards, maps, nights and Bets days (step 1's
    decision: the copy's data is for when the live data is gone). An NBA
    Slate whose day the live schedule lacks (or can't be read) draws from
    the copy's bundle: the GT-10 frozen mark, its bundle held in memory
    only (archive/store.ts holdBundle), the archive badge hidden there.
  * Not covered: a board or map deleted since is drawn as missing (the
    copy has it, but the kits can only draw a stored board; step 4 "put
    back" stores it). Sport Slates and Bets: live only.
- 2026-12-10 — GT-32 step 1: pages save themselves to a library (owner's
  "go" 2026-12-08; src/library/; e2e/library.e2e.ts).
  * Where: the picked save folder, folder "gauntlet-library", one file per
    page named after its page id (the same page always the same file).
    No folder picked, or no permission: nothing written, pages wait; the
    folder being picked or reconnected writes them.
  * What (library/format.ts, "gauntlet-library" v1): the page's tldraw
    records AS THEY ARE (live, nothing frozen: unlike GT-10's archive),
    and beside them each widget's data at save time for when the live
    data is gone: boards (+ linked maps), maps, the NBA Slates' bundle
    (archive.ts liveBundle: schedule, odds and finals, notes), Bets days.
    Pictures are NOT inside: each is a file in "gauntlet-images", named as
    the whole-site save names it (snapshot.ts pictureName), listed in the
    copy's `images`; the folder's picture tidy now also counts library
    copies (a copy it can't read: nothing deleted).
  * When: 20 s after the last change on that page (any tab), or of a
    board, map or Bets day (then every page showing one is looked at);
    a page whose print (records + widget data, not Slate data) matches
    its last checked copy is skipped; first look 8 s after opening (every
    page without a checked copy is written then). The Slate bundle is
    fetched at most every 30 min per set of nights (Vercel budget).
  * Check: right after writing, the file is read back from the folder;
    whole = a library file of that page and that save, every shape, every
    picture file there at its size (format.ts copyProblem). The outcome is
    kept in localStorage "gauntlet:library" (not in backups, like the
    folder's own note); step 5 moves only pages with a checked copy.
  * Not covered: notes typed on a Slate alone don't rewrite the copy
    (the page's print doesn't change); sport Slates keep only their day
    (no bundle, as in GT-10); a GT-10 frozen Slate keeps its bundle key
    only.

IDEAS

Asks from the owner made during a phase that do not block daily use.
They wait here; the agent tells the owner instead of building them.

- Text alignment per list (owner, 2026-10-21): left / center / right for
  the list title and, separately, for its cards, in Boardkit's per-list
  style menu; works the same on the whiteboard.
- Link an existing map to a board from a short list (owner, 2026-10-21;
  dropped 2026-10-22). Blocker: neither Linkkit nor Boardkit can turn an
  existing map's boxes into a board's lists and cards; it needs that
  converter first, not worth building only for this picker.
- Video sound without opening it (owner, Edges round item 9, 2026-11-05):
  a dropped video plays muted and its controls (speaker) show only after a
  double-click; a small speaker toggle on the video itself would skip that.
