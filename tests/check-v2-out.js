// check-v2-out: out, in Impostor: one mark for good, the opposite of silenced, and one way to go for everybody.
// node tests/check-v2-out.js. Runs the page's own functions and reads its files.
const fs = require("fs"), path = require("path"), vm = require("vm");
const read = f => fs.readFileSync(path.join(__dirname, "..", f), "utf8");
let pass = 0, fail = 0; function check(n, ok){ if (ok) pass++; else { fail++; console.log("FAIL " + n); } }
const html = read("impostor.html"), rounds = read("impostor-rounds.js"), cine = read("impostor-cine.js"), css = read("impostor-cine.css"), film = read("impostor-3d/film.js"), app = read("app-common.js");
const fn = (src, name) => { const i = src.indexOf("function " + name + "("); if (i < 0) return ""; const l = src.slice(i, src.indexOf("\n", i)); return /\}\s*$/.test(l) ? l : src.slice(i, src.indexOf("\n}", i) + 2); };
const words = lang => (key, p) => { const m = app.match(new RegExp('"' + key.replace(/\./g, "\\.") + '":\\s*\\{ en: ("(?:[^"\\\\]|\\\\.)*"), ko: ("(?:[^"\\\\]|\\\\.)*") \\}')); return m ? JSON.parse(m[lang === "ko" ? 2 : 1]).replace(/\{(\w+)\}/g, (_, k) => (p || {})[k]) : key; };
function page(lang){
  const S = { impState: { playerId: "a" }, painted: {}, RRG: { t: words(lang), ic: n => "<svg " + n + ">" }, escapeHTML: s => String(s), avatarHTML: p => '<img class="avatar-img" alt="' + p.name + '">', nameHTML: p => p.name,
    TPLobby: { badgeHTML: () => "", setCount(){}, openSeatsHTML: () => "" }, IMP_MAX_PLAYERS: 10, impPlayerOrder: r => Object.keys(r.players), impReadyState: () => ({ ready: [] }), impVoterIds: r => Object.keys(r.players), impAliveIds: r => Object.keys(r.players), impServerNow: () => 0, impWatching: (r, p) => !!(r.imp.out || {})[p], impCanManage: () => false, impMarkable: () => false, impMarkKnown: () => true, impMarkHTML: () => "", impPaint: (id, h) => { S.painted[id] = h; } };
  vm.createContext(S);
  vm.runInContext(["impIsOut", "impSilenced", "impHushed", "impGone", "impFace", "impHushStamp", "impOutStamp", "impInFirst"].map(n => fn(rounds, n)).join("\n") + "\n" + ["impBareTag", "impDoneIds", "impRenderPlayers"].map(n => fn(html, n)).join("\n"), S); return S;
}
const room = (out, extra) => Object.assign({ status: "playing", round: 1, players: { a: { name: "Ann" }, b: { name: "Ben" }, c: { name: "Cy" }, d: { name: "Di" } }, imp: { phase: "debate", day: 3, silenced: "c", out } }, extra);
for (const lang of ["en", "ko"]){
  const S = page(lang), word = lang === "ko" ? "탈락" : "Out", rows = (r, lobby) => { S.impRenderPlayers(r, r.imp, lobby); return S.painted.mpPlayerList.split("<li ").slice(1); };
  const l = rows(room({ b: { day: 2, role: "innocent" }, a: { day: 1, role: "impostor" } }), false), names = l.map(x => (x.match(/<b>(\w+)/) || [])[1]).join();
  check(lang + ": whoever is out stands at the end, in the order they went", names === "Cy,Di,Ann,Ben");
  check(lang + ": an empty frame, the door and the stamped word", [2, 3].every(i => /is-out/.test(l[i]) && /out-face.*out-sign/.test(l[i]) && l[i].includes('out-stamp">' + word + "<")));
  check(lang + ": nobody else has any of it, and silenced and out never mix", [0, 1].every(i => !/out-/.test(l[i])) && /is-hushed/.test(l[0]) && [2, 3].every(i => !/hush/.test(l[i])));
  const same = x => x.replace(/Ann|Ben|data-(imp-player-row|lv-say)="\w"| is-me/g, "").trim();
  check(lang + ": an impostor's row and a civilian's are the same", same(l[2]) === same(l[3]));
  const off = room({ b: { day: 1, role: "innocent" } }); off.players.b.online = false; const o = rows(off, false)[3];
  check(lang + ": somebody who is out and closes the page still reads as out", /out-stamp/.test(o) && !/pill-off|is-offline/.test(o));
  check(lang + ": gone in the lobby", !rows(room({ b: { day: 1 } }, { status: "lobby" }), true).join("").includes("out-"));
  check(lang + ": their own page thanks them and says what they see", (lang === "ko" ? /수고했어요!.*임포스터.*단어.*밤/ : /^Well played!.*impostors.*word.*night/).test(words(lang)("imp.outYou")) && /impFace\(room, me\).*impOutStamp\(\)/.test(fn(html, "impRenderStanding")));
}
check("the closed panel, the chat and the results too", /impInFirst\(impState\.room, impPlayerOrder/.test(html) && /chat-out/.test(html) && /from-out/.test(fn(html, "impMarkChat")) && /out-sign/.test(fn(html, "impVotedForHTML")));
check("only the scene moves", !/\.out-(stamp|sign|face)[^{]*\{[^}]*animation/.test(css.replace(/\.cine-(exit|plate)[^}]*\}/g, "")) && /\.cine-exit \.out-stamp\{[^}]*outSlam/.test(css));
check("one ink for the night the page always is, and the list's own tile leaves the mark alone", (css.match(/--out-ink:/g) || []).length === 1 && /li\.seat-card:not\(\.is-hushed, \.is-out\)/.test(read("impostor-ui.css")));
// The scene: one arc, and until the card turns it is the same for whoever it is.
const b = cine.slice(cine.indexOf("  function banish("), cine.indexOf("  // The end of a round the impostors won")), steps = b.slice(b.indexOf("steps: ["), b.indexOf("]\n    });")), before = steps.slice(0, steps.indexOf("flip: true"));
check("nothing before the turn asks who they were", before.length > 200 && !/wolf|role|is-?imp/i.test(before) && !/wolf|role|imp/i.test(fn(cine.replace(/^  /gm, ""), "hold").replace(/imp\./g, "")));
check("the times ask for no role either", !/wolf/.test((steps.match(/at: [^,]*,/g) || []).join("")));
const at = (steps.match(/at: ([^,]*),/g) || []).map(x => x.slice(4, -1)), T = (more, left) => at.map(x => vm.runInNewContext(x, { more, wait: more ? 1900 : 750, left }));
for (const more of [0, 900]){ const t = T(more, true); check("in order, " + (more ? "with" : "without") + " the 3D film", t.every((x, i) => !i || x > t[i - 1])); check("the hush is held for half a second, the word stands for over a second", t[4] - t[3] >= 500 && t[7] - t[6] >= 1300); }
const lv = +(film.match(/m\.k === 'leave'[^;]*?t - m\.at - ([\d.]+)\)/) || [])[1], gone = +(film.match(/lv < ([\d.]+);/) || [])[1];
check("in 3D the place is empty when the word lands on it", lv + gone <= 1.9 && lv + gone > 1.5);
check("one sound for the word, for all", (b.match(/sfx\("out"\)/g) || []).length === 1);
check("without 3D nothing shines through before the morning names somebody", /tone: "sealed"/.test(cine) && /\.cine\.sealed:not\(\.film\)\{ background:#030814; animation:none; \}/.test(css) && /classList\.remove\("sealed"\)/.test(cine));
check("the stamped letters are fetched before the first one falls", /warmStamps\(\);/.test(cine));
check("no word about dying", !/\b(dead|killed|die[ds]?|murder)\b|죽|살해|사망/i.test([..."en,ko".split(",")].map(l => ["imp.outYou", "imp.cineOutYou", "imp.outTag", "imp.eventOutImp", "imp.eventOutInnocent"].map(k => words(l)(k)).join(" ")).join(" ")));
console.log("check-v2-out: " + pass + "/" + (pass + fail)); process.exit(fail ? 1 : 0);
