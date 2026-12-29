// check-v2.416.0: My house has a tune, every purchase its show, and a button makes the character play the fool (the owner, 25 Dec 2026:
// "maybe the my house should have a background music?", "based on the avatar's theme", "when the user purchases something, there can be an
// animation where it showcases and celebrates the new purchase? with music and all", "a funny showcase button where the user poses").
// Fails if: a home has no band of its own, or one of another length (they hand over in the middle of a bar); a show can begin before the
// purchase is in the account, or stands in the way of getting out; the same press can buy twice; a pose comes twice running, or has a
// thumb that hangs down, or an arm in the body; words are missing in Korean.   node tests/check-v<number>-house.js
"use strict";
const fs = require("fs"), path = require("path"), vm = require("vm"), root = path.join(__dirname, ".."), read = f => fs.readFileSync(path.join(root, f), "utf8");
let pass = 0, fail = 0; const check = (n, ok, x) => { if (ok) pass++; else { fail++; console.log("FAIL  " + n + (x === undefined ? "" : "  " + JSON.stringify(x).slice(0, 400))); } };
const TEN = ["dolphin", "wombat", "turtle", "cockatoo", "koala", "platypus", "kookaburra", "kangaroo", "wallaby", "magpie"], H = read("house.js"), S = read("house-show.js"), D = read("house-show3d.js"), M = read("music.js"), css = read("house-show.css");
const size = f => { try { return fs.statSync(path.join(root, "assets/sfx", f + ".mp3")).size; } catch (e) { return 0; } };

// 1. The tune: ten bands, one length, each with its four short pieces
check("ten homes, ten bands", TEN.every(a => size("hs-" + a) > 300000), TEN.filter(a => !size("hs-" + a)));
check("all of them as long as each other, so the next one goes on in the middle of a bar", new Set(TEN.map(a => size("hs-" + a))).size === 1, TEN.map(a => size("hs-" + a)));
check("and each its four short pieces, and the one for the dearest thing", TEN.every(a => ["pose", "col", "acc", "ride"].every(k => size("hs-" + a + "-" + k) > 15000 && size("hs-" + a + "-" + k) < 100000)) && size("hs-grand") > 15000);
{ // whose home is heard, and what is let go
  const beds = [], gone = []; let me = { avatarId: "turtle" }; const w = { localStorage: { getItem: () => null, setItem(){} }, sessionStorage: { getItem: () => null }, navigator: {}, console, Date, setInterval: () => 1, clearInterval(){}, document: { hidden: false, documentElement: { getAttribute: () => "en" }, addEventListener(){} }, Audio: function(){}, RRG: { identity: () => me },
    TPSfx: { bed: (n, v, s, how) => beds.push({ n, v, s, how }), preloadClips(){}, letGo: a => gone.push(...a) } }; w.window = w; vm.runInNewContext(M, w); const T = w.TPMusic, last = () => beds[beds.length - 1];
  T.now({ of: "house", scene: "calm", map: "koala" }); check("the home that is shown is heard, and its tune goes on from where the last one was", last().n === "hs-koala" && last().how.along === true && last().v > .3, last());
  T.now({ of: "house", scene: "calm", map: "kangaroo" }); check("another character: its band, as long and as loud", last().n === "hs-kangaroo" && beds[0].s === last().s && beds[0].v === last().v);
  T.now({ of: "house", scene: "calm", map: "koala", still: true }); check("a show has music of its own: the tune is silent meanwhile", last().v === 0); T.now({ of: "house", scene: "calm", map: "koala" }); check("and comes back", last().v > .3);
  T.sample(T.byId("own-house")); check("in Settings you hear your own character's", last().n === "hs-turtle"); T.ready("house", "calm", "koala"); check("only one band lies open in memory", gone.length === 9 && !gone.includes("hs-koala"), gone);
}
check("the house says whose home it is, and has the switch for it in the top bar", /of: "house", scene: "calm", map: who, still: still/.test(H) && /RRG\.musicTop\(on\)/.test(H) && read("house.html").includes('src="music.js') && read("settings.html").includes('of: "house"'));

// 2. The show: only for what is really theirs, once
check("it starts in one place only, after the account has said yes", (H.match(/showOff\(/g) || []).length === 2 && /if \(got\) showOff\(p\)/.test(H) && /ask\(a, p, T\.buy\(it, p\.on\)\)\.then\(function\(r\)\{ if \(r\) done\(true, p\); else failed\(p\); \}\)/.test(H));
check("nothing in it buys, keeps or writes", !/TPShells|\.buy\(|localStorage|RRG\.|firebase|rrgSave/.test(S + D));
check("the press that buys works once, and the button is dead at once", /let p = press\(\);\s*\n\s*ask\(a, p, T\.buy\(it, p\.on\)\)/.test(H) && /b\.classList\.contains\("waits"\)\) return;/.test(H) && /b\.classList\.add\("waits"\)/.test(H) && /if \(asking !== it\) return;/.test(H));
check("a second press right after it doesn't end the show, any later one does; so do the keys", /Date\.now\(\) - begun > 550/.test(S) && /Escape\|Enter/.test(S));
{ const W = { js: /WHEN = \{([^}]*)\}/.exec(S)[1], d: /export const WHEN = \{([\s\S]*?)\};/.exec(D)[1] }, B = 60 / 104, js = vm.runInNewContext("({" + W.js + "})", { BEAT: B }), d = vm.runInNewContext("({" + W.d + "})", { BEAT: B });
  check("three lengths, the dearer the longer, and none over six seconds or so", js.col[1] < js.acc[1] && js.acc[1] < js.ride[1] && js.col[1] >= 3 && js.ride[1] <= 6.2, js); check("picture and page keep the same time", ["col", "acc", "ride"].every(k => Math.abs(js[k][0] - d[k].land) < 1e-9 && js[k][1] === d[k].end)); check("the last bow comes before the end", ["col", "acc", "ride"].every(k => d[k].bow + .5 < d[k].end)); }
check("the house waits until the show is over, then looks at everything again", /if \(!H3 \|\| key === shown \|\| TPHouseShow\.on\(\)\) return;/.test(H) && /if \(opening === who \|\| TPHouseShow\.on\(\) \|\| live\(\)\) return;/.test(H) && /var after = function\(\)\{ size\(\); shown = "-"; paint\(\);/.test(H));
check("without 3D a pose on a vehicle grows out of the face there, not out of the back (seen on Test)", /\.hs-view\.no-3d \.hs-still\[src\*="-on-"\]\{ transform-origin:70% 42%; \}/.test(read("house-show.css")) && /"-on-" \+ s\.ride/.test(H));
check("a picture turned right round turns about its middle: no edge shows", /:is\(\[data-flat="2"\], \[data-flat="5"\]\) \.hs-still\{ transform-origin:50% 50%; \}/.test(read("house-show.css")));
check("whoever sits on a vehicle isn't turned down with the walls (Koda, dark under the glider)", /walls = \(o, f\) => \{ if \(o === s0\.car\.g\) return;/.test(D) && !/room\.group\.traverse/.test(D)); check("the lamps go along with the camera in every shot", /C\.updateMatrixWorld\(\); follow\(\);/.test(D)); check("the light is measured with every release", /house-light\.mjs/.test(read("tests/run-all.sh")));
check("depth: haze and a soft lens in the show, and both gone when it ends", /S\.fog = haze; if \(glass\) H\.glass\(through\);/.test(D) && /focus = null; S\.fog = null;[^\n]*H\.glass\(null\)/.test(D)); check("a light device gets no lens, a slow one gives it up", /glass = lite \? null : lens\(R\)/.test(D) && /slow > \.6\) glass\.off = true/.test(D)); check("soft shade under the feet and under the platform", /step\.add\(feet, under\)/.test(D));
check("other news waits too", /html\.hs-showing"/.test(read("shells.js")));
check("the show covers the strip that the page keeps free for a scroll bar (seen on Test, at the right on a computer)", /html\.hs-showing\{[^}]*overflow:hidden;[^}]*scrollbar-gutter:auto;/.test(read("house-show.css")));
check("less motion: no flash, no paper, nothing turning", /prefers-reduced-motion: reduce[\s\S]*\.lit \.hs-show-flash, \.hs-snap\.on\{ animation:none; \} \.lit \.hs-flat i\{ display:none; \}/.test(css) && /if \(calm\) return; n = Math/.test(D));

// 3. The poses
const PO = vm.runInNewContext("(()=>{" + D.slice(D.indexOf("const up = "), D.indexOf("Object.assign(POSES, NEW)")) + ";return NEW;})()"), used = [...D.matchAll(/(?:pose|free): '(hs\w+)'|pose\('(hs\w+)'/g)].map(m => m[1] || m[2]);
check("every pose that is struck exists", used.length > 10 && used.every(k => PO[k]), used.filter(k => !PO[k]));
check("each of the ten has one joke of its own", ["koda", "koki", "kiki", "maggie", "paddy", "lumi", "finn", "wommy", "roo", "wally"].every(k => new RegExp("^    " + k + ": \\{ pose: '", "m").test(D)));
{ const w = D.slice(D.indexOf("    wally: { pose:"), D.indexOf("    roo: { pose:")); check("Wally leaves the ground on the spring in his music (1.04 s) and is back before the camera goes home (2.25 s)", /once\('off', 1\.04,/.test(w) && +(/once\('back', ([\d.]+)/.exec(w) || [])[1] < 2.2 && /tag: 1\.8 \* BEAT/.test(D)); check("nothing can hang above him: his way up is kept free as high as things hang", /wallaby: \[(?:\d+, ){12}[1-9]\d*\]/.test(read("room-map.js"))); }
const inside = q => q && q.a && q.a[1] < -.5 && q.a[0] < .45 && q.f[0] < -.1 && q.f[1] < -.5;
check("no arm is pushed into its own body", Object.values(PO).every(p => !inside(p.L) && !inside(p.R)), Object.keys(PO).filter(k => inside(PO[k].L) || inside(PO[k].R)));
check("a closed hand is up, or hangs, or lies at the side: never a thumb of its own choosing (check-v22760)", Object.values(PO).every(p => [p.L, p.R].every(q => !q || !q.thumb)));
{ const f = D.slice(D.indexOf("  let bag = [];"), D.indexOf("  const shine")), run = L => vm.runInNewContext("let last = ''; const id = 'koda', choices = () => L; " + f + "; const out = []; for (let i = 0; i < 400; i++) out.push(last = next(last)); out", { L }), a = run(["hero", "disco", "star", "koda", "trick"]);
  check("never the same pose twice running", a.every((k, i) => !i || a[i - 1] !== k)); check("all of them come round before one is back for a third time", new Set(a.slice(0, 5)).size >= 4 && new Set(a).size === 5); check("the first is this character's own joke", a[0] === "koda", a[0]); }
check("a burst starts on a ring: from one single point its sparks were one burnt out white spot", !/spark\.add\(\{ x: at\.x, y: at\.y, z: at\.z,/.test(D) && /r = v \* \.13; spark\.add\(\{ x: at\.x \+/.test(D));
check("no spark before a face, also right after a cut: where the head is gets measured fresh", /b = w\.bones\.head; b\.updateWorldMatrix\(true, false\); headAt/.test(D));
check("pressed again and again: only the last press counts", /if \(n !== asked \|\| cur\) return;/.test(S));

// 4. Both languages
{ const W = vm.runInNewContext("({" + H.slice(H.indexOf("var W = {") + 9, H.indexOf("\n  };", H.indexOf("var W = {"))) + "})"); for (const k of ["pose", "on2", "got"]) check("“" + k + "” in both languages", W[k] && W[k][0] && /[가-힣]/.test(W[k][1])); }
check("the tune's name too", /title: "Home Sweet Shell", ko: "[^"]*[가-힣]/.test(M));
console.log(`check-v2.416.0-house: ${pass} passed, ${fail} failed`); process.exit(fail ? 1 : 0);
