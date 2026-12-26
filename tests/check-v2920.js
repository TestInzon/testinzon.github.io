// v2.92.0 (the owner, 24 Dec 2026): Fast & Victorious from start to finish, alone and with ten in one
// lobby ("smooth as butter and as intended"). Every fault below was seen in a browser run (ten pages
// on one room, against a local copy of the database); this keeps each one fixed.   node tests/check-v2920.js
"use strict";
const fs = require("fs"), path = require("path"), vm = require("vm");
const root = path.join(__dirname, "..");
let pass = 0, fail = 0;
function check(n, ok){ if (ok) pass++; else { fail++; console.log("FAIL  " + n); } }
const read = f => fs.readFileSync(path.join(root, f), "utf8");
const fv = read("fast-victorious.html"), st = read("stamp.html"), css = read("app.css"), lob = read("lobby.css"), app = read("app-common.js"), rb = read("race-bar.js");
const code = s => s.replace(/\/\*[\s\S]*?\*\//g, "").replace(/(^|[^:"'])\/\/[^\n]*/g, "$1");
function fn(src, name){   // one top-level function, whole
  const m = new RegExp("(?:async )?function " + name + "\\(").exec(src); if (!m) return "";
  return src.slice(m.index, src.indexOf("\n}", m.index) + 2).split("\n").length === 1 ? src.slice(m.index, src.indexOf("\n", m.index))
    : (/\}\s*$/.test(src.slice(m.index, src.indexOf("\n", m.index))) ? src.slice(m.index, src.indexOf("\n", m.index)) : src.slice(m.index, src.indexOf("\n}", m.index) + 2));
}

// ── one clock for everyone in a room ──
{ const c = { mpState: { active: true }, mpServerNow: () => 5000, Date: { now: () => 99999 } }; vm.runInNewContext(fn(fv, "mpNow"), c);
  check("a room is timed by the server's clock", c.mpNow() === 5000); c.mpState.active = false; check("solo is timed by the device", c.mpNow() === 99999); }
["graceTick", "mpEndRoundForAbsent", "botStartRound", "sdRoundClockPaint", "sdRenderWaiting"].forEach(function(n){
  const b = code(fn(fv, n)); if (b) check(n + " reads no device clock", !/Date\.now\(\)/.test(b)); });
check("no round time is measured with the device clock", !/Date\.now\(\) - \(?mpState\.roundStartedAt|graceEndsAt - Date\.now\(\)|Date\.now\(\) [<>]=? ?room\.graceEndsAt/.test(code(fv)));

// ── nobody can hold the room ──
const watch = fn(fv, "sdRoundWatchArm");
check("a player who stepped out is still handed in and swept", /graceTick\(\)/.test(watch) && /mpSweepOffline\(room\)/.test(watch));
check("a new round brings a stepped-out player back", /mpState\.roundStartedAt = [\s\S]{0,600}sdStage\.roundExited = false;/.test(fv));
{ const c = { can: false, mpState: { playerId: "b", leaving: false }, mpPickHeir: () => "b", TPReady: { on: () => true }, TPLive: { away: () => 0 } }; c.mpCanManage = () => c.can; vm.runInNewContext(fn(fv, "mpCanAdvance"), c);
  const r = on => ({ hostId: "a", players: { a: { online: on }, b: { online: true } } });
  check("the host moves the room on", (c.can = true, c.mpCanAdvance(r(true), 0))); c.can = false;
  check("others wait while the host is there", c.mpCanAdvance(r(true), 1000) === false);
  check("host gone: the next in line moves the room on", c.mpCanAdvance(r(false), 0) === true);
  check("host's phone asleep: the next in line steps in after 6 s", c.mpCanAdvance(r(true), 7000) === true);
  c.mpState.playerId = "c"; check("only one other player does", c.mpCanAdvance(r(false), 0) === false);
  check("v2.272.0: the results never hang on one page: later on, any page does", c.mpCanAdvance(r(false), 3001) === true && c.mpCanAdvance(r(true), 7000) === false && c.mpCanAdvance(r(true), 9001) === true && (c.TPReady.on = () => false, c.mpCanAdvance(r(false), 9001) === false)); }
["mpNextRound", "mpAutoReturnLobby"].forEach(n => check(n + " is claimed by one client", /await mpClaimFlip\(key\)/.test(fn(fv, n)) && /mpCanAdvance\(/.test(fn(fv, n))));
check("a countdown whose starter went to sleep still opens the round", /mpCanAdvance\(room, late\)/.test(fn(fv, "mpCountOverdue")) && /mpCountOverdue\(room\)/.test(fv));
check("the leave mark is registered once per seat and connection", /if \(mpDiscKey === key\) return;/.test(fv) && /mpConnEpoch\+\+/.test(fv));

// ── random dice ──
{ let i = 0; const seq = [[3, 0, 1], [3, 0, 1], [5, 0, 1]]; const c = { versesInRange: () => [], drawRandomVerses: () => [seq[Math.min(i++, 2)]], refLabel: d => d.chapter + ":" + d.from };
  vm.runInNewContext(fn(fv, "drawFromRange"), c); check("a draw avoids the last round's verse", c.drawFromRange({ ver: "x" }, "1:3").label === "1:5"); }
check("every room round draws from the room's range", /drawFromRange\(room\.passageRange/.test(fn(fv, "mpNextRound")));
check("a solo match keeps its range, and gives it back", /soloMatch\.range = range/.test(fv) && (fv.match(/soloRangeBack\(\);/g) || []).length >= 3);

// ── typing ──
check("typed words survive a refresh", /addEventListener\("input", sdDraftSave\)/.test(fv) && /\$\("typeInput"\)\.value = sdDraftFor\(room\)/.test(fv));
[["Fast & Victorious", fv], ["Stamp", st]].forEach(([n, s]) => {
  const c = { TPHost: { tick(){} }, mpState: { active: true }, mpDrawing: false, mpDrawNext: null, order: [] };
  c.mpDrawRoom = r => { c.order.push("<" + r); if (r === 1) c.mpRenderRoom(2); c.order.push(r + ">"); };
  vm.runInNewContext(fn(s, "mpRenderRoom"), c); c.mpRenderRoom(1);
  check(n + ": a room change during a drawing is drawn after it, not inside it", c.order.join() === "<1,1>,<2,2>");
  check(n + ": GO! is not keyed by the round number alone", !/goShownFor === round\b/.test(s)); });

// ── the results, first things first ──
const ids = (/SD_STAGE_IDS = \[([\s\S]*?)\]/.exec(fv) || ["", ""])[1], at = id => ids.indexOf('"' + id + '"');
check("the recap opens the results, then your own, then the leaderboard", at("recapPanel") > -1 && at("recapPanel") < at("resultPanel") && at("resultPanel") < at("leaderboardPanel"));
check("the podium stands above the board", fv.indexOf('id="recapPodium"') < fv.indexOf('id="recapBoardWrap"') && fv.indexOf('id="recapHeadSlot"') < fv.indexOf('id="recapPodium"'));
check("the winner, the countdown and Next round ride at the top", /sdRecapHome\(mode\)/.test(fv));
[fv, st].forEach((s, i) => check((i ? "Stamp" : "F&V") + ": the podium cup is the site's drawn one", !/_TROPHY_MAP/.test(s)));

// ── phones ──
check("ten players' leaderboard folds into rows on a phone", /@media \(max-width:699px\)\{\s*\.leaderboard, \.leaderboard tbody\{ display:block; \}/.test(css));
check("the phone recap rules come after the base ones (they lost to them once)", css.indexOf("body.game-page .recap-row{ display:grid") > css.indexOf("body.game-page .recap-row{ display:flex"));
check("the floating Leave never covers the last row", /#stageRoot:has\(\.leave-wrap:not\(\[hidden\]\)\)\{ padding-bottom:/.test(css));
check("lobby seats can shrink on a phone", /repeat\(2,\s*minmax\(0,\s*1fr\)\)/.test(lob));
check("the chat's box and Send stay inside the side panel", /\.chat-row input\{ flex:1; min-width:0; [^}]*\}/.test(css) && /\.sd-rail-chat\{ flex:1 0 /.test(css));
{ // ten near the line on a phone: no visible name on another name or on a vehicle
  const src = rb.slice(rb.indexOf("function rrgSeenAt("), rb.indexOf("function rrgRaceBarPaint("));
  const rows = [1, .97, 1, .94, 1, .7, .88, .58, .76, .52].map((p, i) => ({ id: "p" + i, p, lane: i % 2, me: i === 9 }));
  const mk = {}; rows.forEach(r => { const s = { setProperty(k, v){ this[k] = parseFloat(v); } }; mk[r.id] = { el: { offsetWidth: 96, style: s, dataset: {} }, querySelector(){ return this.el; } }; });
  const c = {}; vm.runInNewContext(src, c); c.sdRaceLabels({ clientWidth: 320 }, rows, mk);
  const vis = rows.filter(r => mk[r.id].el.style.visibility !== "hidden").map(r => { const mx = 2 + r.p * 258, x = (r.p > .8 ? mx + 48 - 96 : mx) + mk[r.id].el.style["--ldx"]; return { id: r.id, lane: r.lane, row: mk[r.id].el.dataset.row, a: x, b: x + 96 }; });
  check("no two names overlap in the race", !vis.some(a => vis.some(b => a.id < b.id && a.lane === b.lane && a.row === b.row && a.a < b.b && b.a < a.b)));
  check("no name covers a vehicle", !vis.some(v => v.row === 2 && rows.some(o => o.lane === v.lane && v.a < 2 + o.p * 258 + 50 && v.b > 4 + o.p * 258)));
  check("your own name is always there", vis.some(v => v.id === "p9")); }

// ── ten racers for a whole match (v2.93.1) ──
{ // a frame may write only transforms, and only when a piece moved: custom properties on every racer
  // each frame took 15 MB a second and closed the page in round 4.
  const anim = rb.slice(rb.indexOf("const sdRaceAnim"), rb.indexOf("function sdRaceLabels("));
  check("the race's frame loop sets no custom properties", !/setProperty/.test(anim.slice(anim.indexOf("function step("), anim.indexOf("function tick("))));
  check("a piece that didn't move isn't written", /if \(el && el\._tf !== v\)/.test(anim)); }

// ── seen in the ten-player match on Test (v2.94.2) ──
check("a new round starts its cars on the line", (m => { const b = { window: {} }; require("vm").runInNewContext(m + ";this.M = RaceMotion", b); b.M.set("a", 0, 0); b.M.set("a", 1, 1000); b.M.set("a", 0, 9000); return b.M.at("a", 9000).x === 0; })(require("fs").readFileSync(require("path").join(__dirname, "../race-motion.js"), "utf8")));
check("the waiting board is redrawn only when it changed", /sdSeatsPaint\(board, ranked\.map/.test(fv));
check("ten players keep the countdown's side panel to themselves", !/put\("mpPlayerList", "railPlayers"\); put\("sessionBoardWrap"/.test(fv));
check("an empty Finish puts you back in the box", /sd\.nothingToGrade"\)\); \$\("typeInput"\)\.focus/.test(fv));

// ── playing alone after a room (v2.94.3) ──
{ const cut = (t, n) => { const i = t.indexOf("function " + n + "("); return t.slice(i, t.indexOf("\n}", i)); };
  const f = cut(fv, "mpResetLocal"), s = cut(st, "mpResetLocal");
  check("F&V: leaving clears the room's status line and race", /mpSetGameStatus\(""\);\s*sdRenderRace\(\);/.test(f) && f.indexOf("sdRenderRace()") > f.indexOf("mpState.room = null"));
  check("F&V: a solo round starts with no room message", /mpSetGameStatus\(""\)/.test(cut(fv, "soloBegin")));
  check("Stamp: leaving clears the race", /stPaintRace\(\$\("stRace"\), null\); stPaintRace\(\$\("stRaceWait"\), null\);/.test(s));
  [f, s].forEach((x, i) => check((i ? "Stamp" : "F&V") + ": leaving takes the code out of the address", /RRG\.roomLinkDone\(\)/.test(x)));
  const c = { RRG: {}, URL, window: { location: { href: "https://x.test/a.html?code=ABCDEF&z=1#q" }, history: { state: null, replaceState(a, b, u){ c.out = u; } } } };
  const app2 = app.slice(app.indexOf("RRG.roomLinkDone = "), app.indexOf("\n};", app.indexOf("RRG.roomLinkDone = ")) + 3);
  vm.runInNewContext(app2 + "RRG.roomLinkDone();", c); check("only the code leaves the address", c.out === "/a.html?z=1#q"); }
{ // the account keeps the range the player set, even when Play draws from it within the delay (v2.94.4)
  const i = app.indexOf("function rrgSetupMemory("), src = app.slice(i, app.indexOf("\n}", i) + 2);
  let pick = "1:3-12", saved = null, fire = null, change = null;
  const c = { rrgPrefSetLocal(){}, rrgPrefGet: () => null, rrgWatchPref(){}, rrgPrefAdopt: () => false, rrgSavePref: (k, v) => { saved = v.pick; }, clearTimeout(){}, setTimeout: f => { fire = f; return 1; } };
  vm.runInNewContext(src, c); c.rrgSetupMemory("k", { read: () => ({ pick }), apply(){}, canApply: () => true, watch: [[{ addEventListener: (e, f) => { change = f; } }, "input"]] });
  change(); pick = "1:7"; fire(); check("a random draw never replaces the range you chose", saved === "1:3-12"); }
[fv, st].forEach((s, i) => check((i ? "Stamp" : "F&V") + ": the lobby opens at its top, and so does the page after Leave", /const roomFlip = !first && \/:room:\/\.test\(sdStage\.key\) !== !!mpState\.active;/.test(s) && /if \(!first && \(prevStage !== d\.stage \|\| roomFlip[^{]*\{ try \{ window\.scrollTo\(\{ top: 0/.test(s)));
check("after a room your own verses are back (both games)", /if \(wasRoom && !wasHost\) sdSetupMem\.restore\(\);\s*else if \(wasRoom && wasRoom\.passageSource === "random" && wasRoom\.passageRange\) applyDrawnToPickers\(wasRoom\.passageRange\);/.test(fv) && /if \(guestLeft\) stSetupMem\.restore\(\);/.test(st));
[fv, st].forEach((s, i) => check((i ? "Stamp" : "F&V") + ": \"Checking multiplayer\" can't come back once it's ready", /mpSetStatus\(RRG\.t\("sd\.mpReady"\), "sd\.mpReady"\);/.test(s) && /else el\.removeAttribute\("data-i18n"\)/.test(s)));
check("Impostor: the same", /impStatus"\)\.removeAttribute\("data-i18n"\)/.test(fs.readFileSync(path.join(__dirname, "..", "impostor.html"), "utf8")));
check("the hide-words card keeps its label off the border", /#lobbyPanel #hidePctWrap\{ border:1px solid var\(--border\);\s*background:var\(--inset\); border-radius:var\(--radius-4\); padding:12px 14px;/.test(css));
check("on a phone a seat's chip goes under the name, never squeezing it", /\.seat-card \.seat-main\{ flex:1 1 calc\(100% - 45px\);/.test(lob));
check("GO! has a rim, so it reads over the dark road", /\.sd-announce-content\{[^}]*text-shadow:2px 0 var\(--panel\), -2px 0 var\(--panel\)/.test(css));

// ── English and Korean ──
["sd.nWords", "sd.satOut", "sd.recapYou", "sd.roundOfMatch"].forEach(function(k){
  const l = app.split("\n").find(x => x.trim().startsWith('"' + k + '"')) || ""; check(k + " in both languages", /en: "[^"]+"/.test(l) && /ko: "[^"]*[가-힣]/.test(l)); });
console.log("check-v2920: " + pass + "/" + (pass + fail));
process.exit(fail ? 1 : 0);
