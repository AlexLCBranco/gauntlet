import { lazy, Suspense } from "react";
import { createRoot } from "react-dom/client";

import { startAutoBackup } from "../backup/auto";
import { watchChanges } from "../backup/save";
import { CURRENT_GAME, readGameBoards } from "../games/gameBoards";
import { readLadderBoards } from "../games/ladderBoards";
import { OWN_LADDER } from "../games/ownBoard";
import { installNewTabs } from "../links/newTab";
import { dropOldCanvasKeys } from "./oldCanvasKeys";
import { Whiteboard } from "./Whiteboard";

// GT-61: a link to a game that has no board makes nothing until the click (its own small page).
const NewGameBoard = lazy(() => import("../games/NewGameBoard"));
// GT-137: nor does a link to a ladder that has none.
const NewLadderBoard = lazy(() => import("../games/NewLadderBoard"));

installNewTabs();
dropOldCanvasKeys();
// No folder banner here: the save status (bottom right) says it.
startAutoBackup({ banners: false });
// One save to the folder a few seconds after any change; Ctrl+S (src/backup/save.ts).
watchChanges();
const root = createRoot(document.getElementById("root")!);
if (CURRENT_GAME && !readGameBoards()[CURRENT_GAME])
  root.render(
    <Suspense fallback={null}>
      <NewGameBoard game={CURRENT_GAME} />
    </Suspense>,
  );
else if (OWN_LADDER && !readLadderBoards()[OWN_LADDER])
  root.render(
    <Suspense fallback={null}>
      <NewLadderBoard ladder={OWN_LADDER} />
    </Suspense>,
  );
else root.render(<Whiteboard />);
