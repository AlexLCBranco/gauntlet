// Linkkit, the app (an npm git dependency pinned in package.json): the
// whiteboard draws and edits maps with Linkkit's own components. Every
// import from Linkkit goes through this file.
import "./linkkit.css";

export {
  WhiteboardMap,
  MapParts,
  onMapHistory,
  undoMap,
  redoMap,
  createLinkedWhiteboardMap,
  createWhiteboardMap,
  copyWhiteboardMap,
  readWhiteboardMap,
  writeWhiteboardMap,
  deleteWhiteboardMap,
  restoreWhiteboardMapRecord,
  unlinkWhiteboardMap,
  deleteEmptyWhiteboardMap,
  doubleClickOnWhiteboardMap,
  openWhiteboardMapWithFirstBox,
  addWhiteboardMapBoxAtScreenPoint,
  useWhiteboardMapAdding,
  renameWhiteboardMap,
  linkedMapOf,
  linkedMaps,
  mapTakesEscape,
  whiteboardMaps,
  keyStoredElsewhere,
  onKeyChanged,
  onWroteHere,
  flushMap,
  setWhiteboardBoxUrl,
  whiteboardBoxUrl,
  createFilledWhiteboardBracket,
  resetFilledWhiteboardBracket,
  openWhiteboardMap,
  type FilledBracket,
  type FilledMatch,
  type FilledSlot,
  type FilledTeam,
  type PageRect,
} from "linkkit/src/app/whiteboard";
// GT-154: a bracket played on the whiteboard without editing it (../brackets/shown.ts, BracketView.tsx).
export { readDisplayMap, type DisplayMap } from "linkkit/src/app/whiteboard/displayStore";
export { closeOpenMap, MapStoreContext, useMapStore } from "linkkit/src/store/mapStore";
export { useSyncNotice } from "linkkit/src/store/syncNotice";
export { MapCanvas } from "linkkit/src/features/map/MapCanvas";
export { MATCH_SIZE } from "linkkit/src/features/map/layoutConfig";
export { WhiteboardCanvasContext } from "linkkit/src/features/map/whiteboardCanvas";
