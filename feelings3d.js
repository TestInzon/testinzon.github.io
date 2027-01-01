/* feelings3d.js — v0 · how somebody in the world shows what they feel: face, arms and body, over whatever they are at
   ─────────────────────────────────────────────────────────────────
   The owner, 28 Dec 2026: "Emotes is like sharing emotions to people around." The plan, the sources and the picture he liked: 13pages/friends-together/emotions/EMOTIONS.md.
     const F = feelings({ G, clock, calm, camera })       G: the people of a place (together3d.js)   clock(): the server's moment   camera(): which way the eye stands, for whoever has nobody near
     F.show(id, 'joy', at, { q, till })   somebody feels it from the moment `at` on; the same one again goes on longer. q: which way they turn meanwhile (only on this page)
     F.end(id)        F.of(id) → { k, at, end } or null
   Three measures of it, and it goes from one to the other by itself: on their own feet all of it; sitting or on a board face, head and arms; with both hands full (a rod, handlebars) or
   in the middle of something for two, the face alone. Nobody gets up, lets go or stops walking for it. Two who feel the same move on the same beat: it is counted by the server's clock.
     pictures({ gl, avatarId, look, … })  the player's own character showing each of them, for the buttons (feelings.js) */
import * as THREE from './vendor/three-0.160.0.module.min.js';
import { POSES, KIND_POSES, OWN_POSES, EXPRESSIONS, loadCharacter } from './characters3d.js';
import './house-show3d.js?v=2.1101.0';

const both = q => ({ L: q, R: q }), s = Math.sin, ease = u => { u = Math.min(1, Math.max(0, u)); return u * u * (3 - 2 * u); }, bump = (t, a, b) => s(Math.min(1, Math.max(0, (t - a) / (b - a))) * Math.PI);
/* sad looks up from below: with the head down and the lids low it read as cross on seven of the ten */
Object.assign(EXPRESSIONS, { feSad: { up: .62, tilt: .78, curve: -.8, wide: .55, gy: .45, big: .045, spark: .8, hx: .05, hz: .10, blush: .7 } });
Object.assign(POSES, {
  feBelly: { ...both({ a: [.62, -.70, .36], f: [-.62, -.10, .78], curl: .25 }), fan: .1 },
  feThank: { ...both({ a: [.50, -.62, .60], f: [-.70, .34, .62], curl: .05 }), fan: 0 },
  feWow: { ...both({ a: [.74, -.34, .58], f: [-.18, .92, .34], curl: 0 }), fan: .3 },
  feGo: { L: { a: [.45, -.62, .55], f: [-.10, .72, .62], curl: 1 }, R: { a: [.80, .42, .20], f: [.30, .95, .12], curl: 1 }, fan: .8 },
  fePray: { ...both({ a: [.45, -.55, .71], f: [-.66, .42, .62], curl: .1 }), fan: 0, clap: 1, palms: 1 },
  feOpen: { ...both({ a: [.90, -.10, .42], f: [.72, .30, .62], curl: 0 }), fan: 1 },
  feThink: { ...POSES.think }
});
{ const w = KIND_POSES.wings, rest = { a: null, f: null, curl: .12, palm: 0, thumb: [-.6, .8, -.1] };
  Object.assign(w, { feBelly: both({ a: [.70, -.62, .36], f: [.40, -.42, .81] }), feThank: both({ a: [.55, -.60, .58], f: [-.30, .10, .94] }), feWow: both({ a: [.72, .10, .69], f: [.30, .72, .62] }), feGo: { L: rest, R: { a: [.72, .70, .12], f: [.66, .75, .12], curl: 0 } }, feThink: w.think });
  KIND_POSES.fins.feThink = KIND_POSES.fins.think;
}
/* long wings can't lay their palms together: Kiki and Maggie pray with wings folded in front, the head bowed; and Maggie's go down, not across, for a thanks */
{ const fold = both({ a: [.42, -.86, .30], f: [-.22, -.80, .56], curl: 0 });
  OWN_POSES.kiki.fePray = { ...fold, fan: 0, clap: 0 }; OWN_POSES.maggie.fePray = { ...fold, fan: 0, clap: 0 }; OWN_POSES.maggie.feThank = { ...fold, fan: 0 }; OWN_POSES.kiki.feThank = { ...both({ a: [.50, -.80, .34], f: [-.24, -.42, .88], curl: 0 }), fan: 0 }; }
/* what the body does beyond arms and face. t: seconds since it began, b: seconds by the clock everybody shares, m: 2 on their own feet, 1 sitting or on a board, 0 the face alone */
export const FEEL = {
  hello:  { pose: 'wave', face: 'happy', long: 2.6 },
  joy:    { pose: 'cheer', face: 'cheering', long: 3 },
  laugh:  { pose: 'feBelly', face: 'laughing', long: 3.2, over(B, t, b, m) { const u = Math.abs(s(b * 11)); if (m > 1) { B.root.rotation.x += -.10 + u * .07; B.root.position.y += u * .025; } B.head.rotation.x += m > 1 ? -.12 : -.06 - u * .05; } },
  thanks: { pose: 'feThank', face: 'proud', long: 2.8, over(B, t, b, m) { const k = ease(t / .45) * (1 - ease((t - 1.5) / .5)); if (m) B.chest.rotation.x += .20 * k; B.head.rotation.x += (m ? .26 : .16) * k; } },
  wow:    { pose: 'feWow', face: 'surprised', long: 2.8, over(B, t, b, m) { if (m > 1) { B.root.position.y += .16 * bump(t, 0, .34); B.root.rotation.x += -.08 * ease(t / .3); } } },
  go:     { pose: 'feGo', face: 'excited', long: 3, over(B, t, b, m) { if (m > 1) { B.root.position.y += Math.abs(s(b * 5)) * .07; B.root.rotation.z += -.05; } } },
  sad:    { pose: 'droop', face: 'feSad', long: 4.6, over(B, t, b, m) { if (m > 1) B.root.rotation.z += s(b * 1.6) * .025; } },
  pray:   { pose: 'fePray', face: 'prayerful', long: 5.5, look: null, over(B, t, b, m) { B.head.rotation.x += .10; } },
  love:   { pose: t => t < .75 ? 'feOpen' : 'hsHug', face: t => t < .75 ? 'happy' : 'proud', long: 3.4, over(B, t, b, m) { if (t > .75 && m > 1) B.root.rotation.z += s((t - .75) * 4) * .06; } },
  hmm:    { pose: 'feThink', face: 'thinking', long: 3.4 },
  /* the answer to somebody who is sad */
  hug:    { pose: t => t < .75 ? 'feOpen' : 'hsHug', face: t => t < .75 ? 'happy' : 'proud', long: 4.2, over(B, t, b, m) { if (t > .75 && m > 1) B.root.rotation.z += s((t - .75) * 4) * .06; } }
};
const SHORT = /^(wave|cheer|talk|pose|dance)$/, SEAT = /^(stand|sit|drive|board|throne)$/, is = (x, t) => typeof x === 'function' ? x(t) : x;
/* how much of it fits what they are at just now */
const fits = p => { const a = p.act, w = p.w; if (w.grips || a && (a.rod || a.two)) return 0; if (p.riding && p.riding.kind === 'feet') return p.riding.swim > .1 || p.riding.air > .1 ? 0 : 1;      // on a roof the arms, too; whoever swims or leaps needs them
  if (p.riding) return SEAT.test(w.poseName) && !(p.riding.kind && w.poseName !== 'board') ? 1 : 0; if (!a) return 2; return p.what === 'sit' ? 1 : 0; };
export function feelings(o) {
  const G = o.G, on = new Map(), now = () => o.clock();
  const done = (p, f) => { if (on.get(p.id) === f) on.delete(p.id); if (p.felt === f) p.felt = null; p.w.feels = null; p.w.gesture(null); if (p.w.expression === f.face) p.w.express(p.w.baseFace && p.w.baseFace !== f.face ? p.w.baseFace : 'smile'); };
  const tick = (p, f) => {
    const w = p.w, t = (now() - f.at) / 1000, F = FEEL[f.k]; if (now() > f.end || p.felt !== f) return done(p, f); const m = fits(p), pose = is(F.pose, t), face = is(F.face, t);
    if (m) { if (!w.under || w.under.name !== pose || w.under.sits !== (m < 2)) { w.gesture(pose, { sits: m < 2 }); if (w.under) w.under.sits = m < 2; } } else if (w.under) w.gesture(null);
    if (f.face !== face) { f.face = face; w.express(face, { hold: Math.max(.3, (f.end - now()) / 1000) }); }
    if (F.over && !o.calm) F.over(w.bones, t, now() / 1000 % 3600, m);
  };
  return {
    of: id => on.get(id) || null,
    show(id, k, at, x = {}) {
      const p = G.people.get(id), F = FEEL[k]; if (!p || !F) return 0; const was = on.get(id), end = Math.max(at + F.long * 1000, x.till || 0); if (now() > end) return 0;
      if (p.act && SHORT.test(p.what)) p.stop(); if (was) { if (was.k === k) { was.end = end; was.q = x.q; was.face = ''; was.at = at; return end; } done(p, was); }
      const f = { k, at, end, q: x.q, face: '' }; if (F.look !== undefined) f.look = F.look; on.set(id, f); p.felt = f; p.w.feels = () => tick(p, f); return end;
    },
    /* whoever joins somebody keeps the other one at it as long */
    till(id, end) { const f = on.get(id); if (f && end > f.end) { f.end = end; f.face = ''; } },
    end(id) { const f = on.get(id), p = G.people.get(id); if (f && p && p.felt === f) done(p, f); else on.delete(id); }
  };
}
/* ── the player's own character on the buttons ── drawn with the place's own chip between two of its pictures, one at a time, with nothing standing still for it.
   o: gl, avatarId, look, list, idle(), ready(root, camera, scene), draw(f): f right before the place's next picture, which then lies over it, then(k, canvas), dead() */
const TINT = { hello: '#FFE9C4', joy: '#FFEFB8', laugh: '#FFE3B5', thanks: '#FFDDE8', wow: '#FFDFCB', go: '#FFD9D5', sad: '#D5E6FB', pray: '#E2E5FA', love: '#FFD8E0', hmm: '#E0E8F1', dance: '#E8DEFA', sit: '#DDF0DD' }, AT = { hello: 1.05, joy: .95, laugh: 1.1, thanks: 2.1, wow: .9, go: 1.2, love: .6 };
export async function pictures(o) {
  const N = 176, S = new THREE.Scene(), C = new THREE.PerspectiveCamera(24, 1, .1, 20), sun = new THREE.DirectionalLight('#fff3df', 2); sun.position.set(-3, 5, 6); S.add(new THREE.HemisphereLight('#ffffff', '#b9c4d6', 2.1), sun); const tint = new THREE.Color(), size = new THREE.Vector2(), P = { dance: ['hsDisco', 'laughing'], sit: ['sit', 'happy'] };
  const w = await loadCharacter(o.avatarId, { detail: 'light', shadows: false, seed: 'feel', calm: false, look: o.look }); S.add(w.root); w.root.rotation.y = .16; C.position.set(0, 1.75, 3.9); C.lookAt(0, 1.40, 0); C.updateMatrixWorld(); S.background = tint;
  let got = null; try { await o.ready(w.root, C, S);
    for (const k of o.list) { await o.idle(); if (o.dead()) return; const F = FEEL[k], T = AT[k] || 1.2, pose = F ? F.pose : P[k][0], face = F ? F.face : P[k][1]; w.feels = null; w.gesture(null); w.pose('stand', { instant: true }); w.express('smile', { instant: true });
      let t = 0; w.feels = F && F.over ? () => F.over(w.bones, t, t, 2) : null; for (let i = 0; i <= T / .05; i++) { t = i * .05; w.pose(is(pose, t), { speed: 10 }); w.express(is(face, t)); w.update(.05, 3 + t); }
      await o.draw(() => { const gl = o.gl, d = gl.getPixelRatio(); gl.getSize(size); const n = Math.min(N, Math.floor(size.x * d), Math.floor(size.y * d)); tint.set(TINT[k] || '#E3EDF8'); w.root.position.y = k === 'sit' ? .12 : 0; gl.setScissorTest(true); gl.setViewport(0, 0, n / d, n / d); gl.setScissor(0, 0, n / d, n / d); gl.render(S, C);
      /* asked for now, fetched once the chip has it: taken at once, the page waits for all the chip still has to do, up to a quarter of a second a picture (v2.817.0) */
      const X = gl.getContext(), b = X.createBuffer(); X.bindBuffer(X.PIXEL_PACK_BUFFER, b); X.bufferData(X.PIXEL_PACK_BUFFER, n * n * 4, X.STREAM_READ); X.readPixels(0, 0, n, n, X.RGBA, X.UNSIGNED_BYTE, 0); X.bindBuffer(X.PIXEL_PACK_BUFFER, null); got = [b, n, X.fenceSync(X.SYNC_GPU_COMMANDS_COMPLETE, 0)]; X.flush();
      gl.setScissorTest(false); gl.setViewport(0, 0, size.x, size.y); });
      if (!got) return; const X = o.gl.getContext(), [b, n, mark] = got; got = null; for (let i = 0; i < 200 && !X.isContextLost() && X.getSyncParameter(mark, X.SYNC_STATUS) !== X.SIGNALED; i++) await new Promise(r => setTimeout(r, 12)); X.deleteSync(mark);
      if (o.dead() || X.isContextLost()) { X.deleteBuffer(b); return; } const D = new Uint8Array(n * n * 4); X.bindBuffer(X.PIXEL_PACK_BUFFER, b); X.getBufferSubData(X.PIXEL_PACK_BUFFER, 0, D); X.bindBuffer(X.PIXEL_PACK_BUFFER, null); X.deleteBuffer(b);
      const c = document.createElement('canvas'), q = c.getContext('2d', { willReadFrequently: true }); c.width = c.height = n; const I = q.createImageData(n, n); for (let y = 0; y < n; y++) I.data.set(D.subarray((n - 1 - y) * n * 4, (n - y) * n * 4), y * n * 4); q.putImageData(I, 0, 0); o.then(k, c); }
  } finally { w.dispose(); }
}
