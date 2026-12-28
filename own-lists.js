/* own-lists.js · players' own word lists for Impostor: what a list may hold, and where it is kept
   ─────────────────────────────────────────────────────────────────
   The owner, 27 Dec 2026: "Allow user to make a custom list. Accessible in their profile". My profile shows them, and
   "Your lists" in Impostor's lobby opens the same ones (own-lists-ui.js draws both, fetched when somebody looks).

   · A list has a name and 8 to 24 words: some of ours, by their key in impostor-bank.js ({ b: "Fox" }), and some the
     player typed ({ t: "Campfire", o: "모닥불" }; o is the same word in the other language, if they gave one).
     Ours show in each reader's language, typed ones as typed, or in the reader's language where both were given.
   · Bots know clues for our words only, so a list with a typed word is for people.
   · Fair: all the words of a round stand on everybody's board, and the whole room can read the list in the lobby. So
     whoever made it knows nothing that the others don't, also as the impostor.
   · A typed word is a stranger's text for everybody else in the room. It is cut to letters, numbers and a few signs here,
     goes through the site's own filter, and every page of the room does the same again with what the room holds.

   Kept at users/<uid>/lists/<list> = { n: name, at: made, w: { <word>: … } }, each word by itself, so two devices that add
   to the same list at once both keep their words. A guest's are on the device (tp_lists_guest) and go along into the
   account at sign-up, like shells. Each change waits on this device (tp_lists|due|<uid>) until the account has it: a page
   closed at once, a tunnel, a lost line cost nothing. No Firebase rule was changed for this.

     TPOwn.all() .get(id) .on(f)      TPOwn.make(name, words) .name(id, n) .add(id, word) .set(id, wid, word)
     TPOwn.drop(id, wid) .remove(id) .back(list) .copy(id)
     TPOwn.wrong(text) .clean(text) .split(text)     TPOwn.room(raw, bank): the room's list as a topic of the game
   Checked by tests/check-v2-own-lists.js and tests/own-lists.mjs. */
(function(root){
"use strict";
var MIN = 8, MAX = 24, LISTS = 12, WIDE = 26, NAME_WIDE = 24, COUNTS = 3;
var GUEST = "tp_lists_guest", CACHE = "tp_lists|", DUE = "tp_lists|due|";
var HAN = /[\uAC00-\uD7A3\u3131-\u318E]/;

/* ── what a word may be ── */
function clean(s){ return String(s == null ? "" : s).normalize("NFC").replace(/[\s\u00A0]+/g, " ").replace(/[^\p{L}\p{M}\p{N} '\u2019\-\u2013.&!?:\/()+%#]/gu, "").replace(/(\p{M}{2})\p{M}+/gu, "$1").replace(/ +/g, " ").trim(); }
function norm(s){ return String(s || "").normalize("NFC").toLowerCase().replace(/['\u2019`]/g, "").replace(/[^\p{L}\p{N} ]+/gu, " ").replace(/ +/g, " ").trim(); }
function same(s){ return norm(s).replace(/ /g, ""); }
/* as wide as so many Latin letters: a Korean syllable takes nearly two */
function wide(s){ return Array.from(String(s || "")).reduce(function(n, c){ return n + (/\p{M}/u.test(c) ? 0 : c.charCodeAt(0) > 0x2E7F ? 1.7 : 1); }, 0); }
/* Said in every other line: with one of these on the board nobody could chat, because the chat refuses the words of the round. */
var COMMON = {}; ("a i the and or of to in on is are it its you he she we they me my your us no yes ok okay hi hey hello bye lol what who why how when where not this that vote ready word clue impostor imposter impostors civilian civilians card " +
  "네 예 응 아니 아니요 아니오 나 너 저 그 이 것 뭐 왜 누구 언제 어디 안녕 우리 저는 나는 투표 단어 단서 준비 카드 임포스터 시민").split(" ").forEach(function(x){ COMMON[x] = 1; });
/* Good words that only happen to hold a bad one's letters: peacocks and spices stand in 1 Kings 10. */
var GOOD = /(?<![\p{L}])(peacocks?|cockatoos?|cockatiels?|cockerels?|cockcrow|cockroach(?:es)?|cockles?|cockpits?|cocktails?|hancock|woodcocks?|spic(?:e|es|ed|y|ier)|allspice|suspici(?:on|ons|ous)|auspicious|conspicuous|hospices?|raccoons?|cocoons?|tycoons?|chinks? of light|snigger(?:s|ed)?|dickens|pricks? of conscience|pricked|prickl(?:y|e|es)|scunthorpe|announcements?|retardants?)(?![\p{L}])/giu;
function rude(s){ return typeof containsProfanity === "function" && containsProfanity(String(s).replace(GOOD, " ")); }
/* "" when it is fine, else what is wrong with it (a word of the table in own-lists-ui.js) */
function wrong(s, isName){
  var c = clean(s);
  if (!c) return String(s || "").trim() ? "letters" : "empty";
  if (!/[\p{L}\p{N}]/u.test(c)) return "letters";
  if (wide(c) > (isName ? NAME_WIDE : WIDE) || Array.from(c).length > 40) return "long";
  if (rude(c)) return "rude";
  if (!isName && norm(c).split(" ").every(function(x){ return COMMON[x] || /^[\u3131-\u318E]+$/.test(x); })) return "common";
  return "";
}
/* Several at once: one on each line, or with commas between them; "1." and bullets in front go. */
function split(s){ return String(s || "").split(/[\n\r\t,;|\u3001\u00B7\u2022\uFF0C]+/).map(function(x){ return clean(x.replace(/^\s*(?:\d{1,3}\s*[.)]\s+|[-*\u2013]\s+)/, "")); }).filter(Boolean); }

/* ── our own words ── */
var index = null;
function bankOf(b){ return b || root.IMPOSTOR_BANK || null; }
function ours(key, bank){ var b = bankOf(bank), e = null; if (b) b.categories.some(function(c){ return c.words.some(function(x){ return x.w === key && (e = x); }); }); return e; }
function gone(key, bank){ var b = bankOf(bank); return ((b && b.retired) || []).filter(function(x){ return x.w === key; })[0] || null; }
/* a typed word that is one of ours is ours: bots know it, and it shows in both languages */
function match(text){
  var b = bankOf(); if (!b) return null;
  if (!index || index.b !== b){ index = { b: b, m: {} }; b.categories.forEach(function(c){ c.words.forEach(function(x){ [x.w, x.ko].forEach(function(f){ if (f && !index.m[norm(f)]) index.m[norm(f)] = x; }); }); }); }
  return index.m[norm(text)] || null;
}
function pair(x){   // { t, o } → the English and the Korean side
  var a = x.t, z = x.o || "", k = HAN.test(a) ? a : HAN.test(z) ? z : "", e = !HAN.test(a) ? a : z && !HAN.test(z) ? z : "";
  return { en: e || a, ko: k || a };
}
/* A word of a list as the game knows words: one of ours itself, or one made of what was typed. */
function entry(x, bank){
  if (!x || typeof x !== "object") return null;
  if (typeof x.b === "string"){ var e = ours(x.b, bank) || gone(x.b, bank); if (e) return e; x = { t: x.b }; }
  var t = typeof x.t === "string" && !wrong(x.t) ? clean(x.t) : ""; if (!t) return null;
  var o = typeof x.o === "string" && x.o && !wrong(x.o) ? clean(x.o) : "", p = pair({ t: t, o: o });
  return { w: t, en: p.en, ko: p.ko, own: true, tier: 2, tags: [], tagsKo: [], clues: [], also: o ? [o] : [] };
}
function isOurs(e){ return !!e && !e.own && (e.clues || []).length > 0; }
function label(e, ko){ return !e ? "" : ko ? e.ko || e.w : e.en || e.w; }
/* The list a room holds, as a topic of the game; null when there is none that can be played. Everybody's page reads it by itself. */
var kept = { sig: "", cat: null, b: null };
function room(raw, bank){
  if (!raw || typeof raw !== "object") return null;
  var b = bankOf(bank), sig = JSON.stringify(raw); if (kept.sig === sig && kept.b === b) return kept.cat;
  var seen = {}, words = [], list = Array.isArray(raw.w) ? raw.w : Object.keys(raw.w || {}).map(function(k){ return raw.w[k]; });
  list.slice(0, 60).forEach(function(x){
    var e = entry(x, b); if (!e || words.length >= MAX) return;
    var fs = [e.w, e.ko, e.en].filter(Boolean).map(same); if (fs.some(function(f){ return seen[f]; })) return;
    fs.forEach(function(f){ seen[f] = 1; }); words.push(e);
  });
  var name = typeof raw.n === "string" && !wrong(raw.n, true) ? clean(raw.n) : "";
  kept = { sig: sig, b: b, cat: words.length < MIN ? null : { id: "own", get name(){ return name || (typeof RRG !== "undefined" && RRG.langPref() === "ko" ? "단어 목록" : "Word list"); }, own: true, list: String(raw.id || ""), by: String(raw.by || ""), words: words, people: !words.every(isOurs) } };
  return kept.cat;
}

/* ── where they are kept ── */
var cbs = [], me = "", base = null, heard = false, line = null, test = null, nth = 0, asked = false;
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
function copy(v){ return v == null ? v : JSON.parse(JSON.stringify(v)); }
/* one change laid over the lists; "a", "a/n" or "a/w/x" */
function lay(tree, path, v){
  var ks = path.split("/"), at = tree;
  for (var i = 0; i < ks.length - 1; i++){ if (!at[ks[i]] || typeof at[ks[i]] !== "object"){ if (v === null) return tree; at[ks[i]] = {}; } at = at[ks[i]]; }
  if (v === null) delete at[ks[ks.length - 1]]; else at[ks[ks.length - 1]] = copy(v);
  return tree;
}
/* What waits, with one more change: never a list and a part of it side by side, Firebase refuses that. */
function join(due, path, v){
  var out = {}, over = "";
  Object.keys(due).forEach(function(p){ if (p === path || p.indexOf(path + "/") === 0) return; if (path.indexOf(p + "/") === 0) over = p; out[p] = due[p]; });
  if (over){ if (due[over] !== null){ var t = {}; t[over] = copy(due[over]); lay(t, path, v); out[over] = t[over]; } }      // a part of a list that waits as a whole; of one that was removed, nothing
  else out[path] = v;
  return out;
}
function tree(){
  var p = who();
  if (p.uid){
    if (me !== p.uid){ me = p.uid; heard = false; base = read(CACHE + me) || {}; }
    var t = copy(base) || {}, d = read(DUE + me) || {}; Object.keys(d).sort().forEach(function(k){ lay(t, k, d[k]); }); return t;
  }
  if (me !== "guest"){ me = "guest"; base = null; }
  return read(GUEST) || {};
}
/* What the pages see: whole lists only, the newest first; the words in the order they came. */
function lists(){
  var t = tree();
  return Object.keys(t).filter(function(id){ return t[id] && typeof t[id] === "object" && typeof t[id].at === "number"; }).map(function(id){
    var l = t[id], w = l.w || {};
    return { id: id, name: String(l.n || ""), at: l.at, words: Object.keys(w).sort().map(function(k){ var x = w[k]; return x && typeof x === "object" && (typeof x.b === "string" || typeof x.t === "string") ? Object.assign({ id: k }, x) : null; }).filter(Boolean) };
  }).sort(function(a, b){ return b.at - a.at || (a.id < b.id ? 1 : -1); });
}
function tell(){ var l = lists(); cbs.slice().forEach(function(f){ try { f(l); } catch(e){} }); }
/* every change goes through here: seen at once, kept at once, sent when the line allows */
function change(paths){
  var p = who(), ks = Object.keys(paths);
  if (!p.uid){ if (!p.guest) return false; var g = tree(); ks.forEach(function(k){ lay(g, k, paths[k]); }); var ok = write(GUEST, g); tell(); return ok; }
  tree(); var d = read(DUE + p.uid) || {}; ks.forEach(function(k){ d = join(d, k, paths[k]); });
  write(DUE + p.uid, d); tell(); send(); return true;
}
var going = "";
function send(){
  var p = who(); if (!p.uid || !p.db || !heard) return;
  var uid = p.uid, d = read(DUE + uid) || {}, sig = JSON.stringify(d); if (!Object.keys(d).length || going === uid + sig) return;
  going = uid + sig;
  var done = function(){ var now = read(DUE + uid) || {}, left = {}; Object.keys(now).forEach(function(k){ if (JSON.stringify(now[k]) !== JSON.stringify(d[k])) left[k] = now[k]; }); write(DUE + uid, left); if (going === uid + sig) going = ""; if (Object.keys(left).length) send(); };
  p.db.ref("users/" + uid + "/lists").update(d).then(done, function(e){ if (going === uid + sig) going = ""; if (/permission/i.test((e && (e.code || e.message)) || "")){ done(); tell(); } });      // no line: it waits; the next word from the account sends it again
}
function hear(uid, v){
  if (who().uid !== uid) return;
  tree(); me = uid; heard = true; base = v && typeof v === "object" ? v : {}; write(CACHE + uid, base);
  // a part that came after its list had been removed on another device is no list
  var bits = {}; Object.keys(base).forEach(function(id){ if (!base[id] || typeof base[id].at !== "number") bits[id] = null; });
  var g = read(GUEST), d = read(DUE + uid) || {}, more = 0;      // what a guest made comes along; each list once, by its own id
  if (g){ Object.keys(g).forEach(function(id){ if (g[id] && typeof g[id].at === "number" && !base[id] && !(id in d)){ bits[id] = g[id]; more++; } }); }
  if (Object.keys(bits).length) change(bits);
  if (g) write(GUEST, null);
  tell(); send();
}
/* The account's lists are listened to only where somebody looks at them (My profile, the window in the lobby). */
function listen(){
  var p = who(); asked = true;
  if (line && (line.uid !== p.uid || line.db !== p.db)){ try { line.ref.off("value", line.f); } catch(e){} line = null; }
  if (line || !p.uid || !p.db) return;
  var uid = p.uid, ref = p.db.ref("users/" + uid + "/lists"), f = ref.on("value", function(s){ hear(uid, s.val()); }, function(){});
  line = { uid: uid, db: p.db, ref: ref, f: f };
}
function id36(){ return Date.now().toString(36) + ("0" + (++nth % 1296).toString(36)).slice(-2) + Math.random().toString(36).slice(2, 5); }
function bare(x){ return x.b ? { b: x.b } : x.o ? { t: x.t, o: x.o } : { t: x.t }; }

var API = {
  MIN: MIN, MAX: MAX, LISTS: LISTS, WIDE: WIDE, NAME_WIDE: NAME_WIDE, COUNTS: COUNTS,
  clean: clean, wrong: wrong, split: split, same: same, match: match, entry: entry, isOurs: isOurs, label: label, room: room, korean: function(s){ return HAN.test(s); },
  all: lists, get: function(id){ return lists().filter(function(l){ return l.id === id; })[0] || null; },
  on: function(f){ cbs.push(f); listen(); return function(){ cbs = cbs.filter(function(x){ return x !== f; }); }; },
  known: function(){ var p = who(); return !!p.guest || heard; },
  /* a new list; words: [{ b }|{ t, o }] */
  make: function(name, words){
    if (lists().length >= LISTS) return "";
    var id = "l" + id36(), l = { n: clean(name), at: Date.now(), w: {} }; (words || []).slice(0, MAX).forEach(function(x){ l.w["w" + id36()] = bare(x); });
    var c = {}; c[id] = l; change(c); return id;
  },
  name: function(id, n){ var c = {}; c[id + "/n"] = clean(n); change(c); },
  /* "" when it went in, else why not */
  why: function(id, x, but){
    var l = API.get(id); if (!l) return "gone"; if (l.words.length >= MAX && !but) return "full";
    var fs = x.b ? (function(e){ return e ? [e.w, e.ko] : [x.b]; })(ours(x.b)) : [x.t, x.o]; fs = fs.filter(Boolean).map(same);
    return l.words.some(function(y){ if (y.id === but) return false; var e = entry(y) || { w: y.t || y.b }; return [e.w, e.ko, e.en].filter(Boolean).map(same).some(function(f){ return fs.indexOf(f) >= 0; }); }) ? "twice" : "";
  },
  add: function(id, x){ var no = API.why(id, x); if (no) return no; var c = {}; c[id + "/w/w" + id36()] = bare(x); change(c); return ""; },
  set: function(id, wid, x){ var no = API.why(id, x, wid); if (no) return no; var c = {}; c[id + "/w/" + wid] = bare(x); change(c); return ""; },
  drop: function(id, wid){ var c = {}; c[id + "/w/" + wid] = null; change(c); },
  remove: function(id){ var c = {}; c[id] = null; change(c); },
  /* what was just taken away, as it was: a list, or one word of a list */
  back: function(l, w){ var c = {}; if (w) c[l.id + "/w/" + w.id] = bare(w); else { c[l.id] = { n: l.name, at: l.at, w: {} }; l.words.forEach(function(x){ c[l.id].w[x.id] = bare(x); }); } change(c); },
  copy: function(id, name){ var l = API.get(id); return l ? API.make(name || l.name, l.words) : ""; },
  /* what goes into the room: a copy, so the round doesn't change when the list does */
  forRoom: function(id, by){ var l = API.get(id); return l ? { id: id, by: by, n: l.name, w: l.words.map(bare) } : null; },
  _who: function(f){ test = f; me = ""; base = null; heard = false; line = null; going = ""; if (asked) listen(); }
};
root.TPOwn = API;
if (root.addEventListener){
  root.addEventListener("storage", function(e){ if (/^tp_lists/.test(e.key || "")){ if (me && me !== "guest") base = read(CACHE + me) || base; tell(); } });
  /* somebody signs in or out while the page is open; what waits from an earlier page goes as soon as the account is there */
  var state = "", look = function(){ var p = who(), now = (p.uid || "") + "|" + !!p.db + "|" + !!p.guest; if (now === state) return; state = now; if (asked || (p.uid && p.db && (read(DUE + p.uid) || read(GUEST)))) listen(); if (cbs.length) tell(); };
  root.setInterval(look, 700);
}
})(typeof window !== "undefined" ? window : globalThis);
