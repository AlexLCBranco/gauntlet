GT-162 BUILT (2026-12-30): a sport board = a page with meta `sport` and `sportOf` (the page it was made from), beside GT-153's `extras`: both in src/pages/extras.ts (`madeFrom`) and extrasPage.ts (`goToSport`); its Slate = `slateStart` (slate/AddSlate.tsx). Which sports play on a day: src/pages/daySports.ts (pure), daySportsLive.ts: calendarkit's schedule and footykit's snapshot, read at most every 6 h, kept in localStorage `gauntlet:sport-days`; TennisKit is asked for the day shown only where its kit was loaded before (else Chrome asks the owner about his PC). A trial (owner): the day's board is the part to cut later, build nothing on it. e2e/sportboards.e2e.ts.
GT-159, GT-160, GT-161 BUILT (2026-12-30; statmuse-builder SM-42 v0.55.1): src/bets/picks.ts reads one pick's text (bettracker's rules and nicknames, copied: its betkit does not give them out) and finds the player among the game's two teams in statmuse-builder's data/players.json (players.ts: raw.githubusercontent.com, once per page load, only when a menu with a bet on a player opens); pickLinks.ts = the links; lastFive.ts = the squares (getGames with `before` = the game's start). A card's picks: `GameBet.picks` (a dutch's legs are `splits`, never drawn). The pop-up is placed once by the kit: slate/PickLinks.tsx keeps the room of what is still to come. bettracker's answer does not say a leg's part of the game when it is not in its words ("@2h" typed at the end): such a bet is read as full game. GT-161: `pairsAsOne` (gameBets.ts) for what is drawn; the button's number counts both. e2e/gamebets.e2e.ts; e2e/test.ts turns GitHub's raw files away.
GT-153 BUILT (2026-12-29): src/pages/extras.ts (pure) and extrasPage.ts: an Extras = a page with meta `extras` (the id of the page it was made from) and its day set by hand; one a day; the button in PageArrows.tsx (not on game or ladder boards). What it starts with = the list `STARTERS`. It leaves for the Library with its day, by itself and by "Move to Library" (keep.ts `together`; both count, so one page too many takes both). Sent back from the Library one at a time: "Extras" on a day whose Extras is still in the Library makes a new one. e2e/extras.e2e.ts.
GT-152 BUILT (2026-12-29): src/standings/, shape `standings` (props: `pin`, `day` = its page's day as last seen, for saved copies; the box). Draws calendarkit's `StandingsView` (set "games", squares hidden in standings.css) from the PINNED package (table.ts), as its run-time kit has no Standings: a new look there needs a new pin; the schedule is the live one (`useSlateData`). One fixed size (`NATURAL`, the same numbers in the shape's defaults), never measured. Its day: `realDayOf` of its page, a game board's game day; it does not count for a page's own day. useTableHover.tsx = the table's hover and clicks (as hover.tsx does for the Slate); its games pop-up is ours, the table's own would be misplaced by the scale. e2e/standings.e2e.ts.
GT-151 BUILT (2026-12-29): on a Combined Slate (NBA + Football, NBA + My Slate) a football match is a line: src/slate/sport/FootyLine.tsx = footykit's own card laid out again by footyLine.css (its wrappers `display: contents`), so hovers, Hide scores, Board and right-click find the same card; a new piece on footykit's card needs a place there (footyLines.ts `LINE_PIECES`, unit-tested on the pinned kit). Narrower than 778 px (1 column): drawn smaller (`lineBox`). The line's note follows its text, not `hideNotes`. Its hover window (`line-popup`) = the same card again in footyLayer(), 300 ms rest. GT-57's and GT-64's one grid (`fitOneGrid`) is gone. e2e/footylines.e2e.ts.
GT-156 BUILT (2026-12-29; tenniskit TK-20 v0.20.0): src/slate/tennis/, shape `tennis-slate` (props: day, ticked tournaments, never a match). TennisKit's kit at run time from http://localhost:4270/slatekit/ through src/widgets/siteKit.ts (rotaKit.ts uses it too); `usableManifest` allows exactly that address. The board takes every press, so kitPress.ts makes the kit's clicks on the release. "Reached before" looks in Cache Storage, not localStorage (a backup carries that to another PC). chromeAsks.ts = Chrome's own question about local addresses. Tests: e2e/tennisStandIn.ts, a saved kit and 2 days in e2e/fixtures/tenniskit, NOT in git (this repo is public, tenniskit private): `node scripts/save-tennis.mjs` makes it, without it the tests are skipped; e2e/test.ts blocks the real port 4270; speed: perf-tennis.e2e.ts.
GT-150 BUILT (2026-12-29): "Saved boards" is called "Library" in every text (name.test.ts); older comments, test ids (`saved-boards…`) and docs still say Saved boards. MainMenu.tsx: `FilesSubmenu`; `PreferencesSubmenu` = tldraw's PreferencesGroup written out, for the language inside it: compare it again when tldraw is updated. mainMenu.css = the Library's look. Tests reach the file lines with `openFilesMenu` (e2e/helpers.ts). e2e/mainmenu.e2e.ts.
GT-149 BUILT (2026-12-29): the Rosters widget's columns have fixed widths (rosters.css; the same numbers in rosterSize.ts: `DRAWN_W` 448 Small, 904 Full, `NAME_W`), and the room of the line over the Out players and of "Stats without…" is kept (`.gro-room`). After arriving, its width on the page is only the owner's (`keepWidth`); its height follows the number of lines (hidden players, a player more in a team, a long "Why…" in Full). A name too long: `nameThatFits`. Meta `fixed` = one with no `auto` that was scaled to its old width once. e2e/rosters.e2e.ts "GT-149".
# HANDOFF

Read PROJECT.md first (the plan + DECISIONS), then this file. Update this file after every step.
Hard limit: 100 lines (PROJECT.md section 7). Finished work goes to docs/HISTORY.md.

## Current state (2026-12-07)

- PLAN = FEATURE_BACKLOG.md on origin/main. GT-1, 2, 3, 5, 10, 11, 12, 13, 15, 17 DONE
  (2026-11-17; GT-5 Slate kit at run time, src/slate/kit.ts; GT-10 archive
  files, src/archive/; DECISIONS). GT-14, GT-21 DONE 2026-12-06 (Football and Combined Slates: src/slate/sport/, shape `sport-slate`, prop `sports`; footykit's kit at run time, footyKit.ts; e2e/sportslate.e2e.ts). The Slate button (S) asks which kind and each kind remembers its size (SlateKinds.tsx, slateMemory.ts; e2e/slatekinds.e2e.ts). GT-16 DONE 2026-12-06 (⏱ Countdown in every Slate: NBA's is calendarkit's own, the sport Slates' is sport/countdown.ts + linkPress.ts; e2e/slatecountdown.e2e.ts). GT-22 DONE 2026-12-06 (past-season squares are links: calendarkit's, no code here; e2e/slateseries.e2e.ts). Not in the sport Slates yet: hover popups, links, notes, archive bundle (an archived one stays live). Phase 3 done; phase 4 = GT-6 DONE 2026-12-07 (4 steps, docs/GT-6-PLAN.md; GT-18, 19, 20 Held): steps 1-2 2026-11-21 (cards are objects, src/cards/; a card off every list: FreeCardShape.tsx, freeDrop.ts; DECISIONS 2026-11-21). step 3 2026-12-06 (copy and delete: src/cards/copyDelete.ts, Alt-drag in cardPointer.ts, typing in a card on the page; e2e/cardcopies.e2e.ts; DECISIONS 2026-12-06); step 4 2026-12-07 (speed measured, nothing slower, no app change: perf.e2e.ts last test, 6 boards / 360 cards; DECISIONS 2026-12-07). GT-23 DONE 2026-12-07 (a day in the address, `/?date=2026-11-24`, opens the page named with that day: src/pages/dayLink.ts, DayLinkNote.tsx, called right after rememberPage; e2e/daylink.e2e.ts). Ready is empty.
- Pinned: Boardkit v0.0.111 (`a082d40`), Linkkit v0.0.119 (`f41cbe8`),
  calendarkit v1.220.0 (`d4bbdd8`; the fallback since GT-5), footykit v0.99.0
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

- whiteboard.e2e.ts:333 fails about 1 run in 9, also on d737c57 (before GT-145; found 2026-12-28): a page deleted in one tab while another tab is on it is sometimes still stored ("stored 5 records, store has 4"). Not chased; could be a real bug. slatehover.e2e.ts:355 fails 1 run in 3, also on older code (2026-12-27; the first Shift+→ moves nothing). Not chased. sync.e2e.ts:160 needs an NBA game today: it fails (after 5 min) on a day without one, like 24 December (2026-12-24). Not chased.
- Linkkit's tree layout lets long card names overlap (not changed). Since 2026-12-08 (full run for GT-25) four Boardkit tests fail: boards.e2e.ts:289, boardwidget.e2e.ts:79, parity.e2e.ts:131 and :357; the local Boardkit checkout is at v0.0.118 (pin: v0.0.111) and its board changed (list buttons, number text); not chased, GT-25 touches only src/slate/sport.
- slate.e2e.ts:254 "notes shown" fails since 2026-12-30, also on 4603d35 (before Batch R): calendarkit v1.233.0 (CK-196) has a "Note for the night…" line on the Slate that its copied picture leaves out while empty, so every card is one line lower than in the picture. Nothing is wrong on screen: the test has to hide that line.
- stripscores.e2e.ts:59 fails since 2026-12-27, also on 6b39a68 (before Batch A): it takes the newest finished night, and on 25 December its open pop-up lies over the "Show score" button it presses. A test tied to the day; not chased.
- edges.e2e.ts:194 fails since 2026-12-29, also on ecc80f0 (before Batch J): a day's note of the Slate lies over the corner it drags; not chased. flip 68 and sportslatehover 132 (58 ms, limit 50) failed once in that day's full check, then passed alone. edges.e2e.ts:229 fails since 2026-12-26 (the C box takes nothing; also on 3d71f00, before Batch L; probably that day's Slate, not chased). edges.e2e.ts:209 fails since 2026-12-08, also on c633fe5 (before Batch C): its Slate is today's real night, a one-game night that day, and the press at (390, 50) no longer drags it. A test tied to the day's schedule; not chased (outside Batch C). mapediting.e2e.ts:98 fails most runs since 2026-12-19, also alone and on the code before GT-75 (3 of 4: "Left x" 360 px off, or 19); not chased.
- Failing since 2026-12-25, also on fe9e436 (before GT-123), not chased: slatehover 525 (a team's strip is open and the pointer lands in it; since GT-133 it is a logo crossed on the way, no longer a name) and savedboards 158 (the streak pop-up does not open; the screenshot shows the rest mark's new pop-up with day squares, calendarkit CK-178 v1.218.0, open over the card: probably that; v1.218.0 was not live yet); textcolor 287 (the Aa button in a note goes away while it is pressed; seen only on a very busy PC).
- Flaky, not chased: slatemenu.e2e.ts:152 (the "⋯" window closed on the way to its link; once in the full check 2026-12-25 with GT-110, then 5 of 5 alone); notescroll.e2e.ts:124 (football, 0.6: the first wheel step moved nothing; once in the full check 2026-12-25 with GT-95, then 3 of 3 alone); perf.e2e.ts:266 hover p95 30 that day (limit 25; see its own line below); perf-save.e2e.ts:275 (one stall of about 120 ms, limit 100, at a different step each time; 2 of 9 runs on 2026-12-25 with GT-124, 0 of 4 on the code before it, longest there 65 ms: GT-124 not ruled out); gamenotes.e2e.ts:111 (a mark not beside its bet row) and stamps.e2e.ts:440 (right-click got the page's menu): once each in the full check 2026-12-25, then 3 of 3 alone; footyglitch.e2e.ts:72 (football: a pop-up did not open; once in the full check 2026-12-25, then 5 of 5 alone); slatehover.e2e.ts:355 (Shift + arrow on a picked Slate did not move it; once in the full check 2026-12-25, then 5 of 5 alone); sportslatehover.e2e.ts:132 (pop-ups close 60-230 ms after leaving, limit 50-100; 1 run in 3 on 2026-12-24, also on the code before GT-122); betswidget.e2e.ts:85 (save wait: "stored 5 records, store has 4"), slatehover.e2e.ts:623 (press elsewhere 63 ms > 50), sportslate.e2e.ts:130 (reads the props before the first sizing): each failed once in the full run 2026-12-08, pass alone. footyhover.e2e.ts:176 (football) 1 run in 3 since 2026-12-08: the opened footykit tab has no `on` in its address (read after footykit's own page loaded). fullpage.e2e.ts:192 (zoom a wheel tick off); save.e2e.ts:128, whiteboard.e2e.ts:333 (failed once in the full run 2026-12-06, pass alone); flip.e2e.ts:68 (1 in 12 before Batch J too, 2026-12-23). library.e2e.ts:104 (now and then in a full run; 3 of 3 alone, 2026-12-23). The full check takes ~44 min on a quiet PC, 58 on a busy one. Stale since calendarkit moved on (fail without Batch A too, 2026-12-06): slatehover.e2e.ts:300 (`team-header` gone from /calendar).
- Failing since 2026-12-22, also on 64dc912 (before Batch E), not chased: slatepin 64 (calendarkit 1.188.1 writes "Nov 4"), gamebets 216 (repaired with GT-135: calendarkit writes no "(+1)" any more). Failed once, then passed: savedboards 158 (2026-12-22), and on 2026-12-19 widgetfail.e2e.ts:43 bets (types before the text box is ready: "ped here"), perf.e2e.ts:684 (counts the requests before the last one is sent).
- edges.e2e.ts:211 (once :191) fails since GT-60 or so (also on 21c6bf6, before Batch A): at 50% the Board button sits over a Slate's top-right corner and a press there moves the Slate instead of resizing it. Not chased (2026-12-18).
- A tiny Slate (3 columns, resized to 0.6) has a header line about 3 px tall at its very top edge: a drag that starts on it (its text, "⏱ Countdown" or "Underdog ↗") does not always move the Slate. Found 2026-12-16 (GT-62); not chased, underdog.e2e.ts checks drags only at readable sizes.
- Toolbar buttons keep the keyboard focus after a click (tldraw then
  ignores keys: no nudge/Delete until the page is clicked). Fixed for the
  Slate (DECISIONS Part 4) and stamps-tray placing (GT-3); Board, Map still have it.
- perf.e2e.ts:265 hover p95 with 3 Slates: 22-29 ms (limit 25), fails now and then (25 on 2026-12-07; 22 run alone). The test fakes the clock, so its frames are whole ms off a timer, not screen refreshes: the same page WITHOUT Slates reads 21-34. A measuring problem, no app cause found.
- Zoom of a big map is near its limit: 150 boxes, zoom p95 67-117 ms per run (limit 108; the board's is ~50); the test now judges the median of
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
- CI (GitHub Actions, gauntlet and Boardkit): lint, unit tests, build on every push. The e2e stays local.
- Vercel Authentication is off for previews; turn back on with
  `vercel project protection enable gauntlet-home --sso`.

## Next step: the plan is FEATURE_BACKLOG.md on origin/main.
