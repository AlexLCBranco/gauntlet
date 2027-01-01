import type { Page } from "./test";

/**
 * GT-166: what does not fit in the window, read from the boxes on screen. Each trouble is one line; none = all fits.
 * Everything over the whiteboard counts (bars, panels, menus, pop-ups) and every other page whole. What lies on a board
 * (the canvas) does not: a widget keeps the size the owner gave it.
 */
export const misfits = (page: Page) =>
  page.evaluate(() => {
    const out = new Set<string>();
    const [W, H] = [document.documentElement.clientWidth, window.innerHeight];
    const SLACK = 2;
    /** The things that stand over the whiteboard at the same time: none may lie over another. */
    const STANDING =
      '[data-testid="game-strip"], [data-testid="ladder-bar"], .tlui-menu-zone, .gk-toolbar, .gauntlet-day-line, [data-testid="style-panel"], [data-testid="style-panel-tab"], .gauntlet-zoom-undo > .gauntlet-island, .gauntlet-pages, [data-testid="markup-bar"], [data-testid="map-editing-bar"]';
    const name = (el: Element) =>
      `${el.tagName.toLowerCase()}${el.getAttribute("data-testid") ? `[${el.getAttribute("data-testid")}]` : ""}.${(el.getAttribute("class") ?? "").split(" ").slice(0, 2).join(".")} "${(el.textContent ?? "").trim().slice(0, 30)}"`;
    const wide = Math.max(document.scrollingElement!.scrollWidth, document.body.scrollWidth) - W;
    if (wide > 1) out.add(`the page scrolls sideways by ${wide}px`);

    const unseen = (el: Element) =>
      !el.checkVisibility({ opacityProperty: true, visibilityProperty: true }) || !!el.closest('.tl-canvas, .tl-watermark_SEE-LICENSE, svg, [hidden], option, style, script, .tl-skip-to-main-content, [inert]');
    /** The part of an element that its scrolling and clipping parents let through, and whether one of them scrolls down. */
    const clip = (el: Element) => {
      const c = { l: -1e9, t: -1e9, r: 1e9, b: 1e9, down: false };
      for (let p: Element | null = el; p && p !== document.documentElement && p !== document.body; p = p.parentElement) {
        const s = getComputedStyle(p);
        const r = p.getBoundingClientRect();
        if (s.overflowX !== "visible") Object.assign(c, { l: Math.max(c.l, r.left), r: Math.min(c.r, r.right) });
        if (s.overflowY !== "visible") Object.assign(c, { t: Math.max(c.t, r.top), b: Math.min(c.b, r.bottom) });
        if (/auto|scroll/.test(s.overflowY) && p.scrollHeight > p.clientHeight + 1) c.down = true;
        if (s.position === "fixed") break;
      }
      return c;
    };
    /** In a box that lies over the rest (a menu, a dialog, a pop-up)? Two of those, or one and a bar, may overlap. */
    const layer = (el: Element) => {
      for (let p: Element | null = el; p && p !== document.body; p = p.parentElement) {
        const s = getComputedStyle(p);
        if (s.position === "fixed" || (s.position === "absolute" && s.zIndex !== "auto")) return p;
      }
      return null;
    };

    const texts: { el: Element; layer: Element | null; l: number; t: number; r: number; b: number }[] = [];
    const walk = document.createTreeWalker(document.body, NodeFilter.SHOW_TEXT);
    for (let n = walk.nextNode(); n; n = walk.nextNode()) {
      const el = n.parentElement!;
      if (!n.textContent!.trim() || unseen(el)) continue;
      const c = clip(el);
      const range = document.createRange();
      range.selectNodeContents(n);
      for (const r of range.getClientRects()) {
        if (r.width < 1) continue;
        const b = { el, layer: layer(el), l: Math.max(r.left, c.l), t: Math.max(r.top, c.t), r: Math.min(r.right, c.r), b: Math.min(r.bottom, c.b) };
        const cutSideways = r.right > c.r + SLACK || r.left < c.l - SLACK;
        const inRow = r.top < c.b && r.bottom > c.t;
        let dots = false;
        for (let p: Element | null = el; p && !dots && p !== document.body; p = p.parentElement) dots = getComputedStyle(p).textOverflow === "ellipsis";
        if (cutSideways && inRow && !dots) out.add(`cut: ${name(el)}`);
        if (b.r - b.l < 1 || b.b - b.t < 1) continue;
        if (b.r > W + 1 || b.l < -1) out.add(`past the window's side: ${name(el)}`);
        // the letters are lower than their line
        const lead = (b.b - b.t) * 0.2;
        texts.push({ ...b, t: b.t + lead, b: b.b - lead });
      }
    }
    texts.sort((a, b) => a.t - b.t);
    texts.forEach((a, i) => {
      for (let j = i + 1; j < texts.length && texts[j]!.t < a.b; j++) {
        const b = texts[j]!;
        if (a.el === b.el || a.layer !== b.layer) continue;
        if (Math.min(a.r, b.r) - Math.max(a.l, b.l) > SLACK && Math.min(a.b, b.b) - Math.max(a.t, b.t) > SLACK) out.add(`text over text: ${name(a.el)} and ${name(b.el)}`);
      }
    });

    for (const el of document.querySelectorAll("body *")) {
      if (el.clientWidth && el.scrollWidth > el.clientWidth + SLACK && /auto|scroll/.test(getComputedStyle(el).overflowX) && !unseen(el) && !el.matches("input, textarea")) out.add(`scrolls sideways: ${name(el)}`);
    }
    // the whiteboard's own page never scrolls; another page may scroll down
    const fixedPage = !!document.querySelector(".tl-canvas");
    for (const el of document.querySelectorAll('button, a[href], input, select, textarea, [role="menuitem"]')) {
      if (unseen(el) || getComputedStyle(el).pointerEvents === "none") continue;
      const r = el.getBoundingClientRect();
      if (!r.width || !r.height) continue;
      const c = clip(el);
      if (r.right > W + 1 || r.left < -1 || r.right > c.r + SLACK || r.left < c.l - SLACK) out.add(`control out of reach sideways: ${name(el)}`);
      const own = fixedPage || getComputedStyle(layer(el) ?? el).position === "fixed";
      // its middle: what is pressed
      const middle = (r.top + r.bottom) / 2;
      if (own && !c.down && (middle > Math.min(H, c.b) - 4 || middle < Math.max(0, c.t) + 4)) out.add(`control out of reach, up or down: ${name(el)}`);
    }

    // in one of our bars: a control never lies over another
    const controls = [...document.querySelectorAll(':is(.gs-game-bar, .lib-bar) :is(button, a[href], [contenteditable="true"], .fk-card-main, .fk-gnote, .ck-gnote, .gs-bar-links, .gs-match-facts, .ck-slate-info)')]
      .filter((e) => !unseen(e) && getComputedStyle(e).pointerEvents !== "none")
      .map((e) => ({ e, layer: layer(e), r: e.getBoundingClientRect(), c: clip(e) }))
      .map(({ e, layer, r, c }) => ({ e, layer, l: Math.max(r.left, c.l), t: Math.max(r.top, c.t), r: Math.min(r.right, c.r), b: Math.min(r.bottom, c.b) }));
    controls.forEach((a, i) => {
      for (const b of controls.slice(i + 1)) {
        if (a.layer !== b.layer || a.e.contains(b.e) || b.e.contains(a.e)) continue;
        if (Math.min(a.r, b.r) - Math.max(a.l, b.l) > 3 && Math.min(a.b, b.b) - Math.max(a.t, b.t) > 3) out.add(`controls on each other: ${name(a.e)} and ${name(b.e)}`);
      }
    });

    const standing = [...document.querySelectorAll(STANDING)].filter((e) => !unseen(e)).map((e) => ({ e, r: e.getBoundingClientRect() }));
    standing.forEach((a, i) => {
      if (a.r.left < -1 || a.r.right > W + 1 || a.r.top < -1 || a.r.bottom > H + 1) out.add(`past the window: ${name(a.e)}`);
      for (const b of standing.slice(i + 1)) {
        if (a.e.contains(b.e) || b.e.contains(a.e)) continue;
        if (Math.min(a.r.right, b.r.right) - Math.max(a.r.left, b.r.left) > 1 && Math.min(a.r.bottom, b.r.bottom) - Math.max(a.r.top, b.r.top) > 1) out.add(`over each other: ${name(a.e)} and ${name(b.e)}`);
      }
    });
    // a menu, a dialog or a pop-up is whole in the window
    for (const el of document.querySelectorAll('[role="menu"], [role="dialog"], [data-testid$="-picker"], [data-testid="stamps-tray"], [data-testid="stamps-library"], [data-testid="slate-kinds"], [data-testid="contextual-toolbar"]')) {
      if (unseen(el)) continue;
      const [box, c] = [el.getBoundingClientRect(), clip(el.parentElement!)];
      // one that scrolls inside its dialog: the part that is seen
      const r = c.down ? { left: box.left, right: box.right, top: Math.max(box.top, c.t), bottom: Math.min(box.bottom, c.b) } : box;
      if (r.left < -1 || r.right > W + 1 || r.top < -1 || r.bottom > H + 1) out.add(`past the window: ${name(el)}`);
    }
    return [...out];
  });
