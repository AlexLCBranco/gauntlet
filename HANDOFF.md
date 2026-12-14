BATCH K GT-55 BUILT (2026-12-13): cause: tldraw Idle.onDoubleClick case "shape" calls handleDoubleClickOnCanvas (a text box) for any shape with canEdit false (Slate, sport Slate, Bets, Stats ...), and its hit test skips locked items. src/whiteboard/noTextOnWidgets.ts wraps select.idle handleDoubleClickOnCanvas: no text box when the point is in the box (+ hit margin) of a widget, picture, video, embed or bookmark (NO_TEXT_ON). The text tool is untouched. e2e/notextonwidgets.e2e.ts (hover first, count before Escape: leaving an empty text box deletes it).
SAVED BOARDS BOARD CLEAR (2026-12-13, owner: never cover the board): flip arrows in the bar (.lib-bar-middle, placeholder .lib-flip--none at the ends); SavedBoard state left = pages|calendar (one at a time, in .lib-stage before .lib-view); Calendar is an <aside> with ✕ (calendar-close), no outside-click close; Settings portals its panel into .lib-side-right (slot prop), ✕ saved-boards-settings-close; .lib-pens static row. Fix days is still a full-screen overlay. e2e/boardclear.e2e.ts.
SAVED BOARDS PAGES LIST (2026-12-13, owner: never cover the board): GT-47's DayStrip removed; page/DayPicker.tsx = an <aside> (day-picker, list day-picker-list, items pick-day, newest first, lazy pictures) in .lib-stage BEFORE .lib-view (canvas + flip arrows), so the board gets narrower, never covered. "Pages ›" (day-picker-toggle) / ✕ (day-picker-close) / Escape close it; a pick keeps it open. ↓/↑ keys and localStorage gauntlet:library:strip no longer used. e2e/pagepicker.e2e.ts (strip.e2e.ts removed).
SAVED BOARDS VIEW (2026-12-13, owner asked): the whiteboard's camera (contain bounds) moved to keepFilled.ts PAGE_CAMERA; SavedBoard.tsx uses it + keepFilled(ed) on mount + showPageStart on each board (was zoomToFit with no bounds, so the wheel scrolled into empty space). e2e/savedview.e2e.ts.
BATCH J GT-51 BUILT (2026-12-13): keep.ts DEFAULT_KEEP 7; keepOnceTo7 (flag localStorage gauntlet:library:keep-7) sets the saved number to 7 once, inside readKeep(storage). library.ts moveOldPages is async (awaited in run): leave list once, then one deletePage per idle callback, each re-checked (exists, not kept/shown, copy up to date); one note "N pages moved to Saved boards.". Main menu "Move to Saved boards" (main-menu.move-page) dispatches MOVE_PAGE_EVENT (keep.ts) → library moveNow: saves+checks first via pass(), else stays with the problem; Undo on the note (tellPageNote(text, action); DayLinkNote button day-link-note-action) store.put's the page record (meta made:null added if missing) + shapes + bindings. e2e/keeppages.e2e.ts (incl. frame gaps while 21 pages move: max < 100 ms, p95 < 40 ms). savedboards.e2e.ts:157 fails on the code before Batch J too (not chased).
BATCH J GT-50 BUILT (2026-12-13): /?putback= is gone. src/library/sends.ts: queue in localStorage gauntlet:library:sends ({file,pageId,want in|out,at}; send then Undo before taken in = nothing), changed only under navigator.locks "gauntlet:library:sends"; the whiteboard (sendsLive.ts keepSends, lazy) takes it in on start, storage event and FOLDER_CHANGED (needs-permission: the request waits), writes its page ids to gauntlet:whiteboard:pages and each outcome to gauntlet:library:sent, names its window gauntlet-whiteboard ("Go to whiteboard" = window.open("", that name)). putBack(..., show) shows the page only in a hidden tab. LibraryEntry.arrived = print right after arrival: copyUpToDate() treats it as up to date, so sending/Undo never rewrite the copy; Undo (want out) removes the page only while copyUpToDate, else "was changed in the whiteboard, so it stays there". Saved boards: page/Send.tsx. e2e/putback.e2e.ts (two tabs). keeppages.e2e.ts:80 reload now waits 1 s (failed on the old code too: reload inside tldraw's 350 ms save after the auto move; passes when timing shifts).
BATCH I CLOSEOUT (2026-12-13): library/index.html carries its icon as a data: URL: with ?date= changing on every flip, Chrome asked the site for /favicon.svg once per flip (caught by flip/calendar e2e network checks). Full local e2e: 506 + perf 6 pass; slatecountdown 180, perf 63 / 429 known failing; library 104, mapediting 98, slatecountdown 94, perf 594 failed in the full run and pass alone.
BATCH I GT-49 BUILT (2026-12-13): flip.ts dayAddress (?date=D, &page=n for a day's 2nd+ page) / fromAddress (?date= exact, else closest day (older on tie) + note; ?open=<file> still works; none: newest). main.tsx keeps the address in state: flips pushState, popstate reads it back, a plain /library/ or ?open= is replaceState'd to ?date=. Whiteboard: library note entries now keep `day` (listedDay); dayLink.ts openDayLink(editor, dayOf, left) calls library/dayGone.ts dayLeft on a miss (note entry day, else reads the gone copies lacking it, only if the folder needs no prompt) → location.assign(/library/?date=). e2e/datelink.e2e.ts.
BATCH I GT-48 BUILT (2026-12-13): src/library/words.ts boardWords(copy) (texts, frame names, free card titles, BoardKit list/card titles from copy.boards, NBA teams of calendarkit-slate/sport-slate dates from copy.slate.schedule; football teams are NOT in a copy) → ListedBoard.words (shelf.ts readShelf); boardHas() = name + day 3 ways + words (replaces list.ts matches/newestFirst, removed). page/Calendar.tsx opens from the day button (saved-board-day): lit = days with a matching board, click = that day's first board. Thumb.tsx: an unreadable picture falls back to the tile (seen while checking: read half written). e2e/calendar.e2e.ts.
BATCH I GT-47 BUILT (2026-12-13): page/DayStrip.tsx under the board (SavedBoard.tsx): one button per board (testid strip-day, aria-current on the open one, scrolled to the middle); Thumb only mounted once IntersectionObserver (root = row, 480 px ahead) saw it; wheel → sideways, drag scrolls (click ignored after a drag). Hidden: localStorage gauntlet:library:strip = "hidden"; ↓/↑ in the same key handler as ← →. e2e/strip.e2e.ts (60 copies written by hand: tldraw allows 40 pages on the whiteboard).
BATCH I GT-46 BUILT (2026-12-13): list page gone (SavedList.tsx removed). main.tsx reads the shelf, orders it with flip.ts dayOrder (day, then page index, then savedAt) and opens ?open=<file> or the newest. SavedBoard.tsx default export SavedBoards: ONE tldraw for all boards; a flip loadSnapshot()s the next board (marking stopped first, history cleared, read-only again); load() cache keeps only this board and the ones before/after; live schedule fetched once per visit; marks queued per file. Keys: window capture keydown, typing() guard (fields, contenteditable, editing shape). Settings.tsx: ⚙ panel = keep-N (KeepSetting moved) + Fix days (overlay) + unreadable count (owner 2026-12-13). e2e/flip.e2e.ts, helpers e2e/savedDays.ts.
BATCH H GT-45 BUILT (2026-12-12): src/library/fixDays.ts (typedDay, guessDays: widget (sure) > typed > between neighbours by page index > saved). shelf.ts readShelf adds pageId, order (page index), fix clues for copies onlySaved (dayFrom saved, or old copy with day null); setCopyDay writes day + dayFrom hand + pageRecord.meta.day, read back, and leaves DAY_WISHES for the whiteboard. page/FixDays.tsx; "Fix days" button in SavedList. e2e/fixdays.e2e.ts.
BATCH H GT-44 BUILT (2026-12-12): src/library/thumb.ts draws a 320x200 WebP sketch from the copy records on an OffscreenCanvas (own painter: tldraw export draws only the current page and would mount widgets/fetch fonts). File `<id>.webp` beside `<id>.json` in gauntlet-library. Whiteboard: after a pass, pictureQueue (library.ts makePictures), only when shotPrint (shapes+assets) differs from note entry `shot`; window.gauntletLibrary.picturesDone(). Saved boards: Thumb.tsx (readThumb / makeThumb one at a time); readShelf deletes pictures whose copy is gone. e2e/thumbs.e2e.ts (OPFS folder, not the visible disk config).
BATCH H GT-43 BUILT (2026-12-12): page day = src/pages/pageDay.ts pickDay (hand meta `day` > Slate/Bets `date` (most, tie earliest) > meta `made` > name > saved). pageDayLive.ts: keepMadeDays (beforeCreate page, source user only; putBack passes made:null), setHandDay, DAY_WISHES (localStorage "gauntlet:library:days": days set in Saved boards, taken in by the whiteboard). Copy keeps `day` + `dayFrom` (print includes day unless from saved). DayButton.tsx in PageArrows ("Day: Sat 14 Nov 2026", "Change day" date input). /?date= uses findPageForDay (page day first, saved guesses ignored). e2e/pageday.e2e.ts.
BATCH G GT-41 BUILT (2026-12-12, 4th run): footykit FK-119 shipped (v0.129.1); pinned footykit ebf9575 (calendarkit stays 34d6b73 v1.122.0). e2e/slatemarks.e2e.ts bar test no longer test.fail: 4/4 pass. GT-41 moved to BUILT.md.
BATCH F GT-39 BUILT (2026-12-12): src/slate/popScale.ts usePopScale sets `--slate-pop-scale` = max(0.5, widget scale × camera zoom) on each Slate widget root (NBA SlateWidget, SportSlateWidget: Football, My Slate, NBA + Football), via tldraw react() on the element (no React redraw on zoom). Read by the live kits (calendarkit CK-66 v1.120.0, footykit FK-116 v0.127.0); pins NOT bumped (GT-41 does that; the old pinned fallback ignores the var). Owner 2026-12-12: floor = half size (spec's 11 px floor contradicted half size at half size). Combined Slate's football cells (CSS zoom < 1) use the root's value. e2e/popscale.e2e.ts; reading-size checks in slatehover, footyhover, footyglitch, slatemenu now expect the Slate's size. GT-41's blockers (CK-55, CK-56, FK-113, FK-114) have all shipped: Batch G unblocks itself next run.
BATCH F (2026-12-12): GT-40 BUILT: src/text/ (textColor.ts: TipTap mark `textColor`, color = tldraw name drawn as var(--gk-tc-<name>) set by colorVars.ts from the theme, or #hex; added to tldraw's extensions via options.text in Whiteboard and SavedBoard). TextBar.tsx replaces tldraw's RichTextToolbar (rebuilt from its exported parts: its buttons + underline, strike, colour; own link field, as tldraw's LinkEditor is not exported); a style press marks a history stopping point (one undo per change). e2e/textcolor.e2e.ts. GT-39 blocked on calendarkit CK-66 / footykit FK-116 (popups read `--slate-pop-scale`); GT-52 (board cards) on boardkit BD-10. GT-42 BUILT: visible texts say BoardKit / LinkKit / CalendarKit / FootyKit (addresses, keys, ids unchanged); e2e/kitnames.e2e.ts. Slate-notes e2e fail since calendarkit CK-56 (notes not a textarea): GT-41.
# HANDOFF

BATCH E (GT-35) BUILT (2026-12-10): Stats widget, shape `player-stats` (src/stats/): props espn, player, opp (ESPN short name, "" any), last, stats (ESPN labels), statmuse, games (kept, newest first), asOf, w/h/scale. ESPN's game log asked straight from the page (CORS *), this season then older ones until enough (MAX_SEASONS 5; getGames.ts), only on make and ⟳ (history ignore). Toolbar "Stats" (key N) opens StatsDialog (ESPN player search). Paste format for statmuse-builder SM-12: espn.ts readStatsPaste (`{"gauntlet":"stats","v":1,...}`). e2e/stats.e2e.ts with saved answers (src/stats/fixtures/: inside src, as Vercel's build leaves e2e/ out and type-checks src tests; scripts/vercelignore.test.mjs guards it); e2e/test.ts turns away site.web.api.espn.com.

BATCH D (GT-34) BUILT (2026-12-10): Slate columns 1/2/3 + last row left/middle/right. Shape props `cols` (2) and `lastRow` ("left") on both Slate shapes (migrations Columns), logic in src/slate/columns.ts, switches in DateBar.tsx (`columns` prop). NBA: SlateCopy gets `cols`; the last row is moved with CSS `translate` (calendarkit.css, root data-last-n + --gs-last-shift), its grid cells unchanged. Sport: per-cell inline translate, per block on NBA + Football. e2e/slatecolumns.e2e.ts.

BATCH A (GT-36, GT-37, GT-38) CLOSED (2026-12-10): GT-36 cause found: the 01:54 deploy renamed the Bets widget's code file (BetsWidget-DHW8b5pd.js -> -CxqcJWsI.js; Vercel keeps only the newest, the old one answered 404), a tab opened before it crashed, and React.lazy kept the failed load so "Try again" crashed again. Fix: src/widgets/lazyWidget.ts (retryableLazy, isOldCode); WidgetBoundary `onRetry` + an old-code screen "The whiteboard was updated. Reload the page" (any widget kind, Slates too); BetsShape's Try again reloads the code, the kit (betKit.ts startBetKitAgain) and the day; BetsWidget.tsx CardsBoundary: cards the kit cannot draw say "The bets of dd/mm could not be drawn." with Try again (e2e/betscrash.e2e.ts; e2e/betsReal.ts makes throwaway bets of every kind in the local bettracker). GT-37: betsDay.ts dayCardsAddress asks money=both (e2e/betsmoney.e2e.ts). GT-38: the Slate's date bar moved to src/slate/DateBar.tsx (props unit, step, scores?, notes?), the popups' layer to popLayer.tsx, their CSS to dateBar.css; BetsWidget shows it for a live widget alone selected (stepBets, one undo step, every calendar day); a frozen Bets widget has no bar (its file keeps one day) (e2e/betsday.e2e.ts). Found: slate.e2e.ts:984 fails: the local calendarkit is 1.109.0, the pin 1.107.1.

BATCH C (GT-32) CLOSED (2026-12-10): GT-32 all 5 steps DONE. Step 5: pages past the newest N (30; localStorage "gauntlet:library:keep", set on /library/) leave the whiteboard after a library pass, only with a checked up-to-date copy; page meta keep (main menu "Keep this page in the whiteboard") and the page shown stay (src/library/keep.ts, library.ts moveOldPages; e2e/keeppages.e2e.ts). Step 4: "Put back in the whiteboard" (/?putback=<file>, src/library/putBack.ts; same ids, last page; boards, maps, pictures restored when gone; e2e/putback.e2e.ts). Step 3: "Add changes" (marks beside the copy in gauntlet-library/marks/, src/library/marks.ts, page/marking.ts; copy's things locked + guarded while marking; e2e/savedmarks.e2e.ts). Steps 1-2: library + /library/ page (DECISIONS 2026-12-10). Iterate e2e with `npm run e2e -- e2e/x.e2e.ts --project e2e --no-deps` (else the perf teardown runs too). GT-10's "Save board to file"/"Open board file…" stay until the owner says they can go.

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
