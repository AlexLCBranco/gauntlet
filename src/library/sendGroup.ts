// Pure; tested in sendGroup.test.ts.

import { together } from "./keep";
import type { ListedBoard } from "./list";

/** One saved board to send: its file and its page. */
export interface GroupBoard {
  readonly file: string;
  readonly pageId: string;
}

/** GT-163: the saved boards that go to the whiteboard with page `id`, itself with them: its day's board, sport boards and
    Extras, in the order the whiteboard had them. */
export function sendGroup(boards: readonly Pick<ListedBoard, "file" | "pageId" | "with" | "order">[], id: string): GroupBoard[] {
  const known = boards.flatMap((b) => (b.pageId ? [{ file: b.file, id: b.pageId, with: b.with, order: b.order ?? "" }] : []));
  return together(known, id)
    .sort((a, b) => (a.order === b.order ? 0 : a.order < b.order ? -1 : 1))
    .map(({ file, id: pageId }) => ({ file, pageId }));
}
