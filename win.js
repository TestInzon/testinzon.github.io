/* win.js · celebrate the wins heavily: a page of the 13 pages and its piece, won in the world, and a lighter touch for every other win
   ─────────────────────────────────────────────────────────────────
   The owner, 1 Jan 2027: "make epic celebration when user wins the verse and the item! This is the mindset -- celebrate the wins heavily!"
     S.win = TPWin({ V, host, ver, calm, lang, near, play, clip, net(what, x), name(id), dress(look), look(piece), cheer(id) })      square.js
        .ready()          its picture is fetched: a verse has just been opened
        .page({ place, ref, full, name, piece, at, M, from })   the whole show; without a piece and with no: the book is full from reciting at the great door (hall-door.js). false: it isn't ready, whoever called shows the small window as before (world-verse.js, sealed)
        .small({ much, say, sound })    light, paper and a cheer where one stands, for the other wins: much 1 or 2, say: [title, line] in the language of now
        .told(id, at, x)  a friend near by has won: seen from where I stand, heard the softer the farther      .busy  the camera is with the show      .skip()      .end()
   Which one: the very first page has the long one, every further one a short one, the thirteenth the biggest: the pages become the book, and the book opens (win3d.js, TIME).
   A tap, a key or a step ends it for the one who plays: the camera is back at once, the piece is on, and light and paper go on round them while they walk. Nobody waits for it: page and piece are in
   the account before it begins. Not a menu: nothing lies over the world but a few words and "Skip". Checked by tests/win.mjs and tests/check-v2-win.js */
(function(root){
"use strict";
var W = {
  sealed: ["Sealed!", "인 쳤어요!"], page: ["Page {n} is yours!", "{n} 번째 장을 받았어요!"], count: ["{c} of 13 pages", "13장 중 {c}장"], piece: ["It’s yours, and you’re wearing it!", "이제 내 거예요. 바로 해 봤어요!"], skip: ["Skip", "건너뛰기"],
  all: ["All 13 pages!", "13장을 모두 모았어요!"], allP: ["Your book is complete", "책이 완성됐어요"], hall: ["Stamp’s hall is open!", "인쳐라 전당이 열렸어요!"], hallP: ["Twelve golden blessings wait for you on the Mountain", "산 위에서 열두 가지 황금 복이 기다려요"],
  book: ["Your pages are in My book, in the bag.", "받은 장은 가방 속 ‘나의 책’에 있어요."], friend: ["{name} won page {n} of 13!", "{name}님이 13장 중 {n} 번째 장을 받았어요!"], friendAll: ["{name} has all 13 pages!", "{name}님이 13장을 모두 모았어요!"], cheer: ["Cheer for {name}", "{name}님 축하하기"] };
var NTH = ["첫", "두", "세", "네", "다섯", "여섯", "일곱", "여덟", "아홉", "열", "열한", "열두", "열세"];
/* how the show begins: the first page long, the last one biggest, the others short */
function kindOf(count, full){ return full ? "next" : count >= 13 ? "all" : count <= 1 ? "first" : "next"; }
/* for the others near by: which page, which ones are mine with it (thirteen bits), which show */
function write(no, have, kind){ var m = 0; have.forEach(function(h, i){ if (h) m |= 1 << i; }); return no + "." + m.toString(36) + "." + kind.charAt(0); }
function read(x){ var a = String(x).split("."), no = +a[0], m = parseInt(a[1], 36), k = { f: "first", n: "next", a: "all" }[a[2]]; if (!(no >= 1 && no <= 13 && no % 1 === 0) || !(m >= 0 && m < 8192) || !k) return null; m |= 1 << no - 1; var have = []; for (var i = 0; i < 13; i++) have.push(!!(m >> i & 1)); return { no: no, have: have, kind: k }; }
/* from where the show is seen: free ground between the eye and them, whoever gives the page beside them in the picture. ways: how free each of them is, 0 to 1 */
function side(ways, giver){ var best = 0, most = -1e9; ways.forEach(function(w, i){ var q = i / ways.length * Math.PI * 2, s = w * 10 - (giver === null ? 0 : Math.abs(Math.cos(q - giver)) * 2.2); if (s > most){ most = s; best = q; } }); return best; }
root.TPWinCore = { W: W, kindOf: kindOf, write: write, read: read, side: side }; if (typeof document === "undefined") return;

root.TPWin = function(o){
  var V = o.V, D = null, going = null, dead = false, N = null, el = null, el_ = {}, T_ = 0;
  function ko(){ return o.lang() === "ko"; }
  function t(k, p){ return W[k][ko() ? 1 : 0].replace(/\{(\w+)\}/g, function(m, x){ return p && p[x] !== undefined ? p[x] : m; }); }
  function nth(n){ return ko() ? NTH[n - 1] : n; }
  function calm(){ return !!(o.calm === true || typeof o.calm === "function" && o.calm()); }
  function ready(){ if (D || going || dead) return going || Promise.resolve(D); if (root.TPSfx && TPSfx.preloadClips) TPSfx.preloadClips(["fanfare", "cheer", "k-boom", "i3-rise"]); return going = import("./win3d.js" + o.ver).then(function(m){ going = null; if (dead) return null; D = m.wins({ V: V, light: V.light, calm: calm() }); return D; }, function(e){ going = null; console.warn("win", e); return null; }); }
  function build(){
    if (el) return; el = document.createElement("div"); el.className = "wn"; el.hidden = true; el.innerHTML = '<div class="wn-say" role="status" aria-live="polite"><b></b><span></span></div><button type="button" class="wn-skip"></button>'; o.host.appendChild(el); el_.say = el.firstChild; el_.b = el_.say.firstChild; el_.s = el_.say.lastChild; el_.skip = el.lastChild;
    el_.skip.addEventListener("click", function(ev){ ev.stopPropagation(); skip(); });
  }
  function say(a, b, big){ if (!el) return; el_.say.classList.remove("is-in"); void el_.say.offsetWidth; el_.b.textContent = a; el_.s.textContent = b || ""; el_.s.hidden = !b; el_.say.classList.toggle("is-big", !!big); el_.say.classList.add("is-in"); }
  function hush(){ if (el_.say) el_.say.classList.remove("is-in"); }
  /* ── the eye ── before them, a little low, slowly round; near for the moment the piece appears */
  function ways(m, far){
    var L = [], y = V.map.height(m.x, m.z); for (var i = 0; i < 24; i++){ var q = i / 24 * Math.PI * 2, n = Math.sin(q), c = Math.cos(q), ok = 1; for (var r = .7; r < far + .6 && ok === 1; r += .35) for (var s = -.55; s < .6; s += .55){ var x = m.x + n * r + c * s, z = m.z + c * r - n * s; if (!V.map.free(x, z) || V.ground.tall(x, z) > y + 1.0 + r * .10 || Math.abs(V.map.height(x, z) - y) > 1.0 + r * .25){ ok = Math.min(.9, r / far); break; } }
      for (r = .5; r < 1.3; r += .4) for (s = -1.3; s < 1.4; s += .65) if (V.ground.tall(m.x - n * r + c * s, m.z - c * r - n * s) > y + 1.1) ok -= .05; L.push(ok); } return L;
  }
  function fit(){ var h = o.host, a = Math.max(.3, h.clientWidth / Math.max(1, h.clientHeight)), k = Math.tan(V.cam.fov * Math.PI / 360); return Math.max((4.4 + over() * 1.25) / (2 * k), 3.55 / (2 * k * a)); }
  function over(){ return Math.max(0, (V.G.me && V.G.me.tall || 1.25) - 1.25); }      // a kangaroo's ears: the page over them stays in the picture too
  function film(){
    var m = V.G.me, d = Math.min(9.4, fit()), g = N.giver, L = ways(m, d), q = N.q = side(L, g ? Math.atan2(g[0] - m.x, g[1] - m.z) : null), K = V.look, free = 0, tall = m.tall || 1.25; L.forEach(function(w){ if (w > free) free = w; }); d *= free < 1 ? Math.max(.55, free) : 1; N.d = d;
    N.s.q = q; if (!m.riding) V.G.to(m.x, m.z, q); if (calm()) return; K.in = 0; K.from = K.was = K.left = null; N.had = K.view || null; var up = o.host.clientHeight > o.host.clientWidth, s = N.s, T = s.T;
    N.view = K.view = function view(){ if (!N || N.view !== view) return null; var e = s.t, near = Math.max(0, Math.min(1, (e - T.ball) / (T.pop - T.ball))), far = Math.max(0, Math.min(1, (e - T.pop - .5) / 1.5)), k = near * near * (3 - 2 * near) * (1 - far * far * (3 - 2 * far)) * (T.open ? .25 : 1) /* the book stays in the picture */, big = T.open ? Math.max(0, Math.min(1, (e - T.book) / 1)) * .10 : 0, r = d * (1 - .25 * k + big - .02 * Math.min(4, Math.max(0, e - T.pop - 2))), a = q + (e - T.fly) * .035 + .10 * k, y = V.map.height(m.x, m.z) + (m.y > V.map.height(m.x, m.z) + .3 ? m.y - V.map.height(m.x, m.z) : 0), shake = e > T.pop && e < T.pop + .4 ? Math.sin(e * 70) * .035 * (1 - (e - T.pop) / .4) : 0;
      var mid = tall * .50 * k + ((up ? 1.45 : 1.27) + over() * .5) * (1 - k); return { eye: [m.x + Math.sin(a) * r, Math.max(y + 1.05 + .25 * (1 - k) + shake, V.map.height(m.x + Math.sin(a) * r, m.z + Math.cos(a) * r) + .45), m.z + Math.cos(a) * r], at: [m.x, y + mid + shake, m.z] }; };
  }
  function free(){ if (!N || N.free) return; N.free = true; var K = V.look; if (N.view && K.view === N.view) K.view = N.had; N.view = null; o.host.classList.remove("wn-on"); hush(); if (el) el_.skip.hidden = true; root.removeEventListener("keydown", key, true); o.host.removeEventListener("pointerdown", tap, true); if (N.ok) N.ok(true); if (o.held) o.held(false); }
  function tap(ev){ if (ev.target.closest && ev.target.closest(".wn-skip")) return; if (N && N.s.t < .6) return; ev.preventDefault(); ev.stopPropagation(); skip(); }
  function key(ev){ if (/^(Shift|Control|Alt|Meta)/.test(ev.key) || ev.repeat || N && N.s.t < .6) return; if (ev.key === "Escape" || ev.key === " " || ev.key === "Enter"){ ev.preventDefault(); ev.stopPropagation(); } skip(); }
  function skip(){ if (!N || N.free) return; N.cut = true; N.s.skip(); free(); }

  /* ── a page and its piece ── */
  function page(x){
    if (dead || !D || N && !N.over || !V.G.me) return false; build(); var C = root.TPWorldCore, no = x.no || C.ROAD.indexOf(x.place) + 1, P = TPWorld.pages(), have = C.ROAD.map(function(p, i){ return P.indexOf(p) >= 0 || i === no - 1; }), count = have.filter(Boolean).length, kind = calm() ? "next" : kindOf(count, x.full), me = function(){ return V.G.me; };
    var s = D.page({ who: me, no: no, have: have, from: x.from, by: x.at, q: 0, kind: kind }); if (s.over) return false; N = { s: s, x: x, no: no, count: count, kind: kind, giver: x.at, done: {} }; s.boom = function(){ o.clip("k-boom", { gain: .16 }); };
    if (o.held) o.held(true); el.hidden = false; el.className = "wn is-" + kind; el_.skip.textContent = t("skip"); el_.skip.hidden = true; if (!calm()){ o.host.classList.add("wn-on"); root.addEventListener("keydown", key, true); o.host.addEventListener("pointerdown", tap, true); }
    o.net("win", write(no, have, kind)); o.clip("i3-rise", { gain: .34 }); var mine = N; return new Promise(function(ok){ mine.ok = ok; });
  }
  function put(){      // the piece comes on inside the light: it waits for it, three seconds at most
    var n = N; n.s.hold(true); var w; try { w = o.dress(n.x.piece); } catch(e){ w = null; } Promise.race([Promise.resolve(w), new Promise(function(f){ setTimeout(f, 2800); })]).then(function(){ n.s.hold(false); }, function(){ n.s.hold(false); });
  }
  function once(k, at, f){ if (N && !N.done[k] && N.s.t >= at){ N.done[k] = true; f(); } }
  function walk(){
    if (!N.lens){ N.lens = true; film(); } /* one picture later: the talk has given the camera back by then, to whoever had it before (float.js) */ var n = N, s = n.s, T = s.T, x = n.x, loud = !n.cut; if (s.over){ free(); n.over = true; N = null; if (el) el.hidden = true; if (n.kind === "first") o.near.say(W.book, { of: "win", ms: 4200 }); if (n.kind === "all") o.near.say(W.hallP, { of: "win", ms: 6500, rank: 1 }); return; }
    if (!n.free && V.G.me && V.G.me.going && s.t > .9) skip();
    once("skip", 1.2, function(){ if (!n.free && !calm()) el_.skip.hidden = false; });
    once("seal", T.seal, function(){ if (!loud) return; o.play("stSeal"); say(t("sealed"), x.ref || ""); });
    once("slot", T.slot, function(){ if (!loud || n.x.full) return; o.play("milestone"); say(t("page", { n: nth(n.no) }), t("count", { c: n.count })); });
    if (T.open){ for (var i = 0; i < 6; i++) (function(i){ once("tick" + i, T.book + .25 + i * .30, function(){ if (loud) if (i < 5) o.play("sense" + (i + 1)); }); })(i); once("shut", T.shut, function(){ if (loud) o.play("stSeal"); }); once("open", T.open, function(){ if (!loud) return; o.clip("hs-grand", { gain: .62 }); o.clip("k-boom", { gain: .5 }); say(t("all"), t("allP"), true); cheer(); }); }
    once("put", T.pop - .12 /* where the light is brightest: nobody sees it before its name */, function(){ if (n.x.piece) put(); }); once("ball", T.ball, function(){ if (loud && !T.open) o.clip("i3-rise", { gain: .26, rate: 1.25 }); });
    once("pop", T.pop, function(){ o.clip("k-boom", { gain: .42 }); o.clip("fanfare", { gain: n.cut ? .35 : .62 }); setTimeout(function(){ if (!dead) o.clip("cheer", { gain: n.cut ? .22 : .42 }); }, 380); if (!n.cut) say(x.piece ? x.name : t("hall"), t(x.piece ? "piece" : "hallP")); cheer(); if (x.M) x.M.glad(); });
    if (T.open && x.piece) once("hall", T.pop + 2.5, function(){ if (!n.cut) say(t("hall"), t("hallP")); }); /* round once, for what is worn on the back is seen only from there */
    var turn = T.pop + (n.kind === "next" ? .55 : .95), m = V.G.me; once("turn", turn, function(){ if (x.piece && !n.cut && !n.free && m && !m.riding){ V.G.stop(m.id); V.G.to(m.x, m.z, n.q + Math.PI * .98); } }); once("front", turn + 1.25, function(){ if (!n.cut && !n.free && m && !m.riding){ V.G.to(m.x, m.z, n.q); } }); once("again", turn + 1.75, function(){ if (!n.cut) cheer(); }); once("free", T.free, free);
  }
  function cheer(){ var m = V.G.me; if (m && !m.riding && !m.wet) V.G.do(m.id, "cheer", o.now()); }

  /* ── the others ── */
  var F = {}; function told(id, at, x){
    var e = read(x), p = V.G.people.get(id), m = V.G.me; if (!e || !p || !m || Math.abs(o.now() - at) > 9000) return; var d = Math.hypot(p.x - m.x, p.z - m.z); if (d > 150) return;
    ready().then(function(D_){ if (!D_ || dead || !V.G.people.get(id)) return; var who = function(){ return V.G.people.get(id); }, s = D_.page({ who: who, no: e.no, have: e.have, kind: e.kind, from: null }), name = o.name(id) || ""; if (s.over) return; F[id] = { s: s, e: e, name: name, done: {} }; });
  }
  function friends(){
    for (var id in F) (function(id){ var f = F[id], s = f.s, T = s.T, p = V.G.people.get(id), m = V.G.me; if (s.over || !p || !m){ o.near.drop("win:" + id); delete F[id]; return; } var d = Math.hypot(p.x - m.x, p.z - m.z), k = Math.max(0, 1 - d / 60); if (!f.done.say && s.t > T.slot){ f.done.say = 1; if (d < 60 && f.name){ var w = f.e.kind === "all" ? W.friendAll : W.friend; o.near.say([0, 1].map(function(i){ return w[i].replace("{name}", f.name).replace("{n}", i ? NTH[f.e.no - 1] : f.e.no); }), { of: "win:" + id, ms: 5200 }); } }
      if (!f.done.pop && s.t > T.pop){ f.done.pop = 1; if (!p.riding) V.G.do(id, "cheer", o.now()); if (k > 0 && !(N && !N.free)){ o.clip("fanfare", { gain: .34 * k }); o.clip("cheer", { gain: .22 * k }); }
        if (d < 30 && o.cheer && f.name) o.near.add({ id: "win:" + id, at: function(){ var q = V.G.people.get(id); return q ? [q.x, q.z] : [1e6, 1e6]; }, r: 14, icon: "heart", word: [W.cheer[0].replace("{name}", f.name), W.cheer[1].replace("{name}", f.name)], go: function(){ o.near.drop("win:" + id); o.cheer(id); } }); } })(id);
  }

  /* ── every other win ── */
  function small(x){ x = x || {}; if (dead || !V.G.me || N && !N.free) return; var go = function(){ if (!D || dead) return; D.small({ who: function(){ return V.G.me; }, much: x.much || 1 }); if (!x.still && (!o.hands || o.hands())) cheer(); /* who has a rod, a wheel or a wall in their hands keeps it: the light is enough (world-may.js) */ }; if (x.sound !== "") o.play(x.sound || "milestone"); if (x.much > 1) o.clip("cheer", { gain: .26 }); if (D) go(); else ready().then(go);
    if (x.say){ build(); el.hidden = false; el.className = "wn is-small"; el_.skip.hidden = true; say(x.say[0], x.say[1]); T_ = 2.8 + (x.much > 1 ? .8 : 0); } if (x.tell) o.net("cheer", ""); }

  /* whatever is won out here says so in one line: document.dispatchEvent(new CustomEvent("tp-win", { detail: { much: 1 or 2, still: true where they have their hands full } })) */
  function heard(ev){ var d = ev.detail || {}; if (!dead && V.G.me) small({ much: d.much, still: d.still, sound: d.sound === undefined ? "milestone" : d.sound, say: d.say }); } document.addEventListener("tp-win", heard);
  function step(dt){ if (dead) return; if (D) D.step(dt); if (N) walk(); friends(); if (T_ > 0 && (T_ -= dt) <= 0 && !N){ hush(); setTimeout(function(){ if (!N && T_ <= 0 && el) el.hidden = true; }, 350); } }
  V.also.push(step);
  return { ready: ready, get can(){ return !!D && !(N && !N.over); }, page: page, hold: function(yes){ if (o.held) o.held(!!yes); }, small: small, told: told, skip: skip, get stage(){ var m = V.G.me; return N && !N.free && N.d && m ? { x: m.x, z: m.z, q: N.q, d: N.d } : null; }, get busy(){ return !!(N && !N.free); }, /* any win is being celebrated just now, a small one too: nobody near waves or calls into it */ get lively(){ return !!(N && !N.over || D && D.all && D.all.length); }, get now(){ return N; }, get world(){ return D; }, end: function(){ dead = true; document.removeEventListener("tp-win", heard); if (N){ free(); } var i = V.also.indexOf(step); if (i >= 0) V.also.splice(i, 1); if (D) D.end(); if (el) el.remove(); o.host.classList.remove("wn-on"); } };
};
})(typeof window !== "undefined" ? window : globalThis);
