import { TldrawUiDialogBody, TldrawUiDialogCloseButton, TldrawUiDialogHeader, TldrawUiDialogTitle } from "tldraw";

import { GameBoardList } from "./GameBoardList";

/** GT-61: the main menu's "Game and ladder boards": the ladders being played (GT-137), then every game board, newest day first; a click opens it. */
export default function GameBoardsDialog() {
  return (
    <>
      <TldrawUiDialogHeader>
        <TldrawUiDialogTitle>Game and ladder boards</TldrawUiDialogTitle>
        <TldrawUiDialogCloseButton />
      </TldrawUiDialogHeader>
      <TldrawUiDialogBody style={{ width: 440, maxWidth: "90vw", maxHeight: "70vh", overflowY: "auto" }}>
        <GameBoardList />
      </TldrawUiDialogBody>
    </>
  );
}
