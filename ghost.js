/* ghost.js: racing your own best run (v2.636.0).
   The owner, 28 Dec 2026: "when racing against self, there can be a ghost model of self?"

   Alone in Fast & Victorious or Stamp the Word, also with bots, a see-through you drives along: your best run on
   the same verses, in the vehicle and clothes of that day, word by word at the pace you had then. On the site it is
   called "your best self" (최고의 나); "ghost" stays in the code.

   What a run is. Only times: when a sixtieth of the way was done, two sixtieths, and so on. Never which word, never a
   letter. About 200 to 300 bytes. Better is what the games have always called better: more words right first, then
   faster. A run counts for the same verses, version, share of hidden words and way of playing (the page's key).
   Which runs count: whole ones by hand (the page says so, over({ ok })), never quicker than anybody can type or tap
   (fair.js). A pasted text never gets into the box in the first place (typed.js).

   Where it is kept: users/<uid>/ghosts/<fv|st>/<key>, the player's own node, as own-lists.js does it: seen and kept
   on the device at once, sent when the line allows, the better of two devices' runs stays. A guest's runs stay on the
   device and go along into the account at sign-up. The newest KEEP runs of each game stay.

   Who sees it: only whoever races alone. In a room with people along() gives the rows back as they came.
   It is no racer: no rank, no crown, no sound, no place in the results. race-bar.js and race3d.js ask r.ghost.

     TPGhost.setup({ game, round, paint, host })   a game page, once
         round()   { rk, key, total, start, clock } of the round that is set up, counted in or on; null: nothing to
                   race alone. start: 0 until it runs. clock(): now, on start's own clock
         paint()   draws the race again
     TPGhost.step(n)        n words of the way are done
     TPGhost.over({ right, ms, ok, home })   the round is done; without ms: the time of its last word
     TPGhost.show()         the card under the result: every [data-ghost-card] on the page
     TPGhost.along(rows)    the racers, and the ghost among them (race-bar.js)
     TPGhost.next(rows)     the same for the round to come, for what is made ahead
     TPGhost.on(), .set(b)  the switch in the set-up

   The badge "Put on the new self!" (best_self, Ephesians 4:24; the owner, 28 Dec 2026: "can do badge on beating own
   ghost?"): beaten WINS times. A win counts for it when there was something to beat (counts() in the part "the badge"):
   a road of some length, a run to beat with half its words right, and not one gone slowly on purpose; and the
   same first verse once a day. Which wins is noted beside the runs, users/<uid>/ghosts/won/<day>_<verse>: when.
   Checked by tests/check-v2-ghost.js and tests/ghost.mjs. */
(function(root){
"use strict";
var MARKS = 60, KEEP = 40, CACHE = "tp_ghosts|", DUE = "tp_ghosts|due|", GUEST = "tp_ghosts_guest", PREF = "ghost";

/* ── a run, small ── */
function counts(total){ var k = Math.min(MARKS, total), out = []; for (var i = 1; i <= k; i++) out.push(Math.ceil(i * total / k)); return out; }
/* at: for each count of counts(total) the moment it was reached, in ms */
function pack(at){ var was = 0; return at.map(function(ms){ var t = Math.max(was, Math.round(ms / 100)), d = t - was; was = t; return d.toString(36); }).join("."); }
function unpack(s){ var t = 0; return s ? String(s).split(".").map(function(d){ t += parseInt(d, 36) || 0; return t * 100; }) : []; }
/* where that run was after ms, in words, and when its next word came (Infinity: none) */
var open = typeof WeakMap === "function" ? new WeakMap() : null;
function where(rec, ms){
  var o = open && open.get(rec); if (!o){ o = { at: unpack(rec.m), n: counts(rec.n) }; if (open) open.set(rec, o); }
  var at = o.at, n = o.n, w0 = 0, t0 = 0;
  for (var i = 0; i < at.length; i++){
    if (ms < at[i]){
      var step = (at[i] - t0) / (n[i] - w0), k = Math.min(n[i] - w0 - 1, Math.floor((ms - t0) / step));
      return { n: w0 + k, next: t0 + (k + 1) * step };
    }
    w0 = n[i]; t0 = at[i];
  }
  return { n: w0, next: Infinity };
}
function fine(r){ return !!r && typeof r === "object" && typeof r.c === "number" && r.c > 0 && typeof r.n === "number" && r.n > 0 && typeof r.ms === "number" && r.ms > 0 && typeof r.m === "string" && /^[0-9a-z]+(\.[0-9a-z]+)*$/.test(r.m) && r.m.length < 600; }
function better(a, b){ if (!fine(a)) return false; if (!fine(b)) return true; return a.c !== b.c ? a.c > b.c : a.ms < b.ms; }
/* Firebase takes no . # $ [ ] / in a name */
function name(key){ return String(key).replace(/[.#$\[\]\/|:\s]+/g, "_").slice(0, 120); }

/* ── where the runs are kept ── */
var me = "", base = null, heard = false, line = null, test = null, wanted = false;
function read(k){ try { return JSON.parse(localStorage.getItem(k) || "null"); } catch(e){ return null; } }
function write(k, v){ try { if (v == null || !Object.keys(v).length) localStorage.removeItem(k); else localStorage.setItem(k, JSON.stringify(v)); return true; } catch(e){ return false; } }
function who(){   // { uid, db } or { guest }
  if (test) return test();
  var r = typeof RRG !== "undefined" ? RRG : null, boot = (root.__rrgBoot || {}).account;
  if (!r) return {};
  if (r.user) return { uid: r.user.uid, db: r._db };
  if (!r._authResolved && boot && boot.uid) return { uid: boot.uid };   // not heard from yet: as this device remembers
  return { guest: true };
}
function each(map, f){ Object.keys(map || {}).forEach(function(g){ if (map[g] && typeof map[g] === "object") Object.keys(map[g]).forEach(function(k){ f(g + "/" + k, map[g][k], g, k); }); }); }
function put(map, path, v){ var p = path.split("/"); if (v){ (map[p[0]] = map[p[0]] || {})[p[1]] = v; } else if (map[p[0]]){ delete map[p[0]][p[1]]; if (!Object.keys(map[p[0]]).length) delete map[p[0]]; } }
function get(map, path){ var p = path.split("/"); return ((map || {})[p[0]] || {})[p[1]] || null; }
/* the newest KEEP of a game stay, and always the one just raced; what goes, as paths */
function spill(map, but){
  var out = [];
  Object.keys(map || {}).forEach(function(g){
    var ks = Object.keys(map[g] || {}).sort(function(a, b){ return (map[g][b].at || 0) - (map[g][a].at || 0); });
    ks.slice(KEEP).forEach(function(k){ if (g + "/" + k !== but) out.push(g + "/" + k); });
  });
  return out;
}
function mine(){
  var p = who();
  if (p.uid){ if (me !== p.uid){ me = p.uid; heard = false; base = read(CACHE + me) || {}; } return base; }
  if (me !== "guest"){ me = "guest"; base = read(GUEST) || {}; }
  return base;
}
function best(game, key){
  if (!key) return null;
  var p = who(), path = game + "/" + name(key), a = get(mine(), path), b = p.uid ? get(read(DUE + p.uid), path) : null;
  if (!fine(a)) a = null;
  return better(b, a) ? b : a;
}
function save(game, key, rec){
  var p = who(), path = game + "/" + name(key), map = mine();
  if (!better(rec, best(game, key))) return false;
  if (!p.uid){ if (!p.guest) return false; put(map, path, rec); spill(map, path).forEach(function(x){ put(map, x, null); }); return write(GUEST, map); }
  var d = read(DUE + p.uid) || {}; put(d, path, rec); write(DUE + p.uid, d); send(); return true;
}
var going = {};
function send(){
  var p = who(); if (!p.uid || !p.db || !heard) return;
  var uid = p.uid;
  each(read(DUE + uid), function(path, rec){
    if (going[path]) return; going[path] = 1;
    var ref = p.db.ref("users/" + uid + "/ghosts/" + path), said = JSON.stringify(rec);
    // two devices raced the same verses: the better run stays, whichever arrives last. Not shown here before the account has it (false):
    // hear() would take its own run for one that has arrived, and without a line it would be lost
    ref.transaction(function(now){ return better(rec, now) ? rec : now ? undefined : rec; }, undefined, false).then(function(){
      delete going[path]; var d = read(DUE + uid) || {};
      if (JSON.stringify(get(d, path)) === said){ put(d, path, null); write(DUE + uid, d); } else send();
      if (me === uid && better(rec, get(base, path))){ put(base, path, rec); write(CACHE + uid, base); }
      if (me === uid) spill(base, path).forEach(function(x){ put(base, x, null); p.db.ref("users/" + uid + "/ghosts/" + x).remove(); });
    }, function(e){ delete going[path]; if (/permission/i.test((e && (e.code || e.message)) || "")){ var d = read(DUE + uid) || {}; put(d, path, null); write(DUE + uid, d); } });   // no line: it waits; the next word from the account sends it again
  });
}
function old(rec){ return !!(root.TPFresh && root.TPFresh.old && root.TPFresh.old(rec.at)); }   // from before the fresh start (fresh.js)
function hear(uid, v){
  if (who().uid !== uid) return;
  mine(); heard = true; base = {}; each(v, function(path, rec){ if (fine(rec)) put(base, path, rec); }); write(CACHE + uid, base);
  var d = read(DUE + uid) || {}, g = read(GUEST), keep = {};
  each(g, function(path, rec){ if (fine(rec) && !old(rec) && better(rec, get(d, path))) put(d, path, rec); });   // what a guest raced comes along
  each(d, function(path, rec){ if (fine(rec) && better(rec, get(base, path))) put(keep, path, rec); });
  write(DUE + uid, keep); if (g) write(GUEST, null);
  write(WON + uid, younger(v && v.won)); var mineToo = younger(read(GUEST_WON)); if (Object.keys(mineToo).length) write(OWE + uid, Object.assign(mineToo, read(OWE + uid) || {})); write(GUEST_WON, null);
  send(); sendWins(); earn(); warm();
}
/* The account is asked only on a page where somebody is about to race alone. */
function listen(){
  var p = who(); wanted = true;
  if (line && (line.uid !== p.uid || line.db !== p.db)){ try { line.ref.off("value", line.f); } catch(e){} line = null; }
  if (line || !p.uid || !p.db) return;
  var uid = p.uid, ref = p.db.ref("users/" + uid + "/ghosts"), f = ref.on("value", function(s){ hear(uid, s.val()); }, function(){});
  line = { uid: uid, db: p.db, ref: ref, f: f };
}

/* ── the badge ── */
var WINS = 5, LONG = 20, LONG_KO = 12, BADGE = "best_self", WON = "tp_ghosts|won|", OWE = "tp_ghosts|wins|", GUEST_WON = "tp_ghosts_guest_won";
/* Was that a real run to beat? Held against the new one and no clock of ours, so a slow and a quick typist stand alike. */
function real(rec, was, ko){ return rec.n >= (ko ? LONG_KO : LONG) && was.c * 2 >= was.n && was.ms / was.c <= 1.6 * rec.ms / rec.c; }
function dayOf(t){ var d = new Date(t); return d.getFullYear() * 10000 + (d.getMonth() + 1) * 100 + d.getDate(); }
function younger(m){ var o = {}; Object.keys(m || {}).forEach(function(k){ if (typeof m[k] === "number" && !old({ at: m[k] })) o[k] = m[k]; }); return o; }
function wins(){ var p = who(); return p.uid ? Object.assign(younger(read(WON + p.uid)), younger(read(OWE + p.uid))) : younger(read(GUEST_WON)); }
function has(){ return typeof RRG !== "undefined" && !!(RRG.achievements || {})[BADGE]; }
function earn(){ if (Object.keys(wins()).length >= WINS && !has() && typeof RRG !== "undefined" && RRG.unlockAchievement) RRG.unlockAchievement(BADGE); }
function win(verse, at){   // { n, t }: how far along; null: this one doesn't count, or the badge is there already
  if (!verse || has()) return null;
  var p = who(), id = name(dayOf(at) + "_" + verse), all = wins(), n = Object.keys(all).length; if (all[id]) return null;
  if (n < WINS){ var k = p.uid ? OWE + p.uid : GUEST_WON, m = read(k) || {}; m[id] = at; write(k, m); sendWins(); n++; }
  return { n: n, t: WINS };
}
function sendWins(){
  var p = who(); if (!p.uid || !p.db) return; var uid = p.uid;
  Object.keys(read(OWE + uid) || {}).forEach(function(id){
    var way = "won/" + id; if (going[way]) return; going[way] = 1;
    var gone = function(){ delete going[way]; }, drop = function(ok){ gone(); var d = read(OWE + uid) || {}, w = read(WON + uid) || {}; if (ok && d[id]){ w[id] = d[id]; write(WON + uid, w); } delete d[id]; write(OWE + uid, d); };
    p.db.ref("users/" + uid + "/ghosts/won/" + id).set((read(OWE + uid) || {})[id]).then(function(){ drop(true); }, function(e){ if (/permission/i.test((e && (e.code || e.message)) || "")) drop(false); else gone(); });
  });
}

/* ── the switch ── */
function on(){ if (test) return test.on !== false; return typeof rrgPrefGet === "function" ? rrgPrefGet(PREF, true) !== false : true; }
function set(b){ if (typeof rrgPrefSet === "function") rrgPrefSet(PREF, !!b); paintSwitch(); warm(); }
function warm(){ if (typeof rrgSoloWarm === "function") try { rrgSoloWarm(); } catch(e){} }

/* ── the round that is on ── */
var page = null, cur = null, timer = 0;
function round(){ try { return page ? page.round() : null; } catch(e){ return null; } }
function same(){ return !!cur && typeof rrgRaceKey === "function" && rrgRaceKey() === cur.rk; }
function sessionRun(v){ try { if (v === undefined) return JSON.parse(sessionStorage.getItem("tpGhostRun") || "null"); if (v) sessionStorage.setItem("tpGhostRun", JSON.stringify(v)); else sessionStorage.removeItem("tpGhostRun"); } catch(e){} return null; }
function sync(){
  if (same()) return cur;
  var r = round(); if (!r || !r.start || !r.total) return null;
  if (cur && cur.rk === r.rk) return cur;
  clearTimeout(timer); timer = 0;
  cur = { rk: r.rk, key: r.key, total: r.total, start: r.start, clock: r.clock, n: 0, last: 0, at: [], list: counts(r.total), whole: !!r.key, verse: r.verse || "", ko: !!r.ko, best: best(page.game, r.key), on: on(), done: false };
  var was = sessionRun();   // the same round after a refresh (alone with bots, alone.js)
  if (was && was.rk === r.rk && was.t === r.total && Array.isArray(was.at)){ cur.at = was.at; cur.n = was.n || 0; cur.last = was.l || 0; if (was.b !== undefined) cur.best = was.b; }
  else if (r.at){ cur.at = r.at.slice(); cur.n = r.n || 0; cur.last = r.last || 0; }   // a whole passage taken up again (stamp.html)
  else if (r.clock() - r.start > 4000 && r.late){ cur.whole = false; }                  // come back to without its beginning: no run of it
  keep(); return cur;
}
function keep(){ if (cur) sessionRun({ rk: cur.rk, t: cur.total, n: cur.n, l: cur.last, at: cur.at, b: cur.best }); }
function step(n){
  var c = sync(); if (!c || c.done || !(n > c.n)) return;
  c.n = Math.min(c.total, n); var t = c.last = Math.max(1, c.clock() - c.start), more = false;
  while (c.at.length < c.list.length && c.list[c.at.length] <= c.n){ c.at.push(t); more = true; }
  if (more) keep();
}
function dress(r){ return { avatarId: r.avatarId || "", look: r.look && typeof r.look === "object" && JSON.stringify(r.look).length < 400 ? r.look : null }; }
function ghostOf(rec, r, w, home){
  return { id: "ghost", ghost: true, name: T("gh.name"), avatarId: rec.a || r.avatarId, look: rec.l || null, p: Math.min(1, w / rec.n), finished: home, me: false, offline: false, lane: 0, sub: null, team: 0, road: r.road };
}
var MAX = 9;   // with ten on the road there is no lane left
function along(rows){
  if (!rows || !page) return rows;
  var c = sync(), m = rows.filter(function(r){ return r.me; })[0]; if (!c || !m) return rows;
  c.dress = dress(m.look !== undefined ? m : page.me ? page.me() : m);
  if (!c.on || !c.best || c.best.n !== c.total || rows.length > MAX) return rows;
  var ms = c.clock() - c.start, w = where(c.best, ms), home = !!c.best.h && ms >= c.best.ms;
  var next = home ? Infinity : Math.min(w.next, c.best.h ? c.best.ms : Infinity);
  clearTimeout(timer); timer = next === Infinity ? 0 : setTimeout(tick, Math.max(30, Math.min(2000, next - ms + 5)));
  return [ghostOf(c.best, m, home ? c.total : w.n, home)].concat(rows);
}
function tick(){ timer = 0; var r = round(); if (cur && r && r.start && r.rk === cur.rk) page.paint(); }
/* What the round to come will have on the road, as far as it is known: the cars and the lanes are made ahead (race-bar.js). */
function next(rows){
  if (!rows || !page || rows.length > MAX || !on()) return rows;
  var r = round(), m = rows.filter(function(x){ return x.me || x.id === "me"; })[0], b = r && r.key ? best(page.game, r.key) : null;
  return b && m && (!r.total || b.n === r.total) ? [ghostOf(b, m, 0, false)].concat(rows) : rows;
}
/* Verses that are drawn at the count: a lane is kept free as soon as there is any run at all, or the road would change
   its width from round to round. */
function lane(){
  if (!page || !on()) return false; if (cur && cur.on && cur.best) return true;
  var r = round(); if (!r) return false; if (r.key && !r.drawn) return !!best(page.game, r.key);
  return Object.keys((mine() || {})[page.game] || {}).length > 0;
}

/* ── the end of it ── */
var told = null;
/* o.right: what counts first; o.ms: how long; o.ok: a whole run by hand; o.home: the way was gone to its end */
function over(o){
  var c = cur; told = null;
  if (!c || c.done || !same()) return null;
  c.done = true; sessionRun(null);
  var ms = Math.round(o.ms === undefined ? c.last : o.ms), was = c.best, rec = null, slow = page.slow || 200;
  while (o.home && c.at.length < c.list.length && c.list[c.at.length] <= Math.max(c.n, o.n || 0)) c.at.push(ms);
  if (o.ok && c.whole && c.at.length && o.right > 0 && ms >= Math.max(c.n, o.right) * slow){
    rec = Object.assign({ c: o.right, n: c.total, ms: ms, at: Date.now(), m: pack(c.at) }, o.home ? { h: 1 } : {});
    var d = c.dress || (page.me ? dress(page.me()) : null); if (d){ if (d.avatarId) rec.a = d.avatarId; if (d.look) rec.l = d.look; }
  }
  var fresh = !!rec && save(page.game, c.key, rec);
  told = { game: page.game, first: fresh && !was, won: fresh && !!was, counted: !!rec, on: c.on, words: was && rec ? rec.c - was.c : 0, ms: was && rec ? rec.ms - was.ms : 0, home: !!(was && was.h) && !!o.home, badge: fresh && was && real(rec, was, c.ko) ? win(c.verse, rec.at) : null,
    was: was ? { avatarId: was.a, look: was.l } : null, now: c.dress || null, sung: false };
  setTimeout(warm, 60); if (told.badge) earn();
  return told;
}
function T(k, v){ return typeof RRG !== "undefined" ? RRG.t(k, v) : k; }
function secs(ms){ var s = Math.abs(ms) / 1000; if (s < 10) return T("gh.sec", { n: s.toFixed(1) }); s = Math.round(s); return s < 60 ? T("gh.sec", { n: s }) : T("gh.min", { m: Math.floor(s / 60), s: ("0" + s % 60).slice(-2) }); }
/* the two lines of the card: how it went against your best, kindly */
function lines(t){
  if (!t.counted) return null;
  if (t.first) return ["gh.first", ""];
  var n = Math.abs(t.words), near = Math.abs(t.ms) < 100;
  if (t.won) return ["gh.won", t.words > 0 ? T("gh.more", { n: n }) : T("gh.faster", { t: secs(t.ms) })];
  if (!t.words) return near ? ["gh.even", ""] : ["gh.behind", T("gh.slower", { t: secs(t.ms) })];
  return ["gh.behind", T("gh.fewer", { n: n }) + (t.ms < -100 && t.home ? " " + T("gh.quick", { t: secs(t.ms) }) : "")];
}
function face(r, c){ return '<span class="' + c + '" aria-hidden="true">' + (typeof avatarHTML === "function" ? avatarHTML({ avatarId: (r && r.avatarId) || "", look: r && r.look }) : "") + "</span>"; }
/* how far along the badge is; badges.js draws it as everywhere */
function aim(b){ return '<span class="gh-aim">' + (typeof RRG !== "undefined" && RRG.badge ? RRG.badge(BADGE) : "") + "<span><b>" + esc(T("ach." + BADGE + ".name")) + "</b> " + esc(T("gh.aim", b)) + '<i style="--of:' + Math.round(100 * b.n / b.t) + '%"></i></span></span>'; }
function paintCard(){
  var l = told && told.on && told.up ? lines(told) : null, k = l ? JSON.stringify([l, told.was, told.now, told.won, told.badge]) : "";
  if (page) document.querySelectorAll("[data-ghost-card]").forEach(function(el){
    if ((el._k || "") === k) return; el._k = k; el.hidden = !l; if (!l){ el.innerHTML = ""; return; }
    el.className = "gh-card" + (told.won ? " gh-won" : told.first ? " gh-first" : "");
    el.innerHTML = '<span class="gh-pair">' + (told.first ? face(told.now, "gh-then") : face(told.was, "gh-then") + face(told.now, "gh-now")) + "</span>" +
      '<span class="gh-say"><b>' + esc(T(l[0])) + "</b>" + (l[1] ? "<span>" + esc(l[1]) + "</span>" : "") + (told.badge ? aim(told.badge) : "") + "</span>";
  });
}
/* with the result on the screen; the happy sound comes once the two of them have met (ghost.css) */
function show(){
  if (!told) { paintCard(); return; }
  var t = told; t.up = true; paintCard();
  if (t.won && t.on && !t.sung){ t.sung = true; setTimeout(function(){ if (told === t && !document.hidden && root.TPSfx) try { root.TPSfx.play("stBest", { soft: true }); } catch(e){} }, 950); }
}
function esc(s){ return String(s).replace(/[&<>"]/g, function(c){ return { "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" }[c]; }); }
function clear(){ told = null; paintCard(); }

/* ── the switch in the set-up ── */
function paintSwitch(){ var b = document.getElementById("soloGhost"); if (b) b.checked = on(); }
function setup(p){
  page = p;
  if (typeof rrgWatchPref === "function") rrgWatchPref(PREF, function(v){ rrgPrefAdopt(PREF, v); paintSwitch(); });
  var b = document.getElementById("soloGhost"); if (b) b.addEventListener("change", function(){ set(b.checked); });
  document.addEventListener("tp-lang-change", function(){ paintCard(); });
  if (root.TPSfx && root.TPSfx.preload) root.TPSfx.preload(["stBest"]);
  paintSwitch();
  /* the account is asked as soon as somebody is on the way to racing alone; what waits from an earlier page goes at once */
  var state = "", look = function(){
    var w = who(), solo = typeof sdStage !== "undefined" && (sdStage.chooseStep === "solo" || (typeof mpState !== "undefined" && !!mpState.alone)), now = (w.uid || "") + "|" + !!w.db + "|" + solo;
    if (now === state) return; state = now; if (solo || (w.uid && w.db && (read(DUE + w.uid) || read(OWE + w.uid) || read(GUEST) || read(GUEST_WON)))) listen();
  };
  root.setInterval(look, 700); look();
}
if (root.addEventListener) root.addEventListener("storage", function(e){ if (/^tp_ghosts/.test(e.key || "")){ if (me === "guest") base = read(GUEST) || {}; else if (me) base = read(CACHE + me) || base; } });

root.TPGhost = { MARKS: MARKS, KEEP: KEEP, setup: setup, step: step, over: over, show: show, along: along, next: next, lane: lane, on: on, set: set, clear: clear, marks: function(){ var c = cur; return c && c.whole && !c.done && same() ? { at: c.at.slice(), n: c.n, last: c.last } : null; },
  /* another page's own best, kept in the same way (where-score.js: points, so c is points and m how they grew) */
  of: function(game){ return { best: function(key){ return best(game, key); }, save: function(key, rec){ return save(game, key, rec); }, listen: listen, pack: pack, unpack: unpack }; },
  best: function(key){ return page ? best(page.game, key) : null; }, told: function(){ return told; }, lines: lines,
  _: { counts: counts, pack: pack, unpack: unpack, where: where, better: better, fine: fine, name: name, save: save, best: best, real: real, wins: wins, spill: spill, who: function(f){ test = f; me = ""; base = null; heard = false; line = null; going = {}; if (wanted || f) listen(); }, page: function(p){ page = p; cur = null; }, sync: sync } };
})(typeof window !== "undefined" ? window : globalThis);
