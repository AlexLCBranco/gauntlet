import { expect, it } from "vitest";

import { shownOpacity } from "./shownOpacity";

// Plain stand-ins for DOM nodes: a parent link and an opacity each.
type Node = { parentElement: Node | null; opacity: number };
const node = (opacity: number, parentElement: Node | null = null): Node => ({ parentElement, opacity });
const run = (el: Node, root: Node) => shownOpacity(el as unknown as Element, root as unknown as Element, (e) => (e as unknown as Node).opacity);

it("a card button whose group is faded out counts as hidden, though its own opacity is 1 (Boardkit BD-3)", () => {
  const root = node(1);
  const card = node(1, root);
  const group = node(0, card);
  const button = node(1, group);
  expect(run(button, root)).toBe(0);
  group.opacity = 1;
  expect(run(button, root)).toBe(1);
});

it("stops at the root: what is above it does not count", () => {
  const above = node(0);
  const root = node(0.5, above);
  const button = node(0.8, node(1, root));
  expect(run(button, root)).toBeCloseTo(0.8);
});
