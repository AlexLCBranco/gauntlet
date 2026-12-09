import { describe, expect, it } from "vitest";

import { slateMigrations } from "./SlateShape";

describe("GT-31: the NBA Slate's snug migration", () => {
  it("a Slate saved before GT-31 comes in not snug (its first sizing moves it by the old margin); down takes the prop off", () => {
    const step = slateMigrations.sequence.find((m) => "id" in m && m.id.endsWith("/3")) as { up: (p: Record<string, unknown>) => void; down: (p: Record<string, unknown>) => void };
    const props: Record<string, unknown> = { date: "2026-12-01", scale: 0.5 };
    step.up(props);
    expect(props.snug).toBe(false);
    step.down(props);
    expect("snug" in props).toBe(false);
  });
});
