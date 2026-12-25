#!/usr/bin/env node
/* check-v23080.js — v2.308.0. Found by playing on Test and with four people at
   once, before the owner had to: a list that hung over its card's edge, a name
   cut in two, and two messages on the same line. How the name is painted is
   measured on every page by tests/pressable.mjs. */
const fs = require("fs"), path = require("path"), vm = require("vm");
const root = path.join(__dirname, ".."), read = f => fs.readFileSync(path.join(root, f), "utf8");
let bad = 0, n = 0; const check = (name, ok) => { n++; if (!ok){ bad++; console.log("  ✗ " + name); } };

// ── 1 · What opens in a card stays in line with what the card holds ──
const lobby = read("lobby.js"), src = lobby.slice(lobby.indexOf("  var GAP = "), lobby.indexOf("  // ── Invite friends pop-over ──"));
function place(W, w, btn, inCard){
  const box = (l, t, ww, h) => ({ left: l, top: t, width: ww, height: h, right: l + ww, bottom: t + h }), st = { setProperty(){} };
  const card = { getBoundingClientRect: () => box(10, 80, W - 20, 900) };
  const ctx = { Math, parseFloat, getComputedStyle: () => ({ borderLeftWidth: "3px", borderRightWidth: "3px", paddingLeft: "14px", paddingRight: "14px" }),
    pop: { style: st, offsetWidth: w, scrollHeight: 160, offsetHeight: 160, clientHeight: 160, offsetParent: { getBoundingClientRect: () => box(0, 0, W, 900), clientLeft: 0, clientTop: 0 } },
    by: { getBoundingClientRect: () => box(...btn), closest: () => inCard ? card : null }, $: () => null,
    window: { innerHeight: 900 }, document: { documentElement: { clientWidth: W }, querySelector: () => null } };
  vm.createContext(ctx); vm.runInContext(src + "\nplaceBy(pop, by);", ctx); const l = parseFloat(st.left); return [l, l + w];
}
for (const W of [360, 390, 500, 1440]) for (const at of [27, W / 2 - 55, W - 27 - 110]){
  const [l, r] = place(W, 170, [at, 200, 110, 44], true);
  check(`${W} wide, button at ${Math.round(at)}: the bot list stays inside its card (${Math.round(l)} to ${Math.round(r)})`, l >= 27 - .5 && r <= W - 27 + .5);
}
{ const [l, r] = place(360, 340, [200, 200, 110, 44], true); check("a list too wide for that keeps to the screen", l >= 0 && r <= 360); }

// ── 2 · The name in the top bar is on one line ──
check("the measuring check looks for words cut in two", /export const cut/.test(read("tests/pressable.mjs")) && /name: "Bartholomew"/.test(read("tests/pressable.mjs")));
check("the credits' Korean names break between words only", /\.credits\{[^}]*word-break:keep-all/.test(read("app.css")));

// ── 3 · The narrator and the achievement message take turns ──
let now = 0; const T = [], shown = [], ctx = { Date: { now: () => now }, setTimeout: (f, ms) => { T.push([now + ms, f]); return T.length; }, clearTimeout(){} };
ctx.window = ctx; vm.createContext(ctx); vm.runInContext(read("ach-toast.js"), ctx);
const run = to => { for (;;){ T.sort((a, b) => a[0] - b[0]); if (!T.length || T[0][0] > to) break; const [t, f] = T.shift(); now = t; f(); } now = to; };
ctx.TPAch.setup(l => shown.push([now, l.map(x => x.name).join()]));
ctx.TPAch.hold(3400); ctx.TPAch.push({ name: "a" }); run(12000);
check("an achievement earned while the narrator speaks comes after the line", shown.length === 1 && shown[0][0] >= 3400 && shown[0][0] < 4500);
ctx.TPAch.push({ name: "b" }); run(13500); ctx.TPAch.hold(3000); run(40000);
check("one that is up when the narrator starts isn't shown twice", shown.length === 2);
check("the narrator asks for the line", /TPAch\.hold\(x\.ms \+ TAIL_MS\)/.test(read("impostor-narrator.js")));
check("a message that is up stands above the narrator's line", /:has\(\.imp-narrator:not\(\[hidden\]\)\) \.rrg-toast\{ bottom:calc/.test(read("impostor-cine.css")));

console.log(`check-v23080: ${n - bad}/${n} passed`); process.exit(bad ? 1 : 0);
