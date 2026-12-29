/* chapel-bell.js · the chapel's bell: a gold bell on a wooden yoke in the belfry, and the rope that comes out over a small wheel and hangs down in front of the tower, right of the door.
   Whoever pulls it is heard by everybody near (the owner, 28 Dec 2026: "They should be able to do things in this place"). One line says when it was pulled, and every
   page works out the same swing from it.
     const B = chapelBell({ at: [x, y, z] where it hangs, q, light, onto, struck(n, loud) })      B.group      B.foot [x, z] where one stands to pull      B.hand [x, z] the rope
     B.ring(ms)   pulled then, by the clock everybody shares      B.step(now)   both in ms      B.on   it still swings      B.may(now)   can it be pulled again      B.end() */
import { THREE } from './impostor-3d/stage.js';
export const BEAT = 1900, FADE = .16, WIDE = .62, SOFTEST = .2;
/* how far it has swung, so many seconds after the pull; the clapper meets it at every end of the way */
export const swing = s => s < 0 || s > 16 ? 0 : WIDE * Math.exp(-FADE * s) * Math.sin(2 * Math.PI * s * 1000 / BEAT);
export const strikes = (() => { const L = []; for (let n = 0; ; n++) { const s = (n + .5) * BEAT / 2000, a = Math.exp(-FADE * s); if (WIDE * a < SOFTEST) return L; L.push([s, a]); } })();
const C = c => new THREE.Color(c), GOLD = C('#d79b36'), LIP = C('#b87b26'), WOOD = C('#6b4a32'), IRON = C('#4b4a55'), ROPE = C('#cdb78c'), WOOL = ['#c8453c', '#f3ead6', '#2f5196'].map(C);
export function chapelBell(o) {
  const RX = 1.46, RZ = 1.92 /* where the rope hangs: in front of the tower, beside the book */, G = [], K = 1.2, few = !!o.light, group = new THREE.Group(), lit = few ? new THREE.MeshLambertMaterial({ vertexColors: true }) : new THREE.MeshPhongMaterial({ vertexColors: true, specular: '#6b5426', shininess: 38 }); if (o.onto) o.onto(lit);
  const piece = L => { const P = [], N = [], Q = [], I = []; for (const [g, c, x = 0, y = 0, z = 0, rx = 0, rz = 0] of L) { g.applyMatrix4(new THREE.Matrix4().makeRotationFromEuler(new THREE.Euler(rx, 0, rz)).setPosition(x, y, z)); const k = P.length / 3, p = g.attributes.position; for (let i = 0; i < p.count; i++) { const q = typeof c === 'function' ? c(p.getY(i)) : c; P.push(p.getX(i), p.getY(i), p.getZ(i)); Q.push(q.r, q.g, q.b); } N.push(...g.attributes.normal.array); for (const i of g.index.array) I.push(i + k); g.dispose(); }
    const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(P, 3)); g.setAttribute('normal', new THREE.Float32BufferAttribute(N, 3)); g.setAttribute('color', new THREE.Float32BufferAttribute(Q, 3)); g.setIndex(I); G.push(g); const m = new THREE.Mesh(g, lit); m.name = 'chapel-bell'; return m; };
  const still = []; /* what never moves; weak devices draw the rope with it, and the clapper with the bell */
  const n = few ? 10 : 22, rod = (r, l, k = 6) => new THREE.CylinderGeometry(r, r, l, k), v = (x, y) => new THREE.Vector2(x, y);
  /* outside down to the lip, and up again inside */
  const shell = new THREE.LatheGeometry([v(.50, -.97), v(.53, -1.0), v(.55, -.95), v(.47, -.80), v(.385, -.62), v(.335, -.42), v(.31, -.26), v(.25, -.15), v(.12, -.10), v(.001, -.10)].reverse(), n), under = new THREE.LatheGeometry([v(.50, -.97), v(.42, -.78), v(.34, -.55), v(.27, -.30), v(.001, -.2)], n);
  const pivot = new THREE.Group(), bell = piece([[shell, y => y < -.86 || y > -.30 && y < -.22 ? LIP : GOLD], [under, LIP], [new THREE.BoxGeometry(.72, .17, .17), WOOD, 0, .0, 0], [rod(.055, .16), IRON, 0, -.06, 0], [rod(.035, .5, 5), IRON, 0, 0, 0, Math.PI / 2], ...(few ? [[rod(.022, .62, 5), IRON, 0, -.51, 0], [new THREE.SphereGeometry(.075, 6, 5), IRON, 0, -.86, 0]] : [])]); pivot.add(bell);
  const clap = new THREE.Group(); clap.position.y = -.2; if (!few) clap.add(piece([[rod(.022, .62, 5), IRON, 0, -.31, 0], [new THREE.SphereGeometry(.075, 8, 6), IRON, 0, -.66, 0]])); pivot.add(clap); group.add(pivot);
  /* the beam it hangs from, the arm with the wheel, the rope with its woollen grip */
  still.push([new THREE.BoxGeometry(.14, .14, 1.9), WOOD, 0, .06, 0], [new THREE.BoxGeometry(.07, .07, 1.25).rotateY(.38), IRON, RX - .20, -.10, RZ - .52], [new THREE.TorusGeometry(.11, .028, few ? 4 : 6, few ? 8 : 16).rotateY(Math.PI / 2 + .38), IRON, RX, -.16, RZ - .10], [rod(.014, Math.hypot(RX - .3, RZ), 4).rotateX(Math.PI / 2).rotateY(Math.atan2(RX - .3, RZ)), ROPE, (RX + .3) / 2, -.05, RZ / 2]);
  const long = 7.97, bands = [], rope = new THREE.Group(); for (let i = 0; i < 9; i++) bands.push([new THREE.CylinderGeometry(i === 0 ? .035 : .058, i === 8 ? .03 : .058, .1, few ? 5 : 8), WOOL[i % 3], RX, -long + .30 + i * .1, RZ]); const hang = [[rod(.02, long, 5), ROPE, RX, -.08 - long / 2, RZ], ...bands, [new THREE.SphereGeometry(.05, 6, 5), ROPE, RX, -long, RZ]]; if (few) still.push(...hang); else rope.add(piece(hang)); const beam = piece(still); group.add(rope, beam);
  group.position.set(...o.at); group.rotation.y = o.q; group.scale.setScalar(K); const s = Math.sin(o.q), c = Math.cos(o.q), out = (x, z) => [o.at[0] + (x * c + z * s) * K, o.at[2] + (-x * s + z * c) * K];
  let from = -1e9, told = 0; const B = {
    group, hand: out(RX, RZ), foot: out(RX + .1, RZ + .75), get on() { return told < strikes.length || Math.abs(pivot.rotation.z) > .002; },
    /* pulled while it swings: it takes the pull the next time it comes through the middle, so it never jumps */
    ring(at) { from = at - from < 14000 && at > from ? from + Math.ceil((at - from) / BEAT) * BEAT : at; told = 0; },
    may: now => now - from > 3600 || now < from - 5000,
    /* how far off whoever looks is: the clapper, the rope, the beam are thinner than a dot from there */ far(d) { clap.visible = d < 30; rope.visible = d < 48; beam.visible = few || d < 48; },
    step(now) { const t = (now - from) / 1000, a = swing(t); pivot.rotation.z = a; clap.rotation.z = -a * .55 + (t >= 0 && t < 16 ? swing(t - .16) * .9 : 0); rope.position.y = -.30 * Math.max(0, a) + .12 * Math.min(0, a); while (told < strikes.length && t >= strikes[told][0]) { if (t - strikes[told][0] < .4 && o.struck) o.struck(told, strikes[told][1]); told++; } },
    end() { G.forEach(g => g.dispose()); lit.dispose(); } }; told = strikes.length; return B;
}
