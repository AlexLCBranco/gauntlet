import { DefaultColorStyle, react, type Editor } from "tldraw";

/**
 * GT-40: `--gk-tc-<name>` on the whiteboard's container for every tldraw
 * colour, as tldraw draws it in the mode shown (its "black" is white in
 * dark mode), so a coloured word follows dark / light mode like the rest of
 * the page. Returns the stop.
 */
export function watchTextColorVars(editor: Editor): () => void {
  return react("text colour variables", () => {
    const colors = editor.getCurrentTheme().colors[editor.getColorMode()] as unknown as Record<string, { solid?: string }>;
    const el = editor.getContainer();
    for (const name of DefaultColorStyle.values) {
      const solid = colors[name]?.solid;
      if (solid) el.style.setProperty(`--gk-tc-${name}`, solid);
    }
  });
}
