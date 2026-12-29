import { describe, expect, it } from "vitest";

import { kitFiles, manifestKey, usableManifest } from "./manifest";

const good = { api: 1, version: "1.76.0", js: "/calendar/slatekit/slatekit-Bsqj7KOP.js", css: "/calendar/slatekit/style-CRZ3Bvzc.css" };

describe("GT-5: the Slate kit manifest", () => {
  it("calendarkit's manifest of this API: used as it is", () => {
    expect(usableManifest(good)).toEqual(good);
    expect(usableManifest({ ...good, css: null })).toEqual({ ...good, css: null });
    expect(usableManifest({ ...good, js: `${good.js}?v=99` })?.js).toBe(`${good.js}?v=99`);
  });
  it("another API version: not used (the pinned copy is)", () => {
    expect(usableManifest({ ...good, api: 2 })).toBeNull();
    expect(usableManifest({ ...good, api: "1" })).toBeNull();
  });
  it("code from anywhere but calendarkit's own files is never run", () => {
    for (const js of ["https://evil.example/x.js", "//evil.example/x.js", "/other/x.js", "/calendar/../x.js", "javascript:alert(1)", "/calendar/x.js#a", 5, undefined])
      expect(usableManifest({ ...good, js }), String(js)).toBeNull();
    expect(usableManifest({ ...good, css: "https://evil.example/x.css" })).toBeNull();
  });
  it("GT-14: footykit's manifest is used only for footykit's own files, and calendarkit's only for calendarkit's", () => {
    const footy = { api: 1, version: "0.99.0", js: "/football/slatekit/slatekit-Bsqj7KOP.js", css: "/football/slatekit/style-CRZ3Bvzc.css" };
    expect(usableManifest(footy, "football")).toEqual(footy);
    expect(usableManifest(footy)).toBeNull();
    expect(usableManifest(good, "football")).toBeNull();
    for (const js of ["https://evil.example/football/x.js", "/football/../calendar/x.js", "/footballx/x.js", "/football"]) expect(usableManifest({ ...footy, js }, "football"), js).toBeNull();
    expect(usableManifest({ ...footy, css: "/calendar/slatekit/style.css" }, "football")).toBeNull();
  });
  it("GT-27: bettracker's betkit: its own files under /bets/, of the kit API asked for", () => {
    const bets = { api: 1, version: "0.122.0", js: "/bets/betkit/betkit-4L6ZI5CM.js", css: "/bets/betkit/betkit-6E58A3C9.css" };
    expect(usableManifest(bets, "bets", 1)).toEqual(bets);
    expect(usableManifest(bets, "bets", 2)).toBeNull();
    expect(usableManifest(bets, "calendar", 1)).toBeNull();
    for (const js of ["https://evil.example/bets/x.js", "/bets/../calendar/x.js", "/betsx/x.js"]) expect(usableManifest({ ...bets, js }, "bets", 1), js).toBeNull();
  });
  it("GT-156: TennisKit's kit comes from http://localhost:4270/slatekit/ on this PC, and from nowhere else", () => {
    const tennis = { api: 1, version: "0.20.1", js: "/slatekit/slatekit-f9f5a87e2c.js", css: "/slatekit/slatekit-285148736d.css" };
    const m = usableManifest(tennis, "slatekit", 1)!;
    expect(kitFiles(m, "slatekit")).toEqual(["http://localhost:4270/slatekit/slatekit-f9f5a87e2c.js", "http://localhost:4270/slatekit/slatekit-285148736d.css"]);
    for (const js of ["http://localhost:4271/slatekit/x.js", "http://127.0.0.1:4270/slatekit/x.js", "https://evil.example/slatekit/x.js", "//evil.example/slatekit/x.js", "@evil.example/slatekit/x.js", ":80/slatekit/x.js", "/slatekit/../notebook.json", "/slatekitx/x.js", "/rotakit/x.js", "/x.js"]) {
      expect(usableManifest({ ...tennis, js }, "slatekit", 1), js).toBeNull();
      expect(usableManifest({ ...tennis, css: js }, "slatekit", 1), js).toBeNull();
    }
    expect(usableManifest({ ...tennis, api: 2 }, "slatekit", 1)).toBeNull();
    // and no other kit gets that address
    for (const base of ["calendar", "football", "bets", "rotakit"] as const) {
      expect(usableManifest(tennis, base, 1), base).toBeNull();
      expect(kitFiles({ ...tennis, js: `/${base}/x.js`, css: null }, base)[0]).not.toContain("localhost");
    }
  });
  it("junk: not used", () => {
    for (const m of [null, undefined, "x", 1, [], {}]) expect(usableManifest(m)).toBeNull();
  });
  it("a new file (code or stylesheet) is a new kit", () => {
    expect(manifestKey(good)).not.toBe(manifestKey({ ...good, css: "/calendar/slatekit/style-new.css" }));
    expect(manifestKey(good)).toBe(manifestKey({ ...good, version: "other" }));
  });
});
