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
// Guard: every backdrop app.css asks for exists, and every backdrop on disk is used (no broken or orphaned art).
const asked = [...css.matchAll(/assets\/backdrops\/([\w.-]+\.webp)/g)].map(m => m[1]);
const onDisk = fs.readdirSync(path.join(root, "assets/backdrops")).filter(f => f.endsWith(".webp"));
check("every backdrop app.css asks for is on disk (" + asked.filter(f => !onDisk.includes(f)).join(", ") + ")", asked.every(f => onDisk.includes(f)));
check("every backdrop on disk is used (" + onDisk.filter(f => !asked.includes(f)).join(", ") + ")", onDisk.every(f => asked.includes(f)));
console.log("check-v2532: " + pass + "/" + (pass + fail));
process.exit(fail ? 1 : 0);
