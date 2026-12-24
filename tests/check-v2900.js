// check-v2900 — Impostor's unmask card shows the owner's pictures (v2.90.0).
// It showed two emoji. Now the front is the group of four and the back is
// the wolf. Runs the page's own impAnnounceUnmask in English and Korean.
// Fails if: a picture is missing, too heavy or the wrong shape; a face has
// no picture or no alt text in either language; an emoji comes back; the
// wolf is not on the back; the announcement closes before the flip ends;
// or reduced motion leaves the card on its front (it did until v2.90.0).
// node tests/check-v2900.js
const fs = require("fs"), path = require("path"), vm = require("vm");
const root = path.join(__dirname, "..");
const read = f => fs.readFileSync(path.join(root, f), "utf8");
let pass = 0, fail = 0;
function check(n, ok){ if (ok) pass++; else { fail++; console.log("FAIL  " + n); } }
const html = read("impostor.html"), css = read("app.css").replace(/\/\*[\s\S]*?\*\//g, ""), common = read("app-common.js");
const from = html.indexOf("const IMP_CARD_FRONT"), fn = html.indexOf("function impAnnounceUnmask");
const code = html.slice(from, html.indexOf("\n}\n", fn) + 3);
check("the card code is found", from > 0 && fn > from);
const word = (key, lang) => {
  const line = common.split("\n").find(l => l.includes('"' + key + '"')) || "";
  return (line.match(new RegExp("\\b" + lang + ': "([^"]+)"')) || [])[1] || "";
};
for (const lang of ["en", "ko"]){
  const els = {}, waits = [], fetched = [];
  const el = id => els[id] || (els[id] = { style: {}, hidden: true, innerHTML: "", classList: { add(){}, remove(){} }, getBoundingClientRect: () => ({ left: 0, top: 0, width: 10, height: 10 }) });
  const ctx = vm.createContext({
    $: el, RRG: { t: k => word(k, lang) }, escapeHTML: s => String(s).replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/"/g, "&quot;"),
    impCloudBurst(){}, impReducedMotion: () => false, setTimeout: (f, ms) => waits.push(ms),
    Image: function(){ Object.defineProperty(this, "src", { set: v => fetched.push(v) }); }
  });
  vm.runInContext(code + "\nimpAnnounceUnmask('Result <b>');", ctx);
  const out = els.impAnnounceContent.innerHTML;
  const faces = [...out.matchAll(/<div class="imp-unmask-face( back)?"><img src="([^"]+)" width="118" height="158" alt="([^"]*)"><\/div>/g)];
  check(lang + ": two faces, each one picture", faces.length === 2);
  const front = faces.find(m => !m[1]) || [], back = faces.find(m => m[1]) || [];
  check(lang + ": the group is the front", /front-group/.test(front[2]));
  check(lang + ": the wolf is the back", /back-wolf/.test(back[2]));
  check(lang + ": both have alt text", (front[3] || "").length > 10 && (back[3] || "").length > 10);
  check(lang + ": alt text is in the right language", [front[3], back[3]].every(a => /[가-힣]/.test(a || "") === (lang === "ko")));
  check(lang + ": no emoji on the card", !/\p{Extended_Pictographic}/u.test(out));
  check(lang + ": the result line is escaped", out.includes("Result &lt;b>"));
  check(lang + ": both pictures are fetched when the page opens", faces.every(m => fetched.includes(m[2])));
  const anim = (css.match(/\.imp-unmask-inner\{[^}]*animation:impFlip ([\d.]+)s cubic-bezier\([^)]*\) ([\d.]+)s/) || []);
  const flipEnds = (parseFloat(anim[1]) + parseFloat(anim[2])) * 1000;
  check(lang + ": the wolf stays at least 0.8s after the flip", waits[0] >= flipEnds + 800);
  for (const m of faces){
    const file = path.join(root, m[2]), ok = fs.existsSync(file);
    check(m[2] + " exists", ok); if (!ok) continue;
    const b = fs.readFileSync(file);
    check(m[2] + " is under 120 KB", b.length < 120 * 1024);
    const i = b.indexOf(Buffer.from([0x9d, 0x01, 0x2a]));
    const w = b.readUInt16LE(i + 3) & 0x3fff, h = b.readUInt16LE(i + 5) & 0x3fff;
    check(m[2] + " has the card's shape and is sharp on phones (" + w + "x" + h + ")", w >= 354 && Math.abs(w / h - 118 / 158) < 0.005);
  }
}
const reduced = css.slice(css.indexOf("@media (prefers-reduced-motion: reduce)", css.indexOf("@keyframes impFlip")));
check("reduced motion opens the card on the wolf", /\.imp-unmask-inner\{ transform:rotateY\(180deg\); \}/.test(reduced.slice(0, 2500)));
console.log("check-v2900: " + pass + "/" + (pass + fail));
process.exit(fail ? 1 : 0);
