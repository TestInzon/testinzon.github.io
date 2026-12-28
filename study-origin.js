/* study-origin.js · Origin's side of studying together (study-room.js holds the room)
   ─────────────────────────────────────────────────────────────────
   What only Origin knows: where somebody is (chapter, verse, Bible version), how to
   get there, and which word a pointer stands on.

   A pointer is named by the word under it, "w0-3-7": chapter, verse, word, and how far
   along the word. So it stands on the same word on a phone and on a wide screen, with
   the words one by one or drawn together into one bar. In another version or language
   the verse has another number of words: there it stands as far along the verse.

   Everybody keeps their own page: own version, level and hidden words, until whoever leads
   switches one shared page on (study-share.js). Nothing here writes to a page's progress. */
(function(){
"use strict";
var last = null, counts = {};
function panel(){ return panels[currentChapterIdx] || null; }
function reduced(){ return matchMedia("(prefers-reduced-motion: reduce)").matches; }

/* ── words and bars ── a bar of several words runs over one line or more: how far along it a point is, and back */
function keys(sp){ return sp.dataset.words ? sp.dataset.words.split(",") : [sp.dataset.v + "-" + sp.dataset.w]; }
function along(sp, x, y){
  var rs = sp.getClientRects(), all = 0, at = 0, best = 1e9;
  for (var i = 0; i < rs.length; i++){
    var r = rs[i], dy = y < r.top ? r.top - y : y > r.bottom ? y - r.bottom : 0, dx = x < r.left ? r.left - x : x > r.right ? x - r.right : 0;
    if (dy * 9 + dx < best){ best = dy * 9 + dx; at = all + Math.max(0, Math.min(r.width, x - r.left)); }
    all += r.width;
  }
  return all ? Math.min(0.999, at / all) : 0;
}
function piece(sp, from, to){   // that part of the bar, as a box on the screen
  var rs = sp.getClientRects(), all = 0, i;
  for (i = 0; i < rs.length; i++) all += rs[i].width;
  if (!all) return null;
  for (var a = from * all, b = to * all, i2 = 0; i2 < rs.length; i2++){
    var r = rs[i2]; if (a < r.width || i2 === rs.length - 1) return { left: r.left + Math.min(a, r.width), top: r.top, width: Math.max(4, Math.min(b, r.width) - Math.min(a, r.width)), height: r.height };
    a -= r.width; b -= r.width;
  }
  return null;
}
function spotOf(el, x, y){
  var p = panel(); if (!p || !p.contains(el)) return null;
  var sp = el.closest(".blank");
  if (!sp){   // between two words, or beside the last one
    var v = el.closest(".verse"); if (!v) return null;
    var near = 1e9;
    v.querySelectorAll(".blank").forEach(function(b){ var rs = b.getClientRects(); for (var i = 0; i < rs.length; i++){ var r = rs[i], d = Math.max(r.top - y, y - r.bottom, 0) * 9 + Math.max(r.left - x, x - r.right, 0); if (d < near){ near = d; sp = b; } } });
    if (!sp) return null;
  }
  var ks = keys(sp), f = along(sp, x, y), i = Math.floor(f * ks.length), k = ks[i].split("-"), box = piece(sp, i / ks.length, (i + 1) / ks.length);
  last = { v: +k[0], y: window.scrollY };
  return box && { key: "w" + currentChapterIdx + "-" + k[0] + "-" + k[1], el: { getBoundingClientRect: function(){ return box; } } };
}
function count(tk, c, v){
  var k = tk + c + "-" + v; if (counts[k] === undefined){ var ch = (TRANSLATIONS[tk] || [])[c], vs = ch && ch.verses[v]; counts[k] = vs ? tokenize(vs[1]).filter(function(x){ return x.t === "w"; }).length : 0; }
  return counts[k];
}
function find(key, id){
  var m = /^w(\d+)-(\d+)-(\d+)$/.exec(key), p = panel(); if (!m || !p || +m[1] !== currentChapterIdx || typeof animating !== "undefined" && animating) return null;
  var c = +m[1], v = +m[2], w = +m[3], pl = ((TPStudy.room() || {}).players || {})[id] || {}, theirs = (parse(pl.at) || {}).tk || currentTranslation;
  if (theirs !== currentTranslation){ var a = count(theirs, c, v), b = count(currentTranslation, c, v); w = a > 1 && b ? Math.round(w * (b - 1) / (a - 1)) : 0; }
  var want = v + "-" + w, hit = null, n = 0, i = 0, list = p.querySelectorAll('.blank[data-v="' + v + '"]');
  for (var q = 0; q < list.length && !hit; q++){ var ks = keys(list[q]); i = ks.indexOf(want); if (i >= 0){ hit = list[q]; n = ks.length; } }
  var box = hit && piece(hit, i / n, (i + 1) / n);
  return box && box.top + box.height > bar() ? { b: box, fold: false } : null;   // not over the site's bar at the top
}
function bar(){ var t = document.querySelector(".topbar"); return t ? t.getBoundingClientRect().bottom : 0; }

/* ── where somebody is ── "4-10-korean": chapter and verse counted from 0, and the version */
function parse(at){ var m = /^(\d+)-(\d+)-(\w+)$/.exec(at || ""); return m && TRANSLATIONS[m[3]] ? { c: +m[1], v: +m[2], tk: m[3] } : null; }
/* The verse they point at; else the one a third down the screen. */
function verse(){
  var p = panel(); if (!p) return 0;
  if (last && Math.abs(window.scrollY - last.y) < 200) return last.v;
  var vs = p.querySelectorAll(".verse"), y = bar() + (innerHeight - bar()) / 3, n = 0;
  for (var i = 0; i < vs.length; i++) if (vs[i].getBoundingClientRect().top <= y) n = i;
  return n;
}
function at(){ return currentChapterIdx + "-" + verse() + "-" + currentTranslation; }
function where(s){
  var a = parse(s), ch = a && TRANSLATIONS[document.documentElement.lang === "ko" ? "korean" : "niv2011"][a.c], o = a && document.querySelector('#translationSel option[value="' + a.tk + '"]'); if (!ch) return "";
  return orgChTitle(ch, false) + ":" + (ch.verses[a.v] || [1])[0] + (o ? ", " + o.textContent : "");
}
function go(s, p){
  var a = parse(s), b = chapterBounds(); if (!a) return "";
  if (a.c < b.min || a.c > b.max) return TPStudy.t("st.outside", { name: p.name });
  if (a.c !== currentChapterIdx) goChapter(a.c);
  last = null;
  requestAnimationFrame(function(){ var v = panel().querySelectorAll(".verse")[a.v]; if (v) window.scrollTo({ top: Math.max(0, window.scrollY + v.getBoundingClientRect().top - bar() - (innerHeight - bar()) / 4), behavior: reduced() ? "auto" : "smooth" }); });
  return "";
}

TPStudy.setup({ game: "origin", at: at, where: where, go: go, spotOf: spotOf, find: find, docked: sideArrowsClear, share: TPShare, changed: TPShare.changed, out: TPShare.out });
TPShare.land = go;

/* Whatever moves the words moves the pointers on them, and says where I am. */
var tick = 0;
function changed(){ if (!TPStudy.room()) return; TPLive.refresh(); clearTimeout(tick); tick = setTimeout(TPStudy.moved, 400); }
window.addEventListener("scroll", changed, { passive: true });
document.getElementById("readingArea").addEventListener("click", function(){ setTimeout(changed, 0); });
new MutationObserver(changed).observe(document.getElementById("swipeTrack"), { childList: true, attributes: true, attributeFilter: ["style", "class"] });
new MutationObserver(changed).observe(document.documentElement, { attributes: true, attributeFilter: ["style"] });   // the text size
})();
