import { describe, expect, it } from "vitest";

import { ladderFacts, type LadderAnswer } from "../bets/ladder";
import { addLadderBoard, ladderAddress, ladderBoardList, ladderOfAddress, LADDER_BOARDS_KEY, noteLadder, noteLadderGone, readLadderBoards, removeLadderBoard } from "./ladderBoards";

function store(first?: string) {
  let v = first ?? null;
  let writes = 0;
  return { getItem: () => v, setItem: (_k: string, t: string) => void ((v = t), writes++), writes: () => writes };
}
const answer = (more: object): LadderAnswer => ({ api: 1, labelTones: {}, stamp: "s", ladder: { id: "l1", title: "To 20k", picks: "A → B", rows: [], bars: [], pill: { label: "Alive H$ 5,00", tone: "alive" }, status: { state: "alive" }, ...more } }) as unknown as LadderAnswer;

describe("GT-137: the list of ladder boards", () => {
  it("the address is the one bettracker's Board button opens; a strange id opens the whiteboard", () => {
    expect(ladderAddress("0b7c-1")).toBe("/?ladder=0b7c-1");
    expect(ladderOfAddress("?ladder=0b7c-1")).toBe("0b7c-1");
    for (const bad of ["", "?ladder=", "?ladder=a/b", `?ladder=${"x".repeat(65)}`, "?game=1"]) expect(ladderOfAddress(bad)).toBeNull();
  });
  it("one that is over goes among the finished, under the day of its last bet, and comes back when it is played again", () => {
    const s = store();
    addLadderBoard("l1", { name: "To 20k" }, s, 1);
    addLadderBoard("l2", { name: "Small" }, s, 2);
    addLadderBoard("l1", { name: "Another name" }, s, 3);
    expect(ladderBoardList(readLadderBoards(s)).open.map((b) => b.name)).toEqual(["Small", "To 20k"]);
    noteLadder("l1", { name: "To 30k", picks: "A → B", day: "2026-12-25", ending: "Dead" }, s);
    const { open, over } = ladderBoardList(readLadderBoards(s));
    expect([open.map((b) => b.id), over]).toEqual([["l2"], [{ id: "l1", name: "To 30k", picks: "A → B", made: 1, day: "2026-12-25", over: "Dead" }]]);
    noteLadder("l1", { name: "To 30k", picks: "A → B", day: "2026-12-26", ending: "" }, s);
    expect(ladderBoardList(readLadderBoards(s)).over).toEqual([]);
  });
  it("news that change nothing, or of a ladder with no board, write nothing; a deleted ladder's board stays", () => {
    const s = store();
    addLadderBoard("l1", { name: "To 20k" }, s, 1);
    const before = s.writes();
    noteLadder("l1", { name: "To 20k", picks: "", day: "", ending: "" }, s);
    noteLadder("other", { name: "x", picks: "", day: "", ending: "" }, s);
    noteLadderGone("other", s);
    expect(s.writes()).toBe(before);
    noteLadderGone("l1", s);
    expect(readLadderBoards(s).l1).toMatchObject({ name: "To 20k", over: "Not in bettracker any more" });
    removeLadderBoard("l1", s);
    expect(readLadderBoards(s)).toEqual({});
  });
  it("an unreadable list is no list", () => {
    for (const bad of ["{", "[]", "3", '{"a/b":{},"l":null}']) expect(readLadderBoards(store(bad))).toEqual({});
    expect(LADDER_BOARDS_KEY).toBe("gauntlet:ladder-boards");
  });
});

describe("GT-137: what the bar on top says of a ladder", () => {
  const rung = (number: number, result: string, day = "2026-12-20") => ({ number, result, day, text: `Bet ${number}`, bets: [], legs: [] });
  it("the rung it is on, in plain words", () => {
    const says = (more: object) => ladderFacts(answer(more)).rung;
    expect(says({ rungs: [] })).toBe("No bet yet");
    expect(says({ rungs: [rung(1, "won"), rung(2, "pending")] })).toBe("On rung 2");
    expect(says({ rungs: [rung(1, "won"), rung(2, "won")] })).toBe("Rung 2 won, rung 3 is next");
    expect(says({ rungs: [rung(1, "won"), rung(2, "lost")], status: { state: "dead" } })).toBe("Ended on rung 2");
  });
  it("its money, goals and what started it; how it ended only once it is over", () => {
    const from = { name: "AD dutch", how: "both won", url: "/bets?sel=dutch%3Aad" };
    expect(ladderFacts(answer({ from, bars: [{ bar: {}, text: "H$ 5 of H$ 20" }, { bar: {} }], rungs: [rung(1, "pending", "2026-12-21")] }))).toMatchObject({ name: "To 20k", pill: { label: "Alive H$ 5,00", tone: "alive" }, goals: ["H$ 5 of H$ 20"], from, day: "2026-12-21", ending: "" });
    expect(ladderFacts(answer({ pill: { label: "Dead", tone: "loss" }, status: { state: "dead" } })).ending).toBe("Dead");
    expect(ladderFacts(answer({ pill: { label: "Waiting", tone: "pending" }, status: { state: "waiting" } })).ending).toBe("");
    // a link that is not bettracker's own is no link
    expect(ladderFacts(answer({ from: { ...from, url: "javascript:alert(1)" } })).from).toBeUndefined();
  });
  it("GT-142: its messages in SelfChat, at bettracker's address; an older bettracker gives none", () => {
    const chat = "https://selfchat.alexlcb.workers.dev/?ramble=ladder%3Al1";
    expect(ladderFacts(answer({ chat })).chat).toBe(chat);
    for (const bad of [undefined, null, 3, "", "javascript:alert(1)", "/bets"]) expect(ladderFacts(answer({ chat: bad })).chat).toBe("");
  });
});
