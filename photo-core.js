/* photo-core.js — v2.707.0 · Photos: what a photo is
   The owner, 28 Dec 2026 (on a call): "that picture isn't a picture, but it's like a mathematical equation of where it was taken, and what the character
   looks like"; "a moment in time captured in code. So you can zoom into it. And move around. In that memory"; "the angle it was taken at is also stored".
   So a photo is a RECIPE and a flat picture beside it. The recipe: which place and how it was arranged, where the camera stood, and for everybody in it who
   they were, what they wore, where they stood, and the last three seconds of how they moved, limb by limb. It is kept on the player's own device
   (photo-store.js), never in Firebase and never in the account.

     { v: 1, id, at, in: "home", of: "koala", pv: 7, …what the place says of itself, cam: [eye, looking at, field of view, width / height], sec, n,
       who: [{ a: "koala", l: look, own: 1, m: "the moving, packed" }] }
     and on the device only: names, one for each of who ("" for somebody whose name isn't kept)

   Every recipe goes through TPPhoto.clean(), whoever wrote it: this page, a file somebody imports, a friend's page. It builds a new recipe out of what it
   knows and leaves out all else: known places, characters and pieces, numbers inside their limits, no words of anybody. Nothing of a recipe is ever run or
   shown as HTML. A file carries no names and no account ids.

     TPPhoto.clean(x)                a recipe, or null                     TPPhoto.id()   a new one's own id
     TPPhoto.place(kind, { … })      another kind of place says how its part of a recipe is checked and what it is called (PLACES below)
     TPPhoto.pack(frames)  .unpack(s)   somebody's moving: a list of frames, see below          TPPhoto.text(x)  .read(s)   a recipe as one line, squeezed
     TPPhoto.jpeg.put(bytes, line)  .get(bytes)     the recipe inside its own picture           TPPhoto.zip.make(files)  .read(bytes)
   No page and no 3D needed: tests/check-v2-photos.js runs all of it. */
(function(root){
"use strict";
var V = 1, HZ = 10, SEC = 3, FRAMES = HZ * SEC + 1, PEOPLE = 30, MOVES = 40000, LINE = 900000, PIC = 12e6;

/* ---------- who, what and where is known ---------- */
var AVATARS = ["dolphin", "wombat", "turtle", "cockatoo", "koala", "platypus", "kookaburra", "magpie", "kangaroo", "wallaby"];
var HOMES = { dolphin: ["Finn's boathouse", "핀의 보트 창고"], wombat: ["Wommy's dig site", "워미의 땅굴 공사장"], turtle: ["Lumi's tea hut", "루미의 찻집"], cockatoo: ["Sunny's crest salon", "써니의 볏 미용실"], koala: ["Koda's tree house", "코다의 나무집"],
  platypus: ["Paddy's dive shop", "패디의 다이빙 가게"], kookaburra: ["Kiki's comedy box", "키키의 웃음 극장"], kangaroo: ["Roo's boxing shed", "루의 복싱 체육관"], wallaby: ["Wally's wattle greenhouse", "월리의 온실"], magpie: ["Maggie's shiny museum", "매기의 반짝이 박물관"] };      // as in house.js (HOME)
var WHO = { dolphin: ["Finn", "핀"], wombat: ["Wommy", "워미"], turtle: ["Lumi", "루미"], cockatoo: ["Sunny", "써니"], koala: ["Koda", "코다"], platypus: ["Paddy", "패디"], kookaburra: ["Kiki", "키키"], magpie: ["Maggie", "매기"], kangaroo: ["Roo", "루"], wallaby: ["Wally", "월리"] };
function shop(){ return root.TPShellsCore || null; }
function has(o, k){ return Object.prototype.hasOwnProperty.call(o, k); }
function num(x, a, b, d){ return typeof x === "number" && isFinite(x) ? Math.min(b, Math.max(a, x)) : d; }
function nums(L, n, a, b){ return Array.isArray(L) && L.length === n && L.every(function(x){ return typeof x === "number" && isFinite(x) && x >= a && x <= b; }) ? L.map(function(x){ return Math.round(x * 1e4) / 1e4; }) : null; }
/* what somebody wears, built anew from what the shop knows (shells.js); without the shop nobody wears anything unusual */
function look(a, l){
  var C = shop(), o = {}; if (!C || !l || typeof l !== "object") return o;
  C.wearing(a, l).forEach(function(p){ if (p[0] === "own"){ if (p[1]) o.col = "c-" + a + "-" + p[1]; } else (o.acc = o.acc || {})["a-" + a + "-" + p[0]] = p[1] || "own"; });
  if (l.off === a) o.off = a; var s = C.skinOf(a, l), e = C.eyeOf(l); if (s) o.skin = "s-" + a + "-" + s; if (e) o.eye = e; return o;
}
var LANDS = { title: ["In Village Square", "마을 광장에서"], lake: ["At the lake", "호수에서"], mountain: ["On the Mountain", "산에서"], harvest: ["At Harvest Field", "추수 들판에서"], circuit: ["At the circuit", "경주장에서"], beach: ["On the beach road", "해변 도로에서"] };      // where in the world, as square.js says it
/* each kind of place: what its part of a recipe may be, and its name. A garage: whose home, what stands in it, what is parked and how it is turned */
var PLACES = {
  home: {
    clean: function(x, o){
      var C = shop(); if (AVATARS.indexOf(x.of) < 0) return false; o.of = x.of; o.room = C && typeof x.room === "string" ? C.sayRoom(C.parseRoom(x.room)) : "";
      o.ride = C && typeof x.ride === "string" && has(C.RIDES, x.ride) ? x.ride : "car"; o.paint = C && C.paintOf({ paint: x.paint }) || ""; o.badges = Math.round(num(x.badges, 0, 5, 0));
      o.plate = nums(x.plate, 4, -40, 40) || [1.12, -.35, -.62, .1]; o.rug = nums(x.rug, 2, -9, 9); if (!o.rug) delete o.rug;
      var s = Array.isArray(x.stuck) ? x.stuck.slice(0, 12).filter(function(e){ return Array.isArray(e) && typeof e[0] === "string" && /^(v-\d{1,2}-\d{1,2}|[a-z]{4,10}-[a-z]{4,8})$/.test(e[0]) && typeof e[1] === "string" && /^-?\d{1,4}\.-?\d{1,4}\.-?\d{1,4}\.\d{1,3}$/.test(e[1]); }).map(function(e){ return [e[0], e[1], Math.round(num(e[2], 0, 99, 50))]; }) : []; if (s.length) o.stuck = s; return true;
    },
    name: function(x, ko){ return HOMES[x.of][ko ? 1 : 0]; }
  },
  /* out in the world, from a bench: which part of it, which bench, how light it was. Not to be stepped into yet (flat): its place in STAND, photo3d.js, is still to be built, the recipe has all it needs */
  world: { flat: true,
    clean: function(x, o){ if (!has(LANDS, x.of)) return false; o.of = x.of; o.day = Math.round(num(x.day, 0, 1, 1) * 100) / 100; if (typeof x.seat === "string" && /^(bench|seat)\d{1,3}$/.test(x.seat)) o.seat = x.seat; return true; },
    name: function(x, ko){ return LANDS[x.of][ko ? 1 : 0]; }
  }
};

function id(){ var b = new Uint8Array(12), s = ""; root.crypto.getRandomValues(b); b.forEach(function(x){ s += "abcdefghijklmnopqrstuvwxyz234567"[x & 31]; }); return s; }
function clean(x, now){
  try {
    if (!x || typeof x !== "object" || x.v !== V || typeof x.id !== "string" || !/^[a-z2-7]{12}$/.test(x.id) || typeof x.in !== "string" || !has(PLACES, x.in)) return null;
    var at = Math.round(num(x.at, 0, 9e12, 0)); if (at < 1.79e12 || at > (now || Date.now()) + 2 * 864e5) return null;      // no photo is older than Photos
    var o = { v: V, id: x.id, at: at, in: x.in }; o.pv = Math.round(num(x.pv, 0, 9999, 0)); if (!PLACES[x.in].clean(x, o)) return null;
    var c = nums(x.cam, 8, -5000, 5000); if (!c || c[6] < 5 || c[6] > 120 || c[7] < .2 || c[7] > 5) return null; if (Math.hypot(c[0] - c[3], c[1] - c[4], c[2] - c[5]) < .05) return null; o.cam = c;
    o.n = Math.round(num(x.n, 1, FRAMES, 0)); if (!o.n || !Array.isArray(x.who) || x.who.length > PEOPLE) return null;
    o.who = []; for (var i = 0; i < x.who.length; i++){ var p = x.who[i]; if (!p || AVATARS.indexOf(p.a) < 0 || typeof p.m !== "string" || p.m.length > MOVES) return null; var f = unpack(p.m); if (!f || f.length !== o.n) return null; var q = { a: p.a, l: look(p.a, p.l), m: p.m }; if (p.own === 1) q.own = 1; if (p.me === 1) q.me = 1; o.who.push(q); }
    return o;
  } catch (e){ return null; }
}

/* ---------- somebody's moving, limb by limb ----------
   A frame: { p: [x, y, z], r: [x, y, z, w], s: size, b: { bone: [x, y, z, w] }, t: { bone: [x, y, z] }, k: { bone: [x, y, z] }, f: { a line of the face: number }, g: [x, y] }
     p, r, s   where they stand in the place, how they are turned, how large         b   every limb's turn      f, g   the face and where the eyes go
     t, k      only the limbs that stand elsewhere than usual, or are stretched      ten a second: a limb needs four letters a frame, a whole character about four thousand for three seconds */
var FACE = ["lid", "low", "arc", "shift", "teeth", "up", "tilt", "upR", "tiltR", "gx", "gy", "big", "curve", "open", "wide", "o", "skew", "jaw", "spark", "blush", "hx", "hy", "hz", "talk", "keen"];
var FACE0 = { arc: .3, curve: 1, wide: 1, blush: 1 };
function w16(o, x){ x = Math.max(-32768, Math.min(32767, Math.round(x))); o.push(x & 255, x >> 8 & 255); }
function r16(b, i){ var x = b[i] | b[i + 1] << 8; return x > 32767 ? x - 65536 : x; }
/* a turn in four bytes: which of its four numbers is the largest, and the other three, ten bits each */
function wq(o, q){
  var l = Math.hypot(q[0], q[1], q[2], q[3]) || 1, k = 0, i, v = 0, n = [], s; for (i = 1; i < 4; i++) if (Math.abs(q[i]) > Math.abs(q[k])) k = i; s = q[k] < 0 ? -1 : 1;
  for (i = 0; i < 4; i++) if (i !== k) n.push(Math.max(0, Math.min(1023, Math.round((q[i] / l * s / Math.SQRT1_2 + 1) * 511.5)))); v = k * 1073741824 + n[0] * 1048576 + n[1] * 1024 + n[2]; o.push(v % 256, Math.floor(v / 256) % 256, Math.floor(v / 65536) % 256, Math.floor(v / 16777216));
}
function rq(b, i){ var v = b[i] + b[i + 1] * 256 + b[i + 2] * 65536 + b[i + 3] * 16777216, k = Math.floor(v / 1073741824), n = [Math.floor(v / 1048576) % 1024, Math.floor(v / 1024) % 1024, v % 1024].map(function(x){ return (x / 511.5 - 1) * Math.SQRT1_2; }), q = [], j = 0, r = 0; n.forEach(function(x){ r += x * x; }); for (var m = 0; m < 4; m++) q.push(m === k ? Math.sqrt(Math.max(0, 1 - r)) : n[j++]); return q; }
function b64(b){ var s = ""; for (var i = 0; i < b.length; i += 8192) s += String.fromCharCode.apply(null, b.subarray ? b.subarray(i, i + 8192) : b.slice(i, i + 8192)); return root.btoa(s); }
function un64(s){ var t = root.atob(s), b = new Uint8Array(t.length); for (var i = 0; i < t.length; i++) b[i] = t.charCodeAt(i); return b; }
var BONE = /^[a-zA-Z][a-zA-Z0-9]{0,15}$/;
function pack(F){
  var names = Object.keys(F[0].b), t = {}, k = {}, face = FACE.filter(function(n){ return F.some(function(f){ return Math.abs((f.f[n] || 0) - (FACE0[n] || 0)) > .004; }); }), o = [], put = function(L){ o.push(L.length); L.forEach(function(n){ o.push(n); }); };
  F.forEach(function(f){ for (var n in f.t) t[n] = 1; for (n in f.k) k[n] = 1; }); t = Object.keys(t).filter(function(n){ return names.indexOf(n) >= 0; }); k = Object.keys(k).filter(function(n){ return names.indexOf(n) >= 0; });
  var head = names.join(" "); o.push(1, F.length, head.length); for (var i = 0; i < head.length; i++) o.push(head.charCodeAt(i)); put(t.map(function(n){ return names.indexOf(n); })); put(k.map(function(n){ return names.indexOf(n); })); put(face.map(function(n){ return FACE.indexOf(n); }));
  F.forEach(function(f){
    f.p.forEach(function(x){ w16(o, x * 200); }); wq(o, f.r); w16(o, f.s * 4096); w16(o, f.g[0] * 4096); w16(o, f.g[1] * 4096); names.forEach(function(n){ wq(o, f.b[n]); });
    t.forEach(function(n){ (f.t[n] || [0, 0, 0]).forEach(function(x){ w16(o, x * 8000); }); }); k.forEach(function(n){ (f.k[n] || [1, 1, 1]).forEach(function(x){ w16(o, x * 8000); }); }); face.forEach(function(n){ w16(o, (f.f[n] === undefined ? FACE0[n] || 0 : f.f[n]) * 8000); });
  });
  return b64(new Uint8Array(o));
}
function unpack(s){
  var b; try { b = un64(s); } catch (e){ return null; } if (b.length < 8 || b[0] !== 1) return null;
  var i = 3 + b[2], N = b[1], names = String.fromCharCode.apply(null, b.subarray(3, i)).split(" "), list = function(max){ var n = b[i++], L = []; for (var j = 0; j < n; j++) L.push(b[i++]); return L.every(function(x){ return x < max; }) ? L : null; };
  if (!N || N > FRAMES || names.length > 40 || !names.every(function(n){ return BONE.test(n); })) return null; var t = list(names.length), k = t && list(names.length), f = k && list(FACE.length); if (!f) return null;
  var size = 16 + names.length * 4 + (t.length + k.length) * 6 + f.length * 2; if (b.length !== i + size * N) return null;
  var F = [], three = function(d){ var L = [r16(b, i) / d, r16(b, i + 2) / d, r16(b, i + 4) / d]; i += 6; return L; };
  for (var n = 0; n < N; n++){ var o = { p: three(200), r: rq(b, i), b: {}, t: {}, k: {}, f: {} }; i += 4; o.s = r16(b, i) / 4096; o.g = [r16(b, i + 2) / 4096, r16(b, i + 4) / 4096]; i += 6; if (o.s < .2 || o.s > 3) return null;
    names.forEach(function(x){ o.b[x] = rq(b, i); i += 4; }); t.forEach(function(x){ o.t[names[x]] = three(8000); }); k.forEach(function(x){ o.k[names[x]] = three(8000); }); f.forEach(function(x){ o.f[FACE[x]] = r16(b, i) / 8000; i += 2; }); F.push(o); }
  return F;
}

/* ---------- a recipe as one line: for a file, and for a friend's page ---------- */
function through(b, T, how, most){
  var r = new Blob([b]).stream().pipeThrough(new root[T](how)).getReader(), L = [], n = 0;
  return (function next(){ return r.read().then(function(x){ if (x.done){ var o = new Uint8Array(n), i = 0; L.forEach(function(p){ o.set(p, i); i += p.length; }); return o; } n += x.value.length; if (n > most){ r.cancel().catch(function(){}); throw new Error("too large"); } L.push(x.value); return next(); }); })();
}
var CAN = typeof root.CompressionStream === "function" && typeof root.DecompressionStream === "function";
function text(x, small){      // small: the last frame alone, for a room with many in it
  var o = JSON.parse(JSON.stringify(x)); delete o.names; if (small){ o.n = 1; o.who.forEach(function(p){ p.m = pack(unpack(p.m).slice(-1)); }); } var s = JSON.stringify(o);
  return CAN ? through(new TextEncoder().encode(s), "CompressionStream", "deflate-raw", LINE).then(function(b){ return "1" + b64(b); }) : Promise.resolve("0" + b64(new TextEncoder().encode(s)));
}
function read(s){
  if (typeof s !== "string" || s.length > LINE || !/^[01][A-Za-z0-9+\/]+={0,2}$/.test(s)) return Promise.resolve(null); var b; try { b = un64(s.slice(1)); } catch (e){ return Promise.resolve(null); }
  return (s[0] === "0" ? Promise.resolve(b) : CAN ? through(b, "DecompressionStream", "deflate-raw", LINE * 2) : Promise.reject()).then(function(u){ return clean(JSON.parse(new TextDecoder().decode(u))); }).catch(function(){ return null; });
}

/* ---------- the recipe inside its own picture ----------
   An exported photo is an ordinary .jpg: Google Drive, the gallery and everybody's computer show it. Its recipe lies in it where a jpeg keeps notes for
   programs (APP15, "13PAGES"), in pieces of 60 KB. A chat that makes a picture smaller drops the notes: then it is a flat picture, no more */
var SIGN = [49, 51, 80, 65, 71, 69, 83, 0];
var jpeg = {
  put: function(b, line){
    if (b[0] !== 255 || b[1] !== 216) throw new Error("no jpeg"); var t = new TextEncoder().encode(line), n = Math.ceil(t.length / 60000), parts = [b.subarray(0, 2)];
    for (var i = 0; i < n; i++){ var p = t.subarray(i * 60000, (i + 1) * 60000), len = p.length + 12, h = new Uint8Array(14); h.set([255, 239, len >> 8, len & 255]); h.set(SIGN, 4); h.set([i, n], 12); parts.push(h, p); }
    parts.push(b.subarray(2)); var o = new Uint8Array(parts.reduce(function(a, p){ return a + p.length; }, 0)), at = 0; parts.forEach(function(p){ o.set(p, at); at += p.length; }); return o;
  },
  get: function(b){
    if (b.length < 4 || b[0] !== 255 || b[1] !== 216) return ""; var i = 2, L = [], n = 0;
    while (i + 4 <= b.length && b[i] === 255){ var m = b[i + 1], len = b[i + 2] << 8 | b[i + 3]; if (m === 218 || m === 217 || len < 2) break; if (m === 239 && len >= 12 && SIGN.every(function(x, j){ return b[i + 4 + j] === x; })){ var k = b[i + 12]; n = b[i + 13]; if (k < 32) L[k] = b.subarray(i + 14, i + 2 + len); } i += 2 + len; }
    if (!n || n > 32) return ""; var s = ""; for (var q = 0; q < n; q++){ if (!L[q]) return ""; s += new TextDecoder().decode(L[q]); } return s;
  }
};

/* ---------- many photos in one file ---------- */
var TABLE = null; function crc(b){ if (!TABLE){ TABLE = []; for (var n = 0; n < 256; n++){ var c = n; for (var k = 0; k < 8; k++) c = c & 1 ? 3988292384 ^ c >>> 1 : c >>> 1; TABLE[n] = c >>> 0; } } var r = 4294967295; for (var i = 0; i < b.length; i++) r = TABLE[(r ^ b[i]) & 255] ^ r >>> 8; return (r ^ 4294967295) >>> 0; }
var zip = {
  /* files: [{ name, bytes, at }]. A plain one, nothing squeezed: a jpeg gets no smaller */
  make: function(files){
    var out = [], dir = [], at = 0, le = function(x, n){ var o = []; for (var i = 0; i < n; i++){ o.push(x % 256); x = Math.floor(x / 256); } return o; };
    files.forEach(function(f){ var n = new TextEncoder().encode(f.name), d = new Date(f.at || Date.now()), c = crc(f.bytes), z = f.bytes.length, mid = le(2048, 2).concat(le(0, 2), le(d.getHours() << 11 | d.getMinutes() << 5 | d.getSeconds() >> 1, 2), le(Math.max(0, d.getFullYear() - 1980) << 9 | d.getMonth() + 1 << 5 | d.getDate(), 2), le(c, 4), le(z, 4), le(z, 4), le(n.length, 2), le(0, 2));
      out.push(new Uint8Array([80, 75, 3, 4, 20, 0].concat(mid)), n, f.bytes); dir.push(new Uint8Array([80, 75, 1, 2, 20, 0, 20, 0].concat(mid, le(0, 2), le(0, 2), le(0, 2), le(0, 4), le(at, 4))), n); at += 30 + n.length + z; });
    var size = dir.reduce(function(a, p){ return a + p.length; }, 0); return new Blob(out.concat(dir, [new Uint8Array([80, 75, 5, 6, 0, 0, 0, 0].concat(le(files.length, 2), le(files.length, 2), le(size, 4), le(at, 4), le(0, 2)))]), { type: "application/zip" });
  },
  /* the jpegs in it, by the list at its end; one that somebody's computer has squeezed again opens too */
  read: function(b){
    var v = new DataView(b.buffer, b.byteOffset, b.length), e = b.length - 22, L = []; while (e >= 0 && e > b.length - 66000 && v.getUint32(e, true) !== 101010256) e--; if (e < 0 || v.getUint32(e, true) !== 101010256) return Promise.resolve(null);
    var n = Math.min(3000, v.getUint16(e + 10, true)), i = v.getUint32(e + 16, true), go = Promise.resolve();
    for (var k = 0; k < n && i + 46 <= b.length && v.getUint32(i, true) === 33639248; k++){ (function(){
      var how = v.getUint16(i + 10, true), z = v.getUint32(i + 20, true), full = v.getUint32(i + 24, true), nl = v.getUint16(i + 28, true), at = v.getUint32(i + 42, true), name = new TextDecoder().decode(b.subarray(i + 46, i + 46 + nl)); i += 46 + nl + v.getUint16(i + 30, true) + v.getUint16(i + 32, true);
      if (!/\.jpe?g$/i.test(name) || /(^|\/)(\.|__MACOSX)/.test(name) || full > PIC || at + 30 > b.length || v.getUint32(at, true) !== 67324752) return; var s = at + 30 + v.getUint16(at + 26, true) + v.getUint16(at + 28, true), d = b.subarray(s, s + z); if (d.length !== z) return;
      if (how === 0) L.push(d); else if (how === 8 && CAN){ var j = L.length; L.push(null); go = go.then(function(){ return through(d, "DecompressionStream", "deflate-raw", PIC); }).then(function(u){ L[j] = u; }, function(){}); }
    })(); }
    return go.then(function(){ return L.filter(Boolean); });
  }
};

function when(at, ko, short){ var d = new Date(at), o = short ? { month: ko ? "long" : "short", day: "numeric" } : { year: "numeric", month: ko ? "long" : "short", day: "numeric" }; if (short && d.getFullYear() !== new Date().getFullYear()) o.year = "numeric"; return d.toLocaleDateString(ko ? "ko-KR" : "en-AU", o); }
function called(x, ko){ return PLACES[x.in].name(x, ko); }
root.TPPhoto = { V: V, HZ: HZ, SEC: SEC, FRAMES: FRAMES, PIC: PIC, AVATARS: AVATARS, HOMES: HOMES, WHO: WHO, FACE: FACE, FACE0: FACE0, id: id, clean: clean, look: look, place: function(k, p){ PLACES[k] = p; }, pack: pack, unpack: unpack, text: text, read: read, jpeg: jpeg, zip: zip, when: when, called: called, /* a photo that is a picture and nothing to step into */ flat: function(r){ return !!PLACES[r.in].flat; }, b64: b64, un64: un64 };
if (typeof module !== "undefined" && module.exports) module.exports = root.TPPhoto;
})(typeof window !== "undefined" ? window : globalThis);
