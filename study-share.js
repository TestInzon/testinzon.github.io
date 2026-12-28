/* study-share.js · one shared page for a room in Origin, a switch for whoever leads it
   ─────────────────────────────────────────────────────────────────
   The owner, 28 Dec 2026, by a thumbs-up on: "when the host turns the page, it turns for
   everyone. A covered word that one friend opens also opens for everybody."

   Off at first. While it is on, the page on the screen belongs to the room:
     who leads    the host and the co-hosts turn it, choose the level and draw new covered words
     the words    everybody has the same ones covered; whoever opens one opens it for all
     one's own    Bible version, language, text size and scrolling
   Nobody's own page is touched: what they had open, their level and their place wait in
   allStates and in own (below), nothing on a shared page is saved, and none of it counts for
   words, achievements or shells. Switched off, or out of the room, each goes on in the
   chapter where they are, with their own covered words (ownPage() in origin.html).

   Over the wire, under what a room may keep for its activity (rooms/CODE/play):
     page = { s: what the covered words are drawn from, p: level, el: exam level, c: chapter,
              m: { chapter: how often drawn anew }, by: who did it last, sm, sp: Sealed }
     open/<s-chapter-m>/<version>/<verse-word> = true, only words that were opened
   The covered words themselves are never sent: each page draws the same ones from s. Words
   opened within an eighth of a second go in one write.

   In two versions a verse has other words. There a covered word opens with the one that
   stands as far along the verse's covered words (kin): every word has one on the other side,
   so a verse that one friend opens whole is open whole for everybody.

   Loaded by origin.html's studyFetch, before study-origin.js.
   Checked by tests/check-v2-study-room.js and tests/study.mjs. */
(function(){
"use strict";
var SEND_MS = 120, TYPED_MS = 8000;
var pg = null, leaves = {}, bookIn = "", covers = {}, queue = {}, sending = 0, held = 0, told = "", moving = false, down = false, typed = 0;
function t(k, p){ return TPStudy.t(k, p); }
function room(){ return TPStudy.room(); }
function pagePath(up){ var o = {}; Object.keys(up).forEach(function(k){ o["play/" + k] = up[k]; }); return o; }
function write(up){ return TPStudy.write(pagePath(up)).catch(function(){}); }
function fresh(){ return Math.random().toString(36).slice(2, 8); }
function mixes(p, c){ return (p.m || {})[c] || 0; }   // Firebase hands numbered keys back as a list with gaps
function mixed(c){ return mixes(pg, c); }
function key(c){ return pg.s + "-" + c + "-" + mixed(c); }

/* ── who leads ── the host first, then the co-hosts; whoever is gone for the moment only if nobody else is there */
function leaders(){ var l = TPStudy.people().filter(function(p){ return p.isHost || p.isCoHost; }), on = l.filter(function(p){ return p.online; }); return on.length ? on : l; }
function leads(){
  var l = leaders(), me = TPStudy.me(), mine = l.filter(function(p){ return p.id === me; })[0], one = mine || l[0], n = l.length - 1; if (!one) return "";
  return t(mine ? n ? "st.youLeadN" : "st.youLead" : n ? "st.leadsN" : "st.leads", { name: one.name, n: n });
}
function name(){ var l = leaders()[0]; return l ? l.name : t("shell.player"); }
/* May I turn the page? If not, one line says who does. */
function may(words){
  if (!TPStudy.manages()){ var l = leaders()[0]; TPStudy.tell(t(l && !l.online ? "st.leadLost" : words, { name: name() })); return false; }
  if (window.TPConn && !TPConn.state().connected){ TPStudy.tell(t("st.noLine")); return false; }
  return true;
}

/* ── the covered words ── drawn from the room's seed, so every page has the same ones */
function seeded(words){   // cyrb-like start, mulberry32 after
  var h = 1779033703 ^ words.length; for (var i = 0; i < words.length; i++){ h = Math.imul(h ^ words.charCodeAt(i), 3432918353); h = h << 13 | h >>> 19; }
  return function(){ h = h + 0x6D2B79F5 | 0; var x = Math.imul(h ^ h >>> 15, 1 | h); x = x + Math.imul(x ^ x >>> 7, 61 | x) ^ x; return ((x ^ x >>> 14) >>> 0) / 4294967296; };
}
function cover(tk, c){
  var k = key(c) + tk; if (covers[k]) return covers[k];
  var was = currentTranslation, dice = rnd;
  try { currentTranslation = tk; rnd = seeded(k); covers[k] = selectHidden(c, globalPct); } finally { currentTranslation = was; rnd = dice; }
  return covers[k];
}
/* a verse's covered words in order; at 100% a line is one, in an exam a phrase */
function units(tk, c, v){
  var k = "u" + v + key(c) + tk; if (covers[k]) return covers[k];
  var ws = [], out = [];
  if (globalPct !== "exam" && globalPct >= 100){   // the lines of the page itself (applyLineMode in origin.html)
    var tks = tokenize(TRANSLATIONS[tk][c].verses[v][1]), txt = [], cut = [];
    tks.forEach(function(x, i){ if (x.t !== "w") return; var dash = false, soft = false; for (var j = i + 1; j < tks.length && tks[j].t !== "w"; j++){ if (/^[—–]$/.test(tks[j].x)) dash = true; else if (dash && /^\s+$/.test(tks[j].x)) soft = true; }
      txt.push(x.x); cut.push(SENT_END_RE.test(x.x.trimEnd()) ? "hard" : soft ? "soft" : null); });
    computeLineGroups(txt, cut).forEach(function(g){ var l = []; for (var w = g[0]; w <= g[1]; w++) l.push(w); out.push(l); });
    return covers[k] = out;
  }
  cover(tk, c).forEach(function(x){ var p = x.split("-"); if (+p[0] === v) ws.push(+p[1]); });
  ws.sort(function(a, b){ return a - b; }).forEach(function(w){ var l = out[out.length - 1]; if (globalPct === "exam" && l && l[l.length - 1] === w - 1) l.push(w); else out.push([w]); });
  return covers[k] = out;
}
function step(i, n, m){ return n < 2 ? 0 : Math.round(i * (m - 1) / (n - 1)); }
function kin(i, n, j, m){ return step(i, n, m) === j || step(j, m, n) === i; }
/* the words of verse v in version b that go with word w in version a */
function across(a, b, c, v, w){
  var from = units(a, c, v), to = units(b, c, v), i = -1, out = [];
  from.forEach(function(u, n){ if (u.indexOf(w) >= 0) i = n; });
  if (i >= 0) to.forEach(function(u, j){ if (kin(i, from.length, j, to.length)) out = out.concat(u); });
  return out;
}
/* what is open in this version: what was opened in it, and what goes with a word opened in another; my own last taps count at once */
function openIn(c){
  var o = {}, sent = ((room().play || {}).open || {})[key(c)] || {}, tk, k;
  for (tk in sent){ o[tk] = {}; for (k in sent[tk]) o[tk][k] = true; }
  var mine = queue[key(c)] || {};
  for (tk in mine){ o[tk] = o[tk] || {}; for (k in mine[tk]) if (mine[tk][k]) o[tk][k] = true; else delete o[tk][k]; }
  return o;
}
function opened(c){
  var all = openIn(c), out = new Set(), here = currentTranslation, hid = cover(here, c);
  Object.keys(all).forEach(function(tk){
    if (!TRANSLATIONS[tk]) return;
    Object.keys(all[tk]).forEach(function(k){
      if (tk === here){ if (hid.has(k)) out.add(k); return; }
      var p = k.split("-"); across(tk, here, c, +p[0], +p[1]).forEach(function(w){ out.add(p[0] + "-" + w); });
    });
  });
  return out;
}
function leaf(c){ return { hiddenSet: cover(currentTranslation, c), revealedSet: opened(c), seen: stamp(c) }; }
function book(){   // the shared page in the version I read, all chapters
  if (bookIn !== currentTranslation){ bookIn = currentTranslation; leaves = {}; chs().forEach(function(_, c){ leaves[c] = leaf(c); }); }
  return leaves;
}

/* ── opening and closing ── */
function put(c, tk, k, on){ var q = queue[key(c)] = queue[key(c)] || {}; (q[tk] = q[tk] || {})[k] = on; }
function press(c, ks, sp){
  var on = !sp.classList.contains("revealed"), here = currentTranslation, all = on ? null : openIn(c);
  ks.forEach(function(k){
    put(c, here, k, on);
    if (!on) Object.keys(all).forEach(function(tk){   // closed: whatever had opened it from another version too
      if (tk === here || !TRANSLATIONS[tk]) return;
      var p = k.split("-"); Object.keys(all[tk]).forEach(function(x){ var q = x.split("-"); if (q[0] === p[0] && across(tk, here, c, +q[0], +q[1]).indexOf(+p[1]) >= 0) put(c, tk, x, false); });
    });
  });
  sp.classList.toggle("revealed", on); words(c);
  if (!sending) sending = setTimeout(send, SEND_MS);
}
function send(){
  sending = 0; if (!room() || !pg) { queue = {}; return; }
  var up = {}, q = queue; queue = {};
  Object.keys(q).forEach(function(g){ Object.keys(q[g]).forEach(function(tk){ Object.keys(q[g][tk]).forEach(function(k){ up["open/" + g + "/" + tk + "/" + k] = q[g][tk][k] || null; }); }); });
  write(up);   // comes back to this page at once, before the server has it
}
/* The words on the screen follow what is open. */
function words(c){
  var s = book()[c], now = opened(c), was = s.revealedSet, same = was.size === now.size;
  if (same) was.forEach(function(k){ if (!now.has(k)) same = false; });
  s.revealedSet = now;
  if (filled.has(c)){
    var anew = {}, lines = globalPct !== "exam" && globalPct >= 100 && !normalLayout;
    if (!same) panels[c].querySelectorAll(".blank:not(.not-hidden)").forEach(function(sp){
      var ks = sp.dataset.words ? sp.dataset.words.split(",") : [sp.dataset.v + "-" + sp.dataset.w], n = ks.filter(function(k){ return now.has(k); }).length;
      if (n && n < ks.length && !lines) anew[sp.dataset.v] = 1; else sp.classList.toggle("revealed", n === ks.length);
    });
    Object.keys(anew).forEach(function(v){   // a bar of which only a part is open: that verse is drawn again
      var old = panels[c].querySelectorAll(".verse")[v], box = document.createElement("div"); box.appendChild(verseEl(chs()[c], c, chs()[c].verses[v], +v));
      applyStateToPanel(box, c); old.replaceWith(box.firstChild);
    });
    updateScore(c); updateLevelScores(c);
  }
  if (c === currentChapterIdx && window.__updateRevealPad) window.__updateRevealPad();
}

/* ── onto the shared page, along with it, and back ── */
function lay(p){   // the room's level and chapter, over my own
  globalPct = p.p === "exam" ? "exam" : +p.p || 0; examLevel = p.el || examLevel; sealedMode = !!p.sm; preSealedPct = p.sp === undefined ? 30 : p.sp;
  bookIn = ""; covers = {};
}
function valid(p){ return p && typeof p.s === "string" && p.c >= 0 && p.c < chs().length; }
function enter(p, first){
  if (window.tpSaveNow) tpSaveNow();   // what I did on my own page is saved first
  pg = p; shared = side; side.own = { p: globalPct, ci: currentChapterIdx, lp: Object.assign({}, lastPct), sm: sealedMode, sp: preSealedPct, el: examLevel };
  var from = currentChapterIdx; lay(p); currentChapterIdx = +p.c; redraw(); sign();
  if (first && from !== +p.c){ window.scrollTo({ top: 0 }); var l = leaders()[0], at = l && l.id !== TPStudy.me() && ((room().players || {})[l.id] || {}).at; if (TPShare.land && at && at.indexOf(p.c + "-") === 0) TPShare.land(at, l); }   // to the verse the one who leads is at
}
/* back to my own page, in the chapter where I am */
function rest(){
  var o = ownPage(); shared = null;
  globalPct = o.p; sealedMode = o.sm; preSealedPct = o.sp; examLevel = o.el; lastPct = o.lp; bookIn = ""; covers = {}; queue = {};
  return o;
}
function away(){
  if (!shared) return;
  clearTimeout(held); held = 0; told = "";
  var o = rest(), b = chapterBounds(); pg = null;
  if (currentChapterIdx < b.min || currentChapterIdx > b.max) currentChapterIdx = Math.min(b.max, Math.max(b.min, o.ci));
  redraw(); sign(); debounceSave();
}

/* Somebody in the middle of a word finishes it first: a finger or a key held down for a moment, or a box being typed in. */
function busy(){ var e = document.activeElement, box = e && e.matches && e.matches('input:not([type="checkbox"]):not([type="radio"]):not([type="range"]), textarea, [contenteditable="true"]'); return box && Date.now() - typed < TYPED_MS ? "typing" : down || dragging || animating ? "moving" : ""; }
document.addEventListener("input", function(e){ if (e.target && e.target.matches && !e.target.matches("select")) typed = Date.now(); }, true);
document.addEventListener("pointerdown", function(){ down = true; }, true);
["pointerup", "pointercancel", "blur"].forEach(function(n){ window.addEventListener(n, function(){ down = false; }, true); });

function follow(){
  var r = room(), p = r && r.play && r.play.page; clearTimeout(held); held = 0;
  if (!valid(p)){ if (shared){ away(); if (r) TPStudy.tell(t("st.pageOff")); } return; }
  var level = shared && (p.s !== pg.s), drawn = shared && !level && Object.keys(p.m || {}).filter(function(c){ return mixes(p, c) !== mixed(c); }), turn = shared && +p.c !== currentChapterIdx;
  if (!shared || level || drawn.length || turn){
    var b = p.by === TPStudy.me() ? "" : busy();
    if (b){
      if (b === "typing" && told !== p.s + p.c){ told = p.s + p.c; TPStudy.tell(t(shared ? "st.pageLater" : "st.pageOnLater", { name: name() })); }
      held = setTimeout(follow, 250); if (!shared) return; p = null;
    }
  }
  if (p && !shared){ told = ""; enter(p, true); if (r !== TPStudy._S().first) say(); }
  else if (p && level){ pg = p; lay(p); currentChapterIdx = +p.c; redraw(); if (turn) window.scrollTo({ top: 0 }); }
  else if (p){
    pg = p;
    drawn.forEach(function(c){ book()[c] = leaf(+c); if (filled.has(+c)) fillChapter(+c); });
    if (drawn.length){ updateFloatRandomise(); if (window.__updateRevealPad) __updateRevealPad(); }
    if (turn){ moving = true; goChapter(+p.c, Math.abs(p.c - currentChapterIdx) === 1); moving = false; }
  }
  if (shared) Object.keys(book()).forEach(function(c){ var now = stamp(c); if (leaves[c].seen !== now){ leaves[c].seen = now; words(+c); } });
  if (p && told){ told = ""; TPStudy.hush(); }   // followed: the line about it goes
  sign();
}
function stamp(c){ var o = ((room().play || {}).open || {})[key(c)]; return o ? JSON.stringify(o) : ""; }
function say(){ TPStudy.tell(TPStudy.manages() && pg.by === TPStudy.me() ? t("st.pageOnMine") : t("st.pageOn") + " " + leads() + "."); }

/* ── the sign on the page ── that it is on, and who leads */
var el = null;
function sign(){
  if (!el){ if (!shared) return; el = document.createElement("button"); el.type = "button"; el.id = "shareSign"; el.className = "share-sign"; el.setAttribute("aria-haspopup", "dialog"); el.addEventListener("click", function(){ TPStudy.open(el); }); document.querySelector(".home-link-wrap").insertAdjacentElement("afterend", el); }
  el.hidden = !shared; if (!shared) return;
  var h = '<span class="tp-ic tp-ic-book" aria-hidden="true"></span><span></span>'; if (!el.firstChild) el.innerHTML = h;
  var w = t("st.page") + " · " + leads(); if (el.lastChild.textContent !== w) el.lastChild.textContent = w;
}
document.addEventListener("tp-lang-change", function(){ setTimeout(sign, 0); });

/* For somebody who doesn't lead, the lists don't even open. */
["globalPct", "chapterSel"].forEach(function(id){ var s = document.getElementById(id); if (!s) return;
  var stop = function(e){ if (!shared || TPStudy.manages() || e.type === "keydown" && e.key === "Tab") return; e.preventDefault(); may(id === "chapterSel" ? "st.pageTurns" : "st.pageSets"); };
  s.addEventListener("mousedown", stop); s.addEventListener("keydown", stop); });

/* ── what origin.html asks (shared) ── */
var side = {
  own: null, book: book, press: press,
  turn: function(c){ if (moving) return true; if (!may("st.pageTurns")) return false; pg = Object.assign({}, pg, { c: c, by: TPStudy.me() }); write({ "page/c": c, "page/by": TPStudy.me() }); return true; },
  mix: function(c){ if (!may("st.pageSets")) return; var up = { "page/by": TPStudy.me() }; up["page/m/" + c] = mixed(c) + 1; up["open/" + key(c)] = null; write(up); },
  level: function(v){
    if (!may("st.pageSets")) return buildPctOptions();
    var ex = /^exam:/.test(v), lv = ex && LEVELS.find(function(l){ return l.id === v.slice(5); }), c = lv && !lv.chapters.includes(currentChapterIdx + 1) ? lv.chapters[0] - 1 : currentChapterIdx;
    start({ p: ex ? "exam" : +v, el: lv ? lv.id : examLevel, c: c, sm: sealedMode && +v === 100 || null, sp: preSealedPct });
  },
  seal: function(){ if (!may("st.pageSets")) return; start(sealedMode ? { p: preSealedPct, el: examLevel, c: currentChapterIdx, sm: null, sp: preSealedPct } : { p: 100, el: examLevel, c: currentChapterIdx, sm: true, sp: globalPct }); },
  rest: rest, again: function(){ if (pg) enter(pg, false); }
};
function start(o){ write({ page: Object.assign({ s: fresh(), by: TPStudy.me() }, o), open: null }); }

/* ── what study-room.js asks ── */
window.TPShare = {
  on: function(){ return !!shared; }, leads: leads,
  set: function(on){
    if (!may("st.pageSets")) return;
    if (!on) return write({ page: null, open: null });
    start({ p: globalPct, el: examLevel, c: currentChapterIdx, sm: sealedMode || null, sp: preSealedPct });
  },
  changed: follow, out: away
};
})();
