// check-v22910 — a background, big (v2.291.0). The owner, 25 Dec 2026: "in the background selector in
// settings allow to preview the pictures bigger"; "for the unlockable 3d backgrounds, maybe grey it out?"
// Fails if:
//   · opening a picture could choose it, or a locked one could be chosen from the big view
//   · a big picture is fetched before one is opened, or for one merely passed by
//   · more than the picture goes grey, a locked one is in colour, or its colour comes back twice
//   · "In the game" no longer shows the game: its first screen, its style files, its words
//   · a word is missing in either language
// node tests/check-v22910.js
const fs = require("fs"), path = require("path"), vm = require("vm");
const root = path.join(__dirname, ".."), read = f => fs.readFileSync(path.join(root, f), "utf8");
let pass = 0, fail = 0; const check = (n, ok) => { if (ok) pass++; else { fail++; console.log("FAIL  " + n); } };
const js = read("backdrop-view.js"), css = read("backdrop-view.css"), bd = read("backdrop.js"), bcss = read("backdrop.css"), set = read("settings.html"), app = read("app-common.js");
const DEFS = vm.runInNewContext("(" + app.slice(app.indexOf("const ACHIEVEMENT_DEFS = [") + 25, app.indexOf("\n];", app.indexOf("const ACHIEVEMENT_DEFS = [")) + 2) + ")");
const ids = p => DEFS.filter(d => d.program === p).map(d => d.id);

// The small ones in Settings, from backdrop.js itself
function panel(got, o){
  o = o || {}; const ls = o.ls || {}, cl = { contains: () => false };
  const w = { document: { documentElement: { getAttribute: () => "en", setAttribute(){}, removeAttribute(){}, classList: cl }, currentScript: { getAttribute: () => "" }, addEventListener(){}, querySelector: () => null, querySelectorAll: () => [], getElementById: () => null },
    localStorage: { getItem: k => (k in ls ? ls[k] : null), setItem: (k, v) => { ls[k] = v; } }, setInterval: () => 1, clearInterval(){}, setTimeout(){}, escapeHTML: s => String(s), JSON, Object, Date, Math };
  w.window = w; vm.createContext(w); vm.runInContext(bd, w);
  w.RRG = { user: o.guest ? null : { uid: o.uid || "me" }, _authResolved: o.wait !== "sign-in", achievements: o.wait ? null : Object.fromEntries(got.map(i => [i, 1])), ACHIEVEMENT_DEFS: DEFS, t: (k, p) => k + (p ? JSON.stringify(p) : ""), ic: () => "" };
  const h = w.TPBackdrop.panelHTML(), tiles = h.split('<div class="bd-tile').slice(1);
  return { h, ls, grey: tiles.map(x => +/bd-pic bd-grey/.test(x)).join(""), back: tiles.map(x => +/data-bd-back/.test(x)).join(""), tiles };
}
const st = ids("stamp"), five = st.slice(0, 5);
check("five in Stamp: the other two 3D ones are grey, nothing else", panel(five).grey === "010001");
check("a guest: all three 3D ones are grey", panel([], { guest: true }).grey === "010101");
// (v2.298.0: on Test, unlocked ones stood grey as "sign in" for a second, then turned)
["sign-in", "badges"].forEach(wait => { const user = { guest: wait === "sign-in", wait }, had = v => Object.assign({ ls: { tp_acct_backdrop: JSON.stringify(v) } }, user), a = panel([], had({ stamp: "soft", told: { stamp: true, impostor: true } }));
  check("waiting for the " + wait + ": what this device knows as earned is in colour, the pick on it", a.grey === "010000" && /bd-tile on"|^ on"/.test(a.tiles[3].slice(0, 4)) && !/^ on"/.test(a.tiles[2]) && !a.h.includes("bd.guest"));
  check("waiting for the " + wait + ": nothing known, grey and no word that may be wrong", panel([], user).grey === "010101" && !/bd\.guest|bd\.progress/.test(panel([], user).h) && !user.ls); });
{ const ls = {}; panel(st.slice(0, 4), { ls }); const a = panel(five, { ls });
  check("seen grey, then earned: it starts grey so its colour can come back", a.grey === "010101" && a.back === "000100");
  check("not for the next person on this device", panel(five, { ls, uid: "you" }).back === "000000");
  check("earned before it was ever seen: in colour at once", panel(five).back === "000000"); }
{ const ls = {}; panel(st.slice(0, 4), { ls }); ls.tp_acct_backdrop = JSON.stringify({ stamp: "soft", told: { stamp: true } });
  const w = panel([], { ls, wait: "sign-in", guest: true }), a = panel(five, { ls }); check("picked from the news: in colour from the first moment, nothing left to reveal", w.grey[3] === "0" && a.grey[3] === "0" && !JSON.parse(ls.tp_bd_grey).of.stamp);
  const l2 = {}; panel(st.slice(0, 4), { ls: l2 }); l2.tp_acct_backdrop = JSON.stringify({ told: { stamp: true } }); check("told, not picked: grey from the first moment until it is in view", panel([], { ls: l2, wait: "sign-in", guest: true }).grey[3] === "1" && panel(five, { ls: l2 }).back === "000100"); }
check("the colour comes back once: the mark goes first, and after the news", /mark\(of, false\); e\.removeAttribute\("data-bd-back"\); e\.classList\.remove\("bd-grey"\)/.test(bd) && /document\.hidden \|\| card \|\| fresh\(\)\.length\) return setTimeout/.test(bd));
check("each picture opens, and says so in words and with a sign", panel(five).tiles.length === 6 && panel(five).tiles.every(x => /^[^>]*><button type="button" class="bd-see" data-bd-see="\w+" data-bd-pic="(soft)?" aria-haspopup="dialog" aria-label="bd\.see/.test(x) && x.includes("tp-ic-expand")));
check("the picture carries no choice: that is a button of its own", panel(five).tiles.every(x => !/bd-see[^>]*data-bd-of/.test(x)) && panel(five).tiles.filter(x => /<button type="button" class="bd-use" data-bd-of=/.test(x)).length === 4);
check("what is locked has the way to it instead", panel(five).tiles.filter(x => /class="bd-words bd-locked" href="profile\.html#ach-/.test(x)).length === 2);
check("only the picture goes grey", (bcss.match(/[^{}]*\{[^{}]*grayscale[^{}]*\}/g) || []).length === 1 && /\.bd-see \.bd-pic\.bd-grey img\{ filter:grayscale\(1\); opacity:\.62; \}/.test(bcss) && !/\.bd-(?:tile|locked|see|grow|words|use|steps)[^{,]*\{[^}]*[; {]opacity:/.test(bcss.replace(".bd-see .bd-pic.bd-grey img{", "")));
check("the sign exists", /--tp-i-expand:url/.test(read("icons.css")) && /\.tp-ic-expand\{/.test(read("icons.css")));

// Settings
check("Settings: a tap on a picture opens and returns before any choice", /const see = [^\n]*\[data-bd-see\]"\);\n  if \(see\) return TPBackdropView\.open\(/.test(set) && set.indexOf("if (see) return") < set.indexOf('closest("[data-bd-of]")'));
check("Settings loads both files, after backdrop.js", /backdrop-view\.css\?v=/.test(set) && set.indexOf('src="backdrop-view.js') > set.indexOf('src="backdrop.js') && set.indexOf('src="backdrop.js') > 0);
check("nobody else pays for it", fs.readdirSync(root).filter(f => /\.html$/.test(f) && f !== "settings.html").every(f => !read(f).includes("backdrop-view")));

// The big view
check("chooses only on its own button, through backdrop.js, which refuses a locked one", (js.match(/B\.choose\(/g) || []).length === 1 && /k === "use" && B\.choice\(it\.of\) !== it\.look && B\.choose\(it\.of, it\.look\)/.test(js) && /if \(GAMES\.indexOf\(of\) < 0 \|\| \(v && !open\(of\)\)\) return false/.test(bd));
check("big ones are fetched in one place, for the one looked at, after a rest", (js.match(/B\.picture\(it\.of, it\.look, false\)/g) || []).length === 1 && /if \(!view \|\| i !== view\.i\) return;/.test(js) && /view\.rest = setTimeout\(function\(\)\{ load\(i\); \}, 140\)/.test(js));
check("the small one stands there until then", /class="bdv-small" src="' \+ B\.picture\(it\.of, it\.look, true\)/.test(js) && /\.bdv-big\{ opacity:0;/.test(css));
check("the phone's back, Escape, the button and a tap beside it close it", /history\.pushState/.test(js) && /addEventListener\("popstate", function\(\)\{ shut\(\); \}\)/.test(js) && /ev\.key === "Escape"/.test(js) && /k === "close"\) close\(\)/.test(js) && /!ev\.target\.closest\("\.bdv-pic"\)\) close\(\)/.test(js));
check("covers the screen, also under a sliding address bar", /\.bdv\{[^}]*inset:0;[^}]*box-shadow:0 160px 0/.test(css));
check("nothing flies: a fade and a small scale, none with less movement", /transform:scale\(\.97\)/.test(css) && !/view-transition-name/.test(js + css) && /prefers-reduced-motion: reduce\)\{ \.bdv, \.bdv-pic/.test(css));
check("no script runs in the game's frame", /setAttribute\("sandbox", "allow-same-origin"\)/.test(js) && !/allow-scripts/.test(js));

check("the frame keeps no strip free for a scroll bar (the picture under it looked through there on Test)", /html,body\{overflow:hidden!important;scrollbar-gutter:auto!important\}/.test(js));
// In the game: held against the pages themselves
const pages = { showdown: "fast-victorious.html", stamp: "stamp.html", impostor: "impostor.html" }, cls = vm.runInNewContext("(" + /PAGE = (\{[^}]*\})/.exec(js)[1] + ")"), styles = vm.runInNewContext(/STYLES = (\[[^\]]*\])/.exec(js)[1]), own = vm.runInNewContext("(" + /OWN = (\{[^}]*\})/.exec(js)[1] + ")");
Object.keys(pages).forEach(g => {
  const h = read(pages[g]);
  check(pages[g] + ": the same page class", h.includes('<body class="game-page ' + cls[g] + '"'));
  const order = styles.concat(own[g] || []).map(f => h.indexOf('href="' + f + ".css"));
  check(pages[g] + ": loads the style files the frame loads", order.every(x => x > 0));
  // (stamp-film.css only lets the title drop in) any other file that touches the picture or the first card would be missing in the frame
  const others = [...h.matchAll(/href="([\w-]+)\.css\?v=/g)].map(m => m[1]).filter(f => !styles.includes(f) && !(own[g] || []).includes(f) && !/^(backdrop|motion|stamp-film)$/.test(f));
  check(pages[g] + ": no other file dresses the picture or the first card", others.every(f => !/\.game-bg|#modePanel|\.mode-choice|#impSetupPanel|\.logo-band-word/.test(read(f + ".css").replace(/\/\*[\s\S]*?\*\//g, ""))) || (console.log(others.filter(f => /\.game-bg|#modePanel|\.mode-choice|#impSetupPanel|\.logo-band-word/.test(read(f + ".css").replace(/\/\*[\s\S]*?\*\//g, "")))), false));
  check(pages[g] + ": the same first card, in the same words", (g === "impostor" ? ['id="impSetupPanel"', "imp.setupH", 'class="join-first"', "sd.joinH", "sd.joinWithCode", "sd.orMake", "imp.createRoom", "imp.how1", "imp.how3"] : ['id="modePanel"', "sd.modeH", 'class="mode-choices"', 'class="mode-choice"', "sd.modeSolo", "sd.modeMulti"]).every(x => h.includes(x) && js.includes(x)));
});

// Words
const used = [...new Set((js + bd).match(/\b(?:bd|sd|imp|common|signin)\.[a-zA-Z0-9]+(?=")/g))];
used.forEach(k => check(k + " in English and Korean", new RegExp('"' + k.replace(".", "\\.") + '":\\s*\\{ en: "[^"]+", ko: "[^"]*[가-힣][^"]*" \\}').test(app)));
check("the words were found", used.length >= 30);
check("the note says a picture can be opened, in both", /"bd\.note": \{ en: "[^"]*Tap a picture to see it bigger\.", ko: "[^"]*크게 볼 수 있어요\." \}/.test(app));
console.log("check-v22910: " + pass + "/" + (pass + fail)); process.exit(fail ? 1 : 0);
