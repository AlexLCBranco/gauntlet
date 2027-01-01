# HISTORY

Finished work, moved out of HANDOFF.md word for word (newest first).
HANDOFF.md keeps only what is still open.
GT-159, GT-160, GT-161 BUILT (2026-12-30; statmuse-builder SM-42 v0.55.1): src/bets/picks.ts reads one pick's text (bettracker's rules and nicknames, copied: its betkit does not give them out) and finds the player among the game's two teams in statmuse-builder's data/players.json (players.ts: raw.githubusercontent.com, once per page load, only when a menu with a bet on a player opens); pickLinks.ts = the links; lastFive.ts = the squares (getGames with `before` = the game's start). A card's picks: `GameBet.picks` (a dutch's legs are `splits`, never drawn). The pop-up is placed once by the kit: slate/PickLinks.tsx keeps the room of what is still to come. bettracker's answer does not say a leg's part of the game when it is not in its words ("@2h" typed at the end): such a bet is read as full game. GT-161: `pairsAsOne` (gameBets.ts) for what is drawn; the button's number counts both. e2e/gamebets.e2e.ts; e2e/test.ts turns GitHub's raw files away.


## From HANDOFF (2026-12-29)

- GT-133 BUILT (2026-12-28): only a team's logo opens its seven games; its name does not (the owner turned GT-110's rule round). calendarkit marks both with `data-team-around`, so hover.tsx (`onTeamName`) tells the hook the pointer has left when it is on `.ck-slate-name`. Names stay in popupAim's chips on purpose: crossed on the way into a strip they must not close it. calendarkit's own Slate page still opens it from the name. e2e/teamweek.e2e.ts.
- GT-142 BUILT (2026-12-28; bettracker BT-263 v0.314.0, selfchat SC-60 v3.32.0): `ladderChat` (src/bets/ladder.ts) = the `chat` of bettracker's answer, never made here; none = no link. The Ladder widget has it beside "Board" (bets.css `.gb-ladder-links`, the card's header keeps its room), so not on the ladder's own board: the bar has it there (LadderBarInfo.tsx). e2e/ladderboard.e2e.ts.
- GT-145 BUILT (2026-12-28): a football match's board = a game board whose id is `m-<footykit's match id>` (gameBoards.ts `matchKey`, `matchIdOf`, `CURRENT_MATCH`); address `/?match=<id>`, document `gauntlet-match-<id>`; its line in the list has `football` and `names` (every way its teams are written: bets are matched by them, one team is enough, bettracker's rule). matchBoards.ts (pure): name, day, links, score from footykit's snapshot. MatchBarCard.tsx = footykit's own card in the bar; the live score, "over" and odds for `barGame` are read off that card (no request of our own). NightMatches.tsx = the matches in the "Slate" list. src/slate/sport/footyData.ts = footykit's data, moved out of SportSlateWidget. toolbarLayout.ts `NBA_ONLY` = what a match's board does not have. e2e/matchboards.e2e.ts.
- GT-144 BUILT (2026-12-28; bettracker BT-278 v0.328.0): the day's answer has a card for each of the two, with `twice`; gameBets.ts passes it on as `twice` (the "×2" in CardBets.tsx and GameRightClick.tsx; the Bets widget's own is the kit's). Nothing here ever dropped one: bettracker had merged them.
- GT-143 BUILT (2026-12-28): src/rosters/arrive.ts (place and size), rosterSize.ts (pure). Shape meta `auto`: the most it may measure ({ w, h }) = as tall as its lines; `false` = sized by hand (the box stays, the content is scaled into it: min sizes in RostersWidget.tsx); none = from before (fitWidget as ever). Meta `arriving` until its first lines are drawn: then it looks for a free place with its real height. A new one is not selected: the style panel would cover it. Full keeps the width, so its text is small (as the spec says).

## From HANDOFF (2026-12-28)

- GT-139, GT-140 BUILT (2026-12-27): src/pages/dayOrder.ts (pure) and movePages.ts `keepPagesByDay`: after a change made here to a page or to something with a day, the pages are put in order by day (as few as possible move, in the same undo step). "Page 2" in the list is worked out, never kept: page.name in the data stays "Page 12" (so copies in Saved boards are not saved again), and PageArrows.tsx `listCss` writes the list's names over tldraw's own, also in "Move to page"; `useListNameInBox` for the rename box. The tab title and the "moved to Saved boards" note still say page.name. Every page has meta `came` from the first opening on. GT-107's renaming is left only on game and ladder boards (`keepPageNames`). e2e/pagelist.e2e.ts.
- GT-138 BUILT (2026-12-27; bettracker BT-245 v0.298.0): src/games/rungPages.ts puts page 1 (once: document meta `ladderPage`) and a page per rung (meta `rungBets` on the page and, for all ever made, on the document: a deleted page is not made again); a rung is known by its bets' ids, the plan is pure (bets/ladderRungs.ts `planPages`). Called from LadderBarInfo on each fresh answer. Shape `ladder-part` (LadderPartShape/Widget.tsx): a rung, or with no bets "what comes next". `evenLooking` (ownBoard.ts) lets the app itself write on a board that is only looked at. column.ts `followBeside`: meta `beside`. noteSave.ts `onNoteSaved`. e2e/ladderpages.e2e.ts.
- GT-137 BUILT (2026-12-27; bettracker BT-245 v0.298.0): a ladder's board = a game board's machinery with its own key: src/games/ladderBoards.ts (list in `gauntlet:ladder-boards`, document `gauntlet-ladder-<id>`), ownBoard.ts (`OWN_BOARD`: this tab is a game's or a ladder's board; use it, not CURRENT_GAME, for "not the whiteboard"), LadderBar.tsx + LadderBarInfo.tsx. Every ladder answer and list read anywhere tells the list whether the ladder is over (`noteLadder`, ladderData.ts). Over: `isReadonly` at opening until "Write on it". e2e/ladderboard.e2e.ts (`boardLadder` in betsStandIn.ts).
- GT-136 BUILT (2026-12-27; bettracker BT-239 v0.292.0): LadderWidget.tsx has no head; the ⟳ lies in the header of the kit card (bets.css keeps its room, also in a picture). gameBets.ts `ladderSays`: `ladder.games` of the day answer gives the word per game; GameBet has `open` now (Lives is tone win, its other legs still wait).
- GT-134, GT-135 BUILT (2026-12-27; bettracker BT-244 v0.297.0): the day's answer has `legs` on each card and `planned`. gameBets.ts: `withLegs` (this game's legs first, by the NBA's id, else by the teams; a ladder: only the legs of that day), `wordsOf` (bright / dim pieces, for the pop-up and the right-click menu: `words` of a MenuItem), `plannedOn`. useGameBets now gives `{ bets, planned }`. The button's "+1" is `data-gs-planned` (gameBets.css; games.css makes room in the bar). A dutch keeps its line of GT-78. GT-133 (names on a Slate open no pop-up) could not be made to happen anywhere, also not live: Blocked with a question.
- GT-132 BUILT (2026-12-27): src/games/firstRosters.ts, called at every open (a new board: `rosters: "new"` in its line of `gauntlet:game-boards`) and from GameBarCard.tsx once the schedule says the game is still to come (a board from before: no `rosters` there). `"put"` = done, never again; the tests' openGameBoard writes it, so their boards start empty. Shape meta `corner`: fitWidget keeps its top left corner at the first sizing. Not an undo step. e2e/firstrosters.e2e.ts (use setSystemTime there: with setFixedTime tldraw never saves the session).
- GT-131 BUILT (2026-12-27): GameSeries.tsx draws calendarkit's own series pop-up inside the bar (useSeriesContent now takes where the squares lead) and games.css hides all of it but the squares; no hover there any more. A square with `/?game=` as its link is a game with a board (the mark is CSS). The pinned box of GT-95 opens from the words ("NYK leads 2–1"). series.ts: `status` replaces words and squares. Squares are 104 px wide, 78 under a 1800 px window; the note takes what is left. e2e/gameseries.e2e.ts.

## From HANDOFF (2026-12-27)

- GT-130 BUILT (2026-12-27): src/games/AddPageList.tsx (the list; "Rename to…" put into tldraw's own page menu as plain DOM, since a React portal there counts as a press outside and closes it), pageNames.ts pure (a name counts as used whatever its letters), halftime.ts (GT-91's widgets, now also on a page that only has the name: "Add the halftime widgets" shows while nothing on the page has meta `column`). src/pages/freeSpot.ts: a free place on a page. e2e/pagenames.e2e.ts.
- GT-129 BUILT (2026-12-27): GT-40's bar already coloured picked lines; it was the style panel that changed the whole box. src/text/pickedPart.ts `usePickedPart` (some words picked, not none and not all) takes over the panel's row that colours the text ("Stroke" for a text box, "Text colour" for labels and notes) and the font size. New mark `textSize` (src/text/textSize.ts): a ratio of the box's own size, so a corner drag scales both. Case, font and alignment are still the whole box's. e2e/textpart.e2e.ts.
- GT-128 BUILT (2026-12-27): src/style/shapeUtils.ts TextUtil: tldraw's onBeforeUpdate re-centres a text whose font changed, on top of the place the resize gave it; at the page's wall (edgeWall.ts tries many sizes per move) that added up. onResize now measures the text itself (`measured`) and places it from the corner across; `resizedTo` tells onBeforeUpdate to leave it there. At the page's bottom a box cannot be made narrower when that would make it taller. e2e/textresize.e2e.ts.
- GT-123 BUILT (2026-12-25; bettracker BT-202 v0.262.0): the list's answer now has `finished` (newest 50, with `pill` and `day`) and `finishedMore`; `?q=` searches in bettracker, asked 300 ms after the last letter (ladder.ts `ladderList`, `laddersUrl`; ladderData.ts `listLadders(words)`). AddLadder.tsx: ↑ ↓ go through `rows` (open ladders, the "Finished" line, finished ones). The search never filters the open ones. Stand-in: `finishedLadder`, `finishedListed`, `searches`. e2e/ladder.e2e.ts.
- GT-103 BUILT (2026-12-25; calendarkit CK-165 v1.210.0): the kit's `gameLinks` changed its arguments without a new SLATEKIT_API number: now (game, now), was (away id, home id), so from v1.210.0 on the live right-click on a Slate game threw and opened nothing (GameRightClick.tsx). calendarkit pin f305a0f (v1.210.0). e2e/slatemenu.e2e.ts checks the live kit and the pinned one.

## From HANDOFF (2026-12-25)

- GT-113 BUILT (2026-12-25; bettracker BT-184 v0.248.0): the Angle card's props `final` (the bar's score once over: barGame `score`) and `held` ({ is, told }; both optional). angle.ts: `wonOf`, `cameOf` (the lit cell), `untold` = placed bets not in `told`: one effect in AngleWidget.tsx sends them (PUT /bets/api/planned, one at a time), so a failed send, a changed answer and a bet placed later are the same case; tried again on tab back and ⟳ (betsData.ts `askedAgain`). An answer changed in bettracker does not come back to the card. An undo touches neither (keepBets.ts). A hidden score (game bar) shows no column and no lit cell. The question needs a team and a reason. e2e/angle.e2e.ts.
- GT-112 BUILT (2026-12-25): the card's prop `when` (optional: missing = always counts; angle.ts `litOf`, only Out and Playing decide). src/angle/IfPlayer.tsx: WatchPlayer writes the status it sees (`statusOf`, rosters.ts: hand mark, else ESPN's) into `when.saw`, quietly; the card, its pictures and a saved board draw only that. From the game's start (`when.tip`, or a past day) it is not followed any more, as the Rosters. "If…" asks /api/roster only when it opens. For GT-113: a dimmed card is `data-lit="off"`. e2e/angle.e2e.ts.
- GT-118 BUILT (2026-12-23): `npm run e2e:all` = the full check (scripts/e2e-all.mjs; the parts, their limits and the runner: e2e-parts.mjs; the servers, shared with local-e2e.mjs: local-site.mjs). A new e2e file joins a part by its first letter. The times are in CLAUDE.md, "Test runs". The known old failures below make it end "NOT passed": compare its failed list with them. When calendarkit has unfinished edits, serve a copy of its built dist on 4180 first (a listening port is reused).

## From HANDOFF (2026-12-24)

- GT-121 BUILT (2026-12-24): StampsTray.tsx = the quick tray, in the pop layer (over the toolbar; no longer one of edges.ts CONTROLS). Its row is `quickRow` (shelf.ts), with the last uses as they were when it opened, so no tile moves under the mouse. By the button a click puts a stamp in the middle of the view (by Y: where the pointer was); each further Shift + click lands 24 px further. Delete, order, names: only in the library. e2e/stamps.e2e.ts.
- GT-120 BUILT (2026-12-24): names, categories, pins and last use = one small record `shelf` beside `stamps` in the `gauntlet-stamps` database (src/stamps/shelf.ts pure; store.ts `changeShelf`), so no picture is written again; the backup copies whole databases, so it was and is carried. store.ts changes what is stored at that moment and tells other tabs (BroadcastChannel): two tabs lost each other's stamps before. A new stamp is kept first (Unsorted), then AskCategory.tsx asks. StampLibrary.tsx is in the pop layer (over the toolbar); put.ts = placing, dragging, pasted pictures, for tray and library. Small pictures are 256 px at most (older big ones made small once). e2e/stamplibrary.e2e.ts; after an add in a test: `noCategory` (helpers.ts).
- GT-119 BUILT (2026-12-24): a hand mark could hold no text (only status, name, team); now `note` in `gauntlet:player-marks` (in the folder backup already, like every gauntlet: key), pure in rosters.ts (withMark, withNote), copied into the lines both widgets keep (`note`, optional). Another status keeps the reason; only taking the mark off (the dot, "Back to the list's") removes it. src/rosters/WhyPop.tsx is the pop-up of both widgets; "Why…" comes from markItems.ts (right-click) and PlayerMenu (a click on the name, Rosters only). A past game's fact sheet (factSheet.ts) does not have the reason. e2e/rosters.e2e.ts.
- GT-111 BUILT (2026-12-24; bettracker BT-183 v0.229.0): shape `angle` (src/angle/; angle.ts pure). Its picks go on bettracker's plan with PUT /bets/api/planned-bets, ids made here (not POST /api/planned): so "Both" is all or none, and one whose answer got lost can be taken off (angleData.ts, localStorage `gauntlet:angle:take-back`). Their state: GET /bets/api/planned?pick=, not asked for once over (⟳ does). An undo never changes the card's bets, a copy starts with none (keepBets.ts). The bar's odds, start time and note: src/games/barGame.ts. The toolbar's GAME_ONLY tools have a button on game boards only, and no key. bettracker has no address that opens an EMPTY plan line filled in: "Edge" puts the reason on the plan and opens the Planned tab. For GT-113: a pick's `bets` have the bets' ids. e2e/angle.e2e.ts.
- GT-117 BUILT (2026-12-24): every page's day = daysOfPages (src/pages/pageDayLive.ts: one computed, only the widgets that can have a day); "+ Page for …" = addPageForDay (PageArrows.tsx: page meta `day`, made last, then moved after the day's last page, so GT-107's names and `came` follow); shown only when the page has a real day (realDayOf); the days in tldraw's page list are CSS (headsCss); "+ Empty page" is tldraw's own button, its page gets made = today (onUiEvent). A day link opens the first page of the day (before: a name with the day, else the last). "›" on the last page is unchanged: that page starts on the day but its widgets can move it. e2e/pageday.e2e.ts.
- GT-105 BUILT (2026-12-24; bettracker BT-171 v0.227.0): shape `bets-planned` (src/bets/PlannedShape.tsx, PlannedWidget.tsx, AddPlanned.tsx; planned.ts pure, plannedData.ts = one askStore entry per day). `kept` holds bettracker's whole answer per day (7 days): a day that is over, or a read-only board, draws it and asks nothing, so archive / library need no code; a past day the widget never had is asked for once. useKitThat.ts = the kit when it can draw a thing (Ladder uses it too). The bar needs an 860 px window now. e2e/planned.e2e.ts; the stand-in's `planned` and `askedPlanned`.
- GT-92 BUILT (2026-12-23): src/plays/ (shape `play-check`): plays.ts pure (mergeLines: same words, else same id = same play; the rest "Taken away"), playsData.ts (askStore + one timer per game: every 60 s while live, needed and in view), api/_lib/plays.js = /api/plays (scoreboard for ESPN's id, then summary; edge keeps a live answer 20 s). Lines and marks live in the shape (`lists`, per player and stat; `final` = never read again; an answer older than `read` changes nothing). The "which game?" list is shared with Rosters: src/widgets/GamePicker.tsx. The bar needs an 820 px window now. STILL TO MEASURE: how late ESPN is in a live game: `node scripts/plays-delay.mjs` while one is on (3 min, asks ESPN only), then set EVERY_MS (playsData.ts), KEEP.live (api/_lib/plays.js) and a "may lag" note from it. e2e/playcheck.e2e.ts.
- GT-115 BUILT (2026-12-24): a new Bets widget is drawn at 85% (NEW_BETS, src/bets/fitWidget.ts) and marked meta `small`: narrow columns (subgrid) and 188 px cards, by CSS over bettracker's kit, which names its parts data-testid / data-col (src/bets/bets.css, "GT-115"): a kit row with a 7th column needs that CSS changed. One from before (no mark) keeps its width, with the low lines. e2e/betslayout.e2e.ts.
- GT-116 BUILT (2026-12-24): "Aa" in the text bar = src/text/switchCase.ts (changes the letters; the style panel's Aa / AA / aa only shows them so). e2e/textcolor.e2e.ts.
- GT-114 BUILT (2026-12-24): "Add to stamps" (src/whiteboard/ContextMenu.tsx), in the menu's first group when only pictures are picked. e2e/stamps.e2e.ts.
- GT-109 DONE 2026-12-24 (a new Slate: 3 columns, page wide, under the toolbar: src/slate/wide.ts, meta `wide` until its first cards are drawn; the size remembered per kind is gone; a day of 1-2 games keeps 3-column card size; e2e/slatekinds.e2e.ts)
- GT-108 BUILT (2026-12-24): src/games/NightButton.tsx (in GameBar.tsx; hover or click, a portal under the bar, 250 ms to cross from one to the other) and NightList.tsx (lazy: the kit's schedule and the bar's shared odds request; nightLine.ts pure). Scores are left out while this board hides its own, or for a game whose own board hides it. e2e/gameclean.e2e.ts.
- GT-107 BUILT (2026-12-24): tldraw's own page list already moved pages; new is src/pages/movePages.ts (an after-change handler, in the move's undo step): the names "Page n" stay in their places and the pages move under them (pageOrder.ts, pure), and on the main whiteboard every page gets meta `came` at the first move, so which pages leave for Saved boards still goes by the order they came in (library.ts byArrival; it never went by the page's day). e2e/gamebackup.e2e.ts, keeppages.e2e.ts.
- GT-106 BUILT (2026-12-23; needs bettracker v0.228.0): a day's answer has `movedOn` (ladders, rollovers, dutches with a bet that day that bettracker lists under a later day); only betsByGame (Slate) reads it, never the Bets widget; their links name no day (betUrl). Asked for with the day, no extra request. e2e/savedbets.e2e.ts.
- GT-102 BUILT (2026-12-24): the text bar is placed by src/text/barPlace.ts (pure: above the editing shape's box, below, beside, else the view's edge), no longer by tldraw's TldrawUiContextualToolbar; TextBar.tsx takes it out of the page while the mouse button is down on the canvas. e2e/textcolor.e2e.ts. One file's tests without the speed tests: `npm run e2e -- e2e/x.e2e.ts --project=e2e --no-deps`.

## Moved 2026-12-24 (Batch K)

GT-104 BUILT (2026-12-23; bettracker BT-170 v0.226.0 shipped): the links are the kit's (LadderCard); useLinkPress (slate/linkPress.ts) also stops the browser's own drag of an address (it made tldraw give up the move: the widget landed at 0,0). holdPick.ts now runs in Saved boards too (read-only included). e2e/ladderlinks.e2e.ts.
GT-93 BUILT (2026-12-22): gameLinks.ts selfChatUrl, in GameBarCard's links. The key is bettracker's (gameMatchKey of "Knicks @ Cavaliers"; the tests hold what its own builder gave); a day's bet that writes the game otherwise ("NYK @ Cavs") wins, since SelfChat then lists the game by those words. e2e/selfchatlink.e2e.ts.
GT-91 BUILT (2026-12-22; GT-88 shipped 2026-12-22): src/games/HalftimeButton.tsx (page meta.halftime; the button waits for the bar's teams, barGame.ts away/home). column.ts: the page's things carry meta.column (0 on top); fitWidget.ts moves what still stands right under a widget along with its bottom edge, and sizePage lets the page grow. The column starts at x 228: the style panel covers what is left of 212. The Lines shape has a `title` (migration Title; "" = "Lines"); typeFirstLine opens its first line once it is drawn. gameLinks.ts = the two addresses (rotationkit's and bettracker's rules). e2e/halftime.e2e.ts.

## Moved 2026-12-23 (Batch A, GT-118)

GT-88 BUILT (2026-12-22): src/lines/ (shape `lines`, all its words in the shape): lines.ts pure, LinesWidget.tsx, AddLines.tsx (key D; the bar needs a 780 px window now). src/widgets/TypeField.tsx = typing in a widget's own text in place (saves on every key, one undo step, ends on a press elsewhere; made for GT-90 too). There are 26 shape kinds now: TypeScript checks a union of at most 25 member by member, so updateShape with `type: shape.type` needs `as TLShapePartial`. words.ts reads the lines for the search in Saved boards. e2e/lines.e2e.ts.

## Moved 2026-12-23 (Batch H, GT-92)

GT-87 BUILT (2026-12-22): src/games/PastBoards.tsx (in GameBarCard's links; asks /api/roster only once opened) + pastGames.ts pure (the three groups). api/_lib/roster.js answers `games` too: [id, day, away, home], no preseason. A day with no board links to /?date=<day> when dayLeft(no pages, day) finds its copy in Saved boards. Fact sheet: factSheet.ts pure, factSheetLive.ts useFactSheet: the board's document record, meta.facts, written once when the game is final and the odds have answered (a Rosters widget without kept lines is waited for 30 s); rest marks are read from the card's chips (calendarkit's Fatigue.tsx markup). For I-15. e2e/pastboards.e2e.ts.

## Moved 2026-12-23 (Batch J)

GT-90 BUILT (2026-12-22; bettracker BT-159 v0.218.0 shipped): src/bets/noteSave.ts: PUT /bets/api/card-notes; what bettracker has not taken yet is in localStorage gauntlet:bet-note:<kind>:<id>:<slot> from the first key typed (states in Unsaved); sent when the typing ends, again when a board with notes opens, the tab comes back or on ⟳ (betsData.ts askedAgain), never on a timer. Saved: patchDay puts it in the day's answer (askStore.ts patch; an answer asked before that is not used). 409: bettracker's text shows, his own under it ("You wrote"). DrawBoundary's `version` replaces the stamp in its key: a new answer must not close a note being typed in. The Post note is offered once the day or the game is over (barGame). Fixed 2026-12-23 (gamenotes.e2e.ts, noteSave.test.ts, askStore.test.ts): `open` holds, per note being typed in, bettracker's note it is typed over, and a save that lands while the note is open moves it on (before: the new words went with the old stamp and were refused); askStore's `ask` reads what is on screen only after the answer is read to its end (before: a save landing meanwhile was overwritten by the old text for up to 30 s).
GT-89 BUILT (2026-12-22; gauntlet GT-77 and bettracker BT-158 v0.217.0 shipped): the Bets shape's prop `only` ("Knicks @ Cavaliers"; "" = the whole day; migration Only: the widgets from before keep the whole day). gameNotes.ts pure (cardsOnGame, gameKey, matched by gameBets.ts pairsOf), OneGameBets.tsx (the kit draws each card by itself, the notes under it, "3/5" placed by measuring the kit's rows). games/barGame.ts = this board's game for its widgets (day and over, from the bar). insertBets on a game board takes the game's day. DateBar's `step` is optional. e2e/gamenotes.e2e.ts.
GT-86 BUILT (2026-12-22; GT-80 and GT-81 shipped): the Injuries widget reads rosters/marks.ts for its day. injuries.ts withMarks() lays the marks over ESPN's lines (id "mark:<folded name>" for a player on no list; Line.mine), splitWatched and setWatched tell the same player by injuries/names.ts samePlayer (foldName moved there). A mark "playing" on a player ESPN does not list has no line, unless he is watched. rosters/markItems.ts = the status items of both right-click menus. A roster that has started keeps its lines; the day's Injuries can still be marked.
GT-85 BUILT (2026-12-22; GT-77 and GT-80 shipped): useRightClick in InjuriesWidget, StatsWidget (thing = the table), BetsWidget (widget items only: a bet row does nothing on a click) and src/slate/GameRightClick.tsx for both Slates (a component, so new bets redraw no card): "Both schedules", then the kit's own gameLinks() (so GT-103's new links come by themselves), Board (not when the game is CURRENT_GAME), the bets. A football card is no thing: the Slate's items. While a thing's menu is open rightClick.tsx stops `mouseover` outside it, so no chip opens a pop-up over it. A widget button that keeps its presses (`own`) must let button 2 through, or a right-click on it does nothing; the Ladder widget's still doesn't (not in GT-85).

## Moved 2026-12-22 (Batch H, GT-91 and GT-93)

GT-84 BUILT (2026-12-22): src/widgets/rightClick.tsx is the one right-click piece. A widget calls useRightClick(shape.id, !inExport, { thing(el), widget() }): plain items (label, href or run, on, tip, apart), asked only on a right-click. rightClicks (Whiteboard.tsx) notes the element on the press and lets tldraw have it (a right-drag still pans), then takes over tldraw's own untrusted `contextmenu` event of the release and drops the pick in the same event, so the style panel never draws; picked something else = it lies over the widget: tldraw's menu. ThingMenu draws the one open menu (an atom). The widget's items are WidgetMenuItems on top of ContextMenu.tsx (tldraw hides greyed-out items: leave them out). widgets/Pop.tsx + pop.css came out of RosterMenus. A line must take the pointer as a whole (.gro-row). e2e/rightClick.ts rules() = the list for every widget; rightclick.e2e.ts.
GT-83 BUILT (2026-12-22): src/rosters/hidden.ts (localStorage gauntlet:rosters:hidden = {team: [NBA player ids]}, for every board). The shape's `kept.hidden` is who was hidden when the roster stopped. WidgetMenu ("⋯") is where GT-84's right-click menu can take its items from. "Stats without…" and "X without Y" leave hidden players out.

## Moved 2026-12-22 (Batch E, GT-84 and GT-85)

GT-77 BUILT (2026-12-21; BT-144 shipped in bettracker v0.202.0): the kit's BetCards takes look "rows" | "cards"; the shape's `layout` prop is that value (migration Rows: every older widget becomes "rows"; GT-53's row / column is gone). DateBar's choice is `betsLayout` ("Show as: Rows · Cards"). e2e: cardsOf / BET (betsStandIn.ts) finds a bet in either look, not a piece's row.
GT-76 BUILT (2026-12-20; CK-119 shipped in calendarkit v1.170.0): gameBets.css draws the number as the kit button's ::before, box green; CardBets.tsx also sets data-gs-bets-wide (10+ bets). A game after midnight ("(+1)", .ck-dayoff) leaves only ~24 px: the box is tighter there, and with 10+ bets its "(+1)" is 9px. calendarkit pin 76ab5fb (v1.170.0): the fallback kit has the new button too. e2e/gamebets.e2e.ts checks 1, 2 and 28 bets on every card.

## Moved 2026-12-21 (Batch A, GT-77 and GT-78)

NEW TABS (2026-12-19, owner: "nothing here is clickable"): found in his own Chrome: every `window.open` is refused (null, also from a bare button with user activation; it was his AdBlock extension: paused on the site, the tabs open), a link's click is not. src/links/newTab.ts installNewTabs (main.tsx) makes window.open(url, "_blank", "noopener") click a link, so tldraw and the kits are covered too. e2e/newtab.e2e.ts refuses window.open as his Chrome does. GT-70 BUILT (2026-12-18): calendarkit pin 45b3c02 (v1.166.0; CK-114 took its Countdown out of the kit). Gone: sport/countdown.ts (+test), CountdownButton and starters in SportSlateWidget, .gs-sport-countdown (Underdog's pill is now .gs-sport-underdog), .ck-slate-countdown-link rule, calendarkit.ts countdownName, e2e/slatecountdown.e2e.ts. e2e/nocountdown.e2e.ts. GT-69 BUILT (2026-12-18) without CK-116: src/slate/matchupAt.ts finds the "@" (home row's .ck-slate-at) and writes the matchup address itself; hover.tsx opens it, holdPick holds the pick; e2e/matchupat.e2e.ts. CK-116 is no longer needed.
GT-68 FIX (2026-12-18, owner: clicks inside do nothing): holdPick CONTENT is now only what a click is for (a[href], button, HOVER_CHIPS, notes), so a plain part of a card picks the Slate on the press again; click slop 4 px (tldraw's own drag distance) there and for hover.tsx's pins (was 2: a 3 px slip lost the pop-up); tldraw's onLongPress (500 ms) is skipped while a pick is held (it started a move of nothing, so the drag died). GT-68 BUILT (2026-12-18): src/widgets/holdPick.ts holdWidgetPicks (Whiteboard onMount): a plain press (select tool, no modifier, widget not already picked) on a widget's CONTENT (Slates: .ck-slate-card, .fk-card, .gs-board-button, a[href], button; Bets/Stats: a[href], button; their cards take no pointer events, a press there is tldraw's pick) holds the selection (beforeChange on instance_page_state) until it moves > 2 px (pickForDrag); a click selectNone()s on release. Took over GT-63's chip hold in hover.tsx (pin click logic stays). Cause of the flash: tldraw picks on press; a note click then hid the panel (hideForEditing), a link/Board click dropped or kept it. e2e/styleflash.e2e.ts watches every frame (rAF + MutationObserver).

## Moved 2026-12-20 (Batch A, GT-76)

GT-67 BUILT (2026-12-17): pop-ups' insides clickable on the whiteboard. Cause (probed, e2e at 0.6/1/1.6): football's were all fine; NBA: (1) calendarkit's day-strip tip ("4in6", .ck-tooltip-days) lets the pointer through all but its squares, so on the way to a square the pointer hovered chips under it and their tip replaced it (0.6); dateBar.css now gives that tip pointer-events (a plain tip still lets it through); (2) a diagonal trip into the streak pop-up's top link crossed the next chips (1, 1.6). src/slate/popupAim.ts installPopupAim (one set of window capture listeners, from useSlateHover + useFootyPopups): a trip starts on the last chip pointed at (or the pop-up) while an AIMED pop-up is open and lasts while each pointermove gets closer to it; mouseover/mouseout onto chips crossed are stopImmediatePropagation'd, then told (synthetic mouseout+mouseover) when the pointer turns away or rests AIM_MS 120. Bets/Stats: no pop-ups (native titles only). e2e/popupclicks.e2e.ts.

## Moved 2026-12-19 (Batch E, GT-75)

GT-66 BUILT (2026-12-17): src/slate/noteScroll.ts useNoteScroll (was SlateWidget useNoteWheel: focused field only) on both widgets' content: capture-phase wheel over a note that can scroll (noteScroller: box or field, whichever overflows) stopPropagation (tldraw never preventDefaults it; footykit's wheelPastNote on its unfocused field never runs), browser scrolls natively; ctrl/meta also preventDefault. Press on a note's scrollbar (onNoteScrollbar, scale-aware) stopPropagation (no tldraw pick/drag); hover.tsx and footyNotes.ts skip it (no open-for-typing, no mousedown preventDefault). e2e/notescroll.e2e.ts drops Playwright's --hide-scrollbars to drag the bar.

## Moved 2026-12-17 (Batch R, GT-66)

SAVED BOARDS BOARD CLEAR (2026-12-13, owner: never cover the board): flip arrows in the bar (.lib-bar-middle, placeholder .lib-flip--none at the ends); SavedBoard state left = pages|calendar (one at a time, in .lib-stage before .lib-view); Calendar is an <aside> with ✕ (calendar-close), no outside-click close; Settings portals its panel into .lib-side-right (slot prop), ✕ saved-boards-settings-close; .lib-pens static row. Fix days is still a full-screen overlay. e2e/boardclear.e2e.ts.

## Moved 2026-12-17 (Batch Q closeout)

SAVED BOARDS PAGES LIST (2026-12-13, owner: never cover the board): GT-47's DayStrip removed; page/DayPicker.tsx = an <aside> (day-picker, list day-picker-list, items pick-day, newest first, lazy pictures) in .lib-stage BEFORE .lib-view (canvas + flip arrows), so the board gets narrower, never covered. "Pages ›" (day-picker-toggle) / ✕ (day-picker-close) / Escape close it; a pick keeps it open. ↓/↑ keys and localStorage gauntlet:library:strip no longer used. e2e/pagepicker.e2e.ts (strip.e2e.ts removed).
SAVED BOARDS VIEW (2026-12-13, owner asked): the whiteboard's camera (contain bounds) moved to keepFilled.ts PAGE_CAMERA; SavedBoard.tsx uses it + keepFilled(ed) on mount + showPageStart on each board (was zoomToFit with no bounds, so the wheel scrolled into empty space). e2e/savedview.e2e.ts.
BATCH J GT-51 BUILT (2026-12-13): keep.ts DEFAULT_KEEP 7; keepOnceTo7 (flag localStorage gauntlet:library:keep-7) sets the saved number to 7 once, inside readKeep(storage). library.ts moveOldPages is async (awaited in run): leave list once, then one deletePage per idle callback, each re-checked (exists, not kept/shown, copy up to date); one note "N pages moved to Saved boards.". Main menu "Move to Saved boards" (main-menu.move-page) dispatches MOVE_PAGE_EVENT (keep.ts) → library moveNow: saves+checks first via pass(), else stays with the problem; Undo on the note (tellPageNote(text, action); DayLinkNote button day-link-note-action) store.put's the page record (meta made:null added if missing) + shapes + bindings. e2e/keeppages.e2e.ts (incl. frame gaps while 21 pages move: max < 100 ms, p95 < 40 ms). savedboards.e2e.ts:157 fails on the code before Batch J too (not chased).

## Moved 2026-12-13 (Batch K closeout)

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

BATCH E (GT-35) BUILT (2026-12-10): Stats widget, shape `player-stats` (src/stats/): props espn, player, opp (ESPN short name, "" any), last, stats (ESPN labels), statmuse, games (kept, newest first), asOf, w/h/scale. ESPN's game log asked straight from the page (CORS *), this season then older ones until enough (MAX_SEASONS 5; getGames.ts), only on make and ⟳ (history ignore). Toolbar "Stats" (key N) opens StatsDialog (ESPN player search). Paste format for statmuse-builder SM-12: espn.ts readStatsPaste (`{"gauntlet":"stats","v":1,...}`). e2e/stats.e2e.ts with saved answers (src/stats/fixtures/: inside src, as Vercel's build leaves e2e/ out and type-checks src tests; scripts/vercelignore.test.mjs guards it); e2e/test.ts turns away site.web.api.espn.com.

BATCH D (GT-34) BUILT (2026-12-10): Slate columns 1/2/3 + last row left/middle/right. Shape props `cols` (2) and `lastRow` ("left") on both Slate shapes (migrations Columns), logic in src/slate/columns.ts, switches in DateBar.tsx (`columns` prop). NBA: SlateCopy gets `cols`; the last row is moved with CSS `translate` (calendarkit.css, root data-last-n + --gs-last-shift), its grid cells unchanged. Sport: per-cell inline translate, per block on NBA + Football. e2e/slatecolumns.e2e.ts.

BATCH A (GT-36, GT-37, GT-38) CLOSED (2026-12-10): GT-36 cause found: the 01:54 deploy renamed the Bets widget's code file (BetsWidget-DHW8b5pd.js -> -CxqcJWsI.js; Vercel keeps only the newest, the old one answered 404), a tab opened before it crashed, and React.lazy kept the failed load so "Try again" crashed again. Fix: src/widgets/lazyWidget.ts (retryableLazy, isOldCode); WidgetBoundary `onRetry` + an old-code screen "The whiteboard was updated. Reload the page" (any widget kind, Slates too); BetsShape's Try again reloads the code, the kit (betKit.ts startBetKitAgain) and the day; BetsWidget.tsx CardsBoundary: cards the kit cannot draw say "The bets of dd/mm could not be drawn." with Try again (e2e/betscrash.e2e.ts; e2e/betsReal.ts makes throwaway bets of every kind in the local bettracker). GT-37: betsDay.ts dayCardsAddress asks money=both (e2e/betsmoney.e2e.ts). GT-38: the Slate's date bar moved to src/slate/DateBar.tsx (props unit, step, scores?, notes?), the popups' layer to popLayer.tsx, their CSS to dateBar.css; BetsWidget shows it for a live widget alone selected (stepBets, one undo step, every calendar day); a frozen Bets widget has no bar (its file keeps one day) (e2e/betsday.e2e.ts). Found: slate.e2e.ts:984 fails: the local calendarkit is 1.109.0, the pin 1.107.1.

BATCH C (GT-32) CLOSED (2026-12-10): GT-32 all 5 steps DONE. Step 5: pages past the newest N (30; localStorage "gauntlet:library:keep", set on /library/) leave the whiteboard after a library pass, only with a checked up-to-date copy; page meta keep (main menu "Keep this page in the whiteboard") and the page shown stay (src/library/keep.ts, library.ts moveOldPages; e2e/keeppages.e2e.ts). Step 4: "Put back in the whiteboard" (/?putback=<file>, src/library/putBack.ts; same ids, last page; boards, maps, pictures restored when gone; e2e/putback.e2e.ts). Step 3: "Add changes" (marks beside the copy in gauntlet-library/marks/, src/library/marks.ts, page/marking.ts; copy's things locked + guarded while marking; e2e/savedmarks.e2e.ts). Steps 1-2: library + /library/ page (DECISIONS 2026-12-10). Iterate e2e with `npm run e2e -- e2e/x.e2e.ts --project e2e --no-deps` (else the perf teardown runs too). GT-10's "Save board to file"/"Open board file…" stay until the owner says they can go.

## Moved 2026-12-10 (Batch A closeout)

BATCH B (GT-30) CLOSED (2026-12-09): GT-30 DONE (unblocked by footykit FK-108, v0.119.0; footykit pin moved there, footyPinned.ts exports its popupGate calls). footyKit.ts: FootyKit has the 4 gate calls optional (a live kit older than 0.119 lacks them); set() calls setSlatePopupLayer(footyLayer()), a fixed .gs-footy-pops layer on body (sport.css, z 550). footyHover.ts: closeFootyPopups = kit.closeSlatePopups in flushSync (old-kit fallback: the mouseout); crossGate(): a MutationObserver on each layer, a football window appearing closes calendarkit's (claim/release noop) and an NBA window (not the date bar) closes footykit's; useFootyPopups(root, editor, drawn): the camera/press closing no longer waits for the content element (it never ran before: the widget starts on Loading); a press on the series chip does not close its window. Tests: e2e/footyglitch.e2e.ts unparked; its camera moves use force:true (the page bounds clamped them: the old test never panned); footyhover.e2e.ts goes from the series chip straight into its window (a slow test frame could outlast footykit's 100 ms grace in the gap).

BATCH B CLOSED (2026-12-09): GT-29, GT-33, GT-31 done; GT-30 Blocked (question: footykit's kit first). GT-33 DONE 2026-12-09 ("My Slate": SLATE_KINDS 4th kind "my-football", sport-slate `sports` "my-football"; SportSlateWidget reads footykit's `localPicksStore`/`usePicks`/`slatePickedMatches`; new one has hideNotes false (SportSlateShape.ts notesHiddenAtFirst); a kit without the stars draws "My Slate did not load" (OldKit); footykit pin v0.112.0; e2e/myslate.e2e.ts). GT-31 DONE 2026-12-09 (the band = calendarkit's .ck-slate-copy padding --ck-slate-margin 12 px + its picture-page width; calendarkit.css takes both off; shape prop `snug` (migration 3, false on saved Slates): fit() moves an old Slate by 12 x scale once; e2e/slateedges.e2e.ts). GT-30 Blocked 2026-12-09: e2e/footyglitch.e2e.ts (test.fixme, parked) reproduces it: footykit's 100 ms close timers (no close-now), no one-window gate across cards, series window inside the card; unconfirmed: the competition window looked covered by an item on an NBA + Football Slate once. New in the full run 2026-12-09: arrive.e2e.ts:153 and sync.e2e.ts:160 fail on a day with no NBA games (they place today's real Slate); footyhover.e2e.ts:112 (football) failed once (window left behind after a pan), passes alone. GT-29 DONE 2026-12-08 (football cards' notes: SportSlateWidget.tsx passes footykit's `localNotesStore()` and width 561 to `SlateMatchCard` when the shape's `hideNotes` is false, on both sport Slates; the bar's notes switch is on both; sport/footyNotes.ts `useFootyNotes`: footykit's field is always there, so its focus is held back to the pointer's release (mousedown preventDefault), presses in the open field and on ⇄ stop at the widget, a press elsewhere blurs it (footykit saves on blur); footyHover.ts leaves `.fk-gnote, .fk-gnote-head` alone; hover.tsx's click-away is now calendarkit's notes only; sport.css makes `.fk-gnote-grow` 3 lines (63 px); useNoteWheel looks at `.fk-gnote-grow`; e2e/footynotes.e2e.ts. Not done: an exported picture of a Slate draws footykit's field as it is). GT-19 DONE 2026-12-08 (things stick to a card: src/cards/stick.ts + stuck.ts, `meta.gcOn` {card, dx, dy, s} on the thing, which stays an item of the page; follows on every store change, never an undo step; sticks or lets go at the end of a drag by the thing's middle; deleteShapes in copyDelete.ts takes a deleted card's things; DECISIONS 2026-12-08; e2e/stick.e2e.ts. In tests: a picked thing opens the style panel over the left 212 px, two presses on one spot of a card within 450 ms are a double-click. Not covered: a card deleted with Boardkit's own "×" leaves its things on the page). GT-25 DONE 2026-12-08 (Combined Slate layout: SportSlateWidget.tsx draws, under the header, a `.gs-sport-heading` + `.gs-sport-block` grid per sport, NBA first; cell width = the widest NBA card (copyCardWidth, with notes its note card), rows auto; football cards sit in `.gs-sport-zoom` with CSS zoom min(1, cell / 561) = 0.907 notes hidden, 1 with notes on show; cards' own borders are transparent, the cell's ::after line is the only one; footyHover.ts placeSeries multiplies the widget's scale by `data-gs-zoom`; the Football Slate alone is unchanged; e2e/sportslate.e2e.ts GT-25. Tests that click the top-left NBA card put the Slate at x 240: a selected Slate's style panel covers the left 212 px). GT-24 DONE 2026-12-08, out of the backlog (last step, the "⋯" game button: calendarkit CK-47, v1.102.0. hover.tsx: `useSlateHover` also runs the kit's `useGameLinksPopup`, its window in the popup layer with the others; `useNightCold` = the kit's `liveColdStore`, one Open-Meteo request per night near today, none for an archive Slate; `gameMenu` + `cold` on SlateWidget's `SlateCopy`, on SportSlateWidget's `SlateGame` and `NbaNoteCard`; exports show the button too; e2e/slatemenu.e2e.ts; e2e/test.ts answers 404 for api.open-meteo.com in every test). GT-24 step 4 DONE 2026-12-08 ("Hide scores / Show score", in the whiteboard only: owner's answer 5. src/slate/hideScores.tsx: shapes `calendarkit-slate` and `sport-slate` have `hideScores` (false on new and migrated ones) and `shownScores` (`nba:<id>` / `football:<id>`); the widget root has `data-scores`; calendarkit.css hides `.ck-slate-score` / `.fk-card-score` and, on cards marked `data-gs-score="hidden"` (they have a score), the record, the streak and the loser's grey (calendarkit greys the whole `.ck-loss` row); `ScoreCovers` draws the "Show score" buttons in the widget's box from the scores' places (MutationObserver + ResizeObserver, only while hidden) and opens one on the pointer's release; the bar's switch is DateBar's `slate-scores`, `toggleScores`; e2e/slatescores.e2e.ts. Not covered: the hover windows (streak, season series) and footykit's place and stake tags can still tell a result). GT-24 is Blocked on question 6 only ("⋯": `gameMenu && !copy` in calendarkit's SlateCard). GT-24 step 3 DONE 2026-12-08 (notes on a Combined Slate's NBA cards: shape `sport-slate` has `hideNotes`, true on new and migrated ones; SportSlateWidget.tsx `NbaNoteCard` = calendarkit's `SlateCopy` of that one game with `editNotes`, its header and margin taken off in sport.css; cells take the widest NBA card + 52, rows are auto; the bar's notes switch via DateBar `sport.notes`; SlateWidget.tsx now exports copyCardWidth, useNightOdds, useNoteWheel; e2e/sportslatenotes.e2e.ts. Known: one game's SlateCopy works out the Cup column from that game alone, so on a Cup night a non-Cup game's card is narrower than on the NBA Slate). GT-24 is Blocked on questions 5 ("Hide scores": in neither kit) and 6 ("⋯": SlateCopy never draws it). GT-28 DONE 2026-12-08 (the Bets widget stays live: betsData.ts refreshDay, every ask goes through it, at most one per day every 30 s, a too-early one waits its turn (`waiting`), none while the tab is hidden, no timer; triggers: widget drawn, tab back, the ⟳ mark, "Try again"; betKit.ts checkBetKit at most every 5 min, on tab back or ⟳; e2e/betslive.e2e.ts on the test's own clock). GT-27 DONE 2026-12-08 (Bets widget, src/bets/: shape `bets-day` {date,w,h,scale}; betKit.ts loads bettracker's betkit from /bets/betkit/manifest.json, no pinned copy: the manifest used last is kept in localStorage `gauntlet:betkit` and the kit's 2 files in Cache Storage `gauntlet-betkit`, so cards draw at once and with bettracker down; betsData.ts one entry per day, last answer kept in localStorage `gauntlet:bets-day:<date>`, 60 days; 401 → "Log in to bettracker"; toolbar button "bets", key G; a new tool lands after its default neighbour in stored layouts (toolbarLayout.ts normalizeLayout); board files keep the day's cards (`bets` in the file, frozen kind "bets", same IndexedDB store as Slate bundles); e2e/betswidget.e2e.ts with a stand-in bettracker (e2e/betsStandIn.ts, e2e/fixtures/betkit/), its last test uses the real local one; perf.e2e.ts and export.e2e.ts have Bets tests). `--project=e2e --no-deps` skips the perf teardown. GT-26 DONE 2026-12-08: /bets is bettracker (vercel.json rewrites to bettracker-mocha.vercel.app/bets, no trailing slash: a Next app with basePath /bets; cookie `bt_session`, path /bets). Local: dev-proxy.mjs target localhost:4200 (BETTRACKER_DEV); local-e2e.mjs starts bettracker's build there on an empty database (its scripts/e2e-server.mjs) and passes BETS_PASSWORD; e2e/bets.e2e.ts (its login step is skipped on the live site: no password there). GT-27's `Blocked:` items have now all shipped: it unblocks itself on the next "build the backlog". GT-24 step 2 DONE 2026-12-08 (owner answered question 2: football cards hover and click on both sport Slates. sport.css gives `.fk-card` the pointer; src/slate/sport/footyHover.ts: `useFootyPress` opens a card's links and buttons on the pointer's release (the whiteboard keeps the press), keeps presses in footykit's windows off the whiteboard and stops the browser's own link drag; `useFootyPopups` puts the season-series window, which footykit draws inside the card with position fixed, back in window pixels at reading size (a transform worked out from the widget's box) and closes the windows on a camera move or a press elsewhere by sending the hovered element a `mouseout`; `teamLink` is passed to `SlateMatchCard`; `NbaHover` now ignores football cells and `.fk-pop` (both kits use `data-streak`). e2e/footyhover.e2e.ts. Left for footykit if wanted: a host layer for its windows and a close call, as calendarkit's kit has). GT-24 still Blocked on questions 1, 3, 4. GT-24 step 1 DONE 2026-12-07: a Combined Slate's NBA cards use the NBA Slate's hover and links (src/slate/sport/SportSlateWidget.tsx `NbaHover` wraps the grid with ../hover.tsx `useSlateHover`; e2e/sportslatehover.e2e.ts). GT-24 is Blocked on 4 questions (notes, football hover, frozen sport Slates, "Hide scores"). Fact found: the Football Slate's cards have pointer-events none (no hover, click or notes on the whiteboard). `npm run e2e -- <files> --project=e2e` still runs the perf project after (its teardown).

- SPEED SESSION (owner, 2026-11-12/13; docs/SPEED-SESSION.md, Parts 0-11,
  one at a time, stop and report after each): PARTS 0-4 DONE
  (1: split save, src/backup/; 2: pictures, src/images/; 3: arrivals,
  src/pages/arrive.ts; 4: Slate step 3, src/slate/hover.tsx). Owner's
  order change 2026-11-14: Part 9 first, then 5, 6, 7, 8, 10, 11. PART 9
  DONE (export styles, src/whiteboard/exportStyles.tsx, e2e/export.e2e.ts).
  PART 5 DONE (hover; what's left, with sizes, in DECISIONS 2026-11-14).
  PART 6 DONE (copies independent, src/widgets/copies.ts). STOPPED for
  the owner's report. Parts 7, 10, 11 = GT-1..3 (backlog).

## 2026-10-21: phase 2.5 (docs/PHASE-2.5.md), all 24 items

- A: HANDOFF under 100 lines (old content moved here), missing DECISIONS
  added, phase/IDEAS/testing rules.
- B: tldraw pinned 5.5.2; 0x0 window: no longer reproducible (the crashing
  code, `fillWindow` dividing by a zero fill zoom, went on 2026-10-19 with
  `48dc941`; tldraw 5.5.2 also clamps the window to at least 1x1 px), e2e
  kept as a guard (it passes on that code too); honest chunk limit (3000
  kB); Backups in a new tab; 10% zoom steps (Ctrl+/- no longer animated,
  quick presses were stuck one step up); no Laser/Note/Frame; pages:
  "‹ N / M ›" beside the watermark, N / M opens tldraw's page list (above
  the control, CSS pin), no Present, ←/→ keys; "/" is the whiteboard,
  /whiteboard redirects, old canvas and its e2e deleted (Linkkit
  embed.e2e.ts and the canvas step of boardname.e2e.ts too).
- Found and fixed with item 14: every whiteboard visit kept a new
  automatic backup (tldraw's per-tab session record is stamped on each
  open); the "changed?" check now ignores tldraw's `session_state`
  (policy.ts `sameDataText`, unit test).
- C (Boardkit v0.0.100, whiteboard mode): `data-add` markers, slim "+",
  hover-only header controls (pointer-position marks, since a board not
  edited ignores the pointer), "⋯" menu, name on hover/selection, lists
  sized to content, rail padding 0 (box hugs the lists).
- D: SaveFailedBanner; one page undo (`pageUndo.ts` + Boardkit
  `app/whiteboard/history.ts`); empty new boards leave Boardkit with their
  widget (never the last board: Boardkit never writes an empty list).
- E: GitHub Actions in gauntlet and Boardkit (lint, unit, build).

## Moved 2026-10-20 (start of phase 2.5): the whole HANDOFF.md as it was

## NOW (2026-10-20): automatic backups also go to a picked folder; favicon

- Backup folder (written in another session for the owner): every
  automatic backup is also written to a folder picked on `/backup/`
  (`src/backup/folder.ts`, `folderNames.ts` pure + unit test; changes to
  `auto.ts`, `storage.ts`, `BackupPage.tsx`, `main.tsx`). Banner with
  Reconnect on `/` and `/whiteboard/`. DECISIONS entry added. e2e
  `e2e/folder-backup.e2e.ts` (6).
- `public/favicon.svg`, linked from all three pages: running
  whiteboard.e2e.ts:330 alone failed on a console 404 for /favicon.ico.
  Alone without it: fails; with it: 3/3 pass.
Results: lint 0, unit 88 + 5 exit 0, build 0 (old chunk warning). Full
local e2e once: exit 0 (gauntlet 98/98, Linkkit 20/20); no existing test
affected by the banner. Live (`5c40be3`): folder-backup.e2e.ts 6/6 pass,
exit 0.
Still flaky, not chased: fullpage.e2e.ts:192 (zoom one wheel tick off
after a resize) and unsaved.e2e.ts:176 (Ctrl+D x10 then close).

## Earlier (2026-10-20): an existing board picked in the Board picker goes in the middle of the view

- `src/boards/AddBoard.tsx`: one `place()` for both picker entries: the
  middle of the VIEW, kept inside the page at once (insideDelta, the code
  "+ New board" used; no jump), selected, one undo step. Picking an
  existing board used the page's middle, off-screen when zoomed in. Undo,
  redo, sync and the board list unchanged.
- Nothing else on the whiteboard places a widget in the page's middle:
  `AddBoard.tsx` is the only `createShape` in src/ (tldraw's own paste and
  media drops are tldraw's, untouched).
- e2e `e2e/placeboard.e2e.ts` (4), window 1600 x 1000 (smaller than the
  1920 x 1080 sheet) for the first three: view away from the page's middle
  -> fully in view, selected; view at the page's corner -> every box it
  has (side-effect handlers, from the first) inside view and page;
  zoomed past the board's size at the corner -> inside the page from box
  0, at the corner; full-size window, existing + new board from the same
  view -> same first box, same centre. On HEAD's AddBoard.tsx: 4/4 fail.
  With the clamp removed: the third fails (box 0 at x+w 1639 > 1600);
  newboard.e2e.ts's corner test still passes then (keepInside pulls it
  in later), so the jump is only caught here. Uses a one-card board (the
  seed board cut down): the full seed board is wider than a zoomed view.
- No existing test assumed the page's middle (they all place from the 100%
  view, where the view's middle is the page's): none changed.
Results (real exit codes): lint 0, unit 81 + 5 exit 0, build 0 (old chunk
warning). Full local `node scripts/local-e2e.mjs`, 6 runs in two sets of
3: exit 0, 0, 1, 0, 0, 1 (gauntlet 92 = 88 + placeboard 4; Linkkit 20/20
every run; placeboard 4/4 and realdata 5/5 every run). NOT 3 in a row.
The failures, each once, none in board code:
- whiteboard.e2e.ts:330 (remembered page gone): IndexedDB had 5 records,
  the store 4, for 10 s after the undo (whiteboardSaved). Not reproduced;
  cause not found. Running it alone (`--repeat-each`) fails every time
  for another reason: a console 404 for /favicon.ico (the local proxy has
  none; in the full suite an earlier test has the browser ask first).
- fullpage.e2e.ts:192: zoom 1.4641 (4 wheel ticks) where 1.331 (3) was
  expected after a resize. Not investigated.
- unsaved.e2e.ts:176 (Ctrl+D x10 then close): the known one below.
Live (`657a540`): exit 1 only because of e2e/folder-backup.e2e.ts (6/6
fail): that file and changes to src/backup/ (BackupPage, auto, main,
storage, folder, folderNames) appeared UNCOMMITTED in the working tree at
22:32 during this task, from another agent or session, and are not on the
live site. Not touched, not committed. Every other test: 87 pass
(placeboard 4/4), 5 skipped (real data: local only); zoom p95 49.9 ms.

## Earlier (2026-10-20): "+ New board" in the whiteboard's Board picker

Boardkit v0.0.99 (`69e83a2`, `main`, pinned in package.json) + gauntlet.
- Boardkit `store/boardStore.ts`: `createWhiteboardBoard(name)` stores an
  empty board (Boardkit's own "+ New board" starts empty: `createEmptyBoard`)
  and its registry entry at once, without opening it or changing the
  app's active board; `renameWhiteboardBoard(id, name)`. Both flush a
  pending list save first (else a waiting rename was lost; unit test fails
  without the flush) and put the stored list into the store. Unit:
  `whiteboardBoards.test.ts` (7).
- gauntlet `src/boards/AddBoard.tsx`: "+ New board" first in the picker
  (the only "insert an existing board" menu; the toolbar button and its
  overflow copy open the same picker). Places the widget in the middle of
  the VIEW (existing boards still go to the page's middle, unchanged),
  kept inside the page, selected, one undo step.
  `BoardName.tsx`: the name is a field, "Untitled" selected; Enter or a
  press elsewhere keeps the typed name, Escape or nothing typed keeps
  "Untitled"; keys never reach tldraw; Ctrl+Z with nothing typed undoes
  the creation. `registry.ts`: same-page `registryChanged()` (no storage
  event for this page's own writes). `BoardShape.tsx`: a new board grows
  from the middle inside the page; double-click on "+ Add a card"/"+ Add a
  list", or anywhere on a board with no lists, opens that field (how the
  first list is added without leaving the whiteboard).
- UNDO (DECISIONS): widget off the whiteboard, board stays in Boardkit's
  list (as deleting a widget does; Boardkit has no board trash). Redo
  brings the same board back. Untitled duplicates allowed, as in Boardkit.
- e2e `e2e/newboard.e2e.ts` (6): middle of view/selected/Untitled/ready
  to type; typing (incl. r, x, Backspace), Escape, press elsewhere, /boardkit
  list; first list added on the whiteboard shows in /boardkit and a card
  added there shows on the whiteboard; page corner; undo/redo; two in a
  row + reload. On HEAD src: 6/6 fail (no "New board"). The corner test
  also passes with my clamp removed: the existing keepInside pulls the
  board in a moment later; the clamp only avoids that jump.
Results (real exit codes): Boardkit unit 209, lint 0 (27 old warnings),
build 0. gauntlet lint 0, unit 81 + 5 exit 0, build 0 (old chunk warning,
2,009.7 kB). Full local `node scripts/local-e2e.mjs` 3 runs in a row, exit
0 each: gauntlet 88/88 (realdata 5/5) + Linkkit 20/20. Live (`f83710c`,
Boardkit `69e83a2`): exit 0, 83 pass (newboard 6/6), 5 skipped (real
data: local only); zoom p95 50 ms.

## Earlier (2026-10-20): Linkkit's full-run failures were test races (no app bug); perf zoom limit 108 ms

No app code changed (gauntlet, Linkkit, Boardkit). Each failure was
reproduced and its cause measured before any change.
- perf.e2e.ts: zoom p95 limit 100 ms -> 6.5 refreshes (108.3 ms), half a
  refresh past a whole number as the file's rule says (100 sat on 6).
  Alone 10x, exit 0 each; zoom p95 66.7, 50.1, 50.1, 66.7, 50.1, 49.9,
  50.0, 49.9, 50.1, 50.1 ms.
- Linkkit bridge.e2e.ts 3.5 (A3 restored from the trash): NOT a sync bug.
  Reproduced (1 in 10 at 4x CPU throttle; again beside the gauntlet suite).
  Captured state at the failure: Boardkit and both apps' storage had A3 last
  under List A (rev 18, x 700), in the right place; Linkkit showed it
  moments later. Timeline: Boardkit saves 0.5 s after Restore, Linkkit gets
  the event at once and has A3's box in the DOM ~130 ms later, but its
  ARROW (which the check reads) came 0.5-0.8 s after that. Why: "Open in
  Boardkit" (3.3) puts Boardkit in front, and a tab behind the other drops
  to ~2 frames/s a few seconds after losing the front (measured: 2 fps
  behind, 60 in front; not CPU, not Chromium flags: the usual
  anti-throttling flags changed nothing). React Flow draws a new box's arrow
  only after a frame, so on a busy run it missed the 3 s LIVE window.
  Under load the tab behind also gets the other app's storage events late
  (3 s and 7.5 s seen: 4.6 failed that way, the cut badge).
- FIX (test only): `front(page)` in bridge.e2e.ts; every switch to the other
  app brings it to the front, after the shared storage is quiet for 800 ms
  (past both apps' 400 ms save delay), so the app being left has stored its
  change while still in front. (Switching at once failed 4.1/4.5/4.7 under
  load: the app sent behind saved late.) With Linkkit in front, A3's arrow
  follows its box in 20-70 ms (was 450-800).
- Also found in the load runs, both test races: 2.4 counted a Boardkit
  backup written just before 4.7's edit as "after step 4" (step 4 has 10 s
  quiet spells on a slow run): 1.4/2.4 now wait for the NEWEST backup to
  hold the edits. 2.3 hit an OPFS NotFoundError reading a backup an app
  replaced mid-listing: `backupFiles` skips a file that vanishes.
- "Linkkit not ready within 15 s" (tips, readonly): legitimately slow, not
  a hang. Ready = modules loaded + boxes measured + fitted; the time is the
  Vite dev server sending Linkkit's 203 unbundled modules: ~1 s idle, 3.9 s
  at 4x CPU, 6.5-7.4 s at 8x, 1.0-9.9 s (40 opens) beside the gauntlet
  suite, where the slowest had modules arriving until 9.7 s and was ready
  0.2 s later (store: needsTidy true, then false, no stall). Live serves a
  bundle. Now one `READY` (30 s) in Linkkit e2e/helpers.ts, used by every
  wait for `[data-ready]` (boardname, fitview, header, readonly, tips).
- gauntlet tests fixed, both failed only beside the Linkkit suite (CPU
  shared): parity.e2e.ts K1 (N makes "New card" first, the typed title is
  saved next; the test waited only for the count, now for the title) and
  unsaved.e2e.ts "two tabs" (the journal keeps 10 s of changes; drawing 3
  rectangles took longer, so the first was left out. Proved with a 10.5 s
  pause: old test fails the same way, new passes. Now all three are moved
  again just before the close, and B is shown the move first).
- Not fixed: unsaved.e2e.ts:176 (Ctrl+D x10 then close) fails 2 of 6 when
  two copies of that test run at once (`--repeat-each 6 --workers 2`);
  6/6 alone, and it never runs beside itself in the suite. Ctrl+D is
  sometimes not taken in a fresh tab; not investigated further.
Results (real exit codes): lint 0 both repos (Linkkit's 2 old warnings);
unit gauntlet 81 + 5, Linkkit 968, exit 0; builds 0 (old chunk-size
warnings). Full local `node scripts/local-e2e.mjs` 3 runs in a row, exit 0
each: gauntlet 82/82 (realdata 5/5) + Linkkit 20/20 every run. Beside the
gauntlet suite (load): Linkkit bridge 4/4 + tips, readonly, boardname 2/2.
Live, exit 0: gauntlet (`56f1424`) 77 pass, 5 skipped (real data: local
only), zoom p95 50.1 ms; Linkkit (`b1d2561`) 20 pass.

## Earlier (2026-10-20): drawings made just before a reload or tab close are kept; perf zoom limit 100 ms (108 since, see NOW)

- CAUSE (known): tldraw 5.5.2 saves to IndexedDB 350 ms after a change;
  its pagehide flush is an async write the unload cuts off. tldraw has no
  synchronous flush or save-complete hook (checked TLLocalSyncClient), so:
- FIX `src/whiteboard/unsavedJournal.ts` (called from Whiteboard setUp,
  before rememberPage; tldraw's own save untouched). Each tab notes which
  drawing records it changed (store listener, user + document). On
  pagehide/beforeunload, records changed in the last 10 s are written to
  localStorage `gauntlet:whiteboard:unsaved` as {id: record | null
  (deleted)}, merged into any waiting journal. On open, after tldraw has
  loaded, each record not already as journaled is put back (one store
  change, not undoable; tldraw saves it and tells other tabs), then the
  journal is cleared (also a broken one).
- Other tabs: a tab that changes a journaled record while the journal
  waits (it hears of it by the storage event) writes its own version
  into it, deletes included, so the journal never brings back an older
  record. A tab opened later replays and clears it before any edit.
- Not "cleared when a normal save completes" as first proposed: tldraw
  has no public signal for that. Instead entries equal to the store are
  skipped, and any newer edit rewrites its entry, so a leftover journal
  (back/forward cache) can't put back old data.
- Skipped on replay: a shape whose page/parent is gone, a binding whose
  shape is gone, a delete that would leave something without its parent,
  deleting the last page, a journal from another tldraw schema. Any
  storage error: the write is dropped (journal removed) and the open goes
  on as tldraw saved it.
- NOT covered: (1) two tabs editing the SAME shape within a few ms of one
  closing (before tldraw's broadcast / the storage event arrive): the
  closed tab's version can win. (2) A browser crash or kill (no pagehide).
  (3) Assets: an image pasted just before close is journaled only as its
  record (tldraw keeps the file in IndexedDB separately); a huge record
  over the localStorage quota is dropped.
- Cost (temporary timing, removed): open with a 60-record journal median
  1.6 ms, max 5.7 (22 opens); leaving median 0.5 ms, max 2.2 (60 records,
  30 KB; runs on beforeunload and pagehide).
- Tests `e2e/unsaved.e2e.ts` (8): quick draw + reload x5; move, style
  change, delete; copy + tab close x10; two tabs (B's move and delete win,
  A's unsaved shape kept); reload twice x3 (identical, no doubles); board
  nudged + reload (shape equal, boardkit:* unchanged); gone page (journal
  updated by the deleting tab; hand-made orphan skipped, rest applied);
  broken journal / storage full. Fix: 64/64 (x8). HEAD src: 8/8 fail (x3
  and x5 earlier). The racy ones repeat inside the test because tldraw's
  own flush sometimes lands on the old code (single tries passed 2/5 for
  reload, 4/5 for close).
- perf.e2e.ts: zoom p95 limit 75 -> 100 ms (6 refreshes), comment says
  why; drag keeps 4.5 refreshes. Alone 25x: exit 0 every run; zoom p95
  33.4-33.5 (5 runs), 49.9-50.1 (16), 66.6-66.9 (4).
Results (real exit codes): lint 0, unit 81 + 5 exit 0, build 0 (chunk
> 2000 kB warning, already on HEAD: 2,004 -> 2,006.6 kB). Full local e2e
3 runs: gauntlet 82/82 each (realdata 5/5 each); Linkkit 19/20, 20/20,
18/20 (bridge 3.5 trash restore; tips + readonly: Linkkit not ready in
15 s on a slow run). Those open only /linkkit/, never the whiteboard;
Linkkit rerun alone 20/20 exit 0. Live gauntlet (`abc4128`): exit 0, 77
pass, 5 skipped (real data: local only); zoom p95 50.1 ms.

## Earlier (2026-10-20): follow-up on the page-reload fix (gauntlet `3713595`, tests only)

- perf.e2e.ts run alone 25 times (real exit codes): 0 failures. Zoom p95
  50 ms in most runs, 66.4-66.9 ms (4 refreshes) in 5, once 33.5; limit
  < 75 ms. The one failure seen (zoom p95 83.3 ms, 5 refreshes) was on the
  code BEFORE rememberPage, so not caused by it. Margin is one refresh
  (raised since: zoom p95 limit 100 ms, see NOW).
- rememberPage on mount: median 0.2 ms, max 1.2 ms (21 loads, measured
  with temporary timing code, removed).
- Audit: e2e that edit the whiteboard then reload behind a fixed sleep:
  boards.e2e:107, fullpage.e2e:345 (+ each reload in its window loop),
  whiteboard.e2e:300 and :311. Now `whiteboardSaved` (helpers.ts) waits
  until IndexedDB holds every drawing record as the store has it and this
  tab's session (key `window.TLDRAW_TAB_ID_v2`) is on the current page.
  Already fine: backup.e2e:52 (polls IndexedDB). Not tldraw (localStorage,
  written at once, or the saved record polled): canvas, auto-backup,
  boards:443, parity, realdata (opens only).
- Checked the wait is real: with no wait, a shape drawn just before a
  reload was lost 5/5; after whiteboardSaved, kept 5/5.
- New e2e (whiteboard.e2e.ts): a remembered page deleted in another tab,
  or never there, opens page 1 with no page or console error, the first
  page is remembered, drawing works, nothing stored changes.
Results (real exit codes): lint 0, unit 81 exit 0; full local e2e 3 runs
in a row exit 0 (gauntlet 74, Linkkit 20 each); live gauntlet exit 0 (69
pass, 5 skipped: real data, local only).

## Earlier (2026-10-19): flaky fullpage.e2e.ts:314 fixed (gauntlet `e3c07e9`)

- CAUSE (a real app race, diagnosed first): tldraw saves the current page
  350 ms after a change, to IndexedDB; its flush on unload is an async
  write a reload cuts off. A page change just before a reload was lost: in
  a check, 12 of 12 reloads right after "Previous page" reopened on page 2.
  The "existing content survives" test reloads right after "Previous
  page"; when the machine was busy (full runs) that reload beat the save,
  the whiteboard reopened on page 2 (no board there), and the board was
  "not found". Not the board loading slowly: it renders at once.
- FIX: `src/pages/rememberPage.ts` keeps the tab's current page in
  sessionStorage (written at once, per tab, as tldraw's own) and puts it
  back on open. Session state only; no drawing or board is written.
- Test (fails on the old code: "Page 2 2 / 2"): `whiteboard.e2e.ts` "a
  reload right after changing page opens on that page".
- Same tldraw limit applied to SHAPES (drawn < ~350 ms before a reload or
  tab close: lost). Fixed since (2026-10-20, unsavedJournal.ts): see NOW.
Results (real exit codes): unit 81 + lint exit 0; full local e2e 3 runs in
a row exit 0 (gauntlet 73, Linkkit 20 each); live gauntlet exit 0 (68
pass, 5 skipped: real data, local only).

## Earlier (2026-10-19): renamed board shows everywhere; menu opening writes nothing

Owner's OK (2026-10-19) on the read-only stale-name fix. LIVE: Linkkit
v0.0.107 (`ce9359b`), Boardkit v0.0.98 (`ea81ab1`, on `main`; its
`whiteboard` branch stays at `1a9f283`, and gauntlet still pins
`1a9f283`: the change is in standalone Boardkit's delete-board question,
not in the whiteboard widget), gauntlet `31580f4`.
- A linked map takes its board's name from boardkit:registry wherever a
  stored name showed: Linkkit map list / All maps / Find a map
  (`loadRegistry`, refreshed on a Boardkit-tab rename), the entry after
  `switchMap`, "Linked to" (`boardLinks`); gauntlet `sources.ts` (widget
  names, Overview, Add a stone); Boardkit `findLinkedMap`. List writes
  start from the stored names (`storedRegistry`), so a board name is stored
  only with an edit.
- FOUND AND FIXED while testing (diagnosed first): opening a map from
  Linkkit's MAP MENU saved it. `autoSave.ts` saved on any new `state.map`,
  and `switchMap` puts a new map object in the store. On the owner's data
  that rewrote "Party" (ZX4KCqADxR: linked, card renamed in Boardkit) and
  "Process" (ELZ9dyqJPi: rev 14 -> 15, two empty `order` lists dropped).
  The real-data test opened maps only by reload / in a frame, so it never
  saw this. Now a switch stores only `linkkit:active`; every new map is
  stored where it is made (`createStored`).
- Tests (each fails on the old code): Linkkit `persistLinked.test.ts`,
  `mapStore.test.ts` (one with autosave on), `e2e/boardname.e2e.ts` (rename
  in Boardkit: Linkkit list, reload, "Linked to", switch, canvas "Add a
  stone", Boardkit delete question; Linkkit's maps + list unchanged);
  gauntlet `sources.test.ts`; Boardkit `linkedMap.test.ts`. gauntlet
  `realdata.e2e.ts` now also opens all 18 maps from the map menu (by the
  new `data-map-id` on menu items) and checks `linkkit:registry` byte for
  byte; it failed with the old autosave, passes now.
- Also fixed in my own new tests: snapshots built with `{ ...localStorage }`
  were empty in unit tests (the memory storage spreads to {}), so three
  "writes nothing" checks compared {} with {}; now they walk
  `localStorage.key(i)`.
- Flaky: gauntlet `fullpage.e2e.ts:314` ("existing content survives",
  Boardkit board widget not found in 5 s) failed in 2 of the last 4 full
  local runs, passed 13/13 each rerun. Fixed since: see NOW.
Results (real exit codes): unit Linkkit 968, Boardkit 202, gauntlet 81 +
proxy tests, all exit 0; builds and lint exit 0 (Linkkit 2 and Boardkit 27
old lint warnings, unchanged). Local full e2e: Linkkit 20 pass; gauntlet
71 pass + fullpage:314 flaky (13/13 on rerun); real-data 6 pass. Live (exit 0 each): Linkkit 20 pass (incl. boardname across all
three apps); gauntlet 67 pass, 5 skipped (real data: local only).

## Earlier (2026-10-19): Linkkit v0.0.106 (`19b4672`): an explicit zoom sticks; stale names reported

1. Stale linked name, CORRECTED. My earlier HANDOFF wording ("Party" "linked
   to a board renamed since") was wrong: in the owner's backup the board is
   still "Party" (boardkit:registry and the stored map name agree); what
   changed is a CARD (Wm1QQoPvlq: stored "Snacks", board now "i changed this
   it was SNACKS again"). Card/list names: every reader goes through
   `openLinked` (Linkkit persistMap.ts:716), so all show the live names.
   A renamed BOARD does go stale (checked with a throwaway unit test, not
   kept: open map "Relocate"; registry, boardLinks, stored copy "Move?";
   nothing written). Readers showing the STORED name: Linkkit map list /
   "All maps" / "Find a map" (MapSwitcher.tsx:89 `s.maps` from
   `loadRegistry` persistMap.ts:93; `switchMap` mapStore.ts:1642 keeps the
   old list entry; search mapMenu.ts:29), registry repair persistMap.ts:117,
   "Map from a Boardkit board…" "Linked to 'X'" (persistMap.ts:560 ->
   bridge.ts:829-830), gauntlet canvas widget name (Canvas.tsx:386), Overview
   (Overview.tsx:95), Add widget list (AddStone.tsx:24,33) via
   sources.ts:35, Boardkit delete-board dialog (Boardkit linkedMap.ts:69-73
   -> BoardSwitcher.tsx:183-184). Showing the LIVE name: Linkkit header
   (MapSwitcher.tsx:88), chip (BoardLink.tsx:116), export
   (mapStore.ts:607 -> loadMap), automatic backup (autoBackup.ts:176), copy
   image (useCopyImage.ts:16), Export menu PNG/SVG/Mermaid
   (ExportMenu.tsx:31,42,65), frames (mapStore.ts:653). Raw copies (stale +
   board record, re-derived on open): gauntlet /backup/ file; its summary
   only counts (format.ts:186). Proposed, NOT built (owner decides): those
   readers take a linked map's name from boardkit:registry, read-only, in
   Linkkit (loadRegistry result in memory, boardLinks, switchMap upsert),
   gauntlet sources.ts and Boardkit findLinkedMap. Opening still writes
   nothing.
2. Explicit zoom sticks (owner): a pill zoom is stored for the map, 100%
   included, and that map is never fitted again; never-zoomed maps keep the
   fit; stored only on the click. viewStore `zoomChosen` removed (the entry
   now says it). fitview e2e: fitted map -> pill 100% -> reload -> 100%, all
   other linkkit:* keys unchanged (failed on v0.0.105: reopened at 29%).
   bracket.e2e.ts workaround kept: that test never uses the pill before its
   reload, so a saved bracket still opens fitted.
3. Confirmed done in v0.0.104 (`1a89a0b`): header e2e with a box selected,
   Tips toggle (`e2e/tips.e2e.ts`, 2 tests).
Standing rule (owner): never pipe test commands through tail/head/grep
without pipefail; capture the real exit code.
Results (real exit codes): unit 964 pass, build + lint exit 0 (2 old
warnings); local `node scripts/local-e2e.mjs` exit 0: gauntlet 72 pass
(incl. 5 real-data) + Linkkit 19 pass. Live (exit 0 each): Linkkit 19
pass; gauntlet 67 pass, 5 skipped (real data: local only).

## Earlier (2026-10-19): Linkkit fit to view on open (v0.0.105, `dfa2412`, LIVE)

Owner's OK (2026-10-19) on the proposal below: a saved map with no zoom of
its own opens fitted to the window (never above 100%, down to 10%) and
scrolled to its boxes; the fit is for the visit only (viewStore `fits`),
never in `linkkit:zoom` or the map; the pill wins (stores the map's own
zoom; a map set with the pill, even to 100%, isn't refitted that visit).
Decided while building: fits once per opening (no refit on resize or
edit); maps made this visit (new, duplicate, template, board, restore)
show at 100% where names are typed (`savedBeforeThisVisit`, mapStore);
the page is `data-ready` only after the fit, so a frame's remembered
scroll (`gauntlet:scroll`) is applied after it and wins. A map put back to
100% has no `linkkit:zoom` entry, so it is fitted again next visit.
Tests: `zoom.test.ts`, `viewStore.test.ts`, `e2e/fitview.e2e.ts` (on;
failed on v0.0.104); `bracket.e2e.ts` pin test resets to 100% after its
reload (a saved bracket now opens fitted). Results: unit 964 pass, build +
lint clean (2 old warnings); local `node scripts/local-e2e.mjs` gauntlet
72 pass (incl. 5 real-data: opening each of the owner's 18 maps still
changes no byte) + Linkkit 19 pass. Live: Linkkit 19 pass; gauntlet 67
pass, 5 skipped (real data: local only).

## Earlier (2026-10-19): Linkkit v0.0.104, four asks

Linkkit `1a89a0b`, LIVE. Owner's 4 asks:
1. Fit to view on open: (then) NOT BUILT, WAITING; now built, above. View state is already
   persisted: each map's zoom in `linkkit:zoom` (Linkkit
   `src/store/viewStore.ts`, `{ "<map id>": 1.5 }`, written only by the
   zoom pill, 100% = no entry), the align spot for all maps in
   `linkkit:align` (choosing one MOVES boxes, an undo step), and a
   frame's scroll in gauntlet's `gauntlet:scroll` (`src/canvas/storage.ts`,
   restored by `stone:scroll-to`). The owner said to report this before
   changing anything. Also: the pill's minimum is 50%, too little for a
   wide map at 481 px. Proposal given: a session-only fit zoom (never
   written to `linkkit:zoom`), used when the map has no remembered zoom,
   below 50% if needed; the pill (and a remembered zoom) wins. Test
   written: Linkkit `e2e/fitview.e2e.ts` (19-box tree, reload at 957x910
   and 481x910, every box inside the canvas, stored map byte-identical);
   fails on v0.0.104 (11 of 19 off screen at 957x910); `test.fixme` until
   the fix.
2. Stale linked name: INVESTIGATED, nothing changed. The real case
   ("Party", map ZX4KCqADxR) is a CARD: stored box "Snacks", board card now
   "i changed this it was SNACKS again". Stored box names are read only
   through `openLinked` (persistMap.ts:716), so display, export
   (`mapsForExport`, mapStore.ts:607), automatic backup (autoBackup.ts:176),
   frames and other tabs all get the board's names. Only a map's OWN name
   could lag (board renamed in Boardkit; not the case in the owner's data):
   read raw by Linkkit's map list/search (`loadRegistry`, mapStore.ts:624),
   `boardLinks` (persistMap.ts:546, "Linked to 'X'" in "Map from a Boardkit
   board…") and gauntlet `src/domain/sources.ts:35` (widget names, Add
   stone list, Overview). Owner decides.
3. Header test: `e2e/header.e2e.ts` also runs a tree with a box selected
   ("+" enabled), 481-1400 px. Passes local + live.
4. Tips: the hint under Linkkit's header is behind a "Tips" toggle, open
   from 700 px, closed below; the user's choice (`linkkit:ui-prefs`,
   `{ "tips": "open"|"closed" }`) wins, try/catch, never map data. Linkkit
   `e2e/tips.e2e.ts` (2 tests, incl. storage blocked).
Results: Linkkit unit 958 pass, build + lint clean (2 old lint warnings).
Local `node scripts/local-e2e.mjs`: gauntlet 71 pass + 1 FAILED
(`fullpage.e2e.ts:314`, a Boardkit board widget not visible in 5 s; passed
13/13 on rerun: flaky under load), incl. the 5 real-data tests; Linkkit 18
pass, 1 skipped (fitview). Live: Linkkit 18 pass, 1 skipped; gauntlet 67 pass, 5 skipped (real
data: local only).

## Earlier (2026-10-19): Linkkit opening is read-only (Linkkit v0.0.102)

Owner's task: opening a map in Linkkit must never change or save box
positions; bracket layout deterministic; window size never changes saved
positions (a smaller window shows part of the map, as on the whiteboard).
Fixed in Linkkit (its repo, `main`). Causes found (all three wrote on
open, all three fixed):
1. `MapCanvas` laid every saved bracket out again once per open
   (`refitBracket`), page size from the window. Now a bracket is laid out
   again only after an edit while it is open (a name, a result, rounds
   hidden/shown), and always in the same room (`layoutRoom`: the content's
   own size, top-left), so positions and page are the same in any window.
2. The "keep a grown box on the page" effect treated every box as
   "resized" the first time it was measured after opening, so any box past
   the window's edge was pulled in and saved (14 of the owner's 18 maps at
   half width; kqdHATDCm4 at 1366x768). Now only boxes the user changed or
   added (`resizedByEdit`).
3. A map linked to a board saved the board's newer names on open
   ("Party": "Snacks" renamed in Boardkit). Now it shows them and stores
   them with the next edit's save.
Also: Linkkit now runs on previews of this site (`isPreviewAddress`, as
Boardkit), with its automatic folder backups off there.
Tests: real data `e2e/realdata.e2e.ts` "opening each Linkkit map at
WxH changes no stored map, not one byte" (3 sizes; every map opened in
Linkkit and in a frame, the bracket "Untitled" reopened 4 more times;
failed on the old Linkkit at every size). Linkkit `e2e/readonly.e2e.ts`
(throwaway bracket + tree, reload/reopen at 3 sizes, bracket re-laid out
at half width = the wide layout; failed on the old code). Unit:
Linkkit `page.test.ts`, `persistLinked.test.ts`, `address.test.ts`.
LIVE (Linkkit a03ad3a, gauntlet a93e50d). Results: local `node scripts/local-e2e.mjs` gauntlet 72 + Linkkit 15 pass (incl. 5 real-data); live: gauntlet 67 pass / 5 skipped (real data: local only), Linkkit 15 pass; phase-2 preview: readonly.e2e passes, and backup.e2e x2 + canvas "add stones" (the 3 that could not run on previews) now pass there.
FIXED (Linkkit v0.0.103, `029d2bf`, LIVE): at 957 px Linkkit's "+" covered
"Switch map". Cause: the header was one non-wrapping row needing ~1064 px;
below that the map switcher shrank to 0 px and its chevron overflowed
under "+" (greyed out = opacity 0.5 = painted on top), and the right-hand
buttons ran off the window. The header now wraps. New Linkkit
`e2e/header.e2e.ts` (every header button on screen and clickable, "Switch
map" opens, 481-1400 px; failed on the old live build), and
`readonly.e2e.ts` no longer widens the window to clean up. Live: Linkkit
e2e 16/16 pass.

## Earlier (2026-10-19): phase 2 is LIVE (owner's OK, 2026-10-19)

LIVE: Boardkit `main` fast-forwarded to `whiteboard` (`1a9f283`, v0.0.97,
deployed); gauntlet `main` = `phase-2` merged (`f38e496`, deployed).
`npx playwright test` against gauntlet-home.vercel.app: 67 pass, 4
skipped (real data: local only). NEXT: the owner's next round (below);
Linkkit position findings (Real-data check) are the owner's call. Branches
`phase-2` and Boardkit `whiteboard` stay (not deleted).

### How it got here: phase 2 go-live round

Owner (2026-10-19): phase 2 passed the hand test; `fullscreen-page` kept,
with fixes. This round, in order: (1) fullscreen fixes, merge into
`phase-2`, delete the branch, test with the owner's real backup; (2) no
board background on the whiteboard; (3) go-live prep, then STOP before
merging anything into `main` of either repo. All done; nothing merged into
any `main`. Preview: https://gauntlet-home-git-phase-2-alexlcbrancos-projects.vercel.app/whiteboard/

NAMING (owner): things placed on the whiteboard (Boardkit boards, Linkkit
maps, ...) are "widgets", not "stones", in comments, docs and here. Done
in comments/docs; identifiers, the home page's UI text ("+ Add stone") and
the embed protocol's message names (`stone:ready`, ...) keep their names.

### 1. Fullscreen, Excalidraw-style — DONE, in `phase-2` (merge `c08c514`; branch `fullscreen-page` deleted, local and GitHub)
- The page (`pageBox`, `src/pages/camera.ts` `pageForWindow`,
  `keepFilled.ts`) is at least the window's size at 100% and as big as its
  content. A smaller window (e.g. snapped to half the screen) keeps the
  zoom and the content's size and place on screen (tldraw keeps the camera
  on a resize); you pan (hand tool, wheel, Space+drag) to the rest, and
  panning stops at the page's edges. As big or bigger window: the page
  fills it, no bars. Resizing never changes the zoom or moves content.
  Zoom out stops where the page still covers the window (`coverZoom`, only
  below 100% on a page bigger than the window both ways). A page opens at
  100%, top-left. 100% = one page unit per screen pixel (the label is
  `zoom x 100`, no longer relative to a "fill" zoom).
- Edge wall (`src/pages/edgeWall.ts`): while dragging, the dragged item
  (shape, picture, board widget, multi-selection) stops at the page's edge
  and slides along it; a resize handle stops at the edge (free resize:
  the handle is held at the edge; locked aspect, e.g. a board or picture:
  the furthest size that fits); a line's end and a pen stroke stop at it
  while drawing. tldraw has no hook for this: the select tool's Translating
  and Resizing states are wrapped on the editor's instances, inside
  tldraw's "ignore changes" block. `keepInside.ts` still pulls back
  anything else (paste, arrow-key nudge) after the pointer is up.
- Tests: `e2e/fullpage.e2e.ts` (13): no bars at 1915x910/1366x768; empty
  page follows the window, zoom kept on every resize; 1915x910 -> half
  width -> quarter: zoom 100%, content not moved/resized, still at the same
  screen place, wheel/Space+drag/hand pan reach every edge and stop there,
  back to full size = the original camera exactly; old 1920x1080 content
  at 5 window sizes; two tabs; dragging past each of the four edges at
  1915x910 and at half width (inside the page at every step, reaches the
  edge, slides, no jump on the drop), a multi-selection (keeps its shape),
  a picture and a board widget, resizing (rectangle on 3 handles, board,
  multi-selection), drawing a rectangle/pen stroke/line past the edge.
  Unit: `camera.test.ts`.
- Linkkit maps aren't on the whiteboard yet (phase 3); the wall is generic
  shape code, so they'll get it too.

### Real-data check — DONE (owner's backup, read at run time)
`e2e/realdata.e2e.ts` restores the owner's backup file
(C:\Users\alexc\Downloads\gauntlet-backup-2026-10-19-1606.json, read from
that path at run time; never copied, committed or uploaded) through the
`/backup/` page's "Restore from a backup file…" in a fresh local browser,
then checks: the whiteboard (2 pages, 22 shapes incl. 4 pictures) at
1915x910, half width and 1366x768: every shape's position, size and
props unchanged, pictures load, 100%, no bars, the page covers every
shape, panning reaches the far corner, the edge wall on a real shape
(Ctrl+Z puts it back); all 11 Boardkit boards in Boardkit and as
whiteboard widgets with every list and card (collapsed lists counted from
their strip), records unchanged, the 1 background picture kept; all 18
Linkkit maps open without one byte of stored data changing (see NOW).
Skipped when the file
isn't there or the site isn't localhost. Run:
`node scripts/local-e2e.mjs gauntlet e2e/realdata.e2e.ts`.
FINDINGS (FIXED 2026-10-19, see NOW): opening a map in Linkkit saved
position changes. (a) A bracket map is laid out again on every open (its
`refitBracket`: positions and page size follow the window); the owner's
"Untitled" bracket (u6GU4wE337, 15 boxes) moves every box even in a window
the size it was saved in. (b) At 1366x768 one box of the tree map
kqdHATDCm4 moves (y 774 -> 732). Nothing is lost. Also seen, expected: a
map linked to a board takes box names from the board ("Snacks" -> the
board's newer title).

### 2. Board background on the whiteboard — DONE (Boardkit `6fb82fd`, whiteboard branch)
Boardkit `src/app/whiteboard/WhiteboardBoard.tsx`: no `BoardBackdrop`, no
panel colour; the lists, the board title (gauntlet's `.gb-name`) and
"+ Add a list" sit on the whiteboard's own background; a background set in
Boardkit is ignored there; standalone Boardkit unchanged. The board is
still selected/moved/resized as before (tldraw's hit area is the whole
box). e2e in `e2e/boards.e2e.ts`: "no panel behind the lists ..." (failed
on the old code: board background rgb(20,22,27)), "the board is selected
and moved by pressing the empty space between its lists", "standalone
Boardkit still shows a board's background".

### 3. Go-live prep — DONE, WAITING for the owner's OK
- `main` merged into `phase-2` (`3da2016`): phase-2's own `/backups/` page
  (`snapshot.ts`, `store.ts`, `BackupsPage.tsx`, `backups/`, its e2e) is
  gone; the live `/backup/` page and its automatic backups are taken as
  they are live (same database `gauntlet-auto-backups`, so backups kept
  before are still listed). The whiteboard's main menu "Backups" opens
  `/backup/`; the home page keeps its live "Backup" link. e2e
  `auto-backup.e2e.ts` "the whiteboard keeps backups by itself too, its
  Backups menu item opens /backup/, and backups kept before are still
  listed there".
- Boardkit: local folder back on `whiteboard`; Boardkit `main` merged into
  it, v0.0.97 (`1a9f283`), pushed. It contains `main`, so merging it into
  Boardkit `main` is a fast-forward. Boardkit build + 201 unit tests pass.
  gauntlet pins `1a9f283` (package.json, codeload tarball).
- Go-live steps, ONLY on the owner's OK: (1) Boardkit:
  `git checkout main && git merge --ff-only whiteboard && git push` (live
  Boardkit v0.0.97); (2) gauntlet: `git checkout main && git merge
  phase-2 && git push` (live site); (3) run the whole e2e against
  gauntlet-home.vercel.app; (4) tell the owner.
- Test results: (2026-10-19, after the last merge and pin) `npm test` 80 unit + 5
  proxy pass, build + lint clean; `node scripts/local-e2e.mjs` 71 + Linkkit
  14 pass (incl. the 4 real-data tests). On the phase-2 preview 63 pass, 4
  skipped (real data: local only), 3 can't run there (backup.e2e x2 and
  canvas "add stones": they make a Linkkit map; the known preview limit),
  1 failed and was fixed (`6493a08`: the picture/board drag test pressed the
  wrong widget where the two overlapped; now passes on the preview and
  locally). Boardkit: build, 201 unit pass; `npm audit` 7 high (shadcn CLI,
  left as is).

### Questions the owner asked (answered 2026-10-19)
- "Card images" in the backup report: wrong. Boardkit cards have no
  pictures. The pictures in Boardkit's IndexedDB (`boardImage:<id>`) are
  BOARD BACKGROUND pictures (the owner has 1, on the board "example"). The
  words came from phase-2's old `snapshot.ts` (now deleted); README and the
  backup page now say "background pictures". The backup also keeps the
  whiteboard's own pictures (tldraw's IndexedDB).
- Is "100%" accurate? Yes now: 100% = one page unit per screen pixel
  (`zoomPercent(zoom) = round(zoom x 100)`). Before, 100% meant "the page
  fills the window", which on a page bigger than the window was really a
  zoomed-out view.

### NEXT ROUND — recorded, NOT started (owner, 2026-10-19)
- "New board": DONE 2026-10-20 (see NOW). "New map" waits for phase 3:
  Linkkit maps can't be on the whiteboard before then.
- Boardkit: cards can have images (not in Boardkit today, not even on its
  site). Build it in Boardkit itself, so it works on the site and inside
  the whiteboard.
- Boardkit `npm audit` (7 high, in the shadcn CLI): leave as is; revisit
  only if we add new shadcn components.

Preview limits (not bugs of this build): /boardkit and /linkkit on a
preview are the LIVE Boardkit and Linkkit (each one's `main`); Linkkit
runs on previews since v0.0.102 (it showed its "moved" notice before, so
tests that make a Linkkit map couldn't run there); the real-data test runs
only locally.


## Earlier (2026-10-19): parity + backup on `phase-2` — hand test PASSED (owner)

BOARDKIT CRASH FIX: LIVE (owner, 2026-10-19). Boardkit `main` `7815ec7`,
v0.0.96: the top-edge drop fix (c4af6dc + 1e3a413) AND the drag-save fix
(5d8d004 + 0108856: a card moved into another list and dropped there was
shown moved but never saved), which that drop also needs to land. Crash
on live before the fix: the whole Boardkit page went blank; nothing was
lost but that one move (saves run 400 ms after each edit, outside React;
a reload showed everything, the card back in its old list). Parity
"C11: a card dropped on the top edge ... Boardkit itself too" now passes
on the phase-2 preview against the live Boardkit. Boardkit's `whiteboard`
branch has the same changes; merge Boardkit `main` into it before its own
merge (conflicts in DragContext.tsx/package.json: keep whiteboard's, v0.0.96+).
(DONE 2026-10-19: merged, v0.0.97, see NOW 3.) Boardkit `npm audit`: 7
high, all in the shadcn CLI (dev tool); owner: leave as is (NEXT ROUND).

SPEED CHECK: `e2e/perf.e2e.ts`, Playwright project "perf", the teardown
of the main suite (runs after every other e2e, also when some failed, one
worker; a filtered run also runs it). Limits in whole screen refreshes
with half a refresh of margin (median <= 2, p95 <= 4 refreshes): it had
failed alone too, the old limits sat on refresh steps. 10/10 isolated
runs pass. Note: Boardkit's real components are heavier than the old
copy (zoom p95 3 refreshes, was 2).

BACKUP: phase-2 now uses main's live /backup/ page (see NOW, 3).

Vercel now installs with `npm ci` (vercel.json): with plain `npm install`
it kept a cached Boardkit (every pin says 0.0.95), so the preview ran old
Boardkit code and still crashed.


### The owner's request (2026-10-19)

Owner's message (summary): the whiteboard board is a stripped-down copy.
Rule from now on: FULL PARITY WITH BOARDKIT'S BOARDS, except Boardkit's
app-level toolbar (undo/redo, zoom, search, shortcuts dialog, copy board,
download board) — those stay off the board; any the whiteboard lacks go in
"Whiteboard-level ideas" below. Specific failures: (1) a card disappears
while dragged to another list; (2) Enter on an empty composer must add a
blank card at once; (3) card buttons ▤ ○ → missing; (4) list header count,
‹, ▤, ⧉, ○, × missing. Also: write the full control inventory here, make
every item work, an automatic test per control, say why if something can't
work. Then the backup of the real Boardkit + Linkkit data (automatic,
simple restore, restore tested automatically). Work on `phase-2` only, do
NOT go live, update the preview link, then STOP and tell the owner.

Approach chosen (why: a copy will always drift; Boardkit's board is ~5,000
lines of UI + a 1,100-line store with merge/recovery logic): the whiteboard
runs **Boardkit's own code** — its `ListColumn`, `CardItem`, drag context,
menus, store — imported as an npm git dependency from the Boardkit repo
(branch `whiteboard`, pinned commit; NOT Boardkit's `main`, so the live
Boardkit is untouched until go-live). Boardkit changes needed (on its
`whiteboard` branch): selectors read the store from a React context
(default: Boardkit's own store, so Boardkit itself is unchanged), and a way
to open a given board in the store at runtime (embed mode, which already
exists for one board per page). The board being edited uses Boardkit's real
store; the others are drawn by the same components from read-only stores.
`src/boards/record.ts`, `store.ts`, `looks.ts`, `BoardView.tsx` (the copy)
are replaced.

### Parity work — status

DONE (on `phase-2` + Boardkit branch `whiteboard`, pinned in package.json
as a codeload tarball URL — npm git deps resolve to git+ssh, which Vercel
can't fetch):
- The whiteboard board is Boardkit's own code (`src/boards/boardkit.ts`,
  `BoardShape.tsx`; Boardkit `src/app/whiteboard/`). Old copy deleted.
- Owner's 4 problems fixed: card follows the pointer while dragged (overlay
  drawn at page top level, scaled; sortable transforms divided by scale),
  Enter on empty composer adds blank card, card buttons ▤ ○ → ×, header
  count ‹ ▤ ⧉ ○ × all present (Boardkit's own components).
- List resize/auto-fit correct at any zoom (`boardScale`).
- Boardkit bug found and fixed (also affects LIVE Boardkit, fix only on the
  `whiteboard` branch so far): a card dragged into another list and dropped
  without a final reorder (e.g. into an empty list) was shown moved but
  never saved. Test `store/dragSave.test.ts` (failed before the fix).
- Events: inside the board being edited, pointer/key events are marked
  handled for tldraw (not stopped), right-click stays Boardkit's.
- `e2e/parity.e2e.ts`: 15 tests; 11 pass on the dev server.

DONE 2026-10-19 (second session), was "HALF-DONE / BROKEN":
1. Clicks on Boardkit's menus, panels, dialogs and selection bar did
   nothing / ended editing. Real cause (the old guess, tldraw's
   `handleBlurOnPointerDown`, only runs with `?tldraw_preserve_focus`):
   those are React portals, and React sends their events up the React
   tree through the board into tldraw's canvas handlers; tldraw took
   pointer capture on its canvas, so the menu item never got its click.
   Fix: `portalEventsHandled` in `BoardShape.tsx` marks pointer/click/
   touch events coming from outside the board's DOM as handled, so
   tldraw's canvas skips them. NOT stopPropagation: React's also stops
   the native event at React's root, which broke Boardkit's document
   listeners (Escape in the customise panel, the drop of a dragged card).
   Also: Escape that closes a Boardkit menu/panel no longer ends editing
   (`boardkitOverlayOpen`).
2. Esc during a pointer drag: Boardkit marks the lifted copy
   `data-boardkit-lifted` (Boardkit `f5a650d`), `boardkitDragging()` checks it.
3. Parity test 1 hovers the card before "Customise card".
4. `e2e/boards.e2e.ts` uses Boardkit's DOM (`[data-boardkit-board]`,
   `section[data-list-id]`, `article[data-card-id]`) and waits for saves.
5. NEW BUG FOUND by (4) and fixed: dropping a card on the top edge of
   another list's first card crashed the board ("Error", React #185): the
   card flipped between the two lists on every render (nearest-centre
   collision; on the scaled board moved cards measure off by the scale).
   Boardkit `c4af6dc` (branch `whiteboard`, pinned): with a pointer, a card
   crosses only into the list whose column the pointer is in. Changes
   Boardkit itself too (on merge to its `main`: bump its version). Test:
   parity "C11: a card dropped on the top edge ..." (whiteboard AND
   Boardkit itself; failed on the old code).
6. Dev tip: after `node scripts/sync-boardkit.mjs` restart the dev server
   (Vite doesn't pick up node_modules changes despite the watch setting).
   `local-e2e.mjs` joins its arguments into a shell line: use
   `file:line`, not `-g "a|b"`.

BACKUP: BUILT on `phase-2` (2026-10-19), NOT live. `src/backup/`
(README row), page `/backups/` (link on the home page toolbar and in the
whiteboard's main menu). Backs up every `boardkit:`/`linkkit:`/`gauntlet:`
localStorage key + Boardkit's and Linkkit's IndexedDB `kv` stores (images,
folder link) into IndexedDB `gauntlet-backups`: 3 s after opening `/`,
`/whiteboard/` or `/backups/` and every 10 min, only if changed; keeps the
newest 30 + one a day for 90 days. "Restore this" asks first, backs up the
current data ("Before a restore"), then writes the backup back (records
with a `rev` get rev above the current one so open tabs adopt them).
Download as a .json file / "Restore from a file" (images inline; the
folder link can't go in a file). It never creates the apps' databases.
Tests: `src/backup/snapshot.test.ts` (10), `e2e/backup.e2e.ts` (5: auto
backup on the home page, wipe, restore, Boardkit/Linkkit show it; file
round trip; rev; no stray databases; links). It only protects data on an
address where the new build runs: real data is protected once this is
live (owner's go-live condition (2)). Original plan was: gauntlet `src/backup/` — automatic
snapshots of every `boardkit:*`/`linkkit:*` localStorage key (and Boardkit's
image IndexedDB) into a separate IndexedDB on each load of / and /whiteboard
and every ~10 min while open (keep recent + one per day), a "Backups" page
listing them with one "Restore this" button (it first snapshots the current
state), download/restore from a file; e2e: seed, back up, wipe, restore,
compare. Note: the folder at OneDrive/Desktop/boardkit-backups has only one
file (2026-10-06): Boardkit's own folder auto-backup is not running for the
owner. Then update the preview link and STOP for the owner's re-test.

### Boardkit board inventory (source: Boardkit `whiteboard` branch, b80beb8)

Every control, menu, shortcut and gesture on Boardkit's boards, lists and
cards. "Kept" = on the whiteboard board (works, through Boardkit's own
code). Test column: the e2e in `e2e/parity.e2e.ts` that checks it.

**Board**
| # | Control | Where in Boardkit | Whiteboard |
|---|---|---|---|
| B1 | "+ Add a list" composer (Enter adds, blank allowed, keeps open) | `BoardCanvas` AddListSlot | kept |
| B2 | Drag a list by its header to reorder | `DragContext` | kept |
| B3 | Marquee: drag on empty board area selects cards (Shift adds), click empty clears | `useMarqueeSelection` | kept |
| B4 | Selection bar: count, Copy, Number emphasis, Highlight colour + style, ↺ reset, × let go | `SelectionBar` | kept |
| B5 | Background colour / image | `BoardBackdrop` | NOT on the whiteboard (owner, 2026-10-19): no panel or background behind the lists there; Boardkit itself still shows it |
| B6 | Read-only board saved by a newer Boardkit | `inert` rail | kept |

**List header** (left to right)
| # | Control | Whiteboard |
|---|---|---|
| L1 | keep/maybe/cut status badge (set in Linkkit) | kept |
| L2 | list icon | kept |
| L3 | title: click to rename (blank allowed) | kept |
| L4 | card count (or number range when numbering continues) | kept |
| L5 | ‹ Collapse list (and click the strip to expand; strip is a drop target) | kept |
| L6 | ▤ thots for every card: hidden → pregame → postgame | kept |
| L7 | ⧉ Copy list as image | kept |
| L8 | ○ Customise list: colour (palette, custom picker, recent colours), icon, numbers format (plain/roman/letters/#/01/hidden), checks on/off, thots single/double, numbering restart/continue | kept |
| L9 | × Delete list (asks first; goes to trash) | kept |
| L10 | Right-click header (or strip): Collapse/Expand, Duplicate list, Continue numbering, Check circles, Just one thots box, Move/Copy list to another board, Delete list… (collapsed) | kept |
| L11 | Right edge: drag to resize (Alt every list, Shift match), double-click to fit (Alt all, Shift copy width) | kept |
| L12 | "+ Add a card" composer: Enter adds a card, **Enter on empty adds a blank card at once** and stays open | kept |
| L13 | "Paste N cards" / × cancel paste (after Copy) | kept |
| L14 | "List is full · 50 cards max" note | kept |

**Card**
| # | Control | Whiteboard |
|---|---|---|
| C1 | number (format + emphasis from list/card) | kept |
| C2 | check circle: click cycles marks | kept |
| C3 | keep/maybe/cut badge, cut cards faded | kept |
| C4 | title: click to rename; right-click selected text → Move to thots | kept |
| C5 | right-click card toggles its thots | kept |
| C6 | thots row: ▾ label hides, ⇄ flips pregame/postgame, text editable, links clickable | kept |
| C7 | → Move or copy card to another board (menu: board → list) | kept |
| C8 | ▤ show/hide thots | kept |
| C9 | ○ Customise card: colour, highlight colour + style, card type (normal/divider/note…), number emphasis | kept |
| C10 | × Delete card (to trash; asks when trash is full) | kept |
| C11 | Drag a card within / across lists, onto a collapsed strip; **the card follows the pointer the whole time**; Esc cancels | kept |

**Keyboard** (Boardkit's shortcut registry, while the board is edited)
| # | Keys | Whiteboard |
|---|---|---|
| K1 | Ctrl+Z / Ctrl+Shift+Z undo/redo board edits | kept |
| K2 | Ctrl+C copy selected cards, Ctrl+V paste into list under pointer | kept |
| K3 | Esc: clear selection, then copied cards (then, on the whiteboard, ends editing) | kept |
| K4 | Card: arrows move focus, N / Shift+N new card below/above, E or F2 rename, T thots, Delete to trash | kept |
| K5 | List header: ←/→ focus lists, ↓ first card, D duplicate, C collapse | kept |
| K6 | Space + arrows: keyboard drag (dnd-kit) | kept |

**Excluded (owner): Boardkit's app toolbar and header** — undo/redo
buttons, zoom (− 100% +), search (Ctrl+K), keyboard-shortcuts dialog (?),
copy board as image, download board (PNG/PDF); also the page header (board
switcher, theme switch, trash panel) and version badge.

### Whiteboard-level ideas (from the excluded Boardkit tools; for later, not built)
- W1 Search across every board/map on the whiteboard (Boardkit's Ctrl+K).
- W2 Download / copy a page (or selection) as PNG/PDF (Boardkit's copy and
  download buttons).
- W3 Keyboard-shortcuts help listing the whiteboard's and the boards' keys.
- W4 (dropped, owner 2026-10-19) Board backgrounds aren't shown on the
  whiteboard at all; set and seen in /boardkit only.
- W5 Restoring deleted cards/lists (Boardkit's Trash panel, in its header):
  use /boardkit for now.

**Previews open without a Vercel login (2026-10-19, owner's request).**
Phase 2 preview for the owner's hand test: https://gauntlet-home-git-phase-2-alexlcbrancos-projects.vercel.app/whiteboard/
(it follows the latest push to `phase-2`). Vercel Authentication is off for
project `gauntlet-home`; turn back on with
`vercel project protection enable gauntlet-home --sso`. A preview is its own
address: it has none of the owner's real boards; Boardkit runs there
(v0.0.95, with automatic backups off) so test boards can be made at
<preview>/boardkit/. Linkkit still shows its "moved" notice on previews
(not needed for phase 2).

**Before phase 2 goes live (owner, 2026-10-19), BOTH:** (1) the owner has
tested it by hand; (2) the owner's real Boardkit AND Linkkit data on
gauntlet-home.vercel.app has a backup the owner can restore. Backup BUILT
on `phase-2` (see NOW); it protects the real data once it runs on main. The old home page (/) stays; revisit after
phase 3.

**Nothing is broken on the live site.** The home page (/) is untouched.

**tldraw key is a temporary evaluation key, expires Nov 1 2026; swap for
the permanent hobby key when it arrives.** Added 2026-10-18.
- Where it's stored: Vercel project `gauntlet-home` → Settings →
  Environment Variables → `VITE_TLDRAW_LICENSE_KEY` (Production and
  Preview). Not in the repo. `src/whiteboard/Whiteboard.tsx` reads it at
  build time (`import.meta.env.VITE_TLDRAW_LICENSE_KEY`).
- How to swap it: in that Vercel page, edit `VITE_TLDRAW_LICENSE_KEY` and
  paste the hobby key (both environments), then redeploy (Deployments → the
  latest Production one → Redeploy). Vite bakes the key into the build, so
  it only takes effect after a redeploy. Or from this folder:
  `vercel env rm VITE_TLDRAW_LICENSE_KEY production`, then
  `vercel env add VITE_TLDRAW_LICENSE_KEY production` (paste the key), same
  for `preview`, then `vercel redeploy https://gauntlet-home.vercel.app --target production`.
- Check: `BRIDGE_SITE=https://gauntlet-home.vercel.app npx playwright test e2e/whiteboard.e2e.ts`
  (the "license is accepted" test). The evaluation key shows no "made with
  tldraw" watermark; the hobby key will, and the watermark test then checks
  the page arrows don't cover it.
- Live was redeployed with the key from the same phase 1 build (no phase 2
  push): all 10 whiteboard e2e pass live.

**Branches (2026-10-18, owner's instruction):**
- `main` = the live site (a push deploys it): phase 1 + its fixes only.
- `phase-2` = all phase 2 work. Push it often (`git push origin phase-2`)
  so nothing exists only on one computer. Vercel only makes a Preview for
  it. NEVER push phase 2 to `main` until the owner says it may go live.
- `phase-2` has every phase 1 fix (merged from `main` 2026-10-18). If a
  phase 1 fix lands on `main` later, merge `main` into `phase-2` again.

## Current phase: 2 (Boardkit as a live object), on branch `phase-2` — DONE 2026-10-19, hand test PASSED (owner), go-live prepared (see NOW)

Phase 2 started 2026-10-18. Owner chose: the board object reads and writes
Boardkit's own record (PROJECT.md, DECISIONS: three phase 2 entries). Code
is in `src/boards/` (see `src/README.md`). All on branch `phase-2` (pushed);
the live site has phase 1 only.

### Phase 2 plan (the task list), with status
1. DONE — Read PROJECT.md/HANDOFF.md, ask the owner where board data lives
   (answer: stays shared with Boardkit).
2. DONE — Pure board record ops + unit tests: `src/boards/record.ts`
   (read Boardkit's `boardkit:board:<id>` v2 record, rename card/list, add,
   move, trash, undo changes, card numbers; keeps every unknown field,
   rev + 1 per write), `record.test.ts` (18 tests).
3. DONE — Store: `src/boards/store.ts` (localStorage + `storage` events,
   edits, per-board undo/redo), `store.test.ts` (5 tests).
4. DONE — tldraw board shape + in-place editing: `BoardShape.tsx` (shape
   `boardkit-board`, props boardId/w/h/scale, aspect-locked corner resize
   scales the whole board, box follows content, never past the sheet:
   `fit.ts` + `fit.test.ts`), `BoardView.tsx` (draws lists/cards in
   Boardkit's dark look; double-click/Enter to edit: click title renames,
   drag moves a card, x trashes, "+ Add a card"; Ctrl+Z/Ctrl+Shift+Z while
   editing undo card edits), `boards.css`.
5. DONE — Board picker on the toolbar: `AddBoard.tsx` (button "Board"
   right of the toolbar, lists `boardkit:registry`, places the board in
   the middle of the current page, selected). Wired in
   `src/whiteboard/Whiteboard.tsx` (`shapeUtils`).
6. IN PROGRESS — e2e, build, push, HANDOFF:
   - DONE: `e2e/boards.e2e.ts` (5 tests: place board, corner scale + undo,
     rename/add/move/delete + undo/redo + Boardkit shows it, Boardkit's
     edits show live + deleted board notice, box select + lasso). All 5
     passed against the dev server:
     `BRIDGE_SITE=http://localhost:<port> npx playwright test e2e/boards.e2e.ts`.
     `npm test` passes (66 unit + proxy tests), `tsc -b` clean.
   - Before the pause `node scripts/local-e2e.mjs` passed in full (18 here
     + 14 Linkkit).
   - NO push to `main` (owner, 2026-10-18): phase 2 stays on `phase-2`.
7. DONE (2026-10-18) — Merge `main` (phase 1 fixes + the two
   re-test decisions) into `phase-2`:
   - DONE: conflicts resolved (HANDOFF.md, PROJECT.md, src/README.md,
     e2e/whiteboard.e2e.ts: kept both sides; Whiteboard.tsx:
     `shapeUtils = [...styleShapeUtils, BoardShapeUtil]`).
   - After the merge `tsc -b` clean, `npm test` 77 pass, whiteboard +
     boards e2e 24 pass against the dev server (boards.e2e needed no
     change). Committed and pushed to `phase-2`.
8. DONE — Finish phase 2 against PROJECT.md section 6 ("resize from
   the corners, edit cards in place, my existing boards move over"), fix
   the known gaps below that block real use, then tell the owner what to
   try by hand (PROJECT.md rule 3) and STOP.
   - DONE: the Board button is now a toolbar tool (`boardToolItem` +
     `BoardPicker` in `src/boards/AddBoard.tsx`), after Frame. It had sat
     on its own row under the toolbar after the merge, over the style
     panel, and went off-screen in narrow windows. The toolbar shows as
     many tools as fit (`src/whiteboard/toolbarFit.ts`), the rest in its
     overflow menu (Board then is `tools.more.board`). e2e "the Board
     button is on the toolbar's row at any window width".
   - DONE: a board shows Boardkit's card looks, so it reads like the
     screenshot the owner pastes today: number formats (roman, letters,
     #, 01) and emphasis (badge, ring, bold, muted), highlights (ring,
     outline, dashed, double, bar, pulse), check circles in lists with
     checks, keep / maybe / cut badges, cut cards and cut lists faded.
     `src/boards/looks.ts` (pure, `looks.test.ts`), drawn in
     `BoardView.tsx`, `boards.css`. Display only (checks can't be
     clicked on the whiteboard yet). e2e "a board looks as in Boardkit".
   - DONE: speed check, e2e "a big board (8 lists, 240 cards) stays
     smooth": dragging it and zooming, median frame 16.7 ms (60 fps),
     95th percentile 33 ms, no long tasks (dev server, headless Edge).
   - DONE 2026-10-19: full `node scripts/local-e2e.mjs` passed (30 here +
     14 Linkkit), `npm test` 88 pass, build clean, `npm audit` 0.
     Vercel built the `phase-2` Preview (success). The Preview sits
     behind Vercel's login and is its own origin, so it has none of the
     owner's boards (they live in gauntlet-home.vercel.app's browser
     storage); a board made at <preview>/boardkit/ shows there.
   - Reported to the owner what to try by hand (2026-10-19). WAIT.
9. DECIDED 2026-10-19 (PROJECT.md DECISIONS) — (a) goes live only after
   the owner's hand test AND a restorable backup of the real Boardkit +
   Linkkit data (to build next, before any go-live); (b) the home page
   stays until after phase 3.
10. DONE 2026-10-19 — Preview without login for the owner's hand test (see
   top). Boardkit needed a change: it showed "moved" on every address but
   gauntlet-home.vercel.app, so previews had no Boardkit. Boardkit
   v0.0.95 (`85fa689`, its repo): `isPreviewAddress` runs the app on
   `gauntlet-home-…-alexlcbrancos-projects.vercel.app`, automatic folder
   backups off there (unit tests). After it deployed, boards + whiteboard
   e2e passed on the preview (27, incl. the tldraw key); live still
   phase 1 (whiteboard + canvas e2e 22 pass live, no Board button).
11. NEXT — wait for the owner's hand test. Then the backup of the real
   data (decision (a)), then go-live only on the owner's word.

### Bugs found by the e2e and fixed (phase 2)
- Escape in a card's text field also ended editing the board: tldraw
  listens for keys natively on its container, before React. The field now
  stops keys natively and reads Enter/Escape itself.
- Escape after a text field or the x button went away did nothing: focus
  fell to the page body, out of tldraw's reach. Fields hand focus back,
  board buttons don't take focus, and Escape on the body ends editing.

### Known gaps (phase 2)
- Picking single cards with lasso/box select is deferred to phase 4
  (DECISIONS).
- Background images and thots aren't drawn (DECISIONS).

## Phase 1 (done, live on `main`)

### Phase 1 fixes from the owner's hand test (2026-10-18) — ALL DONE, LIVE

The owner tested phase 1 by hand on the live site. Fix ALL of these before
continuing phase 2. Tick each off here as it's fixed; add automatic tests
where possible.

KEEP: the yellow, and tldraw's colours in general (prettier than Excalidraw's).

- [x] 1. Font size: text can't be made smaller. Add sizes smaller than the
      current smallest.
- [x] 2. The colour/style menu doesn't go away. It should close when nothing
      is selected or on a click elsewhere, like Excalidraw.
- [x] 3. The page loads zoomed to 79% with empty space around it. On load the
      page must fill the window exactly; that is "100%".
- [x] 4. No "start from scratch". Add "clear page" to the main menu (like
      Excalidraw's "Reset the canvas"), with a confirmation before it wipes
      anything.
- [x] 5. Copy Excalidraw's layout: main menu top-left, tool toolbar
      top-center, zoom + undo/redo bottom-left, page arrows bottom-right.
- [x] 6. Make the style panel (appears on selection: colours, stroke, fill,
      font…) look and work like Excalidraw's.
- [x] 7. At 100% you can still pan and see empty space outside the page.
      Seeing anything outside the page must be impossible. Panning is only
      allowed when zoomed in, and only within the page's edges.
- [x] 8. While dragging things, Excalidraw shows a rectangle outline around
      what's moving. Add it.
- [x] 9. Shapes with text: only the outline can be coloured. Need the
      BACKGROUND (fill) colour and the TEXT colour inside, set separately.
- [x] 10. CHECK (owner unsure): dragging may feel less smooth than
      Excalidraw. Compare; fix if there's a real difference, tell the owner
      if there isn't.
      RESULT: no measurable difference. `scripts/drag-feel.mjs` (40 shapes,
      a 2 s drag) on the new build, the old live site and excalidraw.com:
      all a steady 60 fps (median 16.7 ms a frame, worst under 18 ms), no
      long tasks, and the dragged shape keeps up with the pointer every
      frame. A felt difference may come from the missing outline mid-drag
      (fixed, item 8) or from unfilled shapes only being grabbable by their
      outline unless selected (as in Excalidraw). The owner re-checks by
      hand.

How 1–9 were done (branch `phase-1-fixes`; e2e "fix N" tests in
`e2e/whiteboard.e2e.ts`, each failing on the old live site):
- 1, 6, 9, 2: `src/style/`. Our own style panel (Excalidraw's look, left
  under the menu) replaces tldraw's. Font sizes XXS 10 / XS 14 / S 18 / M 24
  / L 36 / XL 44 px, kept in `meta.fontStep` apart from the stroke width.
  Background colour kept in `meta.fillColor` (tldraw fills with the outline
  colour); text colour is tldraw's own `labelColor`. Shown only while
  something is selected.
- 3, 7: `src/pages/camera.ts`, `keepFilled.ts`. 100% = the page fills the
  window edge to edge (no padding); never zoomed out past it; the view
  never leaves the page. `fillWindow` replaces tldraw's `resetZoom`, which
  toggled to its own 100% when already there.
- 4: `src/whiteboard/MainMenu.tsx`: "Clear page" at the top of the main
  menu, with a Cancel / Clear page dialog. Only the current page; Ctrl+Z
  brings it back.
- 5: `Whiteboard.tsx` components: tldraw's top-left undo row and actions
  menu and top-right style panel removed; `ZoomUndo.tsx` bottom left; the
  toolbar pinned to the window's centre; page arrows in the bottom-right
  corner (above the watermark when there is one).
- 8: `src/whiteboard/DragOutline.tsx`.

### Owner's two decisions after the re-test (2026-10-18) — DONE, LIVE

- [x] Non-16:9 windows: show the WHOLE page with dark bars at the sides; at
      100% no scrolling at all. `camera.ts` (`fillZoom` = min of the two
      ratios), Whiteboard.tsx camera `fit-max` + tldraw's `contain`
      (centres the axis where the page is narrower). e2e "in a window that
      isn't 16:9 ..." (1400x900, 900x900, 1800x700).
- [x] One Ctrl+Z undoes a shape just drawn, even after Escape. Cause:
      tldraw's Select tool marks "clearing selection" (Escape) and
      "selecting none" (click on empty space) as their own undo steps, so the
      first Ctrl+Z only re-selected the shape. Fix:
      `src/whiteboard/undoSkipsSelection.ts`: undo/redo carry on past steps
      that change nothing on the page. Ctrl+Y also redoes (Excalidraw on
      Windows). e2e "one Ctrl+Z undoes a shape just drawn ..." (failed on the
      old code).
- Before the push `node scripts/local-e2e.mjs` passed (22 here + 14
  Linkkit), `npm test` passes. Pushed to `main` (`7943a14`); after the
  deploy all 19 whiteboard e2e passed live.

### Phase 1 basics

The whiteboard is a tldraw app at /whiteboard (see DECISIONS). Code areas
are listed in `src/README.md`: `src/whiteboard/`, `src/pages/`,
`src/lasso/`.

### Done
- tldraw 5.5.2. PROJECT.md replaced by the owner's new plan.
- Lasso (W), fixed 1920x1080 sheet with camera limits, shapes kept inside
  the sheet, page arrows (next on the last page makes one) + PageUp/Down,
  Present, toolbar on top, Excalidraw keys (1-0, D diamond, P pen), dark.
- Unit tests (`npm test`) and e2e `e2e/whiteboard.e2e.ts` (9 tests) pass
  against the dev server:
  `BRIDGE_SITE=http://localhost:5180 npx playwright test e2e/whiteboard.e2e.ts`
  (start it with `npm run dev`).
- Bugs found by the e2e and fixed: tldraw's "number = nth toolbar button"
  overrode Excalidraw's number keys (turned off); Escape mid-lasso cleared
  the selection instead of restoring it.

- Every e2e passed before the push (`node scripts/local-e2e.mjs`: 12 here,
  14 Linkkit). Pushed to main (`005168d`), live at
  gauntlet-home.vercel.app/whiteboard/ (/whiteboard redirects there).

### Half-done / where it stopped
- Nothing half-done.

### Known wrong / open
- tldraw license: temporary evaluation key until 2026-11-01 (see top). The
  hobby key must replace it before then, or live /whiteboard disappears
  after 5 s again.
- If the window is 0 x 0 (seen in an embedded browser pane), the whiteboard
  crashes with "camera.x: Expected a number, got NaN".
- Old PROJECT.md content (how the iframe canvas works) is now only in git
  history (`git show 28662b9:PROJECT.md`) and GAUNTLET-PLAN.md.

### Next concrete step
- Phase 2 is done on `phase-2`; wait for the owner's hand test (preview
  link at the top). Then the backup of the real data, then go-live only on
  the owner's word. Do not start phase 3.
- Swap in the hobby key when it arrives, before 2026-11-01 (see top).


## Phase 3 — Linkkit maps on the whiteboard (2026-10-21, done)

docs/PHASE-3.md, the owner's list. Linkkit gained `src/app/whiteboard/`
(v0.0.108): maps drawn by Linkkit's own components; the map being edited
in Linkkit's store, others from read-only copies (`peekMap`,
`MapStoreContext`); MapCanvas whiteboard mode (content box, no paper,
never scrolls/zooms, page = the map's stored page, 120 px of paper while
edited). Boardkit v0.0.103: the two apps hear each other's writes on one
page. gauntlet: `src/maps/` (map widget, Map picker, empty new maps,
appsTogether), boards/ views (List | Map | Both), page undo with map steps.
Old state lines from HANDOFF:
- Phase 2.5 (docs/PHASE-2.5.md, the owner's fixed polish list): all 24
  items done and committed. Summary in docs/HISTORY.md. "/" is the
  whiteboard now; the old iframe canvas is deleted.
- Boardkit v0.0.100 (whiteboard mode changes) is pinned in package.json.
- Last results: unit 63 + 5, Boardkit unit 211; full local e2e gauntlet
  112 + 1 failed (a float-exact test, fixed; fullpage 13/13 after),
  Linkkit 18; live (`1a1e5c3`) gauntlet 108 passed, 5 skipped (real data:
  local only), Linkkit 18; CI green in gauntlet and Boardkit.
- PHASE 3 in progress (docs/PHASE-3.md, ticked as done). Done: step 0
  (Ctrl+D + close-tab test back: duplicates through the editor), steps 1-3
  (map widgets, Map picker, List | Map | Both on linked boards). Linkkit
  v0.0.108 (`732f7a6`) and Boardkit v0.0.103 (`a13cccc`) pushed, pinned.
  Linkkit e2e 18 pass.
- Steps 4-5 done: map steps in the page's one undo (pageUndo.ts), the map
  save banner (Linkkit's MapParts). e2e/maps.e2e.ts 12 tests pass.
- Steps 6-7 done: realdata (the backup file has 18 listed maps, not 19;
  every one placed, both linked boards as Map and Both: no byte changed),
  perf (150-box map: drag p95 17 ms, zoom p95 83 ms, longest 129 ms).
- Next: END (full local suite once, push, deploy, live once, report).


Fixed along the way (each with a test failing on the old code): a
double-click starting a map's editing renames the box under it (the
retry got the frame time as its count; BoardShape had the same latent
bug); Enter in a new map's name field no longer starts editing the map.
Test-only fixes: Ctrl+D + close-tab duplicates through the editor; the
page-list rename waits for its field (lost first letter under load).
Results: local gauntlet 131, Linkkit 18; live gauntlet 125 + 6 skipped,
Linkkit 18.

## Excalidraw parity (owner, 2026-10-21)

What still kept the owner on Excalidraw (decisions in PROJECT.md).
- 0, no leftover windows: Playwright already ran headless (a stopped run
  left no Edge behind in checks); the one headed launcher was
  scripts/drag-feel.mjs (`headless: false`, no close on failure). Now
  headless unless `--headed`/`HEADED=1`, browsers closed in `finally`,
  local-e2e stops dev servers, tests and their browsers on Ctrl+C and
  sweeps leftover test browsers after each run (scripts/leftovers.mjs).
  Rule added to CLAUDE.md here, in Linkkit and in Boardkit.
- 1, dark and custom colours: fixed dark colours, a custom picker and the
  last 5 custom colours in Stroke / Background / Text colour, exact in
  dark and light mode (meta hex, src/style/colors.ts). e2e/colors.e2e.ts.
- 2, Excalidraw paste and import: src/import/excalidraw/ (converter,
  editor side, notice); paste, drop and "Import Excalidraw file…".
  Pictures were lost because tldraw's converter creates each picture's
  asset empty and fills it in later, and the picture on the page never
  picks the data up (dotted "loading" box until a reload); ours stores
  pictures before drawing. e2e/excalidraw.e2e.ts (made-up fixture),
  e2e/realexcalidraw.e2e.ts (the owner's file, local only).
- 3, Crop in the style panel's Actions. e2e/crop.e2e.ts.

## Hand-test round (owner, 2026-10-21/22)

Decisions in PROJECT.md (one entry per item).
- 1, Excalidraw's dark mode: imported colours drawn through Excalidraw's
  own invert(93%) hue-rotate(180deg) in dark mode (ported from its
  applyDarkModeFilter), stored ones in light; pictures untouched.
  e2e/excalidraw.e2e.ts, realexcalidraw.e2e.ts (both modes; reference is
  the browser's own CSS filter on a canvas).
- 2, toolbar 520 x 44 (Excalidraw's measured 542 x 44); lasso and
  highlighter only in "more". e2e/toolbar.e2e.ts.
- 3, resize from an unselected item's edge (src/whiteboard/hoverResize.ts).
  Setting the cursor through tldraw's instance state cost 1-2 frames per
  edge crossed; set on the canvas directly instead. e2e/hoverresize.e2e.ts,
  hover speed in perf.e2e.ts.
- 4, the Alt+Tab tiles are not windows (none with those titles exists);
  41 Edge auto-launch Run entries and an Explorer restart left to the
  owner; leftovers.mjs also checks windows and stale profile folders.
  Owner removed the Run entries (2026-10-22); after a reboot the tiles
  were gone.
- 5, the 27 live failures were tests 1-27 in a row at the run's start;
  /boardkit measured fast (max 1.9 s at 8 at once, 143 visits); live runs
  now wait for /boardkit and /linkkit first (e2e/global-setup.ts).
- 6-7, no dots; map editing on the whole page (src/maps/mapEditing.tsx,
  Linkkit v0.0.111 `shift`, `addBoxNear`). e2e/mapediting.e2e.ts.
- 8-9, linked boards visible, Add map view, Unlink map with undo
  (src/boards/mapLink.tsx); one-click switch already worked.
  e2e/maplink.e2e.ts.
Test-only lessons: tldraw counts a double-click within 450 ms of the last
clicks as a third/fourth click; the style panel (top left) takes clicks
under it while something is selected.
Owner hand test (2026-10-22), PASSED: Excalidraw dark-mode import (font
size and colours right), a box toolbar near a map's top edge (fully
visible, + adds a child), resizing a map from an edge, Add map view (the
board gets List | Map | Both), switching List/Map/Both, "⋯" → Unlink map,
Ctrl+Z relinks, the move cursor. Item 8's "link an existing map from a
short list" dropped (DECISIONS 2026-10-22, IDEAS).

## Slate widget step 2 (2026-10-31) — static widget, DONE

Built: src/slate/ (SlateShape, AddSlate, lazy SlateWidget, calendarkit.ts),
toolbar Slate (S), calendarkit pinned e125a19 (v1.28.1). DECISIONS
2026-10-31 has the rules and the agent's choices.
Slate step 2 results: unit 112 + 20 scripts; local gauntlet 250 (one flaky
page-rename test once, 3/3 on rerun; toolbar e2e updated for Slate);
live 242 passed, 8 skipped (local-only), 0 failed. New e2e fail on the
build before (9/9).
Numbers (live, 1600 x 1000): first insert 306 ms (code + schedule),
2nd 40, 3rd 67. Page with 3 Slates (15 games) + a board vs without, median
of 3 interleaved runs: zoom p95 43 vs 26 ms (limit 108), pan p95 18 vs 17,
hover p95 18 vs 18, no long tasks. 30 pages each with a Slate opens in
314 ms vs 323 without (cards drawn at 380). Bundle: main +2.2 KB
(+0.6 KB gz); lazy chunk 23.3 KB JS (9.2 gz) + 36.2 KB CSS (7.7 gz).
Visual vs calendarkit's copy: layout and text exact; 1.7% (its on-screen
layout) / 2.4% (the copied PNG) of card pixels >32 levels apart (row
edges at fractional pixels; held under 5%).
## Edges round (owner, 2026-11-05) — DONE, live

Request word for word in docs/ROUND-EDGES.md; behaviour in DECISIONS
2026-11-05 (items 0-9). Commits 8c9adaa .. 77d8e4c.
Pins: calendarkit v1.40.1 (7c606c6), Boardkit v0.0.106 (79ae65b), Linkkit
v0.0.114 (c032a8b); the Boardkit and Linkkit changes were made on their
`edges-round` branches and fast-forwarded into their main at the end.
Results: unit 115 + scripts 20; local gauntlet 279 + 2 test updates
(rerun ✓), Linkkit 18; live 272 passed, 8 skipped (local-only), 1 test
fixed and rerun live ✓ (save Ctrl+S count).
Numbers. Slate (live, 1600 x 1000): first insert 498 ms (step 2: 306),
2nd 92 (40), 3rd 63 (67); page with 3 Slates + a board, zoom p95 58 ms
(step 2: 43; limit 108), pan 28 (18), hover 23 (18); 30 pages each with a
Slate open in 325 ms vs 369 without (step 2: 314 vs 323). Odds: one
request per night per page shown. Pixels vs calendarkit's copy: 2.2% /
3.2% of card pixels >32 levels apart (held under 5%). Stamps, 50 vs 0:
tray opens in 95 vs 60 ms, zoom p95 17.5 vs 17.8 ms. GIF/video: frame
p95 17-18 ms with or without them.

## Speed session (owner, 2026-11-12; docs/SPEED-SESSION.md)

Part 0, measured only (e2e/perf-save.e2e.ts; local build, headless Edge,
1920 x 1080; folder = OPFS, a real or Drive folder is slower). Fixture: 19
pages x 4 generated 1920 x 1080 PNGs = 76 pictures, 87 MB.
- Save after a small edit: all 76 pictures (87 MB) re-read and re-encoded
  every time; reading 3.2 s, JSON.stringify 0.13 s, folder write 0.6 s;
  file 117 MB; edit to "Saved" 6.7 s. Main-thread stalls per save: 2-3,
  the longest 340-530 ms (handing the 117 MB text to the file), then
  stringify 125 ms; 0.5-0.8 s stalled in all.
- Drag with no save in play: every frame 17 ms, no stall (during and 6 s
  after). Drag then its save: smooth drag, then 2.5 s after letting go 2-3
  stalls up to 350-410 ms. Drag WHILE a save runs: stalls up to 380-440 ms,
  and 3 s of pointer moves took 7 s to get through.
- Automatic backup (3 s after opening, then every 10 min): 8.4 s, 1.6 s
  stalled, 42 frames over 50 ms, longest 408 ms; it stringifies the 117 MB
  three times. Its copy in the browser FAILS at this size ("could not be
  kept", IndexedDB refuses the 117 MB value): only the folder copy exists.
  Each dated folder copy is 117 MB (up to ~120 kept: ~14 GB).
- Opening: empty 0.28-0.48 s, with the 19 pages 0.26 s to the editor,
  0.31 s to the page's pictures. Not slower.
- Also seen: pasted pictures are stored by tldraw as blobs (src "asset:…"),
  none as a data: address; only the current page is mounted (4 of 76 shapes
  and 4 <img> in the DOM).
Cause: the owner's hypothesis holds (save.ts and auto.ts dump everything on
every change / every 10 min). Not the drawing itself.
Part 1 options put to the owner: A pictures as own files, written once,
main file without them (the owner's direction); B same plus the remaining
dump in a worker; C keep one file, only move the work to a worker.

Part 1, saving that scales (design B, DECISIONS 2026-11-12). Same fixture
(76 pictures, 87 MB), same test, now with limits (e2e/perf-save.e2e.ts).
Before -> after, browser's private folder:
- Save after a small edit: pictures re-read 76 (87 MB) -> 0 (0.9 MB of
  samples, in the worker); file 117 MB -> 76 KB; reading 3.2 s -> 0.12 s
  (worker); folder write 0.6 s -> 6 ms; edit to "Saved" 6.7 s -> 2.9 s
  (2.5 s of it is the wait after an edit); stalls 2-3 per save, up to
  340-530 ms -> none (no task over 50 ms, 3 of 3 saves).
- First save into a folder (writes the 76 pictures, once): 0.5 s, no stall.
- Drag then its save: stalls up to 350-410 ms -> none. Drag while saves run
  (Ctrl+S three times mid-drag): stalls up to 380-440 ms -> none, every
  frame 17 ms.
- Automatic backup after opening: 8.4 s, 1.6 s stalled, and its browser
  copy FAILED -> 0.57 s, no stall, kept (76 KB).
- Folder after 20 more saves (24 dated copies): 89.5 MB in all (pictures
  87.4 MB once, 25 save files 2 MB together, the biggest 85 KB). Before:
  25 x 117 MB = 2.9 GB.
- Opening: unchanged (0.26 s editor, 0.31 s pictures).
On a REAL disk folder (e2e/disk-save.manual.ts, C: drive, home folder; not
Google Drive itself): first write of the 76 pictures 8.9 s, no stall; a
save after a small edit 0.28-0.35 s (reading 0.16-0.21 s, write 0.12-0.16
s), no stall, "Saved" 2.9 s after the edit. The old save's write alone
(117 MB text) on the same folder: 0.9 s with an 84 ms stall.

Part 2, images on the page (DECISIONS 2026-11-12). Same fixture; the four
screenshots of a page are shown 900 px wide (47% of their 1920).
- Going to a page of 4 screenshots (median of 6 pages): 219 ms -> 123 ms;
  pixels decoded for it 33.2 MB (4 x 1920 x 1080) -> 8.3 MB (4 x 960 x 540).
- The 76 half-size copies: 27.4 MB in the browser's cache, made in 5.7 s
  in a worker after the pictures arrive, no stall (every frame 17 ms).
- Pictures as data: text in records: none from pasting, dropping or the
  Excalidraw import (before and after); the stamps tray's were (a sticker
  made of one 400 x 225 picture: its tray entry less than half as long).
- Mounted: 4 of 76 shapes, 4 <img> (unchanged; now asserted).
- Saving, drags, opening: as after Part 1 (save 0.12 s, no stall).


Part 9, page export draws widgets as the screen does (DECISIONS
2026-11-14; done before Parts 5-8 by the owner's order). e2e/export.e2e.ts:
each widget exported at 100% and laid over its screenshot; share of pixels
off by more than 64 on a channel, before -> after:
- Board (Boardkit's first-visit board): 3.1-5.5% (white edit boxes round
  every title and card text, wrong font, wrapped) -> 0.7% (text
  antialiasing only; layout identical).
- Slate: 9.7% (rows taller: its note boxes' ::after lost) -> 0.3%.
- Map: 0% after (not measured on its own before the fix).
- Export time, one widget (getSvgString): board 0.36 -> 0.42 s, Slate
  0.90 -> 1.23 s; picture file +56 KB / +30 KB of style sheet.

Part 5, widget parity on hover (DECISIONS 2026-11-14). Hovered with nothing
selected (e2e probe, then tests):
- /boardkit card: ring + lift, 4 buttons -> on the whiteboard nothing;
  now the same (Boardkit v0.0.107). List title: only the header controls
  (already); the rename highlight left out on purpose.
- /linkkit box: shadow, dots, toolbar, notes preview -> on the whiteboard
  nothing; now the shadow and the notes preview (Linkkit v0.0.118).

Part 6, copies are independent (DECISIONS 2026-11-14). Before: a board or
map widget copied on the whiteboard showed the same board or map (an edit
on one showed on both). After: its own board or map ("X (copy)"), a linked
pair copied as a pair; one Ctrl+Z takes it away. e2e/copies.e2e.ts (5).

BATCH G (2026-12-12, 3rd run): GT-41 still not shipped: CK-68 and FK-118 shipped and are pinned (calendarkit 34d6b73 v1.122.0, footykit 9bd7931 v0.129.0), but FootyKit’s StyleBar measures the bar with getBoundingClientRect() while it still sits at its last place and scale, so from the 2nd selection change it gets left = new − old (seen: -7.6px, 0px) and sits at the Slate’s corner. CalendarKit’s bar is exact at every step. Written footykit FK-119; GT-41 waits for it. e2e/slatemarks.e2e.ts bar test now grows the selection letter by letter (fails every run on FK-118, at 2 letters) and is test.fail: drop that once FK-119 is pinned. Everything else of GT-41 is on main (see the 2nd-run line below).

BATCH K GT-55 BUILT (2026-12-13): cause: tldraw Idle.onDoubleClick case "shape" calls handleDoubleClickOnCanvas (a text box) for any shape with canEdit false (Slate, sport Slate, Bets, Stats ...), and its hit test skips locked items. src/whiteboard/noTextOnWidgets.ts wraps select.idle handleDoubleClickOnCanvas: no text box when the point is in the box (+ hit margin) of a widget, picture, video, embed or bookmark (NO_TEXT_ON). The text tool is untouched. e2e/notextonwidgets.e2e.ts (hover first, count before Escape: leaving an empty text box deletes it).

BATCH N GT-60 BUILT (2026-12-15): src/games/. /?game=<id> (CURRENT_GAME, gameBoards.ts) = same Whiteboard on persistenceKey gauntlet-game-<id>; off there: library (7-page rule), sends, page days (keepMadeDays/Wishes/PictureDays, openDayLink, DayButton), Keep/Move menu items; unsavedJournal + rememberPage keys get the doc suffix (the main journal replayed into another doc before). List in localStorage gauntlet:game-boards {away,home,day,made,seeded}; only BoardButtons (in SlateWidget + SportSlateWidget, NBA cards .ck-slate-card[data-game-id]) reads it. Names from calendarkit TEAM_BY_ID (boardInfo.ts; the feed has no teamName). Page 1 seed (seed.ts): Slate with new prop onlyGame (migration OnlyGame 5; stepping the date clears it). A Board press also picks the Slate: openGameBoard selectNone()s first (else the remembered pick's date bar covers the top cards' buttons on return). Backups: dumpAll already takes every IndexedDB database, so game boards are probably in the backup file; unproven, the strip says "Not in your backup yet" until GT-61. format.ts whiteboardPages counts pages of every TLDRAW_DOCUMENT db (game boards too): check in GT-61. e2e/gameboards.e2e.ts, e2e/perf-gameboards.e2e.ts (50 boards: start 282 vs 298 ms).

BATCH O GT-61 BUILT (2026-12-15): backup already took every IndexedDB db + localStorage (gauntlet:game-boards), file and folder alike: proven by e2e/gamebackup.e2e.ts (file into an empty browser; folder copy after a wipe). format.ts Summary.gameBoards (game dbs counted apart; their pages not in whiteboardPages; describe adds "N game boards" only when >0). Strip's "Not in your backup yet" gone. src/games/GameBoardList.tsx (list, Delete with ask, DayGames), GameBoardsDialog.tsx (main menu "Game boards", lazy), gameStore.ts (page counts = records keys "page:", deleteGameBoard: deleteDatabase, tldraw closes on blocking; then list entry, unsaved journal key, TLDRAW_DB_NAME_INDEX_v2 entry, picture copies). Saved boards: bar "Game boards ›" (left = "games"), DayGames line under the bar and under each day in Pages (.lib-pick-cell), list on the no-board page. whiteboard/main.tsx: /?game=<id> not in the list → NewGameBoard.tsx (names from schedule.json), nothing made until the click. FIX: images/smaller.ts cache keys "<docKey>|<asset>@<level>" for game boards (main unprefixed); each document tidies only its own (before, opening a game board deleted the main's copies); dropCopiesOf on delete.
GT-64 BUILT (2026-12-17): SportSlateWidget oneGrid = nba && (mine || the day has both sports): "NBA + Football" uses GT-57's one grid (oneList, fitOneGrid), heading only "NBA · n"; a day with one sport keeps its block (GT-25 look). e2e/nbafootballgrid.e2e.ts serves a trimmed football snapshot (matches a probe Football Slate shows) for 13+5 and 8+4. sportslate GT-25, slatecolumns GT-34, nbamyslate GT-57 now expect one grid.
GT-63 BUILT (2026-12-17): calendarkit pin 020083f (v1.158.0). Combined Slates take calendarkit's slateHeaderLabel (weekday, CK-85; Football-only keeps footykit's). hover.tsx: a plain press on PINS ([data-tip], [data-streak], [data-series-game], [data-game-links]) holds the selection (beforeChange on instance_page_state) until it moves > 2 px (then pickForDrag picks as tldraw would); a click calls the hooks' onClick (CK-88 pin); closePopupsNow forces (claimPopup(noPopup, true)); a click that unpins hushes hover on that chip until the pointer leaves. e2e/slatepin.e2e.ts. Older, fail without GT-63 too (calendarkit content moved on): slatemenu.e2e.ts:150 (15 game buttons, wants 9), slateseries.e2e.ts:39 (past-season square links ESPN, wants nba.com).
GT-52 BUILT (2026-12-17): boardkit pin c155d0c (v0.0.121, BD-10/BD-11): card and list titles inside a board widget are BoardKit's styled field (contentEditable, role textbox "Card title"/"List title", no textarea), its StyleBar portalled to body; styles in titleFmt segments ([text,{c,b:1,...}], c = hex or BoardKit's 8). text/colorVars.ts also calls setStyleBarColors(boardBarColors(...)): tldraw's 13 solids of the mode shown + FIXED_COLORS (saved as hex, so a word keeps the exact colour, it does not follow dark/light). FreeCardShape types in BoardKit's InlineEditable (styled; data-testid free-card-field wraps it, textbox "Card text"), opened by clicking its [data-inline-display]; Enter/Escape taken at window capture as before, other keys reach the field; end = withTitle(card, text, fmt), one undo. e2e/cardwords.e2e.ts.
BATCH L GT-54 BUILT (2026-12-14): sport-slate sports "nba+my-football" (SportSlateShape isMine/withNba); 5th row of the S list (key 5) and widget picker rows nba-mine (new + yesterday/today/tomorrow). Football block heading "My Slate"; no picks + NBA games = line sport-slate-no-picks; no NBA either = message. Notes shown at first (notesHiddenAtFirst). e2e/nbamyslate.e2e.ts. GT-53 blocked: waits for bettracker BT-99 (written 2026-12-14: each day card net + settled).
BATCH K GT-56 BUILT (2026-12-14): calendarkit pin c3bfdc4 (v1.130.0, CK-76). src/pages/pictureDay.ts: options.onClipboardPasteRaw → pictureDayPaste reads the clipboard (menu Paste gives the items; Ctrl+V reads navigator.clipboard, the paste event never carries web custom formats) with calendarkit/src/data/gauntletDay readGauntletDay; the first image made by user within 10 s gets meta.day (beforeCreate, or updateShape when the day is read later). pageDay.ts widgetDays: Slates/Bets days, else image meta.day (PICTURE_DAY_TYPES). startDay + pageDayLive pageBeforeDay: a new page made right after a page with day from hand/widget gets made = that day. e2e/cupday.e2e.ts; pageday.e2e.ts /?date= test strips Page 8's made.

## Moved from HANDOFF (2026-12-22)

- GT-79 BUILT (2026-12-22; BT-147 shipped in bettracker v0.205.0): shape `bets-ladder` (src/bets/LadderShape.tsx, LadderWidget.tsx), the button and its list AddLadder.tsx, data ladderData.ts. betsData's asking / 30-second gap / kept answers moved to askStore.ts, shared by days and ladders; fitWidget.ts and DrawBoundary.tsx are shared too. A 404 with bettracker's JSON = "gone". Board files keep a ladder under `bets["ladder-<id>"]` (frozen kind "ladder"), saved boards under `bets["ladder:<id>"]`. The bar needs a 660 px window now (Stamps waits in ⋮ below). Never return scrollIntoView() from an effect: a newer Edge gives a Promise and React crashes. e2e/ladder.e2e.ts.
- GT-78 BUILT (2026-12-21; BT-145 shipped in bettracker v0.203.0): gameBets.ts lineOf(card, pair): a rollover or dutch over more than one game is written from its `lines`, this game's first (" + ", a dutch " / "); `banked` = "Banked win", also on a rollover whose pill is "Open" (a banked shot counts as open in bettracker). Tag and tint: gameBets.css [data-rollover]; the pop-up's list is up to 460px wide.
- GT-75 BUILT (2026-12-19): src/library/page/PickBoard.tsx is what /library/ opens on ("?month=2026-11"; months in src/library/month.ts, shared with Calendar.tsx). fromAddress (flip.ts) gives null with no ?date / ?open (or a file that is gone) = pick a board. main.tsx: `all` ("‹ All boards") goes to the month of the board shown, `seen` marks it; changing month replaces the address. SavedBoard's chunk (tldraw) loads right after the month shows; its CSS resets fonts and h1, so .lib-all sets its own. A week with no board is a 34px row. Marks are written before leaving (`leave`). Tests open a board with openNewest (e2e/savedDays.ts). e2e/pickboard.e2e.ts.
- GT-74 BUILT (2026-12-19): SavedBoard.tsx: .lib-stage fills the window; .lib-top (absolute, z-index 10; the stage is 0) holds the line (.lib-bar, DayGames inside), the notes and the pens. Hidden = data-line="hidden", kept in gauntlet:library:line (src/library/page/line.ts); the bar stays mounted (Send's Undo). --lib-line-h (ResizeObserver) puts the side panels under the line. e2e/topline.e2e.ts.
- GT-73 BUILT (2026-12-19): BoardButtons skips CURRENT_GAME. Back = backAddress: /?date=<day>&from=game; dayLink.ts openDayLink with from=game stays on the tab's page when it is of that day and is silent on a miss. GameBar.tsx GameName: ‹ › (stepGame, round and round) and the night's list (portal, .gs-bar-night). PageArrows addPage + "+ Add a page" (game boards only). ☰ was level only once GT-72 dropped the toolbar's doubled offset. e2e/gameclean.e2e.ts.
- GT-71 BUILT (2026-12-19): src/bets/gameBets.ts (pure) matches a day's cards to games from their `game` text ("A @ B · C @ D"), by a copy of bettracker's team names (its boxScore.ts). src/slate/CardBets.tsx: useGameBets (betsData's shared day), CardBetCounts (puts data-gs-bets on the kit's "⋯" buttons, gameBets.css draws the number; MutationObserver only on days with bets), GameBetLines (useGameLinksPopup's `extra`, moved on top by CSS order). betsData: askForSlate reads with PLAIN_READER, so a Slate never loads the betkit; askForWidget skips its first request when a Slate just asked. Links: /bets?day=&sel=<card key>. A rollover is only on the day its card is on in bettracker. e2e/gamebets.e2e.ts. GT-72's header must keep the "⋯" inside a root given to CardBetCounts. scripts/leftovers.mjs killLeftovers: finished runs only. BETTRACKER_DIR = a private clone when another session works in bettracker (a shared folder's builds clash).
- GT-72 BUILT (2026-12-19): src/games/GameBar.tsx (the bar, --gs-bar-h 72px in games.css; the whiteboard's top starts under it) + GameBarCard.tsx (lazy; calendarkit's SlateCopy of the one game, laid out wide by CSS only; same hooks as SlateWidget: useSlateHover, ScoreCovers (now takes `show`), CardBetCounts, useNoteScroll). hover.tsx/popupAim.ts accept .gs-game-bar beside .tl-shape. oldCard.ts drops GT-60's onlyGame card on every open. Hidden score: gauntlet:game-boards[id].hideScore (carried from the Slate that opens it, or from the old card). The toolbar is position:fixed inside tldraw's contain:strict, so its top counts from the whiteboard, not the window. e2e/gamebar.e2e.ts.

GT-80 BUILT (2026-12-22): src/injuries/ (shape `injuries`): injuries.ts pure (lines, New / Back marks), injuriesData.ts (one askStore entry; localStorage gauntlet:injuries:list / marks / watched), api/_lib/injuries.js = the site's /api/injuries (ESPN's 1.3 MB made ~18 KB; also in dev-proxy.mjs and vite.config.ts). ESPN's `status` is only Out / Day-To-Day: questionable, doubtful, probable are read from its shortComment, only when day-to-day or fantasyStatus GTD. The day's games = the kit's slateNight. A day that is over (or a read-only board) draws the shape's `kept` lines and asks nothing, so archive / library need no code. DateBar takes `children`. The bar needs a 700 px window now. e2e/injuries.e2e.ts.

GT-81 BUILT (2026-12-22): src/rosters/ (shape `rosters`): rosters.ts pure (lines, name matching, As of), marks.ts (the owner's marks, localStorage gauntlet:player-marks = {day: {folded name: {status, full, team}}}, for GT-86), rosterData.ts (askStore, asked once per team, only "Try again" asks more), press.ts (buttons inside a widget that can still be dragged: data-do), AddRosters.tsx + RostersPicker.tsx. api/_lib/roster.js = /api/roster?season=&team= (Hoop Rotations' team file + players.json, kept 10 min; copies of rotationkit's teamRoster and shortNames; also in dev-proxy.mjs and vite.config.ts). Until the start the shape's `kept` follows what is drawn; from the start on (or read-only) it is drawn from `kept` and asks nothing. widgets/shared.ts came out of injuriesData.ts. The bar needs a 740 px window now. e2e/rosters.e2e.ts, rostersStandIn.ts.

GT-82 BUILT (2026-12-22): src/rosters/links.ts pure (addresses of statmuse-builder and rotationkit, who is ticked first), RosterMenus.tsx (Pop: a small box in the pop-ups' layer beside the button that opened it, closed by a press elsewhere, Escape or a moved page; PlayerMenu; WithoutMenu). Any status but Playing counts as "may not play" there. Tests in links.test.ts and e2e/rosters.e2e.ts (links caught, not followed).

GT-122 BUILT (2026-12-24): one line in setUp (Whiteboard.tsx): the next shape's colour style = yellow at every load, game boards too (tldraw keeps next-shape styles in memory only, so a picked colour never outlives a load). Not the label colour (words inside a box or on a note): that is another style, still tldraw's own. Saved boards have their own pens. e2e/colors.e2e.ts.

GT-124 BUILT (2026-12-25; rotationkit RK-48 v0.30.0, seen with v0.30.1): shape `rotations` (src/rotations/; rotations.ts pure). rotaKit.ts loads the kit from https://rotationkit.vercel.app/rotakit, which lets in only the live gauntlet (CORS): on localhost the widget says "did not answer", so e2e uses a saved kit and data (rotationsStandIn.ts; e2e/fixtures/rotakit, kit.js.txt so oxlint skips it). The kit fetches and draws by itself and says how it went in `data-state`; the last picture = its HTML, per choice, in IndexedDB `gauntlet-rotations` (60 at most; the backup carries it; PNGs draw it). tldraw keeps the press, so useKitPress sends the kit its click on release (rows, links, the chart's pinned line). Read again on tab back after 10 min (30 s after trouble) or ⟳ (30 s apart), never on a timer. Key Q. The bar needs a 900 px window now. e2e/rotations.e2e.ts.

GT-95 BUILT (2026-12-25): src/games/GameSeries.tsx (the strip in the bar, the box), series.ts pure (words, squares, "played"; calendarkit's own leagueSeries / seriesStatus from the pinned copy, on the live kit's data). The kit exports its series pop-up only as a hover hook: `useSeriesContent` opens the hook once per schedule, takes what it would draw (`node.props.children`) and closes it; if the kit ever exports the pop-up's inside, use that. The box is plain HTML in tldraw's container (z 290: over the canvas, under the menus), its place and who was out before the start are in the game's line of `gauntlet:game-boards` (`series`), so backups and deleting a board take it along. From the start on: the lines of a Rosters widget on the board, else that. /api/roster players now have `on` ("110…", one mark for each of `games`). In the box a game that is over opens on Hoop Rotations (`gameLink`), one to come on hoopsjunkie as on the Slate. A play-off game has no strip. e2e/gameseries.e2e.ts.

GT-110 BUILT (2026-12-25; calendarkit CK-170 v1.215.0, pin now v1.220.0 `d4bbdd8`): calendarkit's `useTeamAroundPopup` in useSlateHover (hover.tsx), so on every NBA card (Slates, game bar, saved boards). Two things are ours, both in one layout effect there: in the game bar (`inBar`) the strip goes under the whole bar (over the away team there is no room, and under its name it covered the home team), and while the card hides its score so does the framed game (`data-gs-hidden`; the other games keep theirs). `[data-team-around]` is a hover chip (popupAim.ts): crossed on the way into a pop-up it does not take over. e2e/teamweek.e2e.ts.

GT-125 BUILT (2026-12-25): src/stats/changeStats.ts (pure: `fieldsOf` card → window, `orderStats`, `gamesKey` = which games the question is about, `besideSpot`). The same games with other numbers keep the ESPN numbers (nothing asked); other games empty the card (`asOf` "") and StatsWidget asks once per `gamesKey`, also after a redo. A new card is put beside its source once drawn (`madeFrom`, in fit()). The card opens the window through `changeStats(id)`, set in Whiteboard.tsx: `useDialogs` throws where a card is drawn for a picture. e2e/statschange.e2e.ts.

## From HANDOFF (moved 2026-12-27)

- GT-126 BUILT (2026-12-26; bettracker BT-228 v0.281.0): a ladder's pill is "Lives" with tone "alive" while `settled` is false; gameBets.ts `lineOf` shows it only for that tone, every other open bet stays empty. A ladder's card is kind "ladder", not "rollover". Tests ran on a private copy of bettracker (BETTRACKER_DIR) while its own session worked.
- GT-127 BUILT (2026-12-25; rotationkit RK-49 v0.31.0, the kit is live so no pin): our head has no title while the kit draws; its buttons lie over the right end of the kit's own title line (`.grt-over`; rotations.css keeps room there). RotationsWidget.tsx `fitRotations`: a widget without meta `look: 2` was sized for the old look and keeps its width once instead of its scale. Pictures have `look2` at the end of their key: old ones cannot be drawn with the new styles. A bar's words are the kit's pop-up (`.tap-tip`). The saved kit for e2e is v0.31.0.

GT-141 BUILT (2026-12-27): src/whiteboard/ownSteps.ts: undo steps for what is kept outside the document (kind "own" in pageUndo.ts); marks.ts makes one per status and per closed "Why…", with the page note's "Undo" (`closePageNote` when it is undone another way). mine.ts pure, undoMine.ts = "Undo my changes" (marks of both teams that day + the hidden players on their lists; Small / Full not counted). Hiding or showing one player is NOT an undo step. e2e/rosters.e2e.ts.

GT-147 BUILT (2026-12-29): src/stats/PickOne.tsx = the one box "type to find a name" (findIn.ts pure: every typed word anywhere, word starts first); no `<select>` is left in the Stats window. "Which player?" has ESPN's list of all ~770 players (espn.ts `PLAYERS_URL`, sports.core.api.espn.com, asked once per page load); ESPN's search is asked only for a name not in it, or when the list did not come. e2e/test.ts turns that address away too. Its Esc listener is on the window (capture), before the dialog's own. e2e/statspick.e2e.ts, helper e2e/statsPick.ts.

GT-148 BUILT (2026-12-29): src/stats/teamStats.ts: `labelsFor(kind)`, `nameOf`, `switchStats` (the ticks after a switch; a team's games always start with "Result", as their table always had it). PTS, OPP, DIFF come from the game's score when drawn (`withScore`), so kept cards have them without asking ESPN. "Result" in `stats` = the Won/Lost column; cards made before get it by a shape migration (StatsShape.tsx, Result: 2). e2e/statsteam.e2e.ts.

GT-149 BUILT (2026-12-29): the Rosters widget's columns have fixed widths (rosters.css; the same numbers in rosterSize.ts: `DRAWN_W` 448 Small, 904 Full, `NAME_W`), and the room of the line over the Out players and of "Stats without…" is kept (`.gro-room`). After arriving, its width on the page is only the owner's (`keepWidth`); its height follows the number of lines (hidden players, a player more in a team, a long "Why…" in Full). A name too long: `nameThatFits`. Meta `fixed` = one with no `auto` that was scaled to its old width once. e2e/rosters.e2e.ts "GT-149".

GT-150 BUILT (2026-12-29): "Saved boards" is called "Library" in every text (name.test.ts); older comments, test ids (`saved-boards…`) and docs still say Saved boards. MainMenu.tsx: `FilesSubmenu`; `PreferencesSubmenu` = tldraw's PreferencesGroup written out, for the language inside it: compare it again when tldraw is updated. mainMenu.css = the Library's look. Tests reach the file lines with `openFilesMenu` (e2e/helpers.ts). e2e/mainmenu.e2e.ts.

GT-153 BUILT (2026-12-29): src/pages/extras.ts (pure) and extrasPage.ts: an Extras = a page with meta `extras` (the id of the page it was made from) and its day set by hand; one a day; the button in PageArrows.tsx (not on game or ladder boards). What it starts with = the list `STARTERS`. It leaves for the Library with its day, by itself and by "Move to Library" (keep.ts `together`; both count, so one page too many takes both). Sent back from the Library together since GT-163. e2e/extras.e2e.ts.
GT-156 BUILT (2026-12-29; tenniskit TK-20 v0.20.0): src/slate/tennis/, shape `tennis-slate` (props: day, ticked tournaments, never a match). TennisKit's kit at run time from http://localhost:4270/slatekit/ through src/widgets/siteKit.ts (rotaKit.ts uses it too); `usableManifest` allows exactly that address. The board takes every press, so kitPress.ts makes the kit's clicks on the release. "Reached before" looks in Cache Storage, not localStorage (a backup carries that to another PC). chromeAsks.ts = Chrome's own question about local addresses. Tests: e2e/tennisStandIn.ts, a saved kit and 2 days in e2e/fixtures/tenniskit, NOT in git (this repo is public, tenniskit private): `node scripts/save-tennis.mjs` makes it, without it the tests are skipped; e2e/test.ts blocks the real port 4270; speed: perf-tennis.e2e.ts.
GT-151 BUILT (2026-12-29): on a Combined Slate (NBA + Football, NBA + My Slate) a football match is a line: src/slate/sport/FootyLine.tsx = footykit's own card laid out again by footyLine.css (its wrappers `display: contents`), so hovers, Hide scores, Board and right-click find the same card; a new piece on footykit's card needs a place there (footyLines.ts `LINE_PIECES`, unit-tested on the pinned kit). Narrower than 778 px (1 column): drawn smaller (`lineBox`). The line's note follows its text, not `hideNotes`. Its hover window (`line-popup`) = the same card again in footyLayer(), 300 ms rest. GT-57's and GT-64's one grid (`fitOneGrid`) is gone. e2e/footylines.e2e.ts.

GT-152 BUILT (2026-12-29): src/standings/, shape `standings` (props: `pin`, `day` = its page's day as last seen, for saved copies; the box). Draws calendarkit's `StandingsView` (set "games", squares hidden in standings.css) from the PINNED package (table.ts), as its run-time kit has no Standings: a new look there needs a new pin; the schedule is the live one (`useSlateData`). One fixed size (`NATURAL`, the same numbers in the shape's defaults), never measured. Its day: `realDayOf` of its page, a game board's game day; it does not count for a page's own day. useTableHover.tsx = the table's hover and clicks (as hover.tsx does for the Slate); its games pop-up is ours, the table's own would be misplaced by the scale. e2e/standings.e2e.ts.
