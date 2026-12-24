// check-v2880 — Origin's round icon buttons keep room for their icon (v2.88.0).
// Found Dec 24 on Test: on phones the "?" (shortcuts) looked tiny and faint.
// Cause: the phone rule `select, .ctrl-btn { padding: 3px 8px }` comes after
// `.help-btn { padding: 0 }`, so the 28px circle kept only 12px inside and
// squeezed the 16px icon. The zoom − / + buttons had the same fault.
// Fails if: any button that is both .ctrl-btn and a fixed-size icon class
// (on any page) is left with less inner width than its icon, in the base
// styles or inside any media block; or .gi icons can shrink again.
// node tests/check-v2880.js
const fs = require("fs"), path = require("path");
const root = path.join(__dirname, "..");
let pass = 0, fail = 0;
function check(n, ok){ if (ok) pass++; else { fail++; console.log("FAIL  " + n); } }
const px = v => { const m = String(v).match(/([\d.]+)px/); return m ? parseFloat(m[1]) : 0; };
// Split CSS into the base part and each media block, keeping rule order.
function blocks(css){
  const out = [{media: "base", rules: []}]; let i = 0, depth = 0, cur = out[0], sel = "", start = 0;
  const re = /@media[^{]*\{|[^{}]+\{[^{}]*\}|\}/g; let m;
  while ((m = re.exec(css))){
    const t = m[0];
    if (t.startsWith("@media")){ cur = {media: t, rules: []}; out.push(cur); }
    else if (t === "}"){ cur = out[0]; }
    else { const k = t.indexOf("{"); cur.rules.push({sel: t.slice(0, k).trim(), body: t.slice(k + 1, -1)}); }
  }
  return out;
}
function padSides(body){
  let l = null;
  const sh = body.match(/(?:^|;)\s*padding:\s*([^;]+)/);
  if (sh){ const v = sh[1].trim().split(/\s+/); l = px(v.length === 1 ? v[0] : v[1]); }
  return l;
}
let found = 0;
for (const f of fs.readdirSync(root).filter(f => /\.html$/.test(f))){
  const src = fs.readFileSync(path.join(root, f), "utf8");
  const css = (src.match(/<style[^>]*>([\s\S]*?)<\/style>/g) || []).join("\n").replace(/<\/?style[^>]*>/g, "").replace(/\/\*[\s\S]*?\*\//g, "");
  const classes = new Set([...src.matchAll(/class="ctrl-btn ([a-z-]+)"/g)].map(m => m[1]));
  const bl = blocks(css);
  for (const c of classes){
    const base = bl[0].rules.filter(r => r.sel.split(",").map(s => s.trim()).includes("." + c));
    const w = base.map(r => (r.body.match(/(?:^|;)\s*width:\s*([\d.]+px)/) || [])[1]).filter(Boolean).pop();
    if (!w) continue; // not a fixed-size icon button
    const icon = bl[0].rules.filter(r => r.sel.split(",").map(s => s.trim()).includes("." + c + " .gi")).map(r => (r.body.match(/width:\s*([\d.]+px)/) || [])[1]).filter(Boolean).pop();
    if (!icon) continue;
    found++;
    for (const b of bl){
      let side = null;
      for (const r of b.rules){
        const sels = r.sel.split(",").map(s => s.trim());
        if (sels.includes(".ctrl-btn") || sels.includes("." + c)){ const p = padSides(r.body); if (p !== null) side = p; }
      }
      if (b.media === "base" && side === null) side = 0;
      if (side === null) continue;
      check(`${f} .${c} (${b.media.replace(/\s*\{$/, "")}): ${px(w)}px wide, ${side}px sides, icon ${px(icon)}px`, px(w) - 2 * side >= px(icon));
    }
  }
}
check("found Origin's icon buttons (help, zoom)", found >= 2);
const org = fs.readFileSync(path.join(root, "origin.html"), "utf8");
check(".gi icons do not shrink inside a flex button", /\.gi\s*\{[^}]*flex-shrink:\s*0/.test(org));
console.log(`check-v2880: ${pass} passed, ${fail} failed`);
process.exit(fail ? 1 : 0);
