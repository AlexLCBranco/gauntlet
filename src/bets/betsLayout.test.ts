import { expect, it } from "vitest";

import { betsMigrations } from "./BetsShape";

it("GT-77: every Bets widget from before shows as rows: with no layout (before GT-53), its cards in a row or in a column", () => {
  const steps = betsMigrations.sequence as unknown as { up: (p: Record<string, unknown>) => void }[];
  for (const [from, props] of [[0, {}], [1, { layout: "row" }], [1, { layout: "column" }]] as const) {
    const p: Record<string, unknown> = { ...props };
    for (const s of steps.slice(from)) s.up(p);
    expect(p).toEqual({ layout: "rows", only: "" });
  }
});
