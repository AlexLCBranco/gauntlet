// GT-41: a Slate note's text field. Since calendarkit CK-56 / footykit FK-114 it is the kits' styled-text box (an
// editable element, `data-testid="note-text"`); before, a textarea. Pure DOM, no kit code: the style panel uses it too.

/** `el` when it is a Slate note's text field (either kind), else null. */
export const noteField = (el: Element | EventTarget | null): HTMLElement | null =>
  el instanceof HTMLElement && (el instanceof HTMLTextAreaElement || (el.isContentEditable && el.matches('[data-testid="note-text"]'))) ? el : null;
