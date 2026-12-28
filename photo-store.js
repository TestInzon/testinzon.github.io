/* photo-store.js — v2.707.0 · Photos: where they are kept, and how they go out and come in
   The owner, 28 Dec 2026 (on a call): "it wouldn't stay on the Firebase, it would be in their local device"; "allow them to export their memories … as a
   file, so that they can save it onto like a Google Drive or something, and then they can import those memories as well"; "they can select a folder on their
   device, to automatically export to, and automatically import from".
   Kept in this browser's own database (IndexedDB "tp-photos"): the recipe (photo-core.js), the flat picture and a small one, and names of friends for the
   one who took it. Nothing of it is ever sent anywhere. Each account on a device sees its own; a guest's come along when they sign in, like shells.

   How long a browser keeps it (looked up Dec 28, 2026: MDN "Storage quotas and eviction criteria", webkit.org "Updates to Storage Policy"):
   · Everybody loses it with "clear browsing data". Otherwise it stays, unless the device runs out of room; a store that is "persistent" isn't touched even
     then. We ask for that with the first photo (keep()): Chrome, Edge and Safari decide by themselves, Firefox asks the person.
   · Safari outside the home screen takes away what a site has kept after seven days of using Safari without a tap on the site. lasts() says so.
   · On an iPhone the site on the home screen has a store of its own: photos taken in Safari aren't there.

     TPPhotos.list()  .get(id)  .add(recipe, names, jpeg)  .remove(id)  .on(f)      a photo here: { id, at, r: recipe, names, pic, small }
     TPPhotos.lasts()                 a promise of "kept", "usual" or "week"
     TPPhotos.file(photo)  .all(L)    a File: the picture with its recipe in it, or all of them in one .zip      .bring(files)   { added, had, bad }
     TPPhotos.folder.can()  .pick()  .state()  .wake()  .sync()  .forget()
   The folder: what is taken goes in by itself, what lies there and isn't known comes in, when Photos opens, after a shot and on the way back to the page.
     · The same photo is never there twice: it is known by its id. · Deleted here: it doesn't come back by itself, its file stays where it is, and "Import"
     brings it back. · Deleted in the folder: it stays here and isn't written again. · Browsers without it (iPhone, Firefox; Brave has it switched off) don't
     show it: caniuse, Dec 28, 2026. The right to the folder lasts as long as the browser says; when it asks again, state() is "ask" and wake() needs a press.
   tests/check-v2-photos.js, tests/photos.mjs */
(function(){
"use strict";
var NAME = "tp-photos", P = window.TPPhoto, db = null, cbs = [], line = null, moved = "", busy = null;
function who(){ var u = typeof RRG === "undefined" ? null : RRG.user; return u ? u.uid : "guest"; }
function open(){ return db || (db = new Promise(function(ok, no){ var q = indexedDB.open(NAME, 1); q.onupgradeneeded = function(){ var d = q.result; d.createObjectStore("photos", { keyPath: ["u", "id"] }); d.createObjectStore("gone", { keyPath: ["u", "id"] }); d.createObjectStore("more", { keyPath: "k" }); }; q.onsuccess = function(){ var d = q.result; d.onversionchange = function(){ d.close(); db = null; }; ok(d); }; q.onerror = function(){ db = null; no(q.error); }; q.onblocked = function(){ db = null; no(new Error("blocked")); }; })); }
function done(t){ return new Promise(function(ok, no){ t.oncomplete = function(){ ok(); }; t.onabort = t.onerror = function(){ no(t.error || new Error("store")); }; }); }
function ask(q){ return new Promise(function(ok, no){ q.onsuccess = function(){ ok(q.result); }; q.onerror = function(){ no(q.error); }; }); }
function mine(store, u){ return open().then(function(d){ return ask(d.transaction(store).objectStore(store).getAll(IDBKeyRange.bound([u, ""], [u, "\uffff"]))); }); }
function put(store, x){ return open().then(function(d){ var t = d.transaction(store, "readwrite"); t.objectStore(store).put(x); return done(t); }); }
function drop(store, k){ return open().then(function(d){ var t = d.transaction(store, "readwrite"); t.objectStore(store).delete(k); return done(t); }); }
function more(k){ return open().then(function(d){ return ask(d.transaction("more").objectStore("more").get(k)); }).then(function(x){ return x && x.v; }); }
function tell(){ cbs.forEach(function(f){ f(); }); if (line) try { line.postMessage(1); } catch(e){} }
try { line = new BroadcastChannel("tp-photos"); line.onmessage = function(){ cbs.forEach(function(f){ f(); }); }; } catch(e){}

/* what a guest took belongs to whoever signs in on this device */
function along(){ var u = who(); if (u === "guest" || moved === u) return Promise.resolve(u); return mine("photos", "guest").then(function(L){ moved = u; if (!L.length) return u; return open().then(function(d){ var t = d.transaction("photos", "readwrite"), s = t.objectStore("photos"); L.forEach(function(x){ s.delete(["guest", x.id]); x.u = u; s.put(x); }); return done(t); }).then(function(){ return u; }); }); }
function list(){ return along().then(function(u){ return mine("photos", u); }).then(function(L){ return L.sort(function(a, b){ return b.at - a.at; }); }); }
function get(id){ return along().then(function(u){ return open().then(function(d){ return ask(d.transaction("photos").objectStore("photos").get([u, String(id)])); }); }).then(function(x){ return x || null; }); }

/* a picture from anywhere is painted anew: only what one sees goes on, none of the notes a file may carry */
function paint(blob, wide, q){ return createImageBitmap(blob).then(function(b){ if (b.width < 16 || b.height < 16 || b.width > 9000 || b.height > 9000) throw new Error("size"); var k = Math.min(1, wide / Math.max(b.width, b.height)), c = document.createElement("canvas"); c.width = Math.max(1, Math.round(b.width * k)); c.height = Math.max(1, Math.round(b.height * k)); c.getContext("2d").drawImage(b, 0, 0, c.width, c.height); b.close(); return new Promise(function(ok, no){ c.toBlob(function(x){ if (x) ok(x); else no(new Error("picture")); }, "image/jpeg", q); }); }); }
function keep(r, names, pic, x){ return along().then(function(u){ return paint(pic, 520, .82).then(function(small){ var o = { u: u, id: r.id, at: r.at, r: r, names: names, pic: pic, small: small }; if (x) o.f = 1; return put("photos", o).then(function(){ return o; }); }); }); }
function add(raw, names, jpeg){
  var r = P.clean(raw); if (!r) return Promise.reject(new Error("recipe")); names = r.who.map(function(q, i){ return String((names || [])[i] || "").slice(0, 40); });
  return keep(r, names, jpeg).then(function(o){ stay(); tell(); sync(); return o; });
}
function remove(id){ var u = who(); return open().then(function(d){ var t = d.transaction(["photos", "gone"], "readwrite"); t.objectStore("photos").delete([u, id]); t.objectStore("gone").put({ u: u, id: id, at: Date.now() }); return done(t); }).then(tell); }

/* ---------- how long it lasts ---------- */
function stay(){ var s = navigator.storage; if (!s || !s.persist) return Promise.resolve(false); return s.persisted().then(function(y){ return y || s.persist(); }).catch(function(){ return false; }); }
function home(){ return !!(navigator.standalone || window.matchMedia && matchMedia("(display-mode: standalone)").matches); }
function safari(){ return /apple/i.test(navigator.vendor || "") && !home(); }      // every browser on an iPhone is Safari underneath
function lasts(){ var s = navigator.storage; return (s && s.persisted ? s.persisted().catch(function(){ return false; }) : Promise.resolve(false)).then(function(y){ return safari() ? "week" : y ? "kept" : "usual"; }); }

/* ---------- out ---------- */
function named(o){ var d = new Date(o.at), z = function(n){ return (n < 10 ? "0" : "") + n; }; return "13 Pages " + d.getFullYear() + "-" + z(d.getMonth() + 1) + "-" + z(d.getDate()) + " " + P.called(o.r, document.documentElement.lang === "ko").replace(/[\\\/:*?"<>|\u2019']/g, "") + " " + o.id + ".jpg"; }
function bytes(b){ return b.arrayBuffer().then(function(a){ return new Uint8Array(a); }); }
function whole(o){ return Promise.all([bytes(o.pic), P.text(o.r)]).then(function(x){ return P.jpeg.put(x[0], x[1]); }); }
function file(o){ return whole(o).then(function(b){ return new File([b], named(o), { type: "image/jpeg", lastModified: o.at }); }); }
function all(L){ if (L.length === 1) return file(L[0]); var F = [], go = Promise.resolve(); L.forEach(function(o){ go = go.then(function(){ return whole(o); }).then(function(b){ F.push({ name: named(o), bytes: b, at: o.at }); }); }); return go.then(function(){ var d = new Date(), z = function(n){ return (n < 10 ? "0" : "") + n; }; return new File([P.zip.make(F)], "13 Pages photos " + d.getFullYear() + "-" + z(d.getMonth() + 1) + "-" + z(d.getDate()) + ".zip", { type: "application/zip" }); }); }

/* ---------- in: whatever a file says is checked like a stranger's ---------- */
function one(b, how, sum, name){      // b: a jpeg's bytes
  var s = b.length <= P.PIC * 1.4 ? P.jpeg.get(b) : ""; if (!s){ sum.bad++; return Promise.resolve(); }
  return P.read(s).then(function(r){
    if (!r){ sum.bad++; return; } if (name) sum.ids[name] = r.id; var u = who();
    return open().then(function(d){ var t = d.transaction(["photos", "gone"]); return Promise.all([ask(t.objectStore("photos").get([u, r.id])), ask(t.objectStore("gone").get([u, r.id]))]); }).then(function(x){
      if (x[0]){ sum.had++; return; } if (x[1] && how === "folder"){ sum.gone++; return; }
      return paint(new Blob([b], { type: "image/jpeg" }), 1920, .9).then(function(pic){ return keep(r, r.who.map(function(){ return ""; }), pic, how === "folder"); }).then(function(){ sum.added++; if (x[1]) return drop("gone", [u, r.id]); });
    });
  }).catch(function(e){ if (/quota/i.test(e && e.name || "")) throw e; sum.bad++; });
}
function bring(files, how){
  var sum = { added: 0, had: 0, bad: 0, gone: 0, ids: {} }, go = along(); [].slice.call(files, 0, 1000).forEach(function(f){ go = go.then(function(){
    if (f.size > 600e6){ sum.bad++; return; } return bytes(f).then(function(b){ if (b[0] === 80 && b[1] === 75) return P.zip.read(b).then(function(L){ if (!L || !L.length){ sum.bad++; return; } var g = Promise.resolve(); L.forEach(function(x){ g = g.then(function(){ return one(x, how, sum); }); }); return g; }); return one(b, how, sum, f.name); });
  }); }); return go.then(function(){ if (sum.added){ stay(); tell(); if (how !== "folder") sync(); } return sum; });
}

/* ---------- a folder that keeps itself up to date ---------- */
function can(){ return typeof window.showDirectoryPicker === "function"; }
function handle(){ return can() ? more("folder|" + who()).catch(function(){ return null; }) : Promise.resolve(null); }
function right(h){ return h.queryPermission ? h.queryPermission({ mode: "readwrite" }) : Promise.resolve("granted"); }
function state(){ return handle().then(function(x){ if (!x) return { on: false }; return right(x.h).then(function(r){ return { on: true, name: x.h.name, ask: r !== "granted", fail: x.fail || "" }; }); }); }
function pick(){ var u = who(); return window.showDirectoryPicker({ id: "photos", mode: "readwrite", startIn: "pictures" }).then(function(h){ return put("more", { k: "folder|" + u, v: { h: h, seen: {} } }); }).then(function(){ return again(u); }).then(sync); }
/* another folder: everything goes into that one too */
function again(u){ return open().then(function(d){ var t = d.transaction("photos", "readwrite"), s = t.objectStore("photos"); s.getAll(IDBKeyRange.bound([u, ""], [u, "\uffff"])).onsuccess = function(e){ e.target.result.forEach(function(x){ if (x.f){ delete x.f; s.put(x); } }); }; return done(t); }); }
function wake(){ return handle().then(function(x){ return x ? x.h.requestPermission({ mode: "readwrite" }).then(function(r){ return r === "granted" ? sync() : null; }) : null; }); }
function forget(){ return drop("more", "folder|" + who()).then(tell); }
function sync(){ return busy || (busy = run().then(function(x){ busy = null; return x; }, function(e){ busy = null; console.warn("photos", e); return null; })); }
function run(){
  var u = who(), sum = { added: 0, had: 0, bad: 0, gone: 0, out: 0 };
  return handle().then(function(x){ if (!x) return null; return right(x.h).then(function(r){ if (r !== "granted") return null;
    var seen = x.seen || {}, now = {}, ids = {}, news = [];
    return Promise.all([list(), mine("gone", u)]).then(function(two){ var L = two[0], known = {}, gone = {}; L.forEach(function(o){ known[o.id] = o; }); two[1].forEach(function(o){ gone[o.id] = 1; });
      var it = x.h.values(), n = 0; return (function next(){ return it.next().then(function(e){ if (e.done || ++n > 5000) return; var f = e.value; if (f.kind !== "file" || !/\.jpe?g$/i.test(f.name)) return next();
        var m = / ([a-z2-7]{12})(?: \(\d+\))?\.jpe?g$/.exec(f.name); if (m && (known[m[1]] || gone[m[1]])){ ids[m[1]] = 1; return next(); }
        return f.getFile().then(function(q){ var k = q.size + "|" + q.lastModified, old = String(seen[f.name] || ""), i = old.slice(k.length + 1); if (old.slice(0, k.length + 1) === k + "|"){ now[f.name] = old; if (i) ids[i] = 1; return; } now[f.name] = k + "|"; if (q.size && q.size < P.PIC * 1.4) news.push(q); }, function(){}).then(next); }); })()
      .then(function(){ return news.length ? bring(news.slice(0, 1000), "folder") : null; }).then(function(s){ if (s){ sum.added = s.added; sum.bad = s.bad; Object.keys(s.ids).forEach(function(n){ ids[s.ids[n]] = 1; now[n] += s.ids[n]; }); }
        var go = Promise.resolve(); L.forEach(function(o){ if (o.f) return; go = go.then(function(){ if (ids[o.id]) return; return whole(o).then(function(b){ return x.h.getFileHandle(named(o), { create: true }).then(function(h){ return h.createWritable(); }).then(function(w){ return w.write(b).then(function(){ return w.close(); }); }); }).then(function(){ sum.out++; }); }).then(function(){ return get(o.id); }).then(function(q){ if (q){ q.f = 1; return put("photos", q); } }); }); return go; })
      .then(function(){ return put("more", { k: "folder|" + u, v: { h: x.h, seen: now } }); }, function(e){ return put("more", { k: "folder|" + u, v: { h: x.h, seen: seen, fail: /NotFound/.test(e && e.name) ? "gone" : "write" } }); })
      .then(function(){ tell(); return sum; }); });
  }); });
}
document.addEventListener("visibilitychange", function(){ if (!document.hidden && cbs.length && can()) sync(); });
window.TPPhotos = { list: list, get: get, add: add, remove: remove, on: function(f){ cbs.push(f); }, lasts: lasts, file: file, all: all, bring: bring, folder: { can: can, pick: pick, state: state, wake: wake, sync: sync, forget: forget } };
})();
