import { lazy, Suspense } from "react";
import { createRoot } from "react-dom/client";

import { startAutoBackup } from "../backup/auto";
import { watchChanges } from "../backup/save";
import { CURRENT_GAME, readGameBoards } from "../games/gameBoards";
import { installNewTabs } from "../links/newTab";
import { dropOldCanvasKeys } from "./oldCanvasKeys";
import { Whiteboard } from "./Whiteboard";

// GT-61: a link to a game that has no board makes nothing until the click (its own small page).
const NewGameBoard = lazy(() => import("../games/NewGameBoard"));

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
else root.render(<Whiteboard />);
