// The close look at a face fills its frame with the head (the owner, 26 Dec 2026: "the profile picture didnt zoom in enough").
// HEAD in character.js says where each head is in its picture, WORN how far a hat reaches beyond it. A new character or hat without
// its numbers would stay small or lose its tip: this says which one is missing, tools/close.py measures it. How it looks in a page,
// and that nothing below shows at the corners: tests/character.mjs. Two layers with different corners anywhere: tests/corners-kit.mjs.
const fs = require("fs"), path = require("path"), root = path.join(__dirname, ".."), js = fs.readFileSync(path.join(root, "character.js"), "utf8"), css = fs.readFileSync(path.join(root, "character.css"), "utf8");
globalThis.window = globalThis; try { require("../shells.js"); } catch (e){} const core = globalThis.TPShellsCore, table = n => new Function("return " + new RegExp("var " + n + " = (\\{[^}]+\\})").exec(js)[1])(), HEAD = table("HEAD"), WORN = table("WORN"); let ok = 0; const bad = [];
const check = (w, y, x) => { if (y) ok++; else bad.push(w + (x === undefined ? "" : " " + JSON.stringify(x))); };
for (const id of Object.keys(core.COLS)){ const h = HEAD[id]; check(id + ": where the head is", h && h.length === 4 && h[0] < h[2] && h[1] < h[3] && h[2] <= 768 && h[3] <= 768, h);
  // the owner's complaint: less than 1.2 times as large as the whole picture isn't a close look (a frame is about 5 wide and 4 high)
  if (h) check(id + ": the bare head is really close", Math.min(768 / (h[2] - h[0]), 768 * .8 / (h[3] - h[1])) > 1.19, h);
  for (const p of core.pieces(id)) if (core.at(id, p) === "head") check(id + "-" + p + ": how far it reaches (python3 tools/close.py " + id + ")", WORN[id + "-" + p]); }
for (const k of Object.keys(WORN)){ const [id, p] = k.split("-"); check(k + ": belongs to a piece there is", p === "own" || core.pieces(id).includes(p)); }
check("one corner for the ring and for the face over it", /--car-r:/.test(css) && (css.match(/border-radius:var\(--car-r\)/g) || []).length === 3 && !/\.cp-card \.car-stage\{[^}]*border-radius/.test(css));
check("the ring takes the picture's own colour before the picture reaches the corners", /\.car-stage\.is-near::after\{ opacity:1; transition:opacity \.2s/.test(css) && /duration: there \? 380 : 260/.test(js));
// a seam, ring or frame on a ::before or ::after further in (or out) than its box may not simply inherit the box's corner: inner radius = outer radius minus the gap. "Go in" had it wrong (30 Dec 2026):
// draw it as an outline with a negative outline-offset at inset:0, the browser works its corner out. What the eye gets, on every page: tests/corners-kit.mjs
for (const f of fs.readdirSync(root).filter(f => /\.(css|js|html)$/.test(f))) for (const m of fs.readFileSync(path.join(root, f), "utf8").matchAll(/[^{}]*::?(?:before|after)[^{}]*\{([^{}]*)\}/g)){ const i = /inset:\s*(-?[\d.]+)px\s*(?:;|$)/.exec(m[1]); if (i && +i[1]) check(f + ": a frame " + i[1] + " px further in with its box's own corner: " + m[0].trim().slice(0, 90), !/border-radius:\s*inherit/.test(m[1])); }
console.log(bad.map(b => "FAIL " + b).join("\n") + (bad.length ? "\n" : "") + "check-v2-close: " + ok + "/" + (ok + bad.length)); process.exit(bad.length ? 1 : 0);
