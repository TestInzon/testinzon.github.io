/* sw.js: the site's own files stay on the device (the owner, 26 Dec 2026: "preload as much of everything so that the
   game runs like a seamless app instead of separate webpages").
   ─────────────────────────────────────────────────────────────────
   What it answers: pages, scripts, styles, pictures, sounds and 3D of this site that stand on its list (files.json).
   Nothing else ever: Firebase, signing in, Google, fonts and visit counts don't pass through here.

   Nobody is left with an old version:
   · Opening a page asks for the newest release first (release.js, 300 bytes), unless that was asked in the last minute. It
     waits a second for the answer; only on a line slower than that does a page open once as it was kept.
   · A file is known by its CONTENT, a short sum in files.json, not by its ?v= number. A release fetches what changed, and
     nothing is kept that doesn't match the list.
   · An open page stays with its own release, a lobby and a round too: its files come from that release until it is closed.
   Moving from page to page (one-app.js) never waits for any of it. The owner, 28 Dec 2026: "bit of lag here and there … even after
   downloading the files", "just switching between pages". So:
   · What is handed out says how long it holds (made()), and a script the last page had isn't asked for again by the next one. Without
     that every move asked here for some sixty files, one by one, and took two to three times as long as with no worker at all.
   · Only opening the site waits for the newest release. A move asks on the side.
   · A new release is brought in first, quietly; until it is all here (or ten minutes long) moves stay in the one before (mem.was).
   · When in doubt it steps aside, and the site is what it is without it: no list, a list of another release, no room on the
     device, a store that doesn't answer. Pages that don't finish opening three times running have the kept scripts thrown away (device.js).
   The way out: node tools/files.js off, and push. This file is then replaced by one that clears up and removes itself, and
   release.js tells the workers that are out there to do the same. A site without release.js (an old one brought back) counts as off.

   This file carries no release number, so that it changes only when it is meant to. device.js talks to it from every page. */
"use strict";
var STORE = "tp-files", META = "tp-files-meta", FRESH = 60000, WAIT = 1000, HANG = 3000;
var VN = /\?v=\d+\.\d+\.\d+/g, HERE = new URL("./", self.location.href).href;
var TYPES = { html: "text/html; charset=utf-8", js: "text/javascript; charset=utf-8", css: "text/css; charset=utf-8", json: "application/json; charset=utf-8", webmanifest: "application/manifest+json",
  svg: "image/svg+xml", png: "image/png", webp: "image/webp", ico: "image/x-icon", mp3: "audio/mpeg" };
var CODE = /\.(html|js|css|json|webmanifest)$/;

function sleep(ms){ return new Promise(function(r){ setTimeout(r, ms, null); }); }
function ext(p){ return (/\.([a-z0-9]+)$/.exec(p) || [])[1] || ""; }
function isCode(p){ return CODE.test(p); }
function soon(p){ return Promise.race([p, sleep(HANG)]); }   // a store that hangs must not hold up a page
/* Opening a store makes it, so only what writes opens one, and never once the switch is off; what reads asks for the one thing. An empty store was left behind on Test once. */
function shelf(name){ return mem.mode === "off" ? Promise.reject(new Error("off")) : caches.open(name); }
function store(){ return shelf(STORE); }
function find(name, k){ return caches.match(k, { cacheName: name }); }
function key(path, sum){ return HERE + "__kept/" + sum + "/" + path; }

/* ---------- what is remembered between two lives of this worker ---------- */
var mem = { v: "", at: 0, mode: "", who: {}, gone: 0, with: "", was: null }, lists = {}, loaded = null, aside = 0, room = true;
function ready(){
  return loaded || (loaded = soon(find(META, HERE + "__state").then(function(r){ return r && r.json(); }))
    .then(function(s){ if (s) Object.keys(s).forEach(function(k){ mem[k] = s[k]; }); }, function(){}));
}
function save(){ return shelf(META).then(function(c){ return c.put(HERE + "__state", new Response(JSON.stringify(mem))); }).catch(function(){}); }
function listOf(v){
  if (!v) return Promise.resolve(null);
  if (lists[v]) return Promise.resolve(lists[v]);
  return soon(find(META, HERE + "__list/" + v).then(function(r){ return r && r.json(); }))
    .then(function(j){ return j ? (lists[v] = j.f) : null; }, function(){ return null; });
}

/* ---------- which release is the newest? ---------- */
var asking = null;
function ask(){
  if (self.navigator && self.navigator.onLine === false) return Promise.resolve();
  return asking || (asking = fetch(HERE + "release.js", { cache: "no-store", credentials: "omit" }).then(function(r){
    if (r.status === 404){ if (mem.gone && Date.now() - mem.gone > 60000) return retire(); mem.gone = mem.gone || Date.now(); aside = 1; return save(); }
    if (!r.ok) throw 0;
    return r.text().then(function(t){
      var v = (/\?v=(\d+\.\d+\.\d+)/.exec(t) || [])[1], mode = (/TPRelease = \{[^}]*files:\s*"(\w+)"/.exec(t) || [])[1];
      if (!v || !mode) throw 0;
      if (mode === "off") return retire();
      mem.gone = 0; mem.mode = mode; mem.at = Date.now(); mem.with = (/plays_with:\s*"([\d.]+)"/.exec(t) || [])[1] || "";
      if (mode === "idle"){ if (aside && !mem.v) return; aside = 1; return anew().then(wipe).then(save); }
      return listOf(v).then(function(l){
        if (l) return take(v);
        return fetch(HERE + "files.json?v=" + v, { cache: "no-cache", credentials: "omit" }).then(function(q){ if (!q.ok) throw 0; return q.text(); }).then(function(s){
          var j = JSON.parse(s);
          if (j.v !== v) throw 0;   // the list belongs to another release: somebody forgot it, or GitHub is still laying the files out
          lists[v] = j.f;
          return shelf(META).then(function(c){ return c.put(HERE + "__list/" + v, new Response(s)); }).catch(function(){}).then(function(){ return take(v); });
        });
      }).catch(function(){ if (mem.v !== v) aside = 1; mem.at = 0; return save(); });
    });
  }).catch(function(){}).then(function(x){ asking = null; return x; }));
}
function take(v){
  var news = mem.v && mem.v !== v; aside = 0;
  if (news) mem.was = mem.was || { v: mem.v, t: Date.now() };   // two releases soon after each other: the one that is all here
  mem.v = v; if (mem.was && mem.was.v === v) mem.was = null;
  return save().then(function(){ if (news) tell({ tp: "new", v: v }); });
}
function tell(m){ return self.clients.matchAll({ type: "window" }).then(function(l){ l.forEach(function(c){ c.postMessage(m); }); }).catch(function(){}); }
function wipe(){ lists = {}; mem.v = ""; mem.who = {}; mem.was = null; return Promise.all([caches.delete(STORE), caches.keys().then(function(ks){ return ks.indexOf(META) < 0 ? 0 : caches.delete(META); })]).catch(function(){}); }
/* The browser keeps a page for ten minutes of its own: the ones it had from here are asked for anew, so that nobody goes back to an old one. */
function anew(){ return held().then(function(h){ return Promise.all([""].concat(Object.keys(h).filter(function(p){ return /\.html$/.test(p); })).map(function(p){ return fetch(HERE + p, { cache: "reload" }).catch(function(){}); })); }).catch(function(){}); }
function retire(){ aside = 1; mem.mode = "off"; return anew().then(wipe).then(function(){ return tell({ tp: "off" }); }).then(function(){ return self.registration.unregister(); }).then(wipe).catch(function(){}); }

/* ---------- one file ---------- */
function sumOf(buf){
  return crypto.subtle.digest("SHA-256", buf).then(function(d){ return btoa(String.fromCharCode.apply(null, new Uint8Array(d, 0, 6))).replace(/\+/g, "-").replace(/\//g, "_"); });
}
function plain(t){ return t.replace(VN, "?v="); }
function made(body, path, v){
  var h = { "content-type": TYPES[ext(path)] || "application/octet-stream", "x-tp": v || "" };
  /* how long the next page may use it without asking here: what carries a release's number never changes under it, a picture as long as GitHub says */
  h["cache-control"] = /\.html$/.test(path) || (isCode(path) && !v) ? "no-cache" : isCode(path) ? "max-age=31536000, immutable" : "max-age=600";
  if (v && isCode(path) && typeof body === "string" && body.search(VN) < 0) h["x-tp"] = "any";   // no number in it: the same for every release, and what the browser has worked out from it is kept, too
  return new Response(body, { status: 200, headers: h });
}
/* out of the store, with the ?v= numbers of the release that asks */
function kept(path, sum, v){
  return soon(find(STORE, key(path, sum))).then(function(r){
    if (!r || !r.headers.get("cache-control") && !isCode(path)) return r && made(r.body, path, v);
    if (!isCode(path) || (r.headers.get("cache-control") && (r.headers.get("x-tp") === v || (v && r.headers.get("x-tp") === "any")))) return r;
    return r.text().then(function(t){
      t = t.replace(VN, "?v=" + v);
      if (v === mem.v) put(path, sum, made(t, path, v));
      return made(t, path, v);
    });
  }).catch(function(){ return null; });
}
function put(path, sum, res){
  if (!room) return Promise.resolve(false);
  return store().then(function(c){ return c.put(key(path, sum), res); }).then(function(){ return true; }, function(e){
    if (e && /quota/i.test(e.name + e.message)){ room = false; setTimeout(function(){ room = true; }, 5 * 60000); tell({ tp: "full" }); }
    return false;
  });
}
/* from the line. A script, style or page is read to its end and looked at before anybody gets it. */
var coming = {};
function bring(path, sum, v, url, how, abort){
  var k = path + sum;
  if (coming[k]) return coming[k];
  function once(cache){
    var o = { credentials: "omit", cache: cache }; if (abort){ o.signal = abort; o.priority = "low"; }
    return fetch(url, o).then(function(r){
      if (!r.ok) return { status: r.status };
      return r.arrayBuffer().then(function(b){
        var t = isCode(path) ? new TextDecoder().decode(b) : null;
        return sumOf(t === null ? b : new TextEncoder().encode(plain(t))).then(function(s){ return { status: 200, body: t === null ? b : t.replace(VN, "?v=" + v), right: s === sum, sum: s }; });
      });
    });
  }
  var p = coming[k] = once(how || "default").then(function(x){ return x.right || x.status !== 200 ? x : once("reload"); }).then(function(x){
    return x.right ? put(path, sum, made(x.body, path, v)).then(function(ok){ x.kept = ok; return x; }) : x;
  });
  p.catch(function(){}).then(function(){ delete coming[k]; });
  return p;
}

/* ---------- a page opens ---------- */
function pathOf(url){
  var u = new URL(url); if (u.href.indexOf(HERE) !== 0) return null;
  try { return decodeURIComponent(u.href.slice(HERE.length).split(/[?#]/)[0]); } catch(e){ return null; }
}
function pageName(p, l){ if (p === "" || /\/$/.test(p)) return p + "index.html"; return l && !l[p] && l[p + ".html"] ? p + ".html" : p; }
function line(q){ return fetch(q.url, { cache: "no-cache", credentials: "same-origin", redirect: "manual" }); }   // asked anew: the browser keeps a page for ten minutes, a new one mustn't wait that long
var STAGE = 10 * 60000;
function open(e){
  var q = e.request, move = q.destination === "iframe", v;      // a move within the one app: the site is open already
  return ready().then(function(){
    var again = q.cache === "no-cache" || q.cache === "reload";
    if (!again && mem.v && !aside && Date.now() - mem.at < FRESH && Date.now() >= mem.at) return;
    var a = ask(); e.waitUntil(a); if (move && mem.v && !aside) return; return Promise.race([a, sleep(WAIT)]);
  }).then(function(){
    if (mem.was && (!move || Date.now() - mem.was.t > STAGE || Date.now() < mem.was.t)){ mem.was = null; save(); }      // opened anew: from here on it is the new one
    v = mem.was ? mem.was.v : mem.v; return aside ? null : listOf(v).then(function(l){ if (l || !mem.was) return l; mem.was = null; v = mem.v; return listOf(v); });
  }).then(function(l){
    var path = l && pageName(pathOf(q.url), l);
    if (!l || !l[path]) return line(q);
    var sum = l[path].slice(0, 8);
    return kept(path, sum, v).then(function(r){
      if (r){ note(e.resultingClientId, v); return r; }
      return bring(path, sum, v, HERE + path, "no-cache").then(function(x){
        if (x.right){ note(e.resultingClientId, v); return made(x.body, path, v); }
        mem.at = 0; mem.was = null; return line(q);
      }, function(){ return line(q); });
    });
  }).catch(function(){ return line(q); });
}
function note(id, v){ if (!id) return; mem.who[id] = { v: v, t: Date.now() }; save(); }

/* ---------- a page asks for something ---------- */
function answer(e){
  var q = e.request, path = pathOf(q.url), asked = isCode(path || "") && (/[?&]v=(\d+\.\d+\.\d+)(&|$)/.exec(q.url) || [])[1];   // a sound's number is its own, not a release's
  return ready().then(function(){
    var v = asked || (mem.who[e.clientId] || {}).v || (aside ? "" : mem.v);
    if (v && !lists[v] && asked && v !== mem.v && !aside && newer(v, mem.v)) e.waitUntil(ask());   // a page newer than all I know
    return listOf(v).then(function(l){
      if (!l || !l[path]) return fetch(q);
      var sum = l[path].slice(0, 8), range = q.headers.get("range");
      return kept(path, sum, v).then(function(r){
        if (r) return range ? part(r, range) : isCode(path) && !asked && !/^vendor\//.test(path) ? again(r) : r;
        if (range) return piece(e, path, sum, v, range);
        if (!isCode(path)) return stream(e, path, sum, v);
        return bring(path, sum, v, q.url).then(function(x){
          if (x.right) return asked || /^vendor\//.test(path) ? made(x.body, path, v) : again(made(x.body, path, v));
          if (x.status !== 200) return fetch(q);
          return other(e, path, v, x);
        });
      });
    });
  }).catch(function(){ return fetch(q); });
}
/* a script or list asked for without a release's number: the next page has to ask again, or it would get this release's. three.js has its number in its name. */
function again(r){ var h = new Headers(r.headers); h.set("cache-control", "no-cache"); return new Response(r.body, { status: 200, headers: h }); }
function newer(a, b){ a = a.split("."); b = (b || "0.0.0").split("."); for (var i = 0; i < 3; i++) if (+a[i] !== +b[i]) return +a[i] > +b[i]; return false; }
/* The site has moved on, and this page still wants a script of its own release. A page that is just opening opens once more
   (the snippet "A file that didn't come" in every page does it) and is then the new one. One that stands open gets the file as
   it is now, as it would without this worker, under its own numbers. device.js fetches all scripts of a release early, so this is rare. */
function other(e, path, v, x){
  mem.at = 0; mem.was = null; e.waitUntil(ask());
  var w = mem.who[e.clientId];
  if (/^(script|style)$/.test(e.request.destination) && w && Date.now() - w.t < 30000 && !w.up) return Response.error();
  return made(x.body, path, "");
}
/* pictures, sounds, 3D: handed on as they come, looked at and kept on the side */
function stream(e, path, sum, v){
  return fetch(e.request).then(function(r){
    if (r.status !== 200 || r.type === "opaque" || !room) return r;
    var c = r.clone();
    e.waitUntil(c.arrayBuffer().then(function(b){ return sumOf(b).then(function(s){ return s === sum && put(path, sum, made(b, path, v)); }); }).catch(function(){}));
    return r;
  });
}
/* a piece that isn't kept yet. GitHub sends the piece. Cloudflare Pages sends the whole file whatever was asked for, and an iPhone
   stays silent then: it is cut here, and the whole file is kept, so the next piece needs no line. From the very beginning to the
   end is the whole file anyway and sounds while it comes. */
var whole = {};
function piece(e, path, sum, v, range){
  var k = key(path, sum);
  if (range === "bytes=0-" && !whole[k]) return stream(e, path, sum, v);
  return (whole[k] || fetch(e.request).then(function(r){
    if (r.status !== 200 || r.type === "opaque") return r;
    whole[k] = whole[k] || r.arrayBuffer().then(function(b){
      var all = made(b, path, v);
      e.waitUntil(sumOf(b).then(function(s){ return s === sum && put(path, sum, made(b, path, v)); }).catch(function(){}));
      setTimeout(function(){ delete whole[k]; }, 20000); return all;
    }, function(x){ delete whole[k]; throw x; });
    return whole[k];
  })).then(function(r){ return r.status === 200 ? part(r.clone(), range) : r; });
}
/* a piece of a sound: browsers play music in pieces, and an iPhone plays nothing else */
function part(r, range){
  return r.blob().then(function(b){
    var m = /^bytes=(\d*)-(\d*)$/.exec(range), n = b.size, from, to;
    if (!m || (!m[1] && !m[2])) return new Response(b, { headers: r.headers });
    if (m[1]){ from = +m[1]; to = m[2] ? Math.min(+m[2], n - 1) : n - 1; } else { from = Math.max(0, n - +m[2]); to = n - 1; }
    if (from > to || from >= n) return new Response("", { status: 416, headers: { "content-range": "bytes */" + n } });
    return new Response(b.slice(from, to + 1), { status: 206, headers: { "content-type": r.headers.get("content-type"), "accept-ranges": "bytes", "content-length": String(to - from + 1), "content-range": "bytes " + from + "-" + to + "/" + n } });
  });
}

/* ---------- what device.js asks for ---------- */
/* everything the site needs, without what this browser never asks for: a 3D file stands there packed and unpacked */
function wanted(l){ var gz = typeof DecompressionStream !== "undefined"; return Object.keys(l).filter(function(p){ return l[p].slice(8, 9) !== "-" && (gz ? !l[p + ".gz"] : !/\.gz$/.test(p)); }); }
function sizeOf(s){ return parseInt(s.replace(/^.{8}-?/, ""), 36) || 0; }
function held(){
  return caches.has(STORE).then(function(is){ return is ? caches.open(STORE).then(function(c){ return c.keys(); }) : []; }).then(function(ks){
    var h = {}; ks.forEach(function(k){ var m = /\/__kept\/([^/]{8})\/(.+?)$/.exec(k.url); if (m){ var p = decodeURIComponent(m[2]); (h[p] = h[p] || []).push(m[1]); } }); return h;
  });
}
var JOBS = {
  hi: function(m, id){ if (id && m.v){ var w = mem.who[id]; mem.who[id] = { v: m.v, t: w ? w.t : Date.now(), up: !!m.up }; save(); } return { v: aside ? "" : mem.v, mode: mem.mode, plays_with: mem.with }; },
  ask: function(){ return ask().then(function(){ return { v: aside ? "" : mem.v, mode: mem.mode, plays_with: mem.with }; }); },
  /* what is there, what is missing. news: kept once, changed since. code: every script, style and page */
  plan: function(){
    return (mem.v && !aside ? Promise.resolve() : ask()).then(function(){ return aside ? null : listOf(mem.v); }).then(function(l){
      if (!l) return { v: "" };
      return held().then(function(h){
        var o = { v: mem.v, all: 0, have: 0, files: 0, need: [], code: [], news: [] };
        wanted(l).forEach(function(p){
          var n = sizeOf(l[p]), it = [p, n]; o.all += n; o.files++;
          if (h[p] && h[p].indexOf(l[p].slice(0, 8)) >= 0){ o.have += n; return; }
          o.need.push(it); if (isCode(p)) o.code.push(it); if (h[p]) o.news.push(it);
        });
        return o;
      });
    });
  },
  get: function(m){
    return listOf(mem.v).then(function(l){
      if (!l || !l[m.path] || aside) return { ok: false };
      var path = m.path, sum = l[path].slice(0, 8), v = mem.v;
      return find(STORE, key(path, sum)).then(function(r){
        if (r) return { ok: true };
        stop = typeof AbortController === "undefined" ? null : new AbortController();
        return bring(path, sum, v, HERE + path.split("/").map(encodeURIComponent).join("/") + (m.q || (isCode(path) && !/\.(html|json|webmanifest)$/.test(path) ? "?v=" + v : "")), /\.html$/.test(path) ? "no-cache" : "default", stop && stop.signal)
          .then(function(x){ if (!x.right && x.status === 200){ mem.at = 0; ask(); } return { ok: !!x.kept, full: !room, wrong: !x.right }; }, function(){ return { ok: false, line: true }; });
      });
    });
  },
  stop: function(){ if (stop) stop.abort(); return {}; },
  drop: function(m){
    if (stop) stop.abort();
    if (!m.code) return caches.delete(STORE).then(function(){ return {}; });
    return store().then(function(c){ return held().then(function(h){ var l = []; Object.keys(h).filter(isCode).forEach(function(p){ h[p].forEach(function(s){ l.push(c.delete(key(p, s))); }); }); return Promise.all(l); }); }).then(function(){ return {}; });
  },
  /* the newest release is all here: the next move is into it */
  whole: function(m){ if (mem.was && m.v === mem.v){ mem.was = null; save(); } return {}; },
  tidy: function(){ return tidy().then(function(){ return {}; }); }
};
var stop = null;
/* What no open page and no newest release needs goes. An old copy of a file that has changed stays until the new one is in: it is the sign that this device had it. */
function tidy(){
  return self.clients.matchAll({ includeUncontrolled: true }).then(function(cs){
    var who = {}, live = {}, sure = true; if (mem.v) live[mem.v] = 1; if (mem.was) live[mem.was.v] = 1;
    cs.forEach(function(c){ var w = mem.who[c.id]; if (w){ who[c.id] = w; live[w.v] = 1; } else sure = false; });
    if (!sure || aside || !mem.v) return;
    mem.who = who; save();
    var vs = Object.keys(live);
    return Promise.all(vs.map(listOf)).then(function(ls){
      var now = ls[vs.indexOf(mem.v)]; if (!now) return;
      return store().then(function(c){ return held().then(function(h){
        var out = [];
        Object.keys(h).forEach(function(p){ var is = now[p] && now[p].slice(0, 8); h[p].forEach(function(s){
          if (ls.some(function(l){ return l && l[p] && l[p].slice(0, 8) === s; })) return;
          if (!is || h[p].indexOf(is) >= 0 || s !== h[p][h[p].length - 1]) out.push(key(p, s));
        }); });
        return out.reduce(function(a, k){ return a.then(function(){ return c.delete(k); }); }, Promise.resolve());
      }); }).then(function(){ return shelf(META); }).then(function(c){ return c.keys().then(function(ks){
        return Promise.all(ks.map(function(k){ var m = /__list\/(.+)$/.exec(k.url); if (m && !live[m[1]]){ delete lists[m[1]]; return c.delete(k); } }));
      }); });
    });
  }).catch(function(){});
}

/* ---------- wiring ---------- */
self.addEventListener("install", function(e){ e.waitUntil(self.skipWaiting()); });
self.addEventListener("activate", function(e){ e.waitUntil(ready().then(ask).then(function(){ return self.clients.claim(); }).catch(function(){})); });
self.addEventListener("fetch", function(e){
  var q = e.request; if (q.method !== "GET" || q.url.indexOf(HERE) !== 0) return;
  if (q.mode === "navigate"){ if (!/\/(tests|tools|docs)\//.test(q.url)) e.respondWith(open(e)); return; }
  if (/^(no-store|reload|no-cache)$/.test(q.cache) || (q.cache === "only-if-cached" && q.mode !== "same-origin")) return;   // somebody wants it from the line
  if (/\/(sw\.js|release\.js|files\.json|testing\.json)(\?|$)|\/(tests|tools|docs)\//.test(q.url)) return;
  e.respondWith(answer(e));
});
self.addEventListener("message", function(e){
  var m = e.data || {}, port = e.ports && e.ports[0], id = e.source && e.source.id; if (!JOBS[m.tp]) return;
  e.waitUntil(ready().then(function(){ return JOBS[m.tp](m, id); }).catch(function(){ return { ok: false }; }).then(function(r){ if (port) port.postMessage(r || {}); }));
});
