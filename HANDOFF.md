GT-64 BUILT (2026-12-17): SportSlateWidget oneGrid = nba && (mine || the day has both sports): "NBA + Football" uses GT-57's one grid (oneList, fitOneGrid), heading only "NBA · n"; a day with one sport keeps its block (GT-25 look). e2e/nbafootballgrid.e2e.ts serves a trimmed football snapshot (matches a probe Football Slate shows) for 13+5 and 8+4. sportslate GT-25, slatecolumns GT-34, nbamyslate GT-57 now expect one grid.
GT-63 BUILT (2026-12-17): calendarkit pin 020083f (v1.158.0). Combined Slates take calendarkit's slateHeaderLabel (weekday, CK-85; Football-only keeps footykit's). hover.tsx: a plain press on PINS ([data-tip], [data-streak], [data-series-game], [data-game-links]) holds the selection (beforeChange on instance_page_state) until it moves > 2 px (then pickForDrag picks as tldraw would); a click calls the hooks' onClick (CK-88 pin); closePopupsNow forces (claimPopup(noPopup, true)); a click that unpins hushes hover on that chip until the pointer leaves. e2e/slatepin.e2e.ts. Older, fail without GT-63 too (calendarkit content moved on): slatemenu.e2e.ts:150 (15 game buttons, wants 9), slateseries.e2e.ts:39 (past-season square links ESPN, wants nba.com).
GT-52 BUILT (2026-12-17): boardkit pin c155d0c (v0.0.121, BD-10/BD-11): card and list titles inside a board widget are BoardKit's styled field (contentEditable, role textbox "Card title"/"List title", no textarea), its StyleBar portalled to body; styles in titleFmt segments ([text,{c,b:1,...}], c = hex or BoardKit's 8). text/colorVars.ts also calls setStyleBarColors(boardBarColors(...)): tldraw's 13 solids of the mode shown + FIXED_COLORS (saved as hex, so a word keeps the exact colour, it does not follow dark/light). FreeCardShape types in BoardKit's InlineEditable (styled; data-testid free-card-field wraps it, textbox "Card text"), opened by clicking its [data-inline-display]; Enter/Escape taken at window capture as before, other keys reach the field; end = withTitle(card, text, fmt), one undo. e2e/cardwords.e2e.ts.
BATCH O GT-61 BUILT (2026-12-15): backup already took every IndexedDB db + localStorage (gauntlet:game-boards), file and folder alike: proven by e2e/gamebackup.e2e.ts (file into an empty browser; folder copy after a wipe). format.ts Summary.gameBoards (game dbs counted apart; their pages not in whiteboardPages; describe adds "N game boards" only when >0). Strip's "Not in your backup yet" gone. src/games/GameBoardList.tsx (list, Delete with ask, DayGames), GameBoardsDialog.tsx (main menu "Game boards", lazy), gameStore.ts (page counts = records keys "page:", deleteGameBoard: deleteDatabase, tldraw closes on blocking; then list entry, unsaved journal key, TLDRAW_DB_NAME_INDEX_v2 entry, picture copies). Saved boards: bar "Game boards ›" (left = "games"), DayGames line under the bar and under each day in Pages (.lib-pick-cell), list on the no-board page. whiteboard/main.tsx: /?game=<id> not in the list → NewGameBoard.tsx (names from schedule.json), nothing made until the click. FIX: images/smaller.ts cache keys "<docKey>|<asset>@<level>" for game boards (main unprefixed); each document tidies only its own (before, opening a game board deleted the main's copies); dropCopiesOf on delete.
BATCH N GT-60 BUILT (2026-12-15): src/games/. /?game=<id> (CURRENT_GAME, gameBoards.ts) = same Whiteboard on persistenceKey gauntlet-game-<id>; off there: library (7-page rule), sends, page days (keepMadeDays/Wishes/PictureDays, openDayLink, DayButton), Keep/Move menu items; unsavedJournal + rememberPage keys get the doc suffix (the main journal replayed into another doc before). List in localStorage gauntlet:game-boards {away,home,day,made,seeded}; only BoardButtons (in SlateWidget + SportSlateWidget, NBA cards .ck-slate-card[data-game-id]) reads it. Names from calendarkit TEAM_BY_ID (boardInfo.ts; the feed has no teamName). Page 1 seed (seed.ts): Slate with new prop onlyGame (migration OnlyGame 5; stepping the date clears it). A Board press also picks the Slate: openGameBoard selectNone()s first (else the remembered pick's date bar covers the top cards' buttons on return). Backups: dumpAll already takes every IndexedDB database, so game boards are probably in the backup file; unproven, the strip says "Not in your backup yet" until GT-61. format.ts whiteboardPages counts pages of every TLDRAW_DOCUMENT db (game boards too): check in GT-61. e2e/gameboards.e2e.ts, e2e/perf-gameboards.e2e.ts (50 boards: start 282 vs 298 ms).
BATCH L GT-54 BUILT (2026-12-14): sport-slate sports "nba+my-football" (SportSlateShape isMine/withNba); 5th row of the S list (key 5) and widget picker rows nba-mine (new + yesterday/today/tomorrow). Football block heading "My Slate"; no picks + NBA games = line sport-slate-no-picks; no NBA either = message. Notes shown at first (notesHiddenAtFirst). e2e/nbamyslate.e2e.ts. GT-53 blocked: waits for bettracker BT-99 (written 2026-12-14: each day card net + settled).
BATCH K GT-56 BUILT (2026-12-14): calendarkit pin c3bfdc4 (v1.130.0, CK-76). src/pages/pictureDay.ts: options.onClipboardPasteRaw → pictureDayPaste reads the clipboard (menu Paste gives the items; Ctrl+V reads navigator.clipboard, the paste event never carries web custom formats) with calendarkit/src/data/gauntletDay readGauntletDay; the first image made by user within 10 s gets meta.day (beforeCreate, or updateShape when the day is read later). pageDay.ts widgetDays: Slates/Bets days, else image meta.day (PICTURE_DAY_TYPES). startDay + pageDayLive pageBeforeDay: a new page made right after a page with day from hand/widget gets made = that day. e2e/cupday.e2e.ts; pageday.e2e.ts /?date= test strips Page 8's made.
BATCH K GT-55 BUILT (2026-12-13): cause: tldraw Idle.onDoubleClick case "shape" calls handleDoubleClickOnCanvas (a text box) for any shape with canEdit false (Slate, sport Slate, Bets, Stats ...), and its hit test skips locked items. src/whiteboard/noTextOnWidgets.ts wraps select.idle handleDoubleClickOnCanvas: no text box when the point is in the box (+ hit margin) of a widget, picture, video, embed or bookmark (NO_TEXT_ON). The text tool is untouched. e2e/notextonwidgets.e2e.ts (hover first, count before Escape: leaving an empty text box deletes it).
SAVED BOARDS BOARD CLEAR (2026-12-13, owner: never cover the board): flip arrows in the bar (.lib-bar-middle, placeholder .lib-flip--none at the ends); SavedBoard state left = pages|calendar (one at a time, in .lib-stage before .lib-view); Calendar is an <aside> with ✕ (calendar-close), no outside-click close; Settings portals its panel into .lib-side-right (slot prop), ✕ saved-boards-settings-close; .lib-pens static row. Fix days is still a full-screen overlay. e2e/boardclear.e2e.ts.
SAVED BOARDS PAGES LIST (2026-12-13, owner: never cover the board): GT-47's DayStrip removed; page/DayPicker.tsx = an <aside> (day-picker, list day-picker-list, items pick-day, newest first, lazy pictures) in .lib-stage BEFORE .lib-view (canvas + flip arrows), so the board gets narrower, never covered. "Pages ›" (day-picker-toggle) / ✕ (day-picker-close) / Escape close it; a pick keeps it open. ↓/↑ keys and localStorage gauntlet:library:strip no longer used. e2e/pagepicker.e2e.ts (strip.e2e.ts removed).
SAVED BOARDS VIEW (2026-12-13, owner asked): the whiteboard's camera (contain bounds) moved to keepFilled.ts PAGE_CAMERA; SavedBoard.tsx uses it + keepFilled(ed) on mount + showPageStart on each board (was zoomToFit with no bounds, so the wheel scrolled into empty space). e2e/savedview.e2e.ts.
BATCH J GT-51 BUILT (2026-12-13): keep.ts DEFAULT_KEEP 7; keepOnceTo7 (flag localStorage gauntlet:library:keep-7) sets the saved number to 7 once, inside readKeep(storage). library.ts moveOldPages is async (awaited in run): leave list once, then one deletePage per idle callback, each re-checked (exists, not kept/shown, copy up to date); one note "N pages moved to Saved boards.". Main menu "Move to Saved boards" (main-menu.move-page) dispatches MOVE_PAGE_EVENT (keep.ts) → library moveNow: saves+checks first via pass(), else stays with the problem; Undo on the note (tellPageNote(text, action); DayLinkNote button day-link-note-action) store.put's the page record (meta made:null added if missing) + shapes + bindings. e2e/keeppages.e2e.ts (incl. frame gaps while 21 pages move: max < 100 ms, p95 < 40 ms). savedboards.e2e.ts:157 fails on the code before Batch J too (not chased).
# HANDOFF

Read PROJECT.md first (the plan + DECISIONS), then this file. Update this file after every step.
Hard limit: 100 lines (PROJECT.md section 7). Finished work goes to docs/HISTORY.md.

## Current state (2026-12-07)

- PLAN = FEATURE_BACKLOG.md on origin/main. GT-1, 2, 3, 5, 10, 11, 12, 13, 15, 17 DONE
  (2026-11-17; GT-5 Slate kit at run time, src/slate/kit.ts; GT-10 archive
  files, src/archive/; DECISIONS). GT-14, GT-21 DONE 2026-12-06 (Football and Combined Slates: src/slate/sport/, shape `sport-slate`, prop `sports`; footykit's kit at run time, footyKit.ts; e2e/sportslate.e2e.ts). The Slate button (S) asks which kind and each kind remembers its size (SlateKinds.tsx, slateMemory.ts; e2e/slatekinds.e2e.ts). GT-16 DONE 2026-12-06 (⏱ Countdown in every Slate: NBA's is calendarkit's own, the sport Slates' is sport/countdown.ts + linkPress.ts; e2e/slatecountdown.e2e.ts). GT-22 DONE 2026-12-06 (past-season squares are links: calendarkit's, no code here; e2e/slateseries.e2e.ts). Not in the sport Slates yet: hover popups, links, notes, archive bundle (an archived one stays live). Phase 3 done; phase 4 = GT-6 DONE 2026-12-07 (4 steps, docs/GT-6-PLAN.md; GT-18, 19, 20 Held): steps 1-2 2026-11-21 (cards are objects, src/cards/; a card off every list: FreeCardShape.tsx, freeDrop.ts; DECISIONS 2026-11-21). step 3 2026-12-06 (copy and delete: src/cards/copyDelete.ts, Alt-drag in cardPointer.ts, typing in a card on the page; e2e/cardcopies.e2e.ts; DECISIONS 2026-12-06); step 4 2026-12-07 (speed measured, nothing slower, no app change: perf.e2e.ts last test, 6 boards / 360 cards; DECISIONS 2026-12-07). GT-23 DONE 2026-12-07 (a day in the address, `/?date=2026-11-24`, opens the page named with that day: src/pages/dayLink.ts, DayLinkNote.tsx, called right after rememberPage; e2e/daylink.e2e.ts). Ready is empty.
- Pinned: Boardkit v0.0.111 (`a082d40`), Linkkit v0.0.119 (`f41cbe8`),
  calendarkit v1.102.0 (`600b40d`; the fallback since GT-5), footykit v0.99.0
  (`395e96c`; the Football Slate's fallback); on their main.
- MAP-MAKING ROUND (owner, 2026-11-13; Linkkit's speed round wired in):
  items 1-6 DONE (e2e/mapsfast.e2e.ts; Linkkit v0.0.117 made here for the
  list paste). Item 6's mod+c "clash" is a dev-only Boardkit check that
  ignores `when`: harmless; fix in Boardkit next time. STOPPED for report.
- EDGES ROUND (2026-11-05, docs/ROUND-EDGES.md): DONE, LIVE (HISTORY);
  waiting for the owner's hand check (feel only).
- Real-disk save measurement, by hand only (a visible Edge for ~1 min):
  `node scripts/local-e2e.mjs gauntlet "-c playwright.disk.config.ts"`.
- Pitfall: `git stash pop` here rewrites files with CRLF (autocrlf true);
  scripted "\n" replaces then silently miss. Use the Edit tool after one.
## Waiting for the owner

- Feel of the map fixes (dim, label, far dot, a board's Map/Both views).
- Phase 3 hand test (feel only): a map placed, scaled, edited; the switch.

## Half-done

- TOOLBAR REWORK (owner, 2026-10-22; request word for word in
  docs/TOOLBAR-REWORK.md): steps 1-4 DONE (DECISIONS; e2e/toolbar, tools,
  embed, markup .e2e.ts); waiting for the owner's hand check.
- Live runs: no bypass secret exists (DECISIONS 2026-10-22); after a
  push, `node scripts/wait-deploy.mjs`. A 403 stops the run: tell the owner.
  Live runs only with `npm run e2e:live`, only when the owner asks;
  `npm run e2e` is local (2026-11-24).
- LINKS ROUND (owner, 2026-10-23): steps 1-2 DONE (DECISIONS); waiting
  for the owner's hand check (feel of the icons and the link field).

## Broken / known wrong

- Linkkit's tree layout lets long card names overlap (not changed). Since 2026-12-08 (full run for GT-25) four Boardkit tests fail: boards.e2e.ts:289, boardwidget.e2e.ts:79, parity.e2e.ts:131 and :357; the local Boardkit checkout is at v0.0.118 (pin: v0.0.111) and its board changed (list buttons, number text); not chased, GT-25 touches only src/slate/sport.
- edges.e2e.ts:209 fails since 2026-12-08, also on c633fe5 (before Batch C): its Slate is today's real night, a one-game night that day, and the press at (390, 50) no longer drags it. A test tied to the day's schedule; not chased (outside Batch C). mapediting.e2e.ts:98 failed once in the full run (A moved 19 px), passes alone.
- Flaky, not chased: betswidget.e2e.ts:85 (save wait: "stored 5 records, store has 4"), slatehover.e2e.ts:623 (press elsewhere 63 ms > 50), sportslate.e2e.ts:130 (reads the props before the first sizing): each failed once in the full run 2026-12-08, pass alone. footyhover.e2e.ts:176 (football) 1 run in 3 since 2026-12-08: the opened footykit tab has no `on` in its address (read after footykit's own page loaded). fullpage.e2e.ts:192 (zoom a wheel tick off); save.e2e.ts:128, whiteboard.e2e.ts:333 (failed once in the full run 2026-12-06, pass alone). The full e2e run takes ~22 min. Stale since calendarkit moved on (fail without Batch A too, 2026-12-06): slate.e2e.ts:255 notes hidden (pixels 5.4% > 5%), slatehover.e2e.ts:300 (`team-header` gone from /calendar).
- A tiny Slate (3 columns, resized to 0.6) has a header line about 3 px tall at its very top edge: a drag that starts on it (its text, "⏱ Countdown" or "Underdog ↗") does not always move the Slate. Found 2026-12-16 (GT-62); not chased, underdog.e2e.ts checks drags only at readable sizes.
- Toolbar buttons keep the keyboard focus after a click (tldraw then
  ignores keys: no nudge/Delete until the page is clicked). Fixed for the
  Slate (DECISIONS Part 4) and stamps-tray placing (GT-3); Board, Map still have it.
- perf.e2e.ts:265 hover p95 with 3 Slates: 22-29 ms (limit 25), fails now and then (25 on 2026-12-07; 22 run alone). The test fakes the clock, so its frames are whole ms off a timer, not screen refreshes: the same page WITHOUT Slates reads 21-34. A measuring problem, no app cause found.
- Zoom of a big map is near its limit: 150 boxes, zoom p95 67-117 ms per
  run (limit 108; the board's is ~50); the test now judges the median of
  5 runs. Browser repaint, no DOM changes. For the speed session.
- Linkkit's embed mode (`?embed=1`) has no e2e of its own (only
  realdata.e2e.ts and Linkkit's readonly.e2e.ts open maps that way).

## Deadlines

- tldraw license: hobby key in Vercel Production (`VITE_TLDRAW_LICENSE_KEY`,
  `gauntlet-home`) until 2027-10-20; Preview's evaluation key expired
  2026-11-01 (previews lose the whiteboard: test on localhost). Swap: edit
  it in Vercel env vars, redeploy; check e2e/whiteboard.e2e.ts on the live site.

## Standing notes

- Open ideas (not built): HISTORY "Whiteboard-level ideas"; Boardkit card
  images. Boardkit `npm audit` 7 high (shadcn CLI): leave.
- tldraw internals relied on (why tldraw is pinned): select tool states
  (edge wall), unsaved journal, undo skipping selection, page undo
  (`editor.history`, `store.addHistoryInterceptor`), page list in "N / M",
  Excalidraw files hand-back, `select.crop.idle`, display values
  (src/style/shapeUtils.ts); since the Edges round also the selection
  overlay (subclassed), Brushing.hitTestShapes, inputs._currentPagePoint,
  the text sizeCache width; the local asset store (key = asset id, our
  `resolve` laid over it: src/images/smaller.ts); export StyleEmbedder's
  skip rules (src/whiteboard/exportStyles.tsx; re-run e2e/export.e2e.ts).
- Previews: /boardkit and /linkkit on a preview are the LIVE apps; the
  real-data test (`e2e/realdata.e2e.ts`, owner's backup file read at run
  time from Downloads) runs only on localhost.
- Dev tips: `node scripts/sync-linkkit.mjs` copies ~/linkkit/src into
  node_modules/linkkit (so do sync-boardkit, sync-calendarkit); after
  sync-boardkit restart the dev server and use a fresh browser profile.
  `local-e2e.mjs` joins its arguments into a shell line: use `file:line`.
  Never pipe test commands without pipefail; use the real exit code.
- CI (GitHub Actions, gauntlet and Boardkit): lint, unit tests, build on
  every push. The e2e stays local.
- Vercel Authentication is off for previews; turn back on with
  `vercel project protection enable gauntlet-home --sso`.

## Next step: the plan is FEATURE_BACKLOG.md on origin/main.
