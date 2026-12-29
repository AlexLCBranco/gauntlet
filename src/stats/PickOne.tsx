import { useEffect, useId, useLayoutEffect, useRef, useState } from "react";

import { findIn, type Choice } from "./findIn";

/**
 * GT-147: a box to pick one name from a list. Click it: the whole list. Type: the names that have those letters anywhere
 * (findIn.ts). Arrows and Enter pick, Esc closes only the list, and leaving it keeps what was picked.
 */
export function PickOne(props: {
  label: string;
  testid: string;
  value: Choice | null;
  options: readonly Choice[];
  /** Shown under the others whatever is typed: ESPN's own answers to it. */
  extra?: readonly Choice[];
  /** The first choice, for "none of them" ("Any team"). */
  none?: string;
  placeholder?: string;
  /** Said in the list when it has no names. */
  note?: string;
  disabled?: boolean;
  autoFocus?: boolean;
  onPick: (c: Choice | null) => void;
  /** What is typed now ("" = nothing). */
  onType?: (typed: string) => void;
  /** Enter while the list is closed; left out = it opens. */
  onEnter?: () => void;
}) {
  const { label, testid, value, options, extra = [], none, onPick, onType } = props;
  const id = useId();
  const input = useRef<HTMLInputElement>(null);
  const list = useRef<HTMLDivElement>(null);
  const [open, setOpen] = useState(false);
  const [typed, setTyped] = useState<string | null>(null);
  const [lit, setLit] = useState(0);
  /** The lit line has to be seen: after an arrow and on opening, not when the pointer lights it. */
  const [look, setLook] = useState(0);

  const text = typed ?? "";
  const names = findIn(options, text);
  const lines: (Choice | null)[] = [...(none !== undefined && !text.trim() ? [null] : []), ...names, ...extra.filter((e) => !names.some((n) => n.id === e.id))];
  const at = Math.min(lit, lines.length - 1);

  const type = (t: string | null) => {
    setTyped(t);
    onType?.(t ?? "");
  };
  const show = () => {
    if (open) return;
    setOpen(true);
    setLit(Math.max(0, lines.findIndex((c) => (c?.id ?? "") === (value?.id ?? ""))));
    setLook((n) => n + 1);
    input.current?.select();
  };
  const close = () => {
    setOpen(false);
    type(null);
  };
  const pick = (c: Choice | null) => {
    onPick(c);
    close();
  };

  useLayoutEffect(() => {
    if (open) list.current?.querySelector('[data-lit="true"]')?.scrollIntoView({ block: "nearest" });
  }, [open, look]);
  // the name just picked is marked, so typing again starts a new search
  useEffect(() => {
    if (!open && document.activeElement === input.current) input.current?.select();
  }, [open]);
  // Esc is the list's while it is open: seen before the window's own (on the document), which would close it all
  const shut = useRef(close);
  shut.current = close;
  useEffect(() => {
    if (!open) return;
    const esc = (e: KeyboardEvent) => {
      if (e.key !== "Escape") return;
      e.preventDefault();
      e.stopPropagation();
      shut.current();
    };
    window.addEventListener("keydown", esc, true);
    return () => window.removeEventListener("keydown", esc, true);
  }, [open]);

  return (
    <div className="gst-pick-label">
      <label htmlFor={id}>{label}</label>
      <div className="gst-one">
        <input
          ref={input}
          id={id}
          type="text"
          role="combobox"
          autoComplete="off"
          spellCheck={false}
          aria-expanded={open}
          aria-controls={`${id}-list`}
          aria-autocomplete="list"
          aria-activedescendant={open && at >= 0 ? `${id}-${at}` : undefined}
          data-testid={testid}
          data-value={value?.id ?? ""}
          autoFocus={props.autoFocus}
          disabled={props.disabled}
          placeholder={props.placeholder}
          value={typed ?? value?.name ?? none ?? ""}
          onFocus={(e) => e.target.select()}
          onClick={show}
          onBlur={() => open && close()}
          onChange={(e) => {
            setOpen(true);
            setLit(0);
            setLook((n) => n + 1);
            type(e.target.value);
          }}
          onKeyDown={(e) => {
            if (e.key === "ArrowDown" || e.key === "ArrowUp") {
              e.preventDefault();
              if (!open) return show();
              setLit(Math.max(0, Math.min(lines.length - 1, at + (e.key === "ArrowDown" ? 1 : -1))));
              setLook((n) => n + 1);
            } else if (e.key === "Enter") {
              e.preventDefault();
              if (open) {
                if (at >= 0) pick(lines[at]!);
              } else if (props.onEnter) props.onEnter();
              else show();
            }
          }}
        />
        {open && (
          <div ref={list} id={`${id}-list`} role="listbox" aria-label={label} className="gst-one-list" data-testid={`${testid}-list`} onMouseDown={(e) => e.preventDefault()}>
            {lines.map((c, i) => (
              <div
                key={c?.id ?? ""}
                id={`${id}-${i}`}
                role="option"
                aria-selected={(c?.id ?? "") === (value?.id ?? "")}
                data-testid={`${testid}-option`}
                data-lit={i === at || undefined}
                onPointerMove={() => i !== at && setLit(i)}
                onClick={() => pick(c)}
              >
                {c ? c.name : none}
                {c?.hint && <span className="gst-pick-hint"> {c.hint}</span>}
              </div>
            ))}
            {!lines.length && (
              <div className="gst-pick-hint gst-one-note" data-testid={`${testid}-note`}>
                {props.note ?? "No name has those letters."}
              </div>
            )}
          </div>
        )}
      </div>
    </div>
  );
}
