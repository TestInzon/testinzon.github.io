// check-v2532 — the games' backdrops (v2.53.2, the owner's own set since v2.244.0). node tests/check-v2532.js
const fs = require("fs"), path = require("path");
const root = path.join(__dirname, "..");
let pass = 0, fail = 0;
function check(n, ok){ if (ok) pass++; else { fail++; console.log("FAIL  " + n); } }
const css = fs.readFileSync(path.join(root, "app.css"), "utf8");
// WebP VP8 (lossy) frame size from the header.
function webpSize(f){ const b = fs.readFileSync(f); const i = b.indexOf("VP8 "); if (i < 0) return null; const o = i + 8 + 6; return [b.readUInt16LE(o) & 0x3fff, b.readUInt16LE(o + 2) & 0x3fff]; }
// The owner's own set (25 Dec 2026): each scene in two looks and two languages. "inked" is what everyone
// sees; "soft" stands behind html[data-backdrop="soft"], the prize (backdrop.js).
const PAGES = { fv: "fv-page", stamp: "stamp-page", impostor: "imp-page" }, CAP = { fv: 400, stamp: 400, impostor: 250 };
const rule = (sel, file) => css.indexOf("\n" + sel + " .game-bg{ background-image:url(\"assets/backdrops/" + file + ".webp\"); }");
for (const g in PAGES) for (const look of ["inked", "soft"]){
  for (const l of ["en", "ko"]){
    const n = "bg-" + g + "-" + look + "-" + l, f = path.join(root, "assets/backdrops/" + n + ".webp"), o = path.join(root, "assets/backdrops/source/" + n + ".webp");
    const z = fs.existsSync(f) && webpSize(f), y = fs.existsSync(o) && webpSize(o);
    check(n + ": 1280x720, under " + CAP[g] + " KB, with its full-size picture kept", z && z[0] === 1280 && z[1] === 720 && fs.statSync(f).size < CAP[g] * 1024 && y && y[0] === 2048 && y[1] === 1152);
  }
  const at = look === "soft" ? 'html[data-backdrop="soft"]' : "", ko = rule((at + " body." + PAGES[g]).trim(), "bg-" + g + "-" + look + "-ko"), en = rule((at || "html") + ':not([lang^="ko"]) body.' + PAGES[g], "bg-" + g + "-" + look + "-en");
  check(g + ", " + look + ": Korean by default, every other language the English, keyed on <html lang> (switches live)", ko > 0 && en > ko);
}
const film = fs.readFileSync(path.join(root, "fv-cine.css"), "utf8");
check("the count-in stands in the same picture as the page, look and language", ["inked-en", "inked-ko", "soft-en", "soft-ko"].every(k => film.includes("bg-fv-" + k + ".webp")));
for (const p of ["stamp", "fast-victorious", "impostor"])
  check(p + " sets <html lang> before first paint (no flash of the other art)", /if \(v === "ko"\) document\.documentElement\.setAttribute\("lang", "ko"\);/.test(fs.readFileSync(path.join(root, p + ".html"), "utf8")));
const imp = fs.readFileSync(path.join(root, "impostor.html"), "utf8"), cine = fs.readFileSync(path.join(root, "impostor-cine.css"), "utf8");
check("Impostor has the backdrop", /<div class="game-bg" aria-hidden="true">/.test(imp));
check("Impostor: nothing paints over its picture (no background shorthand; the wash is a see-through one)", !/body\.imp-page \.game-bg\{[^}]*background:/.test(cine) && [...cine.matchAll(/\.imp-page \.game-bg::after\{([^}]*)\}/g)].every(m => /^ background:linear-gradient\((180deg|rgba\([\d,.]+\)|[\d%, ])+\); $/.test(m[1])));
// On no shape of screen is a face cut in two. Faces with hats and ears, both looks, in the 1280x720 picture (left, right).
const FACES = { fv: [[115, 262], [355, 465], [625, 750], [920, 1060]], stamp: [[150, 292], [326, 487], [898, 1008]], impostor: [[86, 236], [298, 552], [735, 892], [1026, 1190]] };
const SHAPES = { fv: 6, stamp: 5, impostor: 10 };
for (const g in FACES){
  const cutAt = [], from_ = g === "impostor" ? cine : css;
  const parts = [...from_.matchAll(new RegExp("@media ([^{]*aspect-ratio[^{]*)\\{ body(?:\\.game-page)?\\." + PAGES[g] + " \\.game-bg\\{([^}]*)\\}", "g"))].map(m => ({ lo: +(m[1].match(/min-aspect-ratio:(\d+)/) || [0, 0])[1] / 100, hi: +(m[1].match(/max-aspect-ratio:(\d+)/) || [0, 999])[1] / 100, size: +(m[2].match(/background-size:auto (\d+)lvh/) || [0, 100])[1] / 100, pos: m[2].match(/background-position:(\S+)/)[1] }));
  for (let n = 420; n < 3000; n += 5){
    const ar = n / 1000, r = parts.filter(p => ar >= p.lo && ar <= p.hi).pop(), k = Math.max((r ? r.size : 1), r && r.size > 1 ? 0 : ar * 720 / 1280), seen = ar * 720 / k;   // k: how much larger than "as high as the screen"
    const from = !r ? (1280 - seen) / 2 : /lvh/.test(r.pos) ? -parseFloat(r.pos) * 7.2 / k : (1280 - seen) * parseFloat(r.pos) / 100, to = from + seen;
    if (from < -1 || to > 1281 || FACES[g].some(([a, b]) => (from > a && from < b) || (to > a && to < b))) cutAt.push(ar);
  }
  check(g + ": " + SHAPES[g] + " shapes of screen have their own part of the picture (" + parts.length + ")", parts.length === SHAPES[g]);
  check(g + ": no face is cut on any shape of screen (" + cutAt.join(", ") + ")", !cutAt.length);
}
// The covers and the Impostor card, in the same hand (v2.244.0).
const appJs = fs.readFileSync(path.join(root, "app-common.js"), "utf8"), home = fs.readFileSync(path.join(root, "home.html"), "utf8");
for (const c of ["origin", "showdown", "stamp", "impostor"]) for (const e of ["", "-en"]){
  const f = "assets/covers/cover-" + c + "-accessories" + e + ".webp", z = fs.existsSync(path.join(root, f)) && webpSize(path.join(root, f));
  check(f + ": 1280x720, under 340 KB, on the card and warmed up by Home", z && z[0] === 1280 && z[1] === 720 && fs.statSync(path.join(root, f)).size < 340 * 1024 && appJs.includes('"' + f + '"') && home.includes('"' + path.basename(f) + '"'));
}
// Guard: every backdrop app.css asks for exists, and every backdrop on disk is used (no broken or orphaned art).
const asked = [...(css + fs.readFileSync(path.join(root, "where.css"), "utf8")).matchAll(/assets\/backdrops\/([\w.-]+\.webp)/g)].map(m => m[1]);
const onDisk = fs.readdirSync(path.join(root, "assets/backdrops")).filter(f => f.endsWith(".webp"));
check("every backdrop app.css asks for is on disk (" + asked.filter(f => !onDisk.includes(f)).join(", ") + ")", asked.every(f => onDisk.includes(f)));
check("every backdrop on disk is used (" + onDisk.filter(f => !asked.includes(f)).join(", ") + ")", onDisk.every(f => asked.includes(f)));
console.log("check-v2532: " + pass + "/" + (pass + fail));
process.exit(fail ? 1 : 0);
