import { describe, expect, it } from "vitest";

import { sendGroup } from "./sendGroup";

const b = (id: string, order: string, from?: string) => ({ file: `${id}.json`, pageId: `page:${id}`, order, ...(from && { with: `page:${from}` }) });

describe("GT-163: what goes back to the whiteboard with a board", () => {
  const boards = [b("extras", "a4", "day"), b("nba", "a3", "day"), b("other", "a1"), b("day", "a2"), b("otherNba", "a1V", "other")];
  const files = (id: string) => sendGroup(boards, `page:${id}`).map((x) => x.file);
  it("a day's board, its sport boards and its Extras, in their order, whichever is sent", () => {
    for (const id of ["day", "nba", "extras"]) expect(files(id)).toEqual(["day.json", "nba.json", "extras.json"]);
    expect(files("other")).toEqual(["other.json", "otherNba.json"]);
  });
  it("a board on its own, one whose day has no copy, and one not in the list", () => {
    expect(sendGroup([b("one", "a1")], "page:one")).toEqual([{ file: "one.json", pageId: "page:one" }]);
    expect(sendGroup([b("nba", "a1", "gone"), b("one", "a2")], "page:nba").map((x) => x.file)).toEqual(["nba.json"]);
    expect(sendGroup(boards, "page:none")).toEqual([]);
  });
});
