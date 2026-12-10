# HANDOFF

BATCH C (GT-32) IN PROGRESS (2026-12-10): GT-32 step 2 of 5 DONE (the "Saved boards" page /library/: src/library/page/ main.tsx, nav.ts, SavedList.tsx, SavedBoard.tsx; src/library/list.ts, open.ts, shelf.ts; whiteboard/shapeUtils.ts shared with the whiteboard; main menu "Saved boards"; tldraw read-only in a tab-only store; an NBA Slate whose day is gone draws from the copy via archive/store.ts holdBundle; DECISIONS 2026-12-10 step 2; e2e/savedboards.e2e.ts). GT-32 step 1 of 5 DONE (pages save themselves to the library: src/library/format.ts + library.ts, started lazily from Whiteboard.tsx; one file per page in the save folder's "gauntlet-library", live records + each widget's data, pictures shared in "gauntlet-images"; read back and checked whole, outcome in localStorage "gauntlet:library"; `window.gauntletLibrary.saveNow()` runs a pass now (tests); backup/folder.ts tidy counts library copies; save.ts `onSiteChange`; DECISIONS 2026-12-10; e2e/library.e2e.ts, unit src/library/format.test.ts). NEXT: step 3 "Add changes" (marks only, saved into the copy), 4 "Put back in the whiteboard", 5 pages past the newest 30 leave (only with a checked copy; setting + pin). GT-10's "Save board to file"/"Open board file…" stay until step 2 is live. perf.e2e.ts fails 4 of 8 on this PC tonight WITH AND WITHOUT the library (same numbers, library switched off for a run): machine speed, not GT-32.

BATCH B (GT-30) CLOSED (2026-12-09): GT-30 DONE (unblocked by footykit FK-108, v0.119.0; footykit pin moved there, footyPinned.ts exports its popupGate calls). footyKit.ts: FootyKit has the 4 gate calls optional (a live kit older than 0.119 lacks them); set() calls setSlatePopupLayer(footyLayer()), a fixed .gs-footy-pops layer on body (sport.css, z 550). footyHover.ts: closeFootyPopups = kit.closeSlatePopups in flushSync (old-kit fallback: the mouseout); crossGate(): a MutationObserver on each layer, a football window appearing closes calendarkit's (claim/release noop) and an NBA window (not the date bar) closes footykit's; useFootyPopups(root, editor, drawn): the camera/press closing no longer waits for the content element (it never ran before: the widget starts on Loading); a press on the series chip does not close its window. Tests: e2e/footyglitch.e2e.ts unparked; its camera moves use force:true (the page bounds clamped them: the old test never panned); footyhover.e2e.ts goes from the series chip straight into its window (a slow test frame could outlast footykit's 100 ms grace in the gap).

BATCH B CLOSED (2026-12-09): GT-29, GT-33, GT-31 done; GT-30 Blocked (question: footykit's kit first). GT-33 DONE 2026-12-09 ("My Slate": SLATE_KINDS 4th kind "my-football", sport-slate `sports` "my-football"; SportSlateWidget reads footykit's `localPicksStore`/`usePicks`/`slatePickedMatches`; new one has hideNotes false (SportSlateShape.ts notesHiddenAtFirst); a kit without the stars draws "My Slate did not load" (OldKit); footykit pin v0.112.0; e2e/myslate.e2e.ts). GT-31 DONE 2026-12-09 (the band = calendarkit's .ck-slate-copy padding --ck-slate-margin 12 px + its picture-page width; calendarkit.css takes both off; shape prop `snug` (migration 3, false on saved Slates): fit() moves an old Slate by 12 x scale once; e2e/slateedges.e2e.ts). GT-30 Blocked 2026-12-09: e2e/footyglitch.e2e.ts (test.fixme, parked) reproduces it: footykit's 100 ms close timers (no close-now), no one-window gate across cards, series window inside the card; unconfirmed: the competition window looked covered by an item on an NBA + Football Slate once. New in the full run 2026-12-09: arrive.e2e.ts:153 and sync.e2e.ts:160 fail on a day with no NBA games (they place today's real Slate); footyhover.e2e.ts:112 (football) failed once (window left behind after a pan), passes alone. GT-29 DONE 2026-12-08 (football cards' notes: SportSlateWidget.tsx passes footykit's `localNotesStore()` and width 561 to `SlateMatchCard` when the shape's `hideNotes` is false, on both sport Slates; the bar's notes switch is on both; sport/footyNotes.ts `useFootyNotes`: footykit's field is always there, so its focus is held back to the pointer's release (mousedown preventDefault), presses in the open field and on ⇄ stop at the widget, a press elsewhere blurs it (footykit saves on blur); footyHover.ts leaves `.fk-gnote, .fk-gnote-head` alone; hover.tsx's click-away is now calendarkit's notes only; sport.css makes `.fk-gnote-grow` 3 lines (63 px); useNoteWheel looks at `.fk-gnote-grow`; e2e/footynotes.e2e.ts. Not done: an exported picture of a Slate draws footykit's field as it is). GT-19 DONE 2026-12-08 (things stick to a card: src/cards/stick.ts + stuck.ts, `meta.gcOn` {card, dx, dy, s} on the thing, which stays an item of the page; follows on every store change, never an undo step; sticks or lets go at the end of a drag by the thing's middle; deleteShapes in copyDelete.ts takes a deleted card's things; DECISIONS 2026-12-08; e2e/stick.e2e.ts. In tests: a picked thing opens the style panel over the left 212 px, two presses on one spot of a card within 450 ms are a double-click. Not covered: a card deleted with Boardkit's own "×" leaves its things on the page). GT-25 DONE 2026-12-08 (Combined Slate layout: SportSlateWidget.tsx draws, under the header, a `.gs-sport-heading` + `.gs-sport-block` grid per sport, NBA first; cell width = the widest NBA card (copyCardWidth, with notes its note card), rows auto; football cards sit in `.gs-sport-zoom` with CSS zoom min(1, cell / 561) = 0.907 notes hidden, 1 with notes on show; cards' own borders are transparent, the cell's ::after line is the only one; footyHover.ts placeSeries multiplies the widget's scale by `data-gs-zoom`; the Football Slate alone is unchanged; e2e/sportslate.e2e.ts GT-25. Tests that click the top-left NBA card put the Slate at x 240: a selected Slate's style panel covers the left 212 px). GT-24 DONE 2026-12-08, out of the backlog (last step, the "⋯" game button: calendarkit CK-47, v1.102.0. hover.tsx: `useSlateHover` also runs the kit's `useGameLinksPopup`, its window in the popup layer with the others; `useNightCold` = the kit's `liveColdStore`, one Open-Meteo request per night near today, none for an archive Slate; `gameMenu` + `cold` on SlateWidget's `SlateCopy`, on SportSlateWidget's `SlateGame` and `NbaNoteCard`; exports show the button too; e2e/slatemenu.e2e.ts; e2e/test.ts answers 404 for api.open-meteo.com in every test). GT-24 step 4 DONE 2026-12-08 ("Hide scores / Show score", in the whiteboard only: owner's answer 5. src/slate/hideScores.tsx: shapes `calendarkit-slate` and `sport-slate` have `hideScores` (false on new and migrated ones) and `shownScores` (`nba:<id>` / `football:<id>`); the widget root has `data-scores`; calendarkit.css hides `.ck-slate-score` / `.fk-card-score` and, on cards marked `data-gs-score="hidden"` (they have a score), the record, the streak and the loser's grey (calendarkit greys the whole `.ck-loss` row); `ScoreCovers` draws the "Show score" buttons in the widget's box from the scores' places (MutationObserver + ResizeObserver, only while hidden) and opens one on the pointer's release; the bar's switch is DateBar's `slate-scores`, `toggleScores`; e2e/slatescores.e2e.ts. Not covered: the hover windows (streak, season series) and footykit's place and stake tags can still tell a result). GT-24 is Blocked on question 6 only ("⋯": `gameMenu && !copy` in calendarkit's SlateCard). GT-24 step 3 DONE 2026-12-08 (notes on a Combined Slate's NBA cards: shape `sport-slate` has `hideNotes`, true on new and migrated ones; SportSlateWidget.tsx `NbaNoteCard` = calendarkit's `SlateCopy` of that one game with `editNotes`, its header and margin taken off in sport.css; cells take the widest NBA card + 52, rows are auto; the bar's notes switch via DateBar `sport.notes`; SlateWidget.tsx now exports copyCardWidth, useNightOdds, useNoteWheel; e2e/sportslatenotes.e2e.ts. Known: one game's SlateCopy works out the Cup column from that game alone, so on a Cup night a non-Cup game's card is narrower than on the NBA Slate). GT-24 is Blocked on questions 5 ("Hide scores": in neither kit) and 6 ("⋯": SlateCopy never draws it). GT-28 DONE 2026-12-08 (the Bets widget stays live: betsData.ts refreshDay, every ask goes through it, at most one per day every 30 s, a too-early one waits its turn (`waiting`), none while the tab is hidden, no timer; triggers: widget drawn, tab back, the ⟳ mark, "Try again"; betKit.ts checkBetKit at most every 5 min, on tab back or ⟳; e2e/betslive.e2e.ts on the test's own clock). GT-27 DONE 2026-12-08 (Bets widget, src/bets/: shape `bets-day` {date,w,h,scale}; betKit.ts loads bettracker's betkit from /bets/betkit/manifest.json, no pinned copy: the manifest used last is kept in localStorage `gauntlet:betkit` and the kit's 2 files in Cache Storage `gauntlet-betkit`, so cards draw at once and with bettracker down; betsData.ts one entry per day, last answer kept in localStorage `gauntlet:bets-day:<date>`, 60 days; 401 → "Log in to bettracker"; toolbar button "bets", key G; a new tool lands after its default neighbour in stored layouts (toolbarLayout.ts normalizeLayout); board files keep the day's cards (`bets` in the file, frozen kind "bets", same IndexedDB store as Slate bundles); e2e/betswidget.e2e.ts with a stand-in bettracker (e2e/betsStandIn.ts, e2e/fixtures/betkit/), its last test uses the real local one; perf.e2e.ts and export.e2e.ts have Bets tests). `--project=e2e --no-deps` skips the perf teardown. GT-26 DONE 2026-12-08: /bets is bettracker (vercel.json rewrites to bettracker-mocha.vercel.app/bets, no trailing slash: a Next app with basePath /bets; cookie `bt_session`, path /bets). Local: dev-proxy.mjs target localhost:4200 (BETTRACKER_DEV); local-e2e.mjs starts bettracker's build there on an empty database (its scripts/e2e-server.mjs) and passes BETS_PASSWORD; e2e/bets.e2e.ts (its login step is skipped on the live site: no password there). GT-27's `Blocked:` items have now all shipped: it unblocks itself on the next "build the backlog". GT-24 step 2 DONE 2026-12-08 (owner answered question 2: football cards hover and click on both sport Slates. sport.css gives `.fk-card` the pointer; src/slate/sport/footyHover.ts: `useFootyPress` opens a card's links and buttons on the pointer's release (the whiteboard keeps the press), keeps presses in footykit's windows off the whiteboard and stops the browser's own link drag; `useFootyPopups` puts the season-series window, which footykit draws inside the card with position fixed, back in window pixels at reading size (a transform worked out from the widget's box) and closes the windows on a camera move or a press elsewhere by sending the hovered element a `mouseout`; `teamLink` is passed to `SlateMatchCard`; `NbaHover` now ignores football cells and `.fk-pop` (both kits use `data-streak`). e2e/footyhover.e2e.ts. Left for footykit if wanted: a host layer for its windows and a close call, as calendarkit's kit has). GT-24 still Blocked on questions 1, 3, 4. GT-24 step 1 DONE 2026-12-07: a Combined Slate's NBA cards use the NBA Slate's hover and links (src/slate/sport/SportSlateWidget.tsx `NbaHover` wraps the grid with ../hover.tsx `useSlateHover`; e2e/sportslatehover.e2e.ts). GT-24 is Blocked on 4 questions (notes, football hover, frozen sport Slates, "Hide scores"). Fact found: the Football Slate's cards have pointer-events none (no hover, click or notes on the whiteboard). `npm run e2e -- <files> --project=e2e` still runs the perf project after (its teardown).

Read PROJECT.md first (the plan + DECISIONS), then this file. Update this
file after every step. Hard limit: 100 lines (PROJECT.md section 7).
Finished work goes to docs/HISTORY.md.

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
- SPEED SESSION (owner, 2026-11-12/13; docs/SPEED-SESSION.md, Parts 0-11,
  one at a time, stop and report after each): PARTS 0-4 DONE
  (1: split save, src/backup/; 2: pictures, src/images/; 3: arrivals,
  src/pages/arrive.ts; 4: Slate step 3, src/slate/hover.tsx). Owner's
  order change 2026-11-14: Part 9 first, then 5, 6, 7, 8, 10, 11. PART 9
  DONE (export styles, src/whiteboard/exportStyles.tsx, e2e/export.e2e.ts).
  PART 5 DONE (hover; what's left, with sizes, in DECISIONS 2026-11-14).
  PART 6 DONE (copies independent, src/widgets/copies.ts). STOPPED for
  the owner's report. Parts 7, 10, 11 = GT-1..3 (backlog).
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

## Next step

- The plan is FEATURE_BACKLOG.md on origin/main: Batch B (GT-29, 33, 30, 31), then Batch C (GT-32).
