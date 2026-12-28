#!/usr/bin/env node
/* check-v21540.js — v2.154.0. Three things the owner met on his phone on
   25 December 2026: the invite list opened "a little bit far away from where
   I initially pressed invite"; the start lights stood over the 3, 2, 1; and
   the copied invite carried a friend code line nobody needs.
   Earlier checks asked whether a thing opens and is on the screen. Neither
   asks where it opens, or what it covers. This one does. The same two things
   are measured on drawn screens by near.mjs, inv.mjs and cd.mjs (13pages/ux-rig). */
const fs = require("fs"), path = require("path"), vm = require("vm");
const root = path.join(__dirname, ".."), read = f => fs.readFileSync(path.join(root, f), "utf8");
let bad = 0, n = 0; const check = (name, ok) => { n++; if (!ok){ bad++; console.log("  ✗ " + name); } };
const lobby = read("lobby.js"), lcss = read("lobby.css"), app = read("app-common.js"), cine = read("fv-cine.js"), ccss = read("fv-cine.css");

// ── 1 · What opens, opens at the button that was pressed ──
const src = lobby.slice(lobby.indexOf("  var GAP = "), lobby.indexOf("  // ── Invite friends pop-over ──"));
// 880 is where the card stood on a phone after two rounds: the list opened under the screen, so Invite seemed dead.
function place(o){
  const [W, H] = o.screen, box = (l, t, w, h) => ({ left: l, top: t, width: w, height: h, right: l + w, bottom: t + h });
  const st = { setProperty(){} }, homeAt = box(18, o.home, W - 36, 220);
  const pop = { style: st, offsetWidth: Math.min(360, W - 32), scrollHeight: o.need - 6, offsetHeight: o.need, clientHeight: o.need - 6,
    offsetParent: { getBoundingClientRect: () => homeAt, clientLeft: 2, clientTop: 2 } };
  const ctx = { pop, by: { getBoundingClientRect: () => box(...o.btn) }, Math,
    $: id => id === "pgBar" ? { hidden: false, getBoundingClientRect: () => box(0, H - 88, W, 88) } : null,
    window: { innerHeight: H, visualViewport: o.keyboard ? { offsetTop: 0, height: H - o.keyboard } : null },
    document: { documentElement: { clientWidth: W }, querySelector: () => ({ getBoundingClientRect: () => box(10, 10, 48, 44) }) } };
  vm.createContext(ctx); vm.runInContext(src + "\nplaceBy(pop, by);", ctx);
  const h = Math.min(o.need, parseFloat(st.maxHeight)), top = parseFloat(st.top) + homeAt.top + 2, left = parseFloat(st.left) + homeAt.left + 2, b = box(...o.btn);
  const foot = Math.min(H - 88, o.keyboard ? H - o.keyboard : H);
  return { gap: Math.max(top - b.bottom, b.top - (top + h), 0), fits: top >= 54 && top + h <= foot && left >= 0 && left + pop.offsetWidth <= W, h };
}
for (const [name, W, H] of [["phone", 390, 844], ["small phone", 360, 640], ["phone on its side", 844, 390], ["computer", 1440, 900]])
  for (const need of [190, 420]) for (const y of [70, .35, .6, .8]) for (const home of [y * 3, 880, 1900]){
    const at = y > 1 ? y : Math.round(H * y), r = place({ screen: [W, H], need, home, btn: [W * .52, Math.min(at, H - 88 - 50), W * .4, 46] });
    check(`${name}, ${need} tall, button at ${at}: it opens beside the button (${r.gap}px) and fits`, r.gap <= 12 && r.fits && r.h >= 90);
  }
const kb = place({ screen: [390, 844], need: 300, home: 900, btn: [200, 274, 150, 60], keyboard: 330 });
check("with the keyboard up it stays above it, beside its button", kb.gap <= 12 && kb.fits);
check("a press isn't lost when the seats are drawn again under the finger", /h\.el\.isConnected/.test(lobby) && /b\.className === h\.el\.className\) b\.click\(\)/.test(lobby));
check("both Invites name themselves, so each opens its own", /popSet\(!popOpen\(\) \|\| from !== "#lvInviteBtn", "#lvInviteBtn"\)/.test(lobby) && /popSet\(!popOpen\(\) \|\| from !== "\[data-lv-invite\]", "\[data-lv-invite\]"\)/.test(lobby));
check("the bot list is placed the same way", /placeBy\(m, \$\("mpAddBotBtn"\)\)/.test(lobby));
check("no style sheet pins the invite list to the room code card", !/\.lv3-pop\{[^}]*\b(top|bottom|left|right):/.test(lcss));
check("Escape and closing give the focus back to the button that was pressed", /var b = opener\(\); popSet\(false\); if \(b\) b\.focus/.test(lobby));
for (const f of ["stamp.html", "fast-victorious.html", "impostor.html"]){
  check(f + ": the invite list has a name for a screen reader", /id="lvInvitePop" role="dialog" aria-labelledby="lvInviteTitle"/.test(read(f)) && /id="lvInviteTitle"/.test(read(f)));
  check(f + ": the player menu opens at its ⋯", /querySelector\("\.row-menu-btn"\)\) \|\| rowEl/.test(read(f)));
}

// ── 2 · Nothing stands over the count ──
const rule = s => (ccss.match(new RegExp("^" + s.replace(/[.*]/g, "\\$&") + "\\{([^}]*)\\}", "m")) || [])[1] || "";
check("the words, the lights and the number are in one stack, in that order", /cn-stack[\s\S]*cn-top[\s\S]*cn-lights[\s\S]*cn-num/.test(cine.slice(cine.indexOf("function grid("), cine.indexOf("function count("))));
check("the stack lays them out, none is placed by hand", /display:flex/.test(rule(".cn-stack")) && [".cn-top", ".cn-lights", ".cn-num"].every(s => rule(s) && !/(^|[;\s])(top|bottom|left|right):|position:absolute/.test(rule(s))));
check("the number takes the room that is left, and is sized by it", /flex:1 1 0/.test(rule(".cn-num")) && /container-type:size/.test(rule(".cn-num")) && /cqh/.test(rule(".cn-num span")) && /cqh/.test(rule(".cn-num span.go")));
check("if anything ever meets the number, the number is in front", /z-index:2/.test(rule(".cn-num")) && !/z-index/.test(rule(".cn-lights")));
const road = (rule(".cn-road").match(/height:(clamp\([^)]*\))/) || [])[1];
check("the stack ends where the road begins", !!road && rule(".cn-stack").includes("bottom:calc(" + road));

// ── 3 · The copied invite ──
const inv = app.slice(app.indexOf("RRG.gameName = function"), app.indexOf("RRG.beatMs = function")), str = (k, l) => { const m = app.match(new RegExp('"' + k.replace(/\./g, "\\.") + '":\\s*\\{ en: "([^"]*)", ko: "([^"]*)"')); return m && m[l === "en" ? 1 : 2]; };
const seen = new Set();
for (const lang of ["en", "ko"]) for (const [game, file] of [["showdown", "fast-victorious.html"], ["stamp", "stamp.html"], ["impostor", "impostor.html"]]){
  const ctx = { URL, rrgStudied: () => null, RRG: { profile: { friendCode: "FRIEND" } }, window: { location: { href: "https://x.test/" + file } }, rrgT: (k, p) => str(k, lang).replace(/\{(\w+)\}/g, (_, x) => p[x]) };
  vm.createContext(ctx); vm.runInContext(inv, ctx);
  const text = ctx.RRG.inviteText(game, "ABC234"), l = text.split("\n");
  check(`${game} ${lang}: greeting, link alone, an empty line, then the room code`, l.length === 4 && l[1] === "https://x.test/" + file + "?code=ABC234" && l[2] === "" && l[3].includes("ABC234"));
  check(`${game} ${lang}: an emoji opens each of its two sentences`, /^\p{Extended_Pictographic}/u.test(l[0]) && /^\p{Extended_Pictographic}/u.test(l[3]));
  check(`${game} ${lang}: no friend code, whoever sends it`, !/FRIEND|친구/i.test(text));
  check(`${game} ${lang}: none of the five old avatars`, !/[🐥🐤🐣🦅🦁🐑🐏🐅🐯]/u.test(text));
  if (lang === "en") seen.add([...l[0]][0]);
}
check("each game has its own emoji", seen.size === 3);
check("the friend code sentence is gone", !/sd\.inviteLine4/.test(app));
check("without the clipboard, the copy keeps its lines", /createElement\("textarea"\)[\s\S]{0,400}execCommand\("copy"\)/.test(app));

console.log(bad ? `check-v21540: ${bad} of ${n} FAILED` : `check-v21540: ${n}/${n} passed`);
process.exit(bad ? 1 : 0);
