import { TldrawUiDialogBody, TldrawUiDialogCloseButton, TldrawUiDialogHeader, TldrawUiDialogTitle } from "tldraw";

import { GameBoardList } from "./GameBoardList";

/** GT-61: the main menu's "Game boards": every game board, newest day first; a click opens it. */
export default function GameBoardsDialog() {
  return (
    <>
      <TldrawUiDialogHeader>
        <TldrawUiDialogTitle>Game boards</TldrawUiDialogTitle>
        <TldrawUiDialogCloseButton />
      </TldrawUiDialogHeader>
      <TldrawUiDialogBody style={{ width: 440, maxWidth: "90vw", maxHeight: "70vh", overflowY: "auto" }}>
        <GameBoardList />
      </TldrawUiDialogBody>
    </>
  );
}
