// Boardkit, the app (an npm git dependency pinned in package.json): the
// whiteboard draws and edits boards with Boardkit's own components. Every
// import from Boardkit goes through this file.
import "./boardkit.css";

export { copyWhiteboardCards, deleteWhiteboardCards, moveWhiteboardCards, takeWhiteboardCards, putWhiteboardCards, WhiteboardCard, whiteboardListRoom, WhiteboardBoard, createWhiteboardBoard, deleteEmptyWhiteboardBoard, readWhiteboardBoard, writeWhiteboardBoard, deleteWhiteboardBoard, renameWhiteboardBoard, flushBoard, useSelectionStore, useThemeStore, IconSprite, Toaster, SaveFailedBanner, onBoardHistory, undoBoard, redoBoard, keyStoredElsewhere, onWroteHere, setWhiteboardItemUrl, whiteboardItemUrl, useWhiteboardBoardUrl, readWidgetRef, setStyleBarColors, type WhiteboardLinkTarget } from "boardkit/src/app/whiteboard";
export { useSaveHealth } from "boardkit/src/store/saveHealthStore";
// GT-52: a free card's text is typed in BoardKit's own styled field (BD-10/11).
export { InlineEditable } from "boardkit/src/components/InlineEditable";
export { readSegsFromDom } from "boardkit/src/components/styledTextDom";
export { fromSegs, trimSegs, withTitle, type TextFmt } from "boardkit/src/domain/styledText";
