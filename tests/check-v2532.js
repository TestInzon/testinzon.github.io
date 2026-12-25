// check-v2532 — Stamp the Word's English backdrop (v2.53.2). node tests/check-v2532.js
const fs = require("fs"), path = require("path"), crypto = require("crypto");
const root = path.join(__dirname, "..");
let pass = 0, fail = 0;
function check(n, ok){ if (ok) pass++; else { fail++; console.log("FAIL  " + n); } }
const css = fs.readFileSync(path.join(root, "app.css"), "utf8");
const orig = path.join(root, "assets/backdrops/source/bg-stamp-en-original.webp");
const opt = path.join(root, "assets/backdrops/bg-stamp-en.webp");
check("the owner's original file is kept, byte for byte", fs.existsSync(orig) &&
  crypto.createHash("sha256").update(fs.readFileSync(orig)).digest("hex") === "9ba377fb2b044055a05d4c449dfa86448a3e913f7a3c43401d299d1a52462799");
// WebP VP8 (lossy) frame size from the header.
function webpSize(f){ const b = fs.readFileSync(f); const i = b.indexOf("VP8 "); if (i < 0) return null; const o = i + 8 + 6; return [b.readUInt16LE(o) & 0x3fff, b.readUInt16LE(o + 2) & 0x3fff]; }
const s = fs.existsSync(opt) && webpSize(opt);
check("the site loads an optimised copy, 1280x720 like the other backdrops", s && s[0] === 1280 && s[1] === 720);
check("the optimised copy is light (under 400 KB)", fs.existsSync(opt) && fs.statSync(opt).size < 400 * 1024);
check("Korean keeps the original art", /body\.stamp-page \.game-bg\{ background-image:url\("assets\/backdrops\/bg-stamp\.webp"\); \}/.test(css));
check("every other language gets the English art, keyed on <html lang> (switches live)", /html:not\(\[lang\^="ko"\]\) body\.stamp-page \.game-bg\{ background-image:url\("assets\/backdrops\/bg-stamp-en\.webp"\); \}/.test(css));
check("the English rule comes after the default (wins the cascade)", css.indexOf("bg-stamp-en.webp") > css.indexOf('bg-stamp.webp"'));
check("Stamp sets <html lang> before first paint (no flash of the other art)", /if \(v === "ko"\) document\.documentElement\.setAttribute\("lang", "ko"\);/.test(fs.readFileSync(path.join(root, "stamp.html"), "utf8")));
// v2.53.4: Fast & Victorious, the same way.
const origFv = path.join(root, "assets/backdrops/source/bg-fv-en-original.webp"), optFv = path.join(root, "assets/backdrops/bg-fv-en.webp");
check("F&V: the owner's original kept byte for byte", fs.existsSync(origFv) && crypto.createHash("sha256").update(fs.readFileSync(origFv)).digest("hex") === "e4f4a9549e5a9ef8c50e5822d2ca3f126913edc7628bb1592c76cffe4044f222");
const sf = fs.existsSync(optFv) && webpSize(optFv);
check("F&V: optimised copy 1280x720 under 400 KB", sf && sf[0] === 1280 && sf[1] === 720 && fs.statSync(optFv).size < 400 * 1024);
check("F&V: Korean gets the kart art (bg-fv-ko), every other language the English", /body\.fv-page \.game-bg\{ background-image:url\("assets\/backdrops\/bg-fv-ko\.webp"\); \}/.test(css) && /html:not\(\[lang\^="ko"\]\) body\.fv-page \.game-bg\{ background-image:url\("assets\/backdrops\/bg-fv-en\.webp"\); \}/.test(css));
check("F&V sets <html lang> before first paint", /if \(v === "ko"\) document\.documentElement\.setAttribute\("lang", "ko"\);/.test(fs.readFileSync(path.join(root, "fast-victorious.html"), "utf8")));
// v2.56.9 (the owner: "Here it is for the korean with vehicles"): Korean F&V art.
const origKo = path.join(root, "assets/backdrops/source/bg-fv-ko-original.webp"), optKo = path.join(root, "assets/backdrops/bg-fv-ko.webp");
check("F&V Korean: the owner's original kept byte for byte", fs.existsSync(origKo) && crypto.createHash("sha256").update(fs.readFileSync(origKo)).digest("hex") === "1527c2771a19fff8015d2253481d0b0aacdb1db00fbd6fd56c3c93396c54c6ae");
const sk = fs.existsSync(optKo) && webpSize(optKo);
check("F&V Korean: optimised copy 1280x720 under 400 KB", sk && sk[0] === 1280 && sk[1] === 720 && fs.statSync(optKo).size < 400 * 1024);
check("F&V: the retired running-animals art is gone and nothing asks for it", !fs.existsSync(path.join(root, "assets/backdrops/bg-fv.webp")) && !/bg-fv\.webp/.test(css));
// v2.184.0 (the owner: "a background photo" for Impostor): a moonlit village, English and Korean.
[["en", "5134a22a"], ["ko", "354f75f1"]].forEach(([l, sha]) => {
  const o = path.join(root, "assets/backdrops/source/bg-impostor-" + l + "-original.webp"), f = path.join(root, "assets/backdrops/bg-impostor-" + l + ".webp"), z = fs.existsSync(f) && webpSize(f);
  check("Impostor " + l + ": the full-size drawing is kept", fs.existsSync(o) && crypto.createHash("sha256").update(fs.readFileSync(o)).digest("hex").startsWith(sha));
  check("Impostor " + l + ": optimised copy 1280x720 under 250 KB", z && z[0] === 1280 && z[1] === 720 && fs.statSync(f).size < 250 * 1024);
});
check("Impostor: Korean by default, every other language the English", /\nbody\.imp-page \.game-bg\{ background-image:url\("assets\/backdrops\/bg-impostor-ko\.webp"\); \}/.test(css) && /html:not\(\[lang\^="ko"\]\) body\.imp-page \.game-bg\{ background-image:url\("assets\/backdrops\/bg-impostor-en\.webp"\); \}/.test(css));
const imp = fs.readFileSync(path.join(root, "impostor.html"), "utf8"), cine = fs.readFileSync(path.join(root, "impostor-cine.css"), "utf8");
check("Impostor sets <html lang> before first paint and has the backdrop", /if \(v === "ko"\) document\.documentElement\.setAttribute\("lang", "ko"\);/.test(imp) && /<div class="game-bg" aria-hidden="true">/.test(imp));
check("Impostor: nothing paints over its picture (no background shorthand; the wash is a see-through one)", !/body\.imp-page \.game-bg\{[^}]*background:/.test(cine) && [...cine.matchAll(/\.imp-page \.game-bg::after\{([^}]*)\}/g)].every(m => /^ background:linear-gradient\((180deg|rgba\([\d,.]+\)|[\d%, ])+\); $/.test(m[1])));
// On no shape of screen is a face cut in two. Faces, in the 1280x720 picture (left, right): Lumi, Koda, Kiki, Roo.
const FACES = [[88, 222], [332, 492], [748, 868], [1030, 1140]], cutAt = [];
const parts = [...cine.matchAll(/@media ([^{]*aspect-ratio[^{]*)\{ body\.imp-page \.game-bg\{([^}]*)\}/g)].map(m => ({ lo: +(m[1].match(/min-aspect-ratio:(\d+)/) || [0, 0])[1] / 100, hi: +(m[1].match(/max-aspect-ratio:(\d+)/) || [0, 999])[1] / 100, size: +(m[2].match(/background-size:auto (\d+)lvh/) || [0, 100])[1] / 100, pos: m[2].match(/background-position:(\S+)/)[1] }));
for (let ar = 0.42; ar < 3; ar += 0.005){
  const r = parts.filter(p => ar >= p.lo && ar <= p.hi).pop(), k = Math.max((r ? r.size : 1), r && r.size > 1 ? 0 : ar * 720 / 1280), seen = ar * 720 / k;   // k: how much larger than "as high as the screen"
  const from = !r ? (1280 - seen) / 2 : /lvh/.test(r.pos) ? -parseFloat(r.pos) * 7.2 / k : (1280 - seen) * parseFloat(r.pos) / 100, to = from + seen;
  if (from < -1 || to > 1281 || FACES.some(([a, b]) => (from > a && from < b) || (to > a && to < b))) cutAt.push(ar.toFixed(3));
}
check("Impostor: seven shapes of screen have their own part of the picture", parts.length === 7);
check("Impostor: no face is cut on any shape of screen (" + cutAt.join(", ") + ")", !cutAt.length);
// Guard: every backdrop app.css asks for exists, and every backdrop on disk is used (no broken or orphaned art).
const asked = [...css.matchAll(/assets\/backdrops\/([\w.-]+\.webp)/g)].map(m => m[1]);
const onDisk = fs.readdirSync(path.join(root, "assets/backdrops")).filter(f => f.endsWith(".webp"));
check("every backdrop app.css asks for is on disk (" + asked.filter(f => !onDisk.includes(f)).join(", ") + ")", asked.every(f => onDisk.includes(f)));
check("every backdrop on disk is used (" + onDisk.filter(f => !asked.includes(f)).join(", ") + ")", onDisk.every(f => asked.includes(f)));
console.log("check-v2532: " + pass + "/" + (pass + fail));
process.exit(fail ? 1 : 0);
