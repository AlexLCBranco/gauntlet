GT-121 BUILT (2026-12-24): StampsTray.tsx = the quick tray, in the pop layer (over the toolbar; no longer one of edges.ts CONTROLS). Its row is `quickRow` (shelf.ts), with the last uses as they were when it opened, so no tile moves under the mouse. By the button a click puts a stamp in the middle of the view (by Y: where the pointer was); each further Shift + click lands 24 px further. Delete, order, names: only in the library. e2e/stamps.e2e.ts.
GT-120 BUILT (2026-12-24): names, categories, pins and last use = one small record `shelf` beside `stamps` in the `gauntlet-stamps` database (src/stamps/shelf.ts pure; store.ts `changeShelf`), so no picture is written again; the backup copies whole databases, so it was and is carried. store.ts changes what is stored at that moment and tells other tabs (BroadcastChannel): two tabs lost each other's stamps before. A new stamp is kept first (Unsorted), then AskCategory.tsx asks. StampLibrary.tsx is in the pop layer (over the toolbar); put.ts = placing, dragging, pasted pictures, for tray and library. Small pictures are 256 px at most (older big ones made small once). e2e/stamplibrary.e2e.ts; after an add in a test: `noCategory` (helpers.ts).
GT-119 BUILT (2026-12-24): a hand mark could hold no text (only status, name, team); now `note` in `gauntlet:player-marks` (in the folder backup already, like every gauntlet: key), pure in rosters.ts (withMark, withNote), copied into the lines both widgets keep (`note`, optional). Another status keeps the reason; only taking the mark off (the dot, "Back to the list's") removes it. src/rosters/WhyPop.tsx is the pop-up of both widgets; "Why…" comes from markItems.ts (right-click) and PlayerMenu (a click on the name, Rosters only). A past game's fact sheet (factSheet.ts) does not have the reason. e2e/rosters.e2e.ts.
GT-111 BUILT (2026-12-24; bettracker BT-183 v0.229.0): shape `angle` (src/angle/; angle.ts pure). Its picks go on bettracker's plan with PUT /bets/api/planned-bets, ids made here (not POST /api/planned): so "Both" is all or none, and one whose answer got lost can be taken off (angleData.ts, localStorage `gauntlet:angle:take-back`). Their state: GET /bets/api/planned?pick=, not asked for once over (⟳ does). An undo never changes the card's bets, a copy starts with none (keepBets.ts). The bar's odds, start time and note: src/games/barGame.ts. The toolbar's GAME_ONLY tools have a button on game boards only, and no key. bettracker has no address that opens an EMPTY plan line filled in: "Edge" puts the reason on the plan and opens the Planned tab. For GT-113: a pick's `bets` have the bets' ids. e2e/angle.e2e.ts.
GT-117 BUILT (2026-12-24): every page's day = daysOfPages (src/pages/pageDayLive.ts: one computed, only the widgets that can have a day); "+ Page for …" = addPageForDay (PageArrows.tsx: page meta `day`, made last, then moved after the day's last page, so GT-107's names and `came` follow); shown only when the page has a real day (realDayOf); the days in tldraw's page list are CSS (headsCss); "+ Empty page" is tldraw's own button, its page gets made = today (onUiEvent). A day link opens the first page of the day (before: a name with the day, else the last). "›" on the last page is unchanged: that page starts on the day but its widgets can move it. e2e/pageday.e2e.ts.
GT-105 BUILT (2026-12-24; bettracker BT-171 v0.227.0): shape `bets-planned` (src/bets/PlannedShape.tsx, PlannedWidget.tsx, AddPlanned.tsx; planned.ts pure, plannedData.ts = one askStore entry per day). `kept` holds bettracker's whole answer per day (7 days): a day that is over, or a read-only board, draws it and asks nothing, so archive / library need no code; a past day the widget never had is asked for once. useKitThat.ts = the kit when it can draw a thing (Ladder uses it too). The bar needs an 860 px window now. e2e/planned.e2e.ts; the stand-in's `planned` and `askedPlanned`.
GT-118 BUILT (2026-12-23): `npm run e2e:all` = the full check (scripts/e2e-all.mjs; the parts, their limits and the runner: e2e-parts.mjs; the servers, shared with local-e2e.mjs: local-site.mjs). A new e2e file joins a part by its first letter. The times are in CLAUDE.md, "Test runs". The known old failures below make it end "NOT passed": compare its failed list with them. When calendarkit has unfinished edits, serve a copy of its built dist on 4180 first (a listening port is reused).
GT-92 BUILT (2026-12-23): src/plays/ (shape `play-check`): plays.ts pure (mergeLines: same words, else same id = same play; the rest "Taken away"), playsData.ts (askStore + one timer per game: every 60 s while live, needed and in view), api/_lib/plays.js = /api/plays (scoreboard for ESPN's id, then summary; edge keeps a live answer 20 s). Lines and marks live in the shape (`lists`, per player and stat; `final` = never read again; an answer older than `read` changes nothing). The "which game?" list is shared with Rosters: src/widgets/GamePicker.tsx. The bar needs an 820 px window now. STILL TO MEASURE: how late ESPN is in a live game: `node scripts/plays-delay.mjs` while one is on (3 min, asks ESPN only), then set EVERY_MS (playsData.ts), KEEP.live (api/_lib/plays.js) and a "may lag" note from it. e2e/playcheck.e2e.ts.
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

- Feel only: the map fixes (dim, label, far dot, a board's Map/Both views); phase 3 (a map placed, scaled, edited; the switch).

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

- sync.e2e.ts:160 needs an NBA game today: it fails (after 5 min) on a day without one, like 24 December (2026-12-24). Not chased.
- Linkkit's tree layout lets long card names overlap (not changed). Since 2026-12-08 (full run for GT-25) four Boardkit tests fail: boards.e2e.ts:289, boardwidget.e2e.ts:79, parity.e2e.ts:131 and :357; the local Boardkit checkout is at v0.0.118 (pin: v0.0.111) and its board changed (list buttons, number text); not chased, GT-25 touches only src/slate/sport.
- edges.e2e.ts:209 fails since 2026-12-08, also on c633fe5 (before Batch C): its Slate is today's real night, a one-game night that day, and the press at (390, 50) no longer drags it. A test tied to the day's schedule; not chased (outside Batch C). mapediting.e2e.ts:98 fails most runs since 2026-12-19, also alone and on the code before GT-75 (3 of 4: "Left x" 360 px off, or 19); not chased.
- Flaky, not chased: slatehover.e2e.ts:355 (Shift+arrow leaves the Slate at x 0, 1 in 10, before GT-111 too, 2026-12-24); betswidget.e2e.ts:85 (save wait: "stored 5 records, store has 4"), slatehover.e2e.ts:623 (press elsewhere 63 ms > 50), sportslate.e2e.ts:130 (reads the props before the first sizing): each failed once in the full run 2026-12-08, pass alone. footyhover.e2e.ts:176 (football) 1 run in 3 since 2026-12-08: the opened footykit tab has no `on` in its address (read after footykit's own page loaded). fullpage.e2e.ts:192 (zoom a wheel tick off); save.e2e.ts:128, whiteboard.e2e.ts:333 (failed once in the full run 2026-12-06, pass alone); flip.e2e.ts:68 (1 in 12 before Batch J too, 2026-12-23). library.e2e.ts:104 (now and then in a full run; 3 of 3 alone, 2026-12-23). The full check takes ~44 min on a quiet PC, 58 on a busy one. Stale since calendarkit moved on (fail without Batch A too, 2026-12-06): slatehover.e2e.ts:300 (`team-header` gone from /calendar).
- Failing since 2026-12-22, also on 64dc912 (before Batch E), not chased: slatepin 64, sportslate 236 (calendarkit 1.188.1 writes "Nov 4"), ladder 197 (bettracker's ladder address is /bets?sel= now), gamebets 216 (no "+1" game found). Failed once, then passed: savedboards 158 (2026-12-22), and on 2026-12-19 widgetfail.e2e.ts:43 bets (types before the text box is ready: "ped here"), perf.e2e.ts:684 (counts the requests before the last one is sent).
- edges.e2e.ts:191 fails since GT-60 or so (also on 21c6bf6, before Batch A): at 50% the Board button sits over a Slate's top-right corner and a press there moves the Slate instead of resizing it. Not chased (2026-12-18).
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
