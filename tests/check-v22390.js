// check-v22390: the ways on after a round (the owner, 25 Dec 2026: "Choose different verses" "should be emphasised more";
// "retry from beginning" and "retry this round" "to make it clearer", "if it applies to multiplayer too and on other games do so").
// Fails when a retry adds to the result it replaces, counts a match twice or earns words won back again, when the wrong
// buttons show, when a room could be sent two ways at once, or when set-up notes the owner had taken out come back.
//   node tests/check-v22390.js
"use strict";
const fs = require("fs"), path = require("path"), vm = require("vm"), root = path.join(__dirname, "..");
let pass = 0, fail = 0; const check = (n, ok) => { if (ok) pass++; else { fail++; console.log("FAIL  " + n); } };
const read = f => fs.readFileSync(path.join(root, f), "utf8"), fv = read("fast-victorious.html"), st = read("stamp.html"), app = read("app-common.js");
const fn = (s, n) => { const i = s.search(new RegExp("\\n(async )?function " + n + "\\(")); return i < 0 ? "" : s.slice(i, s.indexOf("\n}", i) + 2); };

// 1. Which buttons show: between rounds, at the end, after a match of one round.
for (const [page, s, name, next] of [["F&V", fv, "sdAgainRow", "soloNextRoundBtn"], ["Stamp", st, "stAgainRow", "stSoloNextBtn"]]){
  const row = s.slice(s.indexOf('<div class="btn-row after-row">')), html = row.slice(0, row.indexOf("</div>")), order = [...html.matchAll(/id="(\w+)"/g)].map(m => m[1]);
  check(page + ": the order is next, this round, again, from the beginning, other verses", order.join() === next + ",retryRoundBtn,retryBtn,restartBtn,changeBtn");
  check(page + ": other verses is gold", /id="changeBtn" class="go-gold"/.test(html));
  const els = {}; order.forEach(id => { els[id] = { classList: { toggle: (c, on) => { els[id].off = on; } } }; });
  const c = vm.createContext({ $: id => els[id] }); vm.runInContext(fn(s, name), c);
  const shown = (more, many) => { c[name](more, many); return ["retryRoundBtn", "retryBtn", "restartBtn", "changeBtn"].filter(id => !els[id].off).join(); };
  check(page + ": between rounds only this round again stands beside Next round", shown(true, true) === "retryRoundBtn");
  check(page + ": at the end of a match all three stand", shown(false, true) === "retryRoundBtn,restartBtn,changeBtn");
  check(page + ": a match of one round has one Try again", shown(false, false) === "retryBtn,changeBtn");
  check(page + ": none of them in a room", /\$\("retryRoundBtn"\)\.style\.display = \$\("restartBtn"\)\.style\.display = inRoom \? "none" : ""/.test(s));
}
const css = read("comic.css"), lum = h => { const v = [1, 3, 5].map(i => parseInt(h.slice(i, i + 2), 16) / 255).map(x => x <= .03928 ? x / 12.92 : ((x + .055) / 1.055) ** 2.4); return .2126 * v[0] + .7152 * v[1] + .0722 * v[2]; };
const gold = /--comic-gold:(#[0-9A-F]{6})/i.exec(css), ink = /button\.go-gold\{ background:var\(--comic-gold\); color:(#[0-9a-f]{6})/i.exec(css);
check("dark lettering on the gold reads well (at least 7 to 1)", gold && ink && (lum(gold[1]) + .05) / (lum(ink[1]) + .05) >= 7);

// 2. Stamp: a retry takes the round's last result back first.
{ const c = vm.createContext({ sdStage: { soloPhase: "result" }, n: 0, stSoloCountdown(){ c.n++; } });
  vm.runInContext("var stSolo = { round: 2, total: 90, run: 9, start: 5, log: [['a'], ['b']], was: { total: 60, run: 4, start: 3 } };" + fn(st, "stSoloRedo") + "; stSoloRedo(); stSoloRedo();", c);
  check("Stamp: the old result is taken back, once, and the round stays", c.stSolo.total === 60 && c.stSolo.run === 4 && c.stSolo.start === 3 && c.stSolo.log.length === 1 && c.stSolo.round === 2 && c.stSolo.redo === 1 && c.n === 1);
  check("Stamp: the round's own blanks are drawn afresh, and the next round starts clean", /stSolo\.seed \+ \(stSolo\.redo \? "\|again"/.test(fn(st, "stSoloBegin")) && /stSolo\.redo = 0/.test(fn(st, "stSoloNext"))); }
{ const W = require(path.join(root, "stamp-words.js")), v = (miss, clean) => [{ k: "1:1", miss, clean, full: false }], go = (s, r) => W.merge(s, Object.assign({ now: 1e12, tr: "x", run: 1, match: null }, r)).store;
  let s = go(null, { key: "m|1", words: 6, verses: v([1, 2, 3], []) }); s = go(s, { key: "m|1|1", words: 4, verses: v([], [1, 2, 3]), redo: { words: 6, match: false } });
  check("Stamp: the words of a round played again count once", s.words === 4); check("Stamp: words missed and won back by a retry earn nothing", !s.back && !s.miss["1:1"]);
  s = go(s, { key: "m|2", words: 3, verses: v([], []), match: { setup: "a", points: 30 } }); s = go(s, { key: "m|2|1", words: 5, verses: v([], []), match: { setup: "a", points: 50 }, redo: { words: 3, match: true } });
  check("Stamp: the match counts once and its best moves up", s.matches === 1 && s.best.a === 50 && s.words === 9);
  let t = go(null, { key: "n|1", words: 1, verses: v([1], []) }); t = go(t, { key: "o|1", words: 1, verses: v([], [1]) }); check("Stamp: words won back in another match still count", t.back === 1); }

// 3. F&V: the same verses for the round; the first range for the match.
const handler = (s, id) => { const i = s.indexOf('$("' + id + '").addEventListener("click"'); return s.slice(i, s.indexOf("\n});", i)); };
check("F&V: this round again keeps its verses and its place", /startSoloRound\(true\)/.test(handler(fv, "retryRoundBtn")) && !/round:|round\+\+/.test(handler(fv, "retryRoundBtn")));
check("F&V: from the beginning goes to round 1 and draws from the first range", /soloMatch = \{ round: 1, total: soloMatch\.total, timer: null, range: soloMatch\.range \};/.test(handler(fv, "restartBtn")) && /startSoloRound\(\);/.test(handler(fv, "restartBtn")));

// 4. Rooms: one press, or the beat's end, never both; points from nought; only for who runs the room.
{ const p = fn(fv, "mpPlayAgain"), l = fn(fv, "mpAutoReturnLobby"), q = fn(st, "stPlayAgain") + fn(st, "stAgainWrite"), r = fn(st, "stAutoReturnLobby");
  check("F&V: playing again and the way to the lobby take the same claim", [p, l].every(f => /"\|final\|" \+ \(room\.round \|\| 1\)/.test(f) && /mpClaimFlip\(key\)/.test(f) && /sdMatchReset\(room\)/.test(f)));
  check("Stamp: the same", [q, r].every(f => /"\|final\|" \+ \(room\.round \|\| 1\)/.test(f) && /return cur === "finished" \? "(starting|lobby)" : undefined/.test(f) && /stMatchReset\(room\)/.test(f)));
  check("points start from nought, how people have been doing stays known", /session: \{ lastRound: 0, acc: /.test(p) && /totals: \{\}/.test(q)); check("only the host and co-hosts", [p, q].every(f => /!mpCanManage\(\)/.test(f)));
  check("the button shows only when a match is over, for who may press it", /mpPlayAgainBtn/.test(fn(fv, "sdBeatRender")) && /mr >= total && mpCanManage\(\)/.test(fn(fv, "sdBeatRender")) && /final && mpCanManage\(\)/.test(fn(st, "stRenderScoreboard")));
  check("Stamp: the countdown and its buttons ride at the top of the results", /stRecapHome\(true\)/.test(fn(st, "stRecapArm")) && /stRecapHome\(false\)/.test(fn(st, "stRecapStop")) && st.indexOf('id="recapHeadSlot"') < st.indexOf('id="gameRecap"')); }

// 5. The words, in both languages, and the notes that went.
for (const [k, en, ko] of [["sd.retryRound", "Retry this round", "이 라운드 다시 하기"], ["sd.retryAll", "Retry from beginning", "처음부터 다시 하기"], ["sd.playAgain", "Play again from the beginning", "처음부터 다시 하기"], ["sd.changeVerses", "Choose different verses", "다른 구절 고르기"]])
  check(k + " says so in both languages", new RegExp('"' + k.replace(".", "\\.") + '":\\s*\\{ en: "' + en + '", ko: "' + ko + '" \\}').test(app));
check("notes that repeat their control stay out", !/No room, no code|방도, 코드도|How much of each verse is blanked|얼마나 비워 둘지|Friends join with your link or|링크나 방 코드로 어디서든/.test(app + fv + st));
console.log(`check-v22390: ${pass} passed, ${fail} failed`); process.exit(fail ? 1 : 0);
