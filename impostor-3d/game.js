/* impostor-3d/game.js — Impostor as a directed show: joins the 3D film (film.js) to the real rounds.
   The owner, 25 Dec 2026: "3D camera direction, so it feels like you're watching like a proper game, like a
   directed TV show"; the players "vote which environment", with "a live preview of that environment"; and
   "neither face nor body language" may give the impostor away.

   The page stays in charge. This file listens to the room and to the "imp:moment" events, turns them into
   the film's list of moments, and shows the picture: in a window at the top of the room, and across the whole
   screen behind the scenes of impostor-cine.js. Nothing waits for it.
     · Who the impostor is reaches the film only from the moment the page says it to everyone.
     · The place: each player's vote is imp/placeVotes/<pid>. The most votes win; a tie is drawn from the room's
       code and the round's number, so every device draws the same one without another write.
     · Three strengths: full, light (no shadows or ink lines), and stills (one picture a shot). It steps down
       by itself when a device can't keep up, and with no WebGL at all the game is as it was before.
     · Everything heavy (three.js, the film, the sounds) loads only once somebody is in a room. */
const $ = id => document.getElementById(id), q = new URLSearchParams(location.search), VER = new URL(import.meta.url).search;
const ORDER = ['dolphin', 'wombat', 'turtle', 'cockatoo', 'koala', 'platypus', 'kookaburra', 'kangaroo', 'wallaby', 'magpie']; // as in kit.js
export const PLACES = ['study', 'village', 'library', 'train', 'lodge', 'bridge', 'camp'];
/* The same room with nobody in it, by day and by night, wide and upright (v2.659.0): where no film is, it stands behind the full screen scenes and at the top of
   the round. Which one goes by the part of the round alone, the same for everybody. */
const view = (id, day, tall) => `assets/places/${id}-${day ? 'day' : 'night'}${tall ? '-tall' : ''}.webp${VER}`, BY_DAY = { clues: 1, reveal: 1, debate: 1, results: 1 };
const thumb = id => `assets/places/${id}.webp${VER}`;
const T = (k, p) => RRG.t(k, p), esc = s => escapeHTML(s), still = () => impReducedMotion(), name = pid => impPlayerName(impState.room, pid), named = pid => impNameHTML(impState.room, pid);   // named: with the small robot beside a bot's
const now = () => (impNowMs() - base) / 1000; let base = 0;

/* ---------- strength ---------- */
const FULL = 2, LIGHT = 1, STILLS = 0, OFF = -1, KEY = 'tp_imp3d';
const forced = { full: FULL, light: LIGHT, stills: STILLS, off: OFF }[q.get('film')];
const held = () => !!(window.TPGL.held && window.TPGL.held()); let byChip = false;
function firstLevel() {
  if (forced !== undefined) return forced;
  if (twoD()) return STILLS;
  if (window.TPGL.eased && window.TPGL.can(true)) { if (held()) return FULL; if (window.TPGL.eased() >= 5) return LIGHT; }   // what was picked in Settings, or what this device settled at (TPGL)
  try { const s = JSON.parse(localStorage.getItem(KEY) || 'null'); if (s && Date.now() - s.at < 14 * 864e5) return s.level; } catch (e) {}
  if (window.TPGL.can(true)) return (navigator.deviceMemory && navigator.deviceMemory <= 3) || (navigator.hardwareConcurrency || 8) <= 2 ? LIGHT : FULL;
  return window.TPGL.can() ? STILLS : OFF;
}
let level = OFF; const twoD = () => !!(window.TPGL.flat && window.TPGL.flat()) && forced === undefined;      // Ultra low (v2.659.0): no film; the vote for the place and its pictures stay
function step(to, why) { level = to; if (forced === undefined) try { localStorage.setItem(KEY, JSON.stringify({ level, at: Date.now(), why })); } catch (e) {} }

/* ---------- the places and the votes ---------- */
const hash = s => { let h = 2166136261; for (let i = 0; i < s.length; i++) h = Math.imul(h ^ s.charCodeAt(i), 16777619); return (h ^ (h >>> 13)) >>> 0; };
export function countPlaces(votes, who, places = PLACES) { const n = {}; for (const p of places) n[p] = []; for (const pid of who) { const v = (votes || {})[pid]; if (n[v]) n[v].push(pid); } return n; }
export function drawPlace(votes, who, code, round, places = PLACES) {
  const n = countPlaces(votes, who, places), most = Math.max(...places.map(p => n[p].length)), tied = places.filter(p => n[p].length === most);
  return { id: tied[hash(code + ':' + round) % tied.length], tied: most && tied.length > 1 ? tied : null };
}
const inRoom = room => Object.keys(room.players || {}).filter(pid => !room.players[pid].isBot);
function roundPlace(room) { const imp = room.imp || {}, who = Object.keys(imp.names || {}); return drawPlace(imp.placeVotes, who.length ? who : inRoom(room), impState.code, room.round || 0); }

/* ---------- the page: a window in the room, and the whole screen behind a scene ---------- */
let win, full, holder, cv, cap, tags, bands, plate;
function dom() {
  if (win) return;
  win = document.createElement('div'); win.id = 'imp3d'; win.hidden = true;
  win.innerHTML = '<div class="i3-win"><img class="i3-still" alt="" decoding="async"><div class="i3-view"></div></div><div class="i3-vote" id="imp3dVote"><p class="i3-ask" id="imp3dAsk"></p><div class="i3-places" role="group" aria-labelledby="imp3dAsk"></div></div>';
  home(true);
  full = document.createElement('div'); full.id = 'imp3dFull'; full.hidden = true; full.setAttribute('aria-hidden', 'true'); full.innerHTML = '<img class="i3-still" alt=""><div class="i3-view"></div>'; document.body.appendChild(full);
  holder = document.createElement('div'); holder.className = 'i3-film'; holder.setAttribute('aria-hidden', 'true');
  holder.innerHTML = '<div class="i3-canvas"></div><div class="i3-bands"></div><div class="i3-tags"></div><div class="i3-plate"></div><div class="i3-cap"><b></b><q></q><small></small></div>';
  [, bands, tags, plate, cap] = holder.children; win.querySelector('.i3-view').appendChild(holder);
  if (window.ResizeObserver) new ResizeObserver(boxed).observe(holder);
  win.querySelector('.i3-places').addEventListener('click', e => { const b = e.target.closest('[data-place]'); if (b) vote(b.dataset.place); });
  if (window.TPRow) TPRow.mind(win.querySelector('.i3-places'), { on: '.mine, .leads' }); // seven of them: on a phone the row goes on to the side
  if (window.IntersectionObserver) new IntersectionObserver(es => { seen = es[es.length - 1].isIntersecting; }, { rootMargin: '80px' }).observe(win.querySelector('.i3-win'));
}
/* in the lobby it stands between the title and the players, in a round at the top of the round */
function home(lobby) { const p = lobby ? document.querySelector('#lobbyPanel .lv3-players') : $('impRoundPanel'); if (!p) return; if (lobby ? win.nextElementSibling !== p : win.parentNode !== p) lobby ? p.before(win) : p.prepend(win); win.classList.toggle('in-lobby', lobby); }
let seen = true;
function vote(id) {
  const room = impState.room; if (!room || room.status !== 'lobby' || !impState.roomRef) return;
  mine = id; if (window.ImpCine) ImpCine.sfx('ready');
  impState.roomRef.child('imp/placeVotes/' + impState.playerId).set(id).catch(() => {}); // the picture changes at once, the count when the room has it
  lobby(impState.room);
}
let mine = '';
function drawVotes(room) {
  const lob = room.status === 'lobby', box = win.querySelector('.i3-vote'); box.hidden = !lob; if (!lob) return;
  const by = countPlaces((room.imp || {}).placeVotes, inRoom(room)), my = ((room.imp || {}).placeVotes || {})[impState.playerId] || mine;
  const top = PLACES.slice().sort((a, b) => by[b].length - by[a].length).find(id => by[id].length); // nothing chosen yet: the one most people want is in view
  $('imp3dAsk').textContent = T(my ? 'imp3d.voted' : 'imp3d.ask');
  const html = PLACES.map(id => `<button type="button" data-place="${id}" class="i3-place${id === my ? ' mine' : !my && id === top ? ' leads' : ''}" aria-pressed="${id === my}"><img src="${thumb(id)}" width="320" height="180" alt="" loading="lazy" decoding="async"><b>${esc(T('imp3d.' + id))}</b><span class="i3-n" aria-label="${esc(T('imp3d.votes', { n: by[id].length }))}">${by[id].slice(0, 3).map(pid => avatarHTML(room.players[pid])).join('')}${by[id].length ? `<i>${by[id].length}</i>` : ''}</span></button>`).join('');
  const g = win.querySelector('.i3-places'); if (g.dataset.html !== html) { const f = document.activeElement && document.activeElement.dataset && document.activeElement.dataset.place; g.innerHTML = html; g.dataset.html = html; if (f) { const b = g.querySelector(`[data-place="${f}"]`); if (b) b.focus({ preventScroll: true }); } }
}

/* ---------- the film ---------- */
let mod = null, loading = null, F = null, have = '', want = null, cast = [], marks = [], timer = 0;
function load() {
  if (loading) return loading;
  // the comic letters are the page's own (impostor.html loads them)
  loading = Promise.all([import('./film.js'), import('./kit.js'), Promise.race([Promise.all([document.fonts.load('40px Bangers'), document.fonts.load('40px "Black Han Sans"', '임포스터')]), new Promise(r => setTimeout(r, 2500))]).catch(() => {})])
    .then(([f, k]) => { mod = { ...f, setQuality: k.setQuality }; if (want) build(want); }).catch(e => { loading = null; fault(e); });
  return loading;
}
const castOf = (room, ids) => ids.map(pid => ({ pid, c: Math.max(0, ORDER.indexOf((room.players[pid] || {}).avatarId || seenAvatar[pid])), look: (room.players[pid] || {}).look || null })); const seenAvatar = {};
const keyOf = w => [w.place, w.cast.map(x => x.c + x.pid + JSON.stringify([(x.look || {}).col, (x.look || {}).eye, (x.look || {}).acc, (x.look || {}).off, (x.look || {}).skin])).join(), level, w.fast ? 1 : 0].join('|');
const seat = pid => cast.findIndex(x => x.pid === pid);
/* ask for a film; the heavy part runs a moment later, so a tap or a scene is drawn first */
function wish(w, soon) {
  want = w; covered(); if (weak || flat && impState.room && impState.room.status !== 'lobby') return;
  if (slips && keyOf(w) === badKey && performance.now() - badAt < (AGAIN[slips - 1] || 60000)) return; // it has just gone wrong: its own next try is on its way
  if (mod && keyOf(w) === have) { clearTimeout(timer); return; } clearTimeout(timer); if (mod) timer = setTimeout(() => build(want), soon); else load(); }
let keep = null, asked = '', strength = OFF;   // strength: the level the film that runs was made at
/* the characters come first (all are kept while somebody is in the room), then the film is made */
/* the device took the picture away (another app, too much at once): made anew, but not again and again */
let losses = 0;
function gone3d(e) { e.preventDefault(); if (e.target !== cv) return; have = ''; F = null; keep = null; cv = null; if (++losses > 2) { losses = 0; fault('the picture was taken away three times'); return; } if (want && level >= 0) setTimeout(() => want && level >= 0 && build(want), 1500); }
/* A film is made anew whenever somebody comes in, goes, changes their looks, or another place is picked. It used to be made in one go, with the old one
   thrown away first: a quarter of a second to almost a whole one in which nothing moved and no press was answered (the owner, 28 December 2026: "Animation in
   the impostor and what not lags on my friend's computer"). Now the one that runs goes on until the next is ready; the next is made in pieces of a few
   milliseconds, shares all the chip already knows with the old one, and takes its place from one picture to the next. tests/stops.mjs measures the longest stop. */
const ending = () => !!(window.Podium3D && Podium3D.active());      // the round's ending lies over the film (podium3d.js): no other one is made beside it, which took the chip from it on a slow device (v2.1170.0)
async function build(w) {
  clearTimeout(timer); const key = keyOf(w); if (!mod || level < 0 || key === have || asked === key) return; if (ending()) { timer = setTimeout(() => want && build(want), 1000); return; } asked = key; const lit = level < FULL, rest = window.TPGL.breather ? window.TPGL.breather(6) : () => null; let people, N = null;
  const gone = () => asked !== key || !want || ending() || level < 0 || keyOf(want) !== key, back = () => { if (asked === key) asked = ''; }, drop = () => { if (N) { try { N.dispose(true); } catch (e) {} N = null; } else if (people) people.forEach(c => c.dispose()); people = null; };
  try { const all = Promise.all([mod.cast(w.cast.map(x => x.c), lit, w.cast.map(x => x.look), rest), mod.ready(w.place)]).then(r => r[0]); people = await Promise.race([all, new Promise((_, no) => setTimeout(() => no(new Error('the characters are slow to come')), 20000))]); } catch (e) { console.warn('imp3d', e); back(); if (want && level >= 0 && (build.n = (build.n || 0) + 1) < 3) timer = setTimeout(() => want && build(want), 4000); return; } // the still picture of the place stays, and it is tried again
  if (window.Podium3D && Podium3D.building() || !F) { const free = await window.TPGL.quiet(8000); // the podium's last pictures first
    if (!free) { drop(); back(); if ((build.n = (build.n || 0) + 1) < 3) timer = setTimeout(() => want && build(want), 4000); return; } } // the still picture stays
  if (gone()) { drop(); back(); return; }
  try {
    await new Promise(go => setTimeout(go, 0));
    if (F && strength !== level) { F.dispose(true); F = null; have = ''; covered(); }      // another strength: nothing to share
    if (!keep) { keep = window.TPGL.renderer('film', mod.rendererFor); cv = keep.domElement; if (!cv.dataset.film) { cv.dataset.film = 1; cv.addEventListener('webglcontextlost', gone3d); } holder.firstChild.replaceChildren(cv); await new Promise(go => setTimeout(go, 0)); if (gone()) { drop(); back(); return; } }
    const gl = keep, ko = RRG.langPref() === 'ko', light = level < FULL; mod.setQuality(light ? 0.55 : w.cast.length > 6 ? 0.78 : 1);
    const folk = people; people = null;   // from here on they belong to the film
    N = await mod.filmed(cv, { cast: w.cast.map(x => x.c), people: folk, place: w.place, font: ko ? '"Black Han Sans",Bangers,sans-serif' : 'Bangers,"Black Han Sans",sans-serif', light, fast: w.fast, seed: hash(impState.code || '') % 997, renderer: keep, marks, pics: { front: 'assets/cards/impostor-front-accessories.webp', wolf: 'assets/cards/impostor-back-wolf-smirk.webp' } }, rest, gone);
    if (!N) { back(); return; }
    /* the chip gets its instructions ready by itself; the page stays alive meanwhile, over the film that runs or the still picture */
    await N.compileAsWeGo(rest, gone); const end = performance.now() + 15000, wait = () => gone() || keep !== gl || N.compiled(); while (!wait() && performance.now() < end) await new Promise(go => setTimeout(go, 8));
    if (!gone() && keep === gl && !N.compiled()) { drop(); back(); fault('the chip is slow to get ready'); return; }
    if (!gone() && keep === gl) await N.handOver(() => gone() || keep !== gl);
    if (gone() || keep !== gl) { drop(); back(); return; }
    const old = F; F = N; N = null; asked = ''; have = key; strength = level; cast = w.cast; reseat(); greet(impState.room); F.setMarks(marks); texts(impState.room); size(); warm = 0; drawn = ''; sound(); if (!old) F.warm(); F.cold = false;
    warm = 0; covered(); size(); draw(performance.now(), true); ranAt = performance.now(); run(); if (old) setTimeout(() => { try { old.dispose(true); } catch (e) {} }, 60);
  } catch (e) { drop(); back(); fault(e); }
}
/* Whatever goes wrong with the film, the vote and the still picture of the place stay where they are, and the film is made anew by
   itself: soon, then later and later. (The owner, 26 December 2026: "when someone joined and I removed them, the map preview
   disappeared and I had to refresh": one slip of the camera had put the whole part away for the visit.) A round that starts after
   three slips in a row is played without the film, as on a device without 3D; back in the lobby it is tried again. */
let slips = 0, flat = false, weak = false, ranAt = 0, badKey = '', badAt = 0; const AGAIN = [600, 2500, 8000, 30000, 60000];
function letFilm() { if (F) try { F.dispose(); } catch (e) {} else if (keep) window.TPGL.free(keep); F = null; have = asked = ''; keep = null; cv = null; if (holder) { holder.firstChild.replaceChildren(); holder.classList.remove('on'); } }
function fault(e) {
  console.warn('imp3d', e); if (F && ranAt && performance.now() - ranAt > 20000) slips = 0; ranAt = 0; letFilm(); if (level < 0) return; badKey = want ? keyOf(want) : ''; badAt = performance.now();
  const r = impState.room, lob = !!r && r.status === 'lobby'; if (lob) marks = [{ k: 'lobby', at: Math.min(0, now()) }];
  if (++slips >= 3) { flat = true; if (!lob) { away(); stage(); } }
  clearTimeout(timer); const wait = AGAIN[slips - 1]; if (wait) timer = setTimeout(() => { const at = impState.room; if (!want || level < 0 || F || flat && !(at && at.status === 'lobby')) return; if (mod) build(want); else load(); }, wait);
}
/* a greeting is for a person, not for a seat: whoever is still here is greeted where they sit now, and nobody who has gone */
function reseat() { marks = marks.map(m => m.k === 'hello' ? { ...m, seat: seat(m.pid) } : m).filter(m => m.k !== 'hello' || m.seat >= 0); }
/* this device can't draw it: remembered for two weeks. For this visit the vote and the still pictures stay, so nothing vanishes under somebody's eyes. */
function stop() { document.dispatchEvent(new Event('tp-gave-up')); step(OFF, 'slow'); level = STILLS; weak = flat = true; letFilm(); clearTimeout(timer); if (inFull) stage(); amb(''); if (impState.room && impState.room.status !== 'lobby') away(); }
/* Ultra low picked: as stop(), but it is a choice and not a verdict on the device, so nothing is remembered here and Undo has the film again */
let laid = false;
function lay() {
  if (twoD() === laid || level < 0) return; laid = !laid;
  if (laid) { weak = flat = true; level = STILLS; letFilm(); clearTimeout(timer); if (inFull) stage(); amb(''); if (impState.room && impState.room.status !== 'lobby') away(); }
  else { weak = flat = false; slips = 0; level = firstLevel(); if (level < 0) { weak = flat = true; level = STILLS; return; } const room = impState.room; if (room && room.status !== 'closed') { if (win) { win.hidden = false; document.documentElement.classList.add('i3'); } if (want) wish(want, 0); stage(); } }
  if (typeof impRenderRoom === 'function' && impState.room) try { impRenderRoom(); } catch (e) {}
}
function away() { if (win) { win.hidden = false; win.classList.add('flat'); } document.documentElement.classList.remove('i3', 'i3-stand'); scenery(); } // a round without the film looks as it does on a device without 3D
function rest() { if (mod) mod.letGo(); asked = ''; if (F) try { F.dispose(); } catch (e) {} else if (keep) window.TPGL.free(keep); F = null; have = ''; keep = null; cv = null; want = null; marks = []; if (holder) { holder.firstChild.replaceChildren(); holder.classList.remove('on'); } document.documentElement.classList.remove('i3', 'i3-stand'); if (win) win.hidden = true; if (full) full.hidden = true; amb(''); }
function push(m, sync = true) { marks = marks.filter(x => x.at < m.at || x.k !== m.k || x.at !== m.at); marks.push(m); if (F && sync) F.setMarks(marks); }
const cut = at => { marks = marks.filter(m => m.at < at); }; // what was planned gives way to what happened

/* ---------- drawing ---------- */
let on = 0, W = 0, H = 0, inFull = false, warm = 0, t0 = 0, got = 0, slow = 0, drawn = '', lastDraw = 0, cap30 = 0;
/* The picture has the shape of its box, whatever changes the box: a new part of the round, a side bar, a fold, the phone turned.
   The camera follows at once (nobody is ever squeezed), the picture's own points a moment later, once for each change: a new
   size waits for the chip. tests/shape.mjs looks at every part of a round. */
let settle = 0;
function boxed() {
  const w = holder.clientWidth, h = holder.clientHeight; if (!F || !w || !h || (w === W && h === H)) return;
  if ((F.last || {}).k !== 'tie') { W = w; H = h; F.shape(W, H); drawn = ''; if (!F.cold && shows()) draw(performance.now()); }
  clearTimeout(settle); settle = setTimeout(points, 160);
}
let due = false; const points = () => { due = true; }; // with the next picture the chip has time for, so none in between is empty
const shows = () => !document.hidden && (inFull || (seen && !win.hidden));
function size() {
  if (!F) return; const w = holder.clientWidth, h = holder.clientHeight; if (!w || !h) return;
  W = w; H = h; const px = window.devicePixelRatio || 1, most = level === FULL ? (inFull ? 1.5 : 1.75) : 1;
  F.size(W, H, Math.min(px, most, Math.sqrt((level === FULL ? 1.5e6 : 0.7e6) / (W * H)))); F.lift = lift; drawn = '';
}
let lift = 0;
function run() { if (!on) on = requestAnimationFrame(tick); }
/* a picture that stands still for two seconds starts again by itself; after a third time the scene is made anew */
let drew = 0, stuck = 0, behind = 0; // when the chip last said that it is behind: then it is left alone
function alive() {
  if (!F || F.cold || performance.now() - behind < 1500 || !shows() || (window.Podium3D && Podium3D.building()) || performance.now() - drew < 2000) return;
  if (++stuck === 3) { have = ''; asked = ''; if (want) wish(want, 0); return; }
  cancelAnimationFrame(on); on = 0; warm = 0; run();
}
setInterval(alive, 1000);
function tick(ts) {
  on = 0; if (!F) return; on = requestAnimationFrame(tick); if (F.cold || (window.Podium3D && Podium3D.building())) return; // the podium is being made: the chip is all its own
  if (!shows()) { warm = 0; return; }
  if (due && level === STILLS) { due = false; size(); }
  if (level === STILLS) { if (ts - lastDraw > 160) { lastDraw = ts; draw(ts); } return; }
  const gap = inFull ? 10 : 26; if (ts - lastDraw < gap) return;   // 60 a second in full, 30 in the window; a little under, so that a screen of 75 or 90 doesn't miss every second one
  if (window.TPGL.awake && !window.TPGL.awake(keep, inFull ? 17 : 33)) { behind = performance.now(); return; } // the chip is behind, or hangs: nothing more for it until it answers
  if (due) { due = false; size(); }
  if (forced === undefined && window.TPGL.eased) { const e = window.TPGL.eased(); if (level === FULL && e >= 5) { level = LIGHT; byChip = true; if (want) wish(want, 0); } else if (byChip && level === LIGHT && e < 5) { level = FULL; byChip = false; if (want) wish(want, 0); } }
  // does the device keep up? judged over 2.5 seconds, after a second to settle
  if (!warm) { warm = ts + 1200; t0 = 0; } else if (ts > warm && !still() && !held()) { if (!t0) { t0 = ts; got = 0; } got++; if (ts - t0 > 2500) { const fps = got / (ts - t0) * 1000; slow = fps < 17 ? slow + 1 : 0; t0 = 0; if (F.lens && !F.lens.off && fps < 24 && forced === undefined) { F.lens.off = true; slow = 0; return; } /* the soft background is the first thing a slow device gives up */ if (slow >= 2 && forced === undefined) { slow = 0; const ok = level === FULL ? LIGHT : STILLS; step(ok, Math.round(fps) + ' fps'); if (want) wish(want, 0); return; } } }
  lastDraw = ts; draw(ts);
}
function draw(ts, first) {
  if (F.cold) return;
  const t = now(), a = performance.now(), empty = out(t);
  if (level === STILLS && !first) { // one picture a shot, and one more when something has just happened
    const m = marks.filter(x => x.at <= t).pop() || { at: 0 }, k = Math.min(3, Math.floor((t - m.at) / 1.3)), lap = Math.floor((t - m.at) / 8), id = m.k + m.at + ':' + k + ':' + lap + ':' + empty; if (id === drawn) { drew = a; return; } drawn = id;
  }
  const B = inFull ? band() : null; F.band = B; const c = !inFull && (F.last || {}).k === 'clue' ? 0.055 : B ? 0.5 - (B[0] + B[1]) / 2 : inFull ? lift : 0; F.lift = c; F.near = c && !inFull ? 1.46 : 1; // whole heads, ears and crests too, and room for the words under the slip
  try { F.show(t, { still: still() || level === STILLS }); words(t); } catch (e) { fault(e); return; } drew = a; stuck = 0;
  if (first || F.last.shot !== cutWas) { if (window.TPGL.cut) window.TPGL.cut(); cutWas = F.last.shot; onCut(first); }
  if (level === STILLS && performance.now() - a > 350 && forced === undefined && !first) stop();
}

/* ---------- words over the picture ---------- */
let capKey = '';
function words(t) {
  const L = F.last, m = L.m || {}, room = impState.room, imp = (room && room.imp) || {}; let who = '', by = '', text = '', small = '';
  if (m.k === 'clue') { who = cast[m.seat] ? name(by = cast[m.seat].pid) : ''; const c = (imp.clues || {})[m.pid] || {}; text = c.text ? impClueText(c) : c.box ? '…' : T('imp.noClue'); small = m.total ? T('imp.clueOf', { n: m.n, total: m.total }) : ''; if (t - m.at > 9) who = text = small = ''; }
  else if (m.k === 'say' && t - m.at < 4.2) { who = name(by = m.pid); text = m.text; }
  else if ((m.k === 'stand' || m.k === 'decide') && !inFull) { const x = m.k === 'stand' ? m : marks.filter(q => q.k === 'stand' && q.seat === m.seat).pop() || m; who = t - x.at > 1.2 ? name(by = x.pid) : ''; text = x.text || ''; }
  const up = m.k === 'stand' || m.k === 'decide'; cap.classList.toggle('stand', up); cap.classList.toggle('bare', up && !text); document.documentElement.classList.toggle('i3-stand', up && !inFull); holder.classList.toggle('dark', !!L.court);
  const key = [who, text, small].join('|'); if (key !== capKey) { capKey = key; cap.children[0].innerHTML = who ? named(by) : ''; cap.children[1].textContent = text; cap.children[2].textContent = small; cap.classList.remove('up'); if (who) { void cap.offsetWidth; cap.classList.add('up'); } }
  // names over heads, in the wide shots
  const lob = room && room.status === 'lobby', show = L.tag && !inFull && (lob || m.k === 'debate' || m.k === 'choose' || m.k === 'write'), roomy = cast.length * 56 <= W;
  if (tags.childElementCount !== cast.length) tags.replaceChildren(...cast.map(() => document.createElement('span')));
  const one = lob && L.who !== undefined ? L.who : -1; tags.classList.toggle('one', one >= 0);   // close to somebody: their name alone, in the corner
  cast.forEach((x, i) => { const e = tags.children[i], me = x.pid === impState.playerId; if (one >= 0) { e.style.visibility = i === one && !F.gone.has(i) ? 'visible' : 'hidden'; if (i !== one) return; if (e.textContent !== name(x.pid)) e.innerHTML = named(x.pid); e.classList.toggle('me', me); e.style.transform = ''; return; } const s = show && (roomy || me) && !F.gone.has(i) ? F.head(i) : null, ok = s && s[2] && s[0] > 0.02 && s[0] < 0.98 && s[1] > 0.02 && s[1] < 0.9; e.style.visibility = ok ? 'visible' : 'hidden'; if (!ok) return; if (e.textContent !== name(x.pid)) e.innerHTML = named(x.pid); e.classList.toggle('me', me); const edge = !lob && !inFull && s[1] * H < 82 ? 58 : 4; e.style.transform = `translate(max(50% + 4px, min(${W - edge}px - 50%, ${(s[0] * W).toFixed(1)}px)),${(s[1] * H).toFixed(1)}px) translate(-50%,-100%)`; });   // never cut at an edge, never under the round's speaker in the corner
  // a tie: whose band is whose
  const B = L.bands; bands.hidden = !B; if (B) { const n = m.pids || []; if (bands.childElementCount !== n.length) bands.replaceChildren(...n.map(p => { const e = document.createElement('b'); e.innerHTML = named(p); return e; })); let y = 0; n.forEach((p, k) => { const h = B.h[k], e = bands.children[k]; e.style.transform = `translate(${(B.x[k] * W).toFixed(1)}px,${((y + h) * H).toFixed(1)}px) translateY(-125%)`; e.style.opacity = h * H > 46 ? 1 : 0; y += h; }); }
}

/* ---------- the whole screen, behind a scene of impostor-cine.js ---------- */
function watch() {
  const c = $('impCine'); if (!c || c.dataset.i3) return; c.dataset.i3 = 1;
  new MutationObserver(stage).observe(c, { attributes: true, attributeFilter: ['hidden', 'class'] }); stage();
}
// the notice of a slow device (slow.js) waits for the calm parts of a round: by the part alone, the same for everybody, whatever they play
window.TPSlowWait = () => { const r = impState.room, c = $('impCine'); return inFull || !!c && !c.hidden || !!r && r.status === 'playing' && !/^(clues|reveal|debate|vote|results)$/.test((r.imp || {}).phase || ''); };
let shown = '';
function scenery() {
  const c = $('impCine'); if (!c || level < 0) return; const room = impState.room, at = flat && want && room ? want.place : '', day = !!at && !!BY_DAY[(room.imp || {}).phase], key = at && at + day + (innerHeight > innerWidth);
  if (at && !c.querySelector('.cine-room')) c.insertAdjacentHTML('afterbegin', '<i class="cine-room" aria-hidden="true"></i>');
  document.documentElement.classList.toggle('i3-pic', !!at); if (key === shown) return; shown = key; if (!at) return; cues();
  document.documentElement.style.setProperty('--pic', `url("${new URL(view(at, day, innerHeight > innerWidth), document.baseURI).href}")`); if (win && room.status !== 'lobby') win.querySelector('.i3-still').src = view(at, day);
  for (const d of [0, 1]) for (const u of [view(at, d, innerHeight > innerWidth), view(at, d)]) { const i = new Image(); i.src = u; }      // the other half of the day too, before anybody writes
}
function stage() {
  scenery(); const c = $('impCine'); if (!c || level < 0) return; const live = !c.hidden && !!want && !!impState.room && !flat;
  if (live !== c.classList.contains('film')) c.classList.toggle('film', live);
  if (live === inFull) { const l = liftOf(c); if (l !== lift) { lift = l; if (F) F.lift = l; } return; }
  inFull = live; full.hidden = !live; if (live) full.querySelector('.i3-still').src = thumb(want.place); (live ? full : win).querySelector('.i3-view').appendChild(holder); lift = live ? liftOf(c) : 0; size(); warm = 0; if (F) { draw(performance.now(), true); run(); }
}
/* While the card waits to be tapped, on an upright screen: the words above, the card below, and the faces in the room left between
   them, whole (the owner's phone, 26 December 2026: the words lay across a forehead, and the card over the card that player held).
   Measured from the page itself, so a second line, another language, a tip or a small screen all count. Shares of the height. */
let free = null;
function band() {
  const c = $('impCine'), card = c && c.querySelector('.cine-deal'); if (!card || !(H > W)) { free = null; return null; }
  let a = 0, z = card.offsetTop; for (const e of c.querySelectorAll('.cine-title, .cine-kicker, .cine-line')) if (e.offsetHeight) a = Math.max(a, e.offsetTop + e.offsetHeight);
  const y = c.querySelector('.cine-scene').offsetTop, to = [(y + a) / H, (y + z) / H]; if (to[1] - to[0] < 0.12) to[0] = to[1] - 0.12;
  free = free && !still() ? free.map((v, i) => v + (to[i] - v) * 0.18) : to; return free;
}
const liftOf = c => c.querySelector('.cine-deal') ? 0.2 : c.querySelector('.cine-tally') ? 0.2 : c.querySelector('.sc-foot') ? 0.1 : 0; // the picture moves up to make room for a card or a list below

/* ---------- the room → the film ---------- */
let roundKey = '', dayKey = '';
function lobby(room) {
  dom(); if (level < 0) return; if (roundKey) { roundKey = dayKey = ''; marks = []; if (flat && !weak) { flat = false; slips = 0; } }
  document.documentElement.classList.toggle('i3', !flat); home(true); win.hidden = false; win.classList.remove('flat'); scenery(); const ids = impPlayerOrder(room), v = ((room.imp || {}).placeVotes || {})[impState.playerId] || mine;
  if (v) mine = v; const lead = countPlaces((room.imp || {}).placeVotes, inRoom(room)), best = PLACES.slice().sort((a, b) => lead[b].length - lead[a].length)[0], place = PLACES.includes(v) ? v : best;
  if (!marks.length || marks[0].k !== 'lobby') { marks = [{ k: 'lobby', at: Math.min(0, now()) }]; if (F) F.setMarks(marks); }
  if (met && met.code === impState.code) { const n = ids.filter(p => !met.ids.includes(p) && p !== impState.playerId).pop(); if (n) comer = n; } met = { code: impState.code, ids };
  picture(place); drawVotes(room); wish({ place, cast: castOf(room, ids), fast: false }, have.split('|')[0] === place ? 700 : 60);
}
/* somebody has come in: as soon as they sit at the table, the picture goes to them and they wave */
let met = null, comer = '';
function greet(room) { const pid = comer, s = pid ? seat(pid) : -1; comer = ''; if (s < 0 || !room || room.status !== 'lobby') return; const t = now(); marks = marks.filter(m => m.at <= t); push({ k: 'hello', at: t + 0.1, seat: s, pid }, false); push({ k: 'lobby', at: t + 4.7 }, false); }
/* the still picture lies over the film exactly while the film is of another place, or not ready. Back at the first place before the
   second one was built, nothing is built any more, so it has to be looked at each time (tests/places.mjs). */
function covered() { if (!F || !want || have.split('|')[0] !== want.place) holder.classList.remove('on'); else if (!F.cold) holder.classList.add('on'); }
function picture(place) { const i = win.querySelector('.i3-still'), u = thumb(place); if (!i.src.endsWith(u)) i.src = u; covered(); plate.textContent = T('imp3d.' + place); }
const text = (room, pid) => { const c = (((room || {}).imp || {}).clues || {})[pid] || {}; return c.text ? impClueText(c) : ''; };
function texts(room) { if (!F || !room) return; for (const m of marks) if (m.k === 'clue' && m.pid) { const x = text(room, m.pid); if (x) F.write(m.seat, x); } }
/* ---------- who sits at the table ----------
   Asked anew before every single picture (draw), of the moment that is on, so no scene can begin with somebody who isn't there
   any more. It used to be asked only when the room sent something: whoever had just walked off sat there again until then
   (the owner, 26 December 2026: "they are there for about a second still"; tests/goes.mjs looks at every picture).
     - whoever a moment is about is in it: their clue, the turned card, the walk away from the table
     - the vote is settled in the room before it is told on the screen: whoever it sent out keeps their seat through the count,
       the clash and the turned card, until they walk off
     - from the last scene on everybody who was sent out is back; whoever left the game is not */
const VOTED = ['choose', 'count', 'tie', 'accused', 'reveal', 'stand', 'decide', 'verdict'];
const untold = (imp, pid) => ((imp.out || {})[pid] || {}).day === (imp.day || 1) || ((imp.last || {}).accusedId === pid && (imp.last || {}).day === (imp.day || 1) - 1 && ['night', 'clues'].includes(imp.phase));
function absent(room, t) {
  const l = []; if (!room) return l; if (room.status === 'lobby') { cast.forEach((x, i) => { if (!(room.players || {})[x.pid]) l.push(i); }); return l; } /* the table without them is on its way (build): until then their chair is empty */ const imp = room.imp || {}, o = imp.out || {}, been = marks.filter(m => m.at <= t), m = been[been.length - 1] || {}, end = been.some(x => x.k === 'hunt' || x.k === 'after');
  cast.forEach((x, i) => { const left = !(room.players || {})[x.pid]; if ((!left && !o[x.pid]) || m.seat === i || (m.tied || []).includes(i)) return; if (left || !(end || (VOTED.includes(m.k) && !(o[x.pid].left) && untold(imp, x.pid)))) l.push(i); });
  return l;
}
function out(t) { const l = absent(impState.room, t); F.gone.clear(); l.forEach(i => F.gone.add(i)); return l.join(); }
const lights = { clues: 1, reveal: 0.9, debate: 0.45, vote: 0 }; // a day passes: morning when they write, evening when they talk, night when they vote
const light = (room, k) => impCinematic(room) ? { day: lights[k] } : {};
function playing(room, fresh) {
  dom(); if (level < 0) return; const imp = room.imp || {}, key = impState.code + ':' + room.round, phase = imp.phase || 'clues';
  document.documentElement.classList.toggle('i3', !flat); home(false); win.hidden = false; win.classList.toggle('flat', flat); drawVotes(room);
  if (roundKey !== key) {
    roundKey = key; mine = ''; const p = roundPlace(room), ids = impPlayerOrder(room).filter(pid => (imp.names || {})[pid] || (imp.turnOrder || []).includes(pid)), w = { place: p.id, cast: castOf(room, ids.length ? ids : impPlayerOrder(room)), fast: !impCinematic(room), tied: p.tied };
    cast = w.cast; if (!flat) picture(w.place); const t = now();
    if (fresh) { const o = opening(p.tied, w.fast); marks = [{ k: 'open', at: t + o.clash, sky: w.fast ? 0.7 : 1.8 }, { k: 'deal', at: t + o.wait }]; }
    else marks = [{ k: 'deal', at: t - 60 }, ...joined(room, t)];
    if (F) F.setMarks(marks); wish(w, fresh ? 40 : 0);
  }
  if (phase === 'clues' && !marks.some(m => m.k === 'write' || m.k === 'dawn' || m.k === 'wake' || VOTED.includes(m.k))) { const d = marks.find(m => m.k === 'deal'); push({ k: 'write', at: Math.max(now() + 0.05, d ? d.at + 5.5 : 0) }); } // fast mode writes straight after the cards
  scenery(); if (phase === 'results' && (imp.result || {}).voided && !marks.some(m => m.k === 'after')) push(end(room, now()));
  texts(room);
}
function opening(tied, fast) { const clash = tied && !still() ? ImpCine.tiePlan(tied.length, 0, true).end + 0.1 : 0; return { clash, wait: clash + (fast ? 1.4 : 3.4) }; }
/* somebody who joins or refreshes in the middle lands where the others are */
function joined(room, t) {
  const imp = room.imp, l = [], p = imp.phase, at = t - 30; const says = k => light(room, k);
  if (p === 'night') return [{ k: 'sleep', at: t - 5, day: 0 }];
  l.push({ k: 'write', at, ...says('clues') }); if (p === 'clues') return l;
  const order = (imp.revealOrder || []).slice(0, impShown(imp)); order.forEach((pid, i) => { if (cast.some(x => x.pid === pid)) l.push({ k: 'clue', at: at + 1 + i * 0.05, seat: seat(pid), pid, n: i + 1, total: imp.revealOrder.length }); });
  if (p === 'reveal') return l; const r = imp.result || {};
  if (p === 'debate') l.push({ k: 'debate', at: t - 5, ...says('debate') }); else if (p === 'vote') l.push({ k: 'choose', at: t - 5, ...says('vote') });
  else if (p === 'steal') l.push({ k: 'reveal', at: t - 12, seat: seat(r.accusedId), wolf: true, day: 0 }, { k: 'guess', at: t - 5, seat: seat(r.accusedId) });
  else if (p === 'results') l.push(end(room, t - 12)); return l;
}
function end(room, at) { const r = (room.imp || {}).result || {}; if (r.voided) return { k: 'after', at, win: 'none' }; const town = r.caught && !r.stealSuccess; return { k: 'after', at, win: town ? 'town' : 'wolf', wolf: impImpostorIds(r).map(seat), ...(town ? {} : { day: 0 }) }; }

let lastFace = 0;
const ON = {
  deal() {}, // playing() has opened the round
  night(d) { cut(now()); if (F) F.setMarks(marks); push({ k: 'sleep', at: now(), day: 0 }); },
  'morning-quiet'() { push({ k: 'wake', at: now(), day: 1, dawn: 2 }); },
  clues() { const r = impState.room; marks = marks.filter(m => m.k === 'deal'); const last = F && F.last ? F.last : null; push({ k: 'write', at: now(), ...light(r, 'clues'), dawn: last && last.k === 'wake' ? 0.01 : 3 }); play('pencils', 0.5); },
  clue(d) { const r = impState.room, s = seat(d.pid); if (s < 0) return; if (!marks.some(m => m.k === 'write' && m.at <= now())) { marks = marks.filter(m => m.k !== 'write'); marks.push({ k: 'write', at: now() - 0.5 }); } push({ k: 'clue', at: now(), seat: s, pid: d.pid, n: d.n, total: d.total, ...light(r, 'reveal') }); texts(r); play('whip', 0.35); },
  debate() { push({ k: 'debate', at: now(), ...light(impState.room, 'debate'), dawn: 6 }); },
  vote() { cut(now()); push({ k: 'choose', at: now(), ...light(impState.room, 'vote'), dawn: 6 }); },
  'vote-last'() { ON.vote(); },
  count(d) { const v = {}; for (const pid in d.votes || {}) { const a = seat(pid), b = seat(d.votes[pid]); if (a >= 0 && b >= 0) v[a] = b; } push({ k: 'count', at: now(), votes: v, day: 0 }); play('whip', 0.35); Object.keys(v).forEach((_, i) => setTimeout(() => play('string', 0.35), 600 + i * 120)); },
  tie(d) { const s = d.pids.map(seat); if (s.some(x => x < 0)) return; push({ k: 'tie', at: now(), tied: s, win: d.pids.indexOf(d.pick), pids: d.pids, plan: d.plan }); },
  chosen(d) { const s = seat(d.pid), t = now(), L = Math.max(0.6, (d.ms || 2000) / 1000 + 0.33); if (s < 0) return; push({ k: 'accused', at: t, seat: s, day: 0 }); if (L > 2.2) { const a = Math.min(2.2, L - 1.1); push({ k: 'reveal', at: t + L - a, seat: s, wolf: false, d: a, plan: 1 }); play('rise', 0.5, Math.max(0, L - 2.4)); } },
  hunt() { cut(now()); push({ k: 'hunt', at: now() }); },
  'was-impostor'(d) { turned(d.pid, true); },
  'was-innocent'(d) { turned(d.pid, false); },
  // one face after the other, and only then the last scene: in Fast mode it began before the second face, which then stayed on to the end
  unmasked(d) { const gap = 1300; lastFace = now() + (d.pids.length - 1) * gap / 1000; d.pids.forEach((p, i) => { if (i) setTimeout(() => turned(p, true), i * gap); else turned(p, true); }); },
  'impostors-win'(d) { if (d.pid) turned(d.pid, true); setTimeout(() => finish(), d.pid ? 2600 : Math.max(400, (lastFace + 1.1 - now()) * 1000)); },
  /* the stand: from the call to the last answer (stand.js, film.js). Their words come one line at a time, as they send them */
  dawn(d) { const s = seat(d.pid), t = now(); if (s < 0) return ON['morning-quiet'](); cut(t); push({ k: 'dawn', at: t, seat: s, kind: d.kind, note: !!d.note, hit: (d.hit || 5400) / 1000, day: 1 }); play('bird', 0.3, 0.3); },
  stand(d) { const s = seat(d.pid), t = now(); if (s < 0) return; cut(t); push({ k: 'stand', at: t, seat: s, pid: d.pid, says: [], text: '', day: 0 }); play('boom', 0.35, 0.1); },
  says(d) { const m = marks.filter(x => x.k === 'stand' && x.pid === d.pid).pop(), x = String(d.text || '').trim(); if (!m || x === m.text) return; m.text = x; if (x) m.says.push({ at: now(), len: Math.min(3.2, 0.6 + x.length * 0.06) }); },
  decide(d) { const s = seat(d.pid); if (s < 0) return; if (!marks.some(m => m.k === 'stand' && m.seat === s)) push({ k: 'stand', at: now() - 30, seat: s, pid: d.pid, says: [], text: '', day: 0 }, false); push({ k: 'decide', at: now(), seat: s, pid: d.pid }); },
  verdict(d) { const s = seat(d.pid); if (s < 0) return; if (!marks.some(m => m.k === 'stand' && m.seat === s)) ON.decide(d); push({ k: 'verdict', at: now(), seat: s, step: (d.step || 900) / 1000, order: d.order.map(o => ({ seat: seat(o.pid), away: !!o.away })).filter(o => o.seat >= 0) }); },
  stays(d) { const s = seat(d.pid); if (s >= 0) push({ k: 'stays', at: now(), seat: s, ...light(impState.room, 'debate') }); },
  note(d) { const s = seat(d.pid); if (s >= 0) push({ k: 'note', at: now(), seat: s, open: d.open || 2.2 }); },
  card(d) { const s = seat(d.pid), t = now(); if (s < 0) return; push({ k: 'reveal', at: t, seat: s, wolf: false, d: Math.max(0.6, (d.ms || 1700) / 1000 + 0.33), plan: 1, empty: true }); play('rise', 0.5, Math.max(0, (d.ms || 1700) / 1000 - 1.6)); },
  out(d) { const s = seat(d.pid); if (s >= 0) push({ k: 'leave', at: now(), seat: s }); },
  guess() { const r = (impState.room.imp || {}).result || {}, s = seat(r.accusedId); if (s >= 0) push({ k: 'guess', at: now(), seat: s }); },
  'innocents-win'() { finish(); },
  'guess-right'() { finish(); },
  'guess-wrong'() { finish(); }
};
/* the card turns over now: the one place the film learns what is on it */
function turned(pid, wolf) { const s = seat(pid), t = now(); if (s < 0) return; const m = marks.filter(x => x.k === 'reveal' && x.seat === s && x.plan).pop(); if (m && t >= m.at && t < m.at + m.d + 0.5) { m.d = t + 0.33 - m.at; m.wolf = wolf; delete m.plan; if (F) F.setMarks(marks); } else { cut(t); push({ k: 'reveal', at: t, seat: s, wolf, d: 0.45, ...(marks.some(x => x.k === 'leave' && x.seat === s) ? { empty: true } : {}) }); } if (wolf) { play('cheeky', 0.45, 1.6); if (want && want.place === 'study') play('thunder', 0.7, 0.2); } }
function finish() { const r = impState.room; if (!r || (r.imp || {}).phase !== 'results' || marks.some(m => m.k === 'after')) return; push(end(r, now())); play('ending', 0.4); }

/* people talk: the camera turns to them. Only what the whole room can read. */
function chat(msgs) {
  const r = impState.room, imp = (r && r.imp) || {}; if (!F || !r || r.status !== 'playing' || imp.phase !== 'debate') return; const t = now(), m = msgs.filter(x => !x.event && x.from && !x.ghost && impNowMs() - x.at < 6000 && seat(x.from) >= 0 && !impIsOut(r, x.from)).pop(); if (!m) return;
  const cur = marks.filter(x => x.at <= t).pop(); if (cur && ['stand', 'decide', 'verdict', 'stays', 'leave', 'note', 'reveal'].includes(cur.k)) return; // while somebody stands in the light, the picture stays with them
  const last = marks.filter(x => x.k === 'say').pop(); if (last && t - last.at < 2.4) return; const line = impChatLine(m); cut(t);
  push({ k: 'say', at: t, seat: seat(m.from), pid: m.from, text: line.length > 70 ? line.slice(0, 68) + '…' : line, talk: Math.min(3, 0.6 + line.length * 0.06) }); push({ k: 'debate', at: t + 4.2 });
}

/* ---------- sound: the place itself, under the game's own music and signals ---------- */
const BED = 22; let bedOn = '', nextLife = 0, lifeN = 0;
const LIFE = { study: [['tick', 0.35], ['train', 0.3], ['thunder', 0.35], ['tick', 0.35]], village: [['owl', 0.35], ['wings', 0.4], ['bird', 0.3], ['bell', 0.3]],
  library: [['page', 0.45], ['creak', 0.35], ['page', 0.35], ['thud', 0.4]], lodge: [['gust', 0.4], ['cuckoo', 0.3], ['kettle', 0.35], ['sleigh', 0.4]],
  train: [['whistle', 0.4], ['cups', 0.4], ['pass', 0.4], ['cups', 0.3]],
  camp: [['frog', 0.35], ['owl', 0.3], ['rustle', 0.4], ['splash', 0.4]],
  bridge: [['gull', 0.4], ['rails', 0.45], ['horn', 0.35], ['gull', 0.3]] };
const CUES = ['whip', 'pencils', 'string', 'rise', 'cheeky', 'ending', 'boom', 'sneak', 'win-wait', 'win-town', 'win-wolf', 'win-end'];   // the film's own, and the ending's (podium3d.js), wherever it plays (tests/check-v23160.js: whatever play() names is here or in LIFE)
function cues() { const S = window.TPSfx; if (cues.asked || !S || !S.preloadClips) return; cues.asked = true; S.preloadClips(CUES.map(n => 'i3-' + n)); }      // in 2D: in the lobby, or as the cards are dealt for whoever comes late
function play(n, g = 0.6, wait = 0) { const S = window.TPSfx; if (!S || !S.clip) return; const go = () => S.clip('i3-' + n, { gain: g }); if (wait) setTimeout(() => { if (F) go(); }, wait * 1000); else go(); }
function amb(id, v = 0) { const S = window.TPSfx; if (S && S.amb) S.amb(id && v ? 'i3-bed-' + id : '', v, BED); bedOn = id; }
const told = () => !!(window.ImpNarrator && ImpNarrator.speaking()); // the narrator is talking: the place steps back so every word is heard
let hush = false; setInterval(() => { const h = told(); if (h !== hush) { hush = h; if (F && want) sound(); } }, 200);
function sound() {
  const r = impState.room, S = window.TPSfx; if (!S || !want || !r) return; const p = (r.imp || {}).phase, calm = r.status === 'playing' && (p === 'clues' || p === 'debate' || p === 'vote'); amb(want.place, (r.status === 'lobby' ? 0.3 : calm ? 0.16 : 0.34) * (told() ? 0.35 : 1));
  if (S.preloadClips && want.place !== sound.of) { sound.of = want.place; S.preloadClips([...new Set(LIFE[want.place].map(x => x[0]))].concat(CUES).map(n => 'i3-' + n)); }
}
/* v2.316.0: the place the next round will be drawn to, asked for while they wait (ahead.js): its script, its sounds. A tie or no votes at all would otherwise be fetched as the round begins. The same for everybody. */
function ahead(room) {
  const S = window.TPSfx, id = drawPlace((room.imp || {}).placeVotes, inRoom(room), impState.code, (room.round || 0) + 1).id; if (level < 0) return;
  // v2.664.0: a device in 2D has no film, but the round's own sounds and the place's two pictures all the same: without this the first pencils came late there, or never
  if (flat) { if (id === ahead.two) return; ahead.two = id; for (const d of [0, 1]) for (const tall of new Set([false, innerHeight > innerWidth])) new Image().src = view(id, d, tall); cues(); return; }
  if (!mod || id === ahead.of) return; ahead.of = id;
  new Image().src = thumb(id);   // its still picture: in the row of places it is only fetched once somebody scrolls to it
  mod.ready(id).catch(() => { ahead.of = ''; }); if (S && S.preloadClips) S.preloadClips([...new Set(LIFE[id].map(x => x[0]).concat(CUES))].map(n => 'i3-' + n).concat('i3-bed-' + id));
}
/* before a match the preview has its sound on every cut: what one hears in the place when the place itself is seen, a soft
   turn of the camera when it goes to somebody. A tap on a place answers at once. Quiet while the narrator talks. */
let cutWas = '';
function onCut(first) {
  const r = impState.room, L = F.last || {}; if (!r || r.status !== 'lobby' || inFull || document.hidden || !seen || win.hidden || told()) return;
  if (L.br || first) { const l = LIFE[want.place], x = l[lifeN++ % l.length]; play(x[0], x[1]); nextLife = Date.now() + 12000; } else play('whip', 0.12);
}
setInterval(() => { // small sounds of the place, at uneven gaps; fewer and softer while people think
  if (!F || !want || document.hidden || !impState.room || told()) return; const t = Date.now(); if (t < nextLife) return; const r = impState.room, p = (r.imp || {}).phase, calm = r.status === 'playing' && (p === 'clues' || p === 'debate' || p === 'vote'); const first = !nextLife; nextLife = t + (calm ? 14000 : 7000) + Math.random() * 9000; if (first) return;
  const L = LIFE[want.place], x = L[(lifeN += 1 + Math.floor(Math.random() * (L.length - 1))) % L.length]; play(x[0], x[1] * (calm ? 0.5 : 1));
}, 900);

/* ---------- joining the page ---------- */
/* the places clash when their votes are level, and one breaks through */
function placeClash(tied, id) {
  const box = document.createElement('div'); box.className = 'i3-clash'; box.innerHTML = tied.map(p => `<div><img src="${thumb(p)}" alt=""><b>${esc(T('imp3d.' + p))}</b></div>`).join(''); document.body.appendChild(box); const w = tied.indexOf(id), a = performance.now(), plan = ImpCine.tiePlan(tied.length, hash(roundKey) % tied.length, true); let hits = -1;
  import('./tie.js').then(({ tieBands }) => { const go = ts => { const t = (ts - a) / 1000, B = tieBands(t, tied.length, w, plan); let y = 0; [...box.children].forEach((e, k) => { e.style.transform = `translate(${(B.x[k] * 100).toFixed(2)}%,${(y * 100).toFixed(2)}%)`; e.style.clipPath = `inset(0 0 ${(100 - B.h[k] * 100).toFixed(2)}% 0)`; e.firstChild.style.transform = `translateY(${((B.h[k] - 1) * 50).toFixed(2)}%) scale(${(1.04 + B.hit * 0.03).toFixed(3)})`; e.lastChild.style.transform = `translate(-50%,${(B.h[k] * box.clientHeight / 2).toFixed(1)}px) translateY(-50%)`; e.lastChild.style.opacity = B.h[k] > 0.12 ? 1 : 0; y += B.h[k]; }); const beat = t >= plan.hit ? 9 : t > 0.45 ? plan.turns.filter(q => t >= q.at).length : -1; if (beat > hits) { hits = beat; play('boom', beat === 9 ? 0.7 : 0.3); } if (t < plan.end + 0.1 && document.contains(box)) requestAnimationFrame(go); else { box.classList.add('out'); setTimeout(() => box.remove(), 260); } }; requestAnimationFrame(go); }).catch(() => box.remove());
  setTimeout(() => box.remove(), plan.end * 1000 + 900);
}
let started = '';
export function opens() { // impostor-cine.js asks how long the opening is before the card is thrown in
  const room = impState.room; if (level < 0 || flat || !want || !room) return null; onRoom(room, true); const p = roundPlace(room), o = opening(p.tied, !impCinematic(room)); if (started !== roundKey) { started = roundKey; if (o.clash) placeClash(p.tied, p.id); play('sneak', 0.3, o.clash); } return { ms: Math.round(o.wait * 1000), clash: Math.round(o.clash * 1000), place: T('imp3d.' + p.id) };
}
let was = '';
function onRoom(room, fresh) {
  if (level < 0) return; if (!room || room.status === 'closed') return; if (!base) { base = Number(room.createdAt) || Date.now(); } for (const pid in room.players || {}) if (room.players[pid].avatarId) seenAvatar[pid] = room.players[pid].avatarId;
  const live = fresh || (was === impState.code + ':lobby') || (was && was !== impState.code + ':' + room.round && was.startsWith(impState.code + ':'));
  if (room.status === 'lobby') lobby(room); else playing(room, live); was = impState.code + ':' + (room.status === 'lobby' ? 'lobby' : room.round); if (F) sound(); watch();
}
function join() {
  if (typeof impState === 'undefined' || !window.ImpCine) return;
  level = firstLevel(); if (level < 0 && forced !== undefined) return; if (twoD()) laid = weak = flat = true; else if (level < 0) { level = STILLS; weak = flat = true; }      // no 3D here at all: the vote and the pictures all the same
  document.addEventListener('tp-gfx', lay); const C = window.ImpCine, sync = C.sync, reset = C.reset, say = C.chat;
  C.sync = room => { sync(room); try { onRoom(room); } catch (e) { fault(e); } };
  C.reset = k => { reset(k); if (!k) { roundKey = dayKey = was = mine = started = ''; base = 0; rest(); } };
  C.chat = m => { say(m); try { chat(m); } catch (e) {} };
  document.addEventListener('imp:moment', e => { if (level < 0 || !impState.room) return; try { if (impState.room.status === 'playing' && !roundKey) onRoom(impState.room, true); const f = ON[e.detail.name]; if (f && want) f(e.detail); } catch (x) { console.warn('imp3d', x); } });
  addEventListener('resize', () => { clearTimeout(join.t); join.t = setTimeout(points, 120); scenery(); }); document.addEventListener('tp-lang-change', () => { have = ''; if (impState.room) onRoom(impState.room); if (want) wish(want, 200); });
  window.Imp3D = { opens, ahead, live: () => !!want && level >= 0 && !flat, get film() { return F; }, get making() { return !!asked; }, get level() { return level; }, get marks() { return marks; }, get place() { return want ? want.place : ''; } };
  if (impState.room) onRoom(impState.room);
}
join();
