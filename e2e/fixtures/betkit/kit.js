// A stand-in for bettracker's betkit (its /bets/betkit/betkit-<hash>.js), for the Bets widget's e2e: the same names
// and the same contract (the page's React from globalThis.__betkitHost), with plain cards of bettracker's width.
const { jsx, jsxs } = globalThis.__betkitHost.jsxRuntime;

export const BETKIT_API = 1;
export const DAY_CARDS_API = 1;
export const LADDER_API = 1;
export const ladderUrl = (id) => `/bets/api/ladders?id=${encodeURIComponent(id)}`;
export const LadderCard = ({ ladder: { ladder: l } }) =>
  jsx("div", {
    className: "betkit",
    children: jsxs("div", {
      className: "fx-list",
      "data-testid": "ladder-card",
      children: [
        jsx("a", { href: l.url, "data-testid": "ladder-name", children: l.title }),
        l.pill && jsx("i", { className: "fx-pill", "data-testid": "ladder-pill", children: l.pill.label }),
        l.from && jsxs("p", { "data-testid": "ladder-origin", children: ["Started from: ", jsx("a", { href: l.from.url, "data-testid": "ladder-from", children: `${l.from.name} · ${l.from.how}` })] }),
        ...l.rows.map((r) => jsxs("div", { className: "fx-row", "data-testid": "ladder-row", children: [jsx("i", { children: r.number }), r.url ? jsx("a", { href: r.url, "data-testid": `ladder-${r.kind}`, children: r.text }) : jsx("b", { children: r.text }), jsx("span", { children: r.stake })] }, r.text)),
        jsx("p", { "data-testid": "ladder-next", children: l.line }),
      ],
    }),
  });
export const PLANNED_API = 1;
export const plannedUrl = (date) => `/bets/api/planned?date=${encodeURIComponent(date)}`;
export const PlannedCard = ({ day }) =>
  jsx("div", {
    className: "betkit",
    children: jsx("div", {
      className: "fx-list",
      "data-testid": "planned-card",
      children: day.picks.map((p) =>
        jsxs("div", { className: "fx-row", "data-testid": "planned-row", "data-state": p.state, children: [jsx("i", { children: p.odds }), p.url ? jsx("a", { href: p.url, "data-testid": "planned-bet", children: p.text }) : jsx("b", { children: p.text }), jsx("span", { children: p.pill.label }), jsx("span", { children: p.place && jsx("a", { href: p.place, "data-testid": "planned-place", children: "Place" }) })] }, p.id),
      ),
    }),
  });
export const dayCardsUrl = (date) => `/bets/api/cards?date=${encodeURIComponent(date)}`;

const Row = ({ of, kind, tag }) =>
  jsxs("div", {
    className: "fx-row",
    "data-testid": "bet-row",
    "data-kind": kind,
    children: [jsx("span", { className: "fx-when", children: of.situation === "live" ? "LIVE" : "PRE" }), jsx(tag, { children: of.title ?? of.text }), jsx("span", { children: `@ ${of.odds} · ${of.stake}` }), jsx("span", { className: "fx-pill", children: of.pill.label })],
  });

/** A day's bets: rows in one list, or with look "cards" its cards side by side. Every draw is counted (window.__betkitDraws), for "nothing is drawn again". */
export function BetCards({ day, look = "rows" }) {
  globalThis.__betkitDraws = (globalThis.__betkitDraws ?? 0) + 1;
  if (look === "rows")
    return jsx("div", {
      className: "betkit",
      "data-betkit": "",
      "data-kit-mark": "__MARK__",
      children: jsx("div", {
        className: "fx-list",
        "data-testid": "bet-rows",
        children: day.cards.flatMap((c) => [jsx(Row, { of: c, kind: "bet", tag: "b" }, c.key), ...c.lines.map((l, i) => jsx(Row, { of: l, kind: "piece", tag: "span" }, `${c.key}:${i}`))]),
      }),
    });
  return jsx("div", {
    className: "betkit",
    "data-betkit": "",
    "data-kit-mark": "__MARK__",
    children: jsx("div", {
      className: "fx-sheet",
      "data-testid": "card-sheet",
      style: { gridTemplateColumns: `repeat(${Math.max(1, Math.min(4, day.cards.length))}, 280px)` },
      children: day.cards.map((c) =>
        jsxs(
          "div",
          {
            className: "fx-card",
            "data-testid": "bet-card",
            children: [
              jsxs("div", { className: "fx-top", children: [jsx("b", { children: c.title }), jsx("i", { className: "fx-pill", children: c.pill.label })] }),
              jsx("span", { children: `@ ${c.odds} · ${c.stake}` }),
            ],
          },
          c.key,
        ),
      ),
    }),
  });
}
