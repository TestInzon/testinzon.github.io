/* mill-sails.js · the windmill's sails: a round stock that gets thinner, a frame of laths and cross bars, and on it cloth that the wind fills between the bars,
   with a hem and the ropes it is tied with. They take the light of the hour like everybody who walks there (the owner, 28 Dec 2026, stuck in front of flat
   sheets that shone at night).
     const S = sails({ light, onto })      S.group (turns about its own z)   S.end()      lengths in the mill's own metres: a sail is LONG long */
import { THREE } from './impostor-3d/stage.js';
export const LONG = 4.7;
const C = c => new THREE.Color(c), WOOD = C('#7d5a3b'), DARK = C('#5a3f2a'), CLOTH = C('#efe3cb'), HEM = C('#cdb893'), ROPE = C('#a98c62'), IRON = C('#4b4a55');
export function sails(o = {}) {
  const P = [], N = [], K = [], I = [], put = (g, c, m) => { if (m) g.applyMatrix4(m); const k = P.length / 3, p = g.attributes.position, n = g.attributes.normal, ix = g.index ? g.index.array : [...Array(p.count).keys()]; for (let i = 0; i < p.count; i++) { P.push(p.getX(i), p.getY(i), p.getZ(i)); N.push(n.getX(i), n.getY(i), n.getZ(i)); const q = typeof c === 'function' ? c(i) : c; K.push(q.r, q.g, q.b); } for (const i of ix) I.push(i + k); g.dispose(); };
  const bar = (r0, r1, l, n, x, y, z, turn, c) => { const g = new THREE.CylinderGeometry(r1, r0, l, n); put(g, c, new THREE.Matrix4().makeRotationZ(turn).setPosition(x, y, z)); };
  const W = 1.02, FROM = .95, TO = 4.45, X0 = .10, n = o.light ? 4 : 7, step = (TO - FROM) / n;
  const arm = () => {
    bar(.115, .06, LONG, o.light ? 5 : 8, 0, LONG / 2, 0, 0, WOOD);
    for (let i = 0; i <= n; i++) bar(.026, .022, W + .16, o.light ? 3 : 5, X0 + W / 2 - .06, FROM + i * step, -.05, Math.PI / 2, DARK);
    bar(.026, .022, TO - FROM + .1, o.light ? 3 : 5, X0 + W, (FROM + TO) / 2, -.05, 0, DARK); if (!o.light) bar(.02, .018, TO - FROM + .1, 5, X0 + W * .5, (FROM + TO) / 2, -.055, 0, DARK);
    /* the cloth: full between two bars, drawn in where it is tied, a few folds along it, a little torn free at the outer corner */
    const a = o.light ? 3 : 8, b = n * (o.light ? 2 : 5), pos = [], ix = [], col = []; for (let j = 0; j <= b; j++) for (let i = 0; i <= a; i++) { const u = i / a, v = j / b, t = v * n, full = Math.sin(Math.PI * (t - Math.floor(t === n ? t - .001 : t))), z = .015 + full * Math.sin(Math.PI * Math.min(1, u * .92 + .06)) * .17 + .018 * Math.sin(u * 17 + v * 9) + .012 * Math.sin(v * 41 + u * 5) + (u > .8 && v > .93 ? .06 : 0), x = X0 + .01 + u * (W - .03) - .035 * full * u; pos.push(x, FROM + v * (TO - FROM), z); const hem = i === 0 || i === a || j === 0 || j === b; col.push(CLOTH.clone().lerp(HEM, hem ? .75 : .10 + .22 * (1 - full) + .10 * Math.max(0, Math.sin(u * 17 + v * 9)))); }
    for (let j = 0; j < b; j++) for (let i = 0; i < a; i++) { const q = j * (a + 1) + i, r = q + a + 1; ix.push(q, q + 1, r, q + 1, r + 1, r); }
    for (const s of [1, -1]) { const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(s > 0 ? pos : pos.map((v, i) => i % 3 === 2 ? v - .012 : v), 3)); g.setIndex(s > 0 ? ix.slice() : ix.map((_, i) => ix[i - i % 3 + [0, 2, 1][i % 3]])); g.computeVertexNormals(); put(g, i => col[i]); }
    if (!o.light) for (let i = 0; i <= n; i++) for (const x of [X0 + .03, X0 + W - .03]) { const g = new THREE.TorusGeometry(.045, .012, 4, 8); put(g, ROPE, new THREE.Matrix4().makeRotationY(Math.PI / 2).setPosition(x, FROM + i * step, -.02)); }
  };
  arm(); const one = P.length / 3, geo = [P.slice(), N.slice(), I.slice(), K.slice()]; P.length = N.length = K.length = I.length = 0;
  for (let q = 0; q < 4; q++) { const c = [1, 0, -1, 0][q], s = [0, 1, 0, -1][q], k = P.length / 3; for (let i = 0; i < one; i++) { const x = geo[0][i * 3], y = geo[0][i * 3 + 1], a = geo[1][i * 3], b = geo[1][i * 3 + 1]; P.push(x * c - y * s, x * s + y * c, geo[0][i * 3 + 2]); N.push(a * c - b * s, a * s + b * c, geo[1][i * 3 + 2]); } K.push(...geo[3]); for (const i of geo[2]) I.push(i + k); }
  /* the boss they meet in, its iron ring and the end of the shaft */
  const lie = new THREE.Matrix4().makeRotationX(Math.PI / 2); put(new THREE.CylinderGeometry(.27, .33, .46, o.light ? 8 : 16), WOOD, lie.clone().setPosition(0, 0, .02)); put(new THREE.CylinderGeometry(.345, .345, .09, o.light ? 8 : 16), IRON, lie.clone().setPosition(0, 0, .10)); put(new THREE.SphereGeometry(.17, o.light ? 6 : 12, 6), IRON, new THREE.Matrix4().makeTranslation(0, 0, .26));
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(P, 3)); g.setAttribute('normal', new THREE.Float32BufferAttribute(N, 3)); g.setAttribute('color', new THREE.Float32BufferAttribute(K, 3)); g.setIndex(I); g.computeBoundingSphere();
  const m = new THREE.MeshLambertMaterial({ vertexColors: true }); if (o.onto) o.onto(m); const mesh = new THREE.Mesh(g, m); mesh.name = 'mill-sails'; const group = new THREE.Group(); group.userData.turns = true; group.add(mesh); return { group, end() { g.dispose(); m.dispose(); } };
}
