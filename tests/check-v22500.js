// check-v22500 — the 3D backgrounds are a prize (v2.250.0). The owner, 25 Dec 2026: "allow one of
// those styles to become a reward for completing a certain amount of achievements"; "Yes, 3D
// is the prize". Runs backdrop.js itself and fails if:
//   · four achievements open a 3D background, five don't, or another game's count
//   · a pick outlives its achievements (the fresh start before Live), or reaches a guest or the next person
//   · the 2D picture would be painted or fetched first for somebody who picked 3D
//   · the news comes over a round, a film, the podium, another message, twice, or not at all
//   · a page, a picture or a string is missing in either language
// node tests/check-v22500.js
const fs = require("fs"), path = require("path"), vm = require("vm");
const root = path.join(__dirname, ".."), read = f => fs.readFileSync(path.join(root, f), "utf8");
let pass = 0, fail = 0; const check = (n, ok) => { if (ok) pass++; else { fail++; console.log("FAIL  " + n); } };
const src = read("backdrop.js"), app = read("app-common.js"), css = read("backdrop.css");
const DEFS = vm.runInNewContext("(" + app.slice(app.indexOf("const ACHIEVEMENT_DEFS = [") + 25, app.indexOf("\n];", app.indexOf("const ACHIEVEMENT_DEFS = [")) + 2) + ")");
const ids = p => DEFS.filter(d => d.program === p).map(d => d.id);

function page(o){
  o = o || {}; const attrs = {}, ls = Object.assign({}, o.ls), saved = [];
  const cls = () => ({ add(){}, remove(){}, contains: () => false });
  const el = { getAttribute: k => (k in attrs ? attrs[k] : null), setAttribute: (k, v) => { attrs[k] = v; }, removeAttribute: k => { delete attrs[k]; }, classList: cls() };
  const w = { document: { documentElement: el, currentScript: { getAttribute: () => o.of || "" }, hidden: false, activeElement: null, addEventListener(){}, dispatchEvent(){}, querySelector: () => null, querySelectorAll: () => [], getElementById: () => null },
    localStorage: { getItem: k => (k in ls ? ls[k] : null) }, setInterval: () => 1, clearInterval(){}, setTimeout(){}, CustomEvent: function(){}, Image: function(){}, JSON, Object, Date, Math, escapeHTML: s => String(s) };
  if (o.other) w.TPSeat = { ofOther: () => true };
  w.window = w; vm.createContext(w); vm.runInContext(src, w);
  w.rrgPrefSet = (k, v) => { ls["tp_acct_" + k] = JSON.stringify(v); saved.push(JSON.parse(JSON.stringify(v))); };
  const in_ = (got, user) => { w.RRG = { user: user === false ? null : { uid: "me" }, _authResolved: true, _achOnWay: 0, achievements: Object.fromEntries((got || []).map(i => [i, { ts: 1 }])), ACHIEVEMENT_DEFS: DEFS, t: (k, p) => k + (p ? JSON.stringify(p) : ""), ic: () => "", onChange(){} }; w.TPBackdrop.hear(user === false ? "" : "me"); };
  return { w, attrs, ls, saved, in: in_, B: () => w.TPBackdrop };
}
const GAMES = { showdown: "fast-victorious.html", stamp: "stamp.html", impostor: "impostor.html" };
Object.keys(GAMES).forEach(g => {
  const all = ids(g), rest = Object.keys(GAMES).filter(x => x !== g);
  check(g + " has enough achievements of its own for the prize", all.length >= 8);
  const four = page({ of: g }); four.in(all.slice(0, 4).concat(ids("origin"), ids("together"), ids("goal"), rest.flatMap(x => ids(x).slice(0, 4)), "showdown_watchman"));
  check(g + ": four are not enough, and nobody else's count", four.B().count(g) === 4 && !four.B().open(g) && four.B().choose(g, "soft") === false && !four.saved.length && !four.attrs["data-backdrop"]);
  const five = page({ of: g }); five.in(all.slice(0, 5));
  check(g + ": the fifth opens it, and only it", five.B().open(g) && rest.every(x => !five.B().open(x)));
  check(g + ": 2D until it is picked, then 3D, then 2D again", !five.attrs["data-backdrop"] && five.B().choose(g, "soft") && five.attrs["data-backdrop"] === "soft" && five.B().choose(g, "") && !five.attrs["data-backdrop"]);
  const pick = { ["tp_acct_backdrop"]: JSON.stringify({ [g]: "soft", told: { [g]: true } }) };
  check(g + ": a pick stands before anything has loaded", page({ of: g, ls: pick }).attrs["data-backdrop"] === "soft" && rest.every(x => !page({ of: x, ls: pick }).attrs["data-backdrop"]));
  check(g + ": not for the next person on this device", !page({ of: g, ls: pick, other: true }).attrs["data-backdrop"]);
  const gone = page({ of: g, ls: pick }); gone.in([]);
  check(g + ": achievements cleared, the pick falls back to 2D", !gone.attrs["data-backdrop"] && gone.B().choice(g) === "");
  const guest = page({ of: g, ls: pick }); guest.in(all, false);
  check(g + ": a guest has 2D and the way in", !guest.attrs["data-backdrop"] && !guest.B().choose(g, "soft") && /href="index\.html"/.test(guest.B().panelHTML()));
  check(g + ": in Settings four show as 4 of 5 with a way to the rest", four.B().panelHTML().includes('href="profile.html#ach-' + g + '"') && four.B().panelHTML().includes('bd.progress{"n":4,"of":5}'));
  // the page: in the head, after whose-copy-is-it, before the picture
  const h = read(GAMES[g]), at = h.search(/<script src="backdrop\.js\?v=[\d.]+" data-of="/);
  check(GAMES[g] + " names itself, in the head, not deferred", new RegExp('<script src="backdrop\\.js\\?v=[\\d.]+" data-of="' + g + '"></script>').test(h) && at > h.indexOf('src="leave-seat.js') && at < h.indexOf("</head>") && at < h.indexOf('class="game-bg"'));
  for (const l of ["en", "ko"]) for (const k of ["inked", "soft"]){ const f = path.join(root, "assets/backdrops/small/bg-" + { showdown: "fv", stamp: "stamp", impostor: "impostor" }[g] + "-" + k + "-" + l + ".webp"); check(f.split("/").pop() + ": a small one, under 80 KB", fs.existsSync(f) && fs.statSync(f).size < 80 * 1024); }
});
// When the news may come
{ const p = page({ of: "stamp" }); p.in(ids("stamp").slice(0, 5)); const B = p.B(), w = p.w;
  check("calm: the news may come", !B.busy());
  const not = (n, on, off) => { on(); check("not now: " + n, B.busy()); off(); check("then it may: after " + n, !B.busy()); };
  not("a round", () => { w.__rrgRoundActive = true; }, () => { w.__rrgRoundActive = false; });
  not("the page's own reason", () => { w.__tpPrizeWait = () => true; }, () => { w.__tpPrizeWait = () => false; });
  not("an achievement being saved", () => { w.RRG._achOnWay = 1; }, () => { w.RRG._achOnWay = 0; });
  not("the achievement's message", () => { w.TPAch = { busy: () => true }; }, () => { w.TPAch = { busy: () => false }; });
  not("the podium", () => { w.Podium3D = { active: () => true }; }, () => { w.Podium3D = { active: () => false }; });
  not("a hidden tab", () => { w.document.hidden = true; }, () => { w.document.hidden = false; });
  w.__rrgRoundActive = true; check("a game page's own word counts more (Impostor's results still say playing)", !B.busy()); }
["fast-victorious.html", "stamp.html"].forEach(f => check(f + " says when not: counts, rounds, films, podium, between rounds", /__tpPrizeWait = function\(\)\{\n  const d = mpDeriveStage\(\), p = musicPart\(\);\n  return p\.scene !== "calm" \|\| p\.behind \|\| d\.stage === "holding" \|\| \(d\.stage === "results" && d\.beat === "beat"\);/.test(read(f))));
{ const s = read("impostor-cine.js"), i = s.indexOf("__tpPrizeWait = function"), f = s.slice(i, s.indexOf("\n  };", i)); check("Impostor says when not, from what everybody sees and never from a role", i > 0 && /phase !== "results"/.test(f) && !/role|impostorId|myReveal|deal/.test(f)); }
check("the achievement on its way is counted up and down", (app.match(/_achOnWay\+\+/g) || []).length === 1 && (app.match(/_achOnWay--/g) || []).length === 3);
check("nothing on the account: nothing kept here, and nothing sent back", /if \(v == null && !rrgPrefOwed\("backdrop", v\)\)\{ rrgPrefSetLocal\("backdrop", \{\}\); \} else if \(v != null\) rrgPrefAdopt\("backdrop", v\);/.test(app));
check("the fresh start before Live clears the device's pick", /drop\("tp_acct_backdrop"\)/.test(read("fresh.js")));
// Pages and words
["home.html", "profile.html", "settings.html"].concat(Object.values(GAMES)).forEach(f => { const h = read(f); check(f + " loads both files before app-common.js", /backdrop\.css\?v=/.test(h) && h.indexOf('src="backdrop.js') > 0 && h.indexOf('src="backdrop.js') < h.indexOf('src="app-common.js')); });
check("only backdrop.js sets the look (backdrop-view.js: in its own frame)", fs.readdirSync(root).filter(f => /\.(js|html)$/.test(f) && f !== "backdrop.js" && f !== "backdrop-view.js").every(f => !/data-backdrop|dataset\.backdrop/.test(read(f))));
const used = [...new Set((src + app + read("settings.html")).match(/\bbd\.(?:h|note|[a-zA-Z]+)(?=")/g))];
used.forEach(k => check(k + " in English and Korean", new RegExp('"' + k.replace(".", "\\.") + '": \\{ en: "[^"]+", ko: "[^"]*[가-힣][^"]*" \\}').test(app)));
check("the words were found", used.length >= 18);
check("what can be pressed never looks closed (only the locked picture itself is grey, since v2.291.0)", !/\.bd-(tile|locked)[^{]*\{[^}]*(opacity|grayscale)/.test(css));
check("less movement: the picture stands at once", /prefers-reduced-motion: reduce[\s\S]*\.bd-wipe, \.bd-news \.bd-wipe img\{ animation:none; \}/.test(css));
console.log("check-v22500: " + pass + "/" + (pass + fail)); process.exit(fail ? 1 : 0);
