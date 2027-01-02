/* jobs3d.js · what the noticeboard's jobs show in the world (jobs.js): the soft light on the way, and what one carries in one's paws
   ─────────────────────────────────────────────────────────────────
     const L = light(V)              a tall soft light that stands on the ground      L.to(x, z, on)      L.step(dt, x, z, night)  x, z: where I am      L.end()
     const C = await carry(name, w, { light })      name: letter, bread, pearl, straw, bucket, sack, kite; w: a character (characters3d.js)      C.step()  once a picture      C.end()
   The things are built with the merchants' own inks (tools/blender/quokka/carry.py). Only I see what I carry: it is nobody else's business, and costs no line. */
import * as THREE from './vendor/three-0.160.0.module.min.js';
import * as Wear from './characters3d-wear.js?v=17';
/* the light is a wall of nothing but colour, thickest at the ground, gone at the top; its rim fades, or it would look like a pipe. Close by it goes, so nobody walks blind into it */
export function light(V) {
  const g = new THREE.CylinderGeometry(.82, 1.05, 24, 28, 1, true); g.translate(0, 12, 0);
  const u = { a: { value: 0 }, t: { value: 0 }, n: { value: 0 } }, m = new THREE.ShaderMaterial({ uniforms: u, transparent: true, depthWrite: false, side: THREE.DoubleSide,
    vertexShader: 'varying vec2 q; varying vec3 n_, e_; void main(){ q = uv; vec4 p = modelViewMatrix * vec4(position, 1.); n_ = normalize(normalMatrix * normal); e_ = normalize(-p.xyz); gl_Position = projectionMatrix * p; }',
    fragmentShader: 'uniform float a, t, n; varying vec2 q; varying vec3 n_, e_; void main(){ float r = pow(abs(dot(normalize(n_), normalize(e_))), 1.6), h = 1. - q.y, k = r * h * h * smoothstep(0., .015, q.y) * (.86 + .14 * sin(q.y * 26. - t * 1.7)); gl_FragColor = vec4(mix(vec3(1., .64, .08), vec3(1., .88, .46), r), k * a * mix(.86, .52, n)); }' });
  const r = new THREE.Mesh(new THREE.RingGeometry(.95, 1.35, 40), new THREE.MeshBasicMaterial({ color: 0xffc83a, transparent: true, depthWrite: false, opacity: 0, side: THREE.DoubleSide })); r.rotation.x = -Math.PI / 2; r.position.y = .06;
  const root = new THREE.Group(), c = new THREE.Mesh(g, m); c.frustumCulled = r.frustumCulled = false; c.renderOrder = 5; root.add(c, r); root.name = 'way-light'; root.visible = false; V.S.add(root); let at = null, want = null, on = false, k = 0;
  const L = { root, get at() { return at; }, to(x, z, yes) { on = !!yes; if (on) want = [x, z]; },
    step(dt, x, z, night) {      // it never slides over the ground: it goes out where it stands and comes up again farther on
      const moved = at && want && Math.hypot(at[0] - want[0], at[1] - want[1]) > 2.5, d = at ? Math.hypot(at[0] - x, at[1] - z) : 99, full = on && at && !moved ? Math.min(1, Math.max(0, (d - 5) / 5)) : 0; k += (full - k) * (1 - Math.exp(-dt * (full > k ? 2.6 : 5))); if ((!at || moved) && on && k < .03) { at = want.slice(); V.ground.put(root, at[0], V.map.height(at[0], at[1]), at[1], 0); }
      root.visible = k > .01; if (!root.visible) return; u.a.value = k; u.t.value += dt; u.n.value = night ? 1 : 0; r.material.opacity = .75 * k; r.scale.setScalar(1 + .10 * Math.sin(u.t.value * 2.2)); },
    end() { root.removeFromParent(); g.dispose(); m.dispose(); r.geometry.dispose(); r.material.dispose(); } };
  return L;
}
/* how it is held: both: with two hands before the belly, high: how far up the body, out: how far its middle is from the skin, min: at least, gz: how much nearer to the body the hands are than its middle, grip: half the way between the hands */
const HOLD = { letter: { both: true, high: .56, out: .085, min: .05, grip: .128, tilt: -.30, y: -.02 }, bread: { both: true, gz: -.075, high: .50, out: .185, min: .165, grip: .150, tilt: .06, y: .0 }, pearl: { both: true, gz: -.06, high: .50, out: .16, min: .13, grip: .125, tilt: .30, y: -.03 },
  straw: { both: true, gz: -.02, high: .52, out: .13, min: .10, grip: .17, tilt: 0, y: -.01 }, bucket: { high: .30, out: .13, min: .125, side: 1 }, sack: { both: true, gz: -.055, high: .50, out: .165, min: .125, grip: .118, tilt: 0, y: -.03 }, kite: { both: true, high: .48, out: .12, min: .08, grip: .13, tilt: -.25, y: .05 } };
export async function carry(name, w, o = {}) {
  const key = '../merchants/carry-' + name, H = HOLD[name]; Wear.LIST[key] = 'body'; await Wear.fetchAll([key], o.light); const M = Wear.mesh(w, key, null, o.light); delete Wear.LIST[key]; if (!M || !H) throw new Error('carry ' + name);
  const root = new THREE.Group(); root.name = 'carried'; root.add(M.mesh); M.mesh.castShadow = !!o.shadows; const g = { kind: 'job-' + name }, v = new THREE.Vector3(), c = new THREE.Vector3(), chest = w.bones.chest; w.root.updateWorldMatrix(true, true); chest.getWorldPosition(c); w.root.worldToLocal(c);
  /* arms are long and short: it is held where both hands really get to, first as low and as far out as it looks best, else higher and closer, but never in the belly */
  const reach = s => w.bones['fore' + s].userData.rest.length() + w.bones['hand' + s].userData.rest.length() + .05, far = (at, s, k, z) => v.set(at.x + (H.both ? k * H.grip * z : 0), at.y + (H.both ? (H.y || 0) * z : 0), at.z + (H.gz || 0) * z).add(c).distanceTo(w.armAt[s]) - reach(s) * .97; let best = null;
  for (const z of [1, .9, .8]) for (let up = 0; up <= .36; up += .03) for (const inn of [0, .5, 1]) { if (up && H.high + .10 + up > w.armAt.L.y - .10) continue; /* over the shoulders the body narrows: there it would vanish under the chin */
    const at = w.skinAt(H.high + .10 + up, H.side ? 62 : 0, (H.out - (H.out - H.min) * inn) * z).clone(), no = Math.max(0, far(at, 'L', 1, z), H.both ? far(at, 'R', -1, z) : 0) * 9 + up * .4 + inn * .08 + (1 - z) * .8; if (!best || no < best.no) best = { no, at, z }; }
  root.position.copy(best.at); root.scale.setScalar(best.z); root.rotation.x = H.tilt || 0; chest.add(root);
  const V3 = (x, y, z) => new THREE.Vector3(x, y, z);
  if (H.both) for (const [s, k] of [['L', 1], ['R', -1]]) { const b = g[s] = new THREE.Object3D(), n = V3(k, 0, .10).normalize(); b.position.set(k * H.grip, H.y, H.gz || 0); b.userData = { r: .012, curl: .55 }; b.quaternion.setFromRotationMatrix(new THREE.Matrix4().makeBasis(V3(0, 1, 0), n, V3(0, 1, 0).cross(n))); root.add(b); }
  else { const b = g.L = new THREE.Object3D(), y = V3(1, .15, 0).normalize(), x = V3(0, 0, 1); b.userData = { r: .013, curl: 1 }; b.quaternion.setFromRotationMatrix(new THREE.Matrix4().makeBasis(x, y, V3().crossVectors(x, y))); root.add(b); }
  let held = false; const C = { root, name, get held() { return held; },
    step(free) { if (!!free === held) return; held = !!free; root.visible = held; w.hold(held ? g : null); },
    end() { if (held) w.hold(null); held = false; root.removeFromParent(); } };
  return C;
}

/* the golden mark over the board: there is something new on it */
export async function mark(V, B, o = {}) {
  const key = '../merchants/mark'; Wear.LIST[key] = 'body'; await Wear.fetchAll([key], o.light || V.light); const M = Wear.mesh(null, key, null, V.light); delete Wear.LIST[key]; if (!M) throw new Error('mark');
  const root = new THREE.Group(), g = new THREE.Group(); root.name = 'board-mark'; root.userData.noShadow = 'a sign that floats and nods'; g.add(M.mesh); g.scale.setScalar(1.7); g.position.y = 2.95; root.add(g); V.S.add(root); V.ground.put(root, B[0], V.map.height(B[0], B[1]), B[1], B[2]); let on = false, k = 0, t = 0; root.visible = false;
  return { root, get on() { return on; }, show(yes) { on = !!yes; }, step(dt, me) { k += ((on ? 1 : 0) - k) * (1 - Math.exp(-dt * (on ? 5 : 9))); root.visible = k > .02 && (!me || Math.hypot(me.x - B[0], me.z - B[1]) < 80); if (!root.visible) return; t += dt; const c = o.calm ? 0 : 1; g.scale.setScalar(1.7 * k); g.position.y = 2.95 + Math.sin(t * 2.4) * .05 * c; g.rotation.y = Math.sin(t * 1.2) * .5 * c; }, end() { root.removeFromParent(); } };
}

/* the same golden sign over everybody who has a job for me: seen from far off, where it grows and stands higher, so that it clears the round of the ground, and no larger than it needs to be close by.
     const G = await marks(V, o)      G.set([{ id, at: [x, z], head: metres to the top of the head, aside: true where a page of the 13 pages already hangs there }])      G.step(dt, me, hidden)  hidden: while one talks to somebody: a sign farther back looked like the speaker's own      G.end()
   One small thing of 260 triangles and a soft light each, and only the nearest FEW: a square full of signs says nothing any more. */
export const FEW = 5, SEEN = 300;
/* on a phone about 70 dots high from ten metres, 35 from eighty; lift: over the trees and roofs between us, the farther the higher */
export const grows = d => 3.5 * Math.pow(Math.max(3.5, Math.min(SEEN, d)) / 10, .65), lift = d => Math.min(14, Math.max(0, d - 15) * .11);
export async function marks(V, o = {}) {
  const key = '../merchants/mark', all = new Map(), a = new THREE.Vector3(), b = new THREE.Vector3(); Wear.LIST[key] = 'body'; await Wear.fetchAll([key], true); delete Wear.LIST[key]; 
  /* a soft light behind it, or gold before a bright sky or a yellow field is hard to see */
  const c_ = document.createElement('canvas'); c_.width = c_.height = 64; { const x = c_.getContext('2d'), q = x.createRadialGradient(32, 32, 4, 32, 32, 32); [[0, 1], [.45, .72], [.75, .2], [1, 0]].forEach(([p, k]) => q.addColorStop(p, 'rgba(255,252,236,' + k + ')')); x.fillStyle = q; x.fillRect(0, 0, 64, 64); }
  const tex = new THREE.CanvasTexture(c_), glow = new THREE.SpriteMaterial({ map: tex, transparent: true, depthWrite: false, toneMapped: false, opacity: .8 }); let t = 0, sort = 9, near = new Set(), dead = false;
  const make = e => { Wear.LIST[key] = 'body'; const M = Wear.mesh(null, key, null, true); delete Wear.LIST[key]; const g = new THREE.Group(); g.name = 'job-mark'; g.userData.noShadow = 'a sign that floats and nods'; const s = new THREE.Sprite(glow); s.scale.set(.50, .58, 1); s.position.y = .175; s.renderOrder = 3; s.raycast = () => {}; M.mesh.renderOrder = 4; g.add(s, M.mesh); M.mesh.castShadow = M.mesh.receiveShadow = false; M.mesh.raycast = () => {}; g.visible = false; V.S.add(g); return { g, k: 0, on: true, e, turn: all.size * 1.7 }; };
  return { all, set(L) { const has = new Set(L.map(e => e.id)); for (const [id, x] of all) if (!has.has(id)) x.on = false; for (const e of L) { const x = all.get(e.id); if (x) { x.e = e; x.on = true; } else all.set(e.id, make(e)); } sort = 9; },
    step(dt, me, hidden) {
      if (dead || !me || !all.size) return; t += dt; if ((sort += dt) > .4) { sort = 0; near = new Set([...all.values()].filter(x => x.on).sort((p, q) => Math.hypot(p.e.at[0] - me.x, p.e.at[1] - me.z) - Math.hypot(q.e.at[0] - me.x, q.e.at[1] - me.z)).slice(0, FEW)); }
      for (const [id, x] of all) { const e = x.e, d = Math.hypot(me.x - e.at[0], me.z - e.at[1]), to = x.on && near.has(x) && !hidden && d < SEEN && !V.inHall ? 1 : 0; x.k += (to - x.k) * (1 - Math.exp(-dt * (to ? 5 : 9))); if (!x.on && x.k < .02) { x.g.removeFromParent(); all.delete(id); continue; } x.g.visible = x.k > .02; if (!x.g.visible) continue;
        const c = o.calm ? 0 : 1, z = grows(d), y = V.map.height(e.at[0], e.at[1]), wide = e.aside ? .25 * Math.max(1.3, Math.min(3.6, d / 10)) + .12 * z + .15 : 0, hop = c * Math.pow(Math.abs(Math.sin(t * 2.1 + x.turn)), 1.4) * .09 * z;
        /* it stands on the merchant's own upright; behind the round of the ground it climbs by as much as that hides */
        const up = e.head + (e.aside ? .62 : .20) + hop + lift(d); V.ground.put(x.g, e.at[0], y + up, e.at[1], 0); if (wide) { a.set(1, 0, 0).applyQuaternion(V.cam.quaternion); x.g.position.addScaledVector(a, wide); }
        /* it looks at whoever comes, and sways a little */ x.g.updateMatrixWorld(true); b.copy(V.cam.position); x.g.worldToLocal(b); x.g.rotateY(Math.atan2(b.x, b.z) + c * Math.sin(t * 1.2 + x.turn) * .4); x.g.scale.setScalar(z * x.k); }
    }, end() { dead = true; for (const x of all.values()) x.g.removeFromParent(); all.clear(); tex.dispose(); glow.dispose(); } };
}

/* something that lies about in the world until it is found: the lost kite on its roof */
export async function prop(V, name, x, y, z, o = {}) {
  const key = '../merchants/carry-' + name; Wear.LIST[key] = 'body'; await Wear.fetchAll([key], V.light); const M = Wear.mesh(null, key, null, V.light); delete Wear.LIST[key]; if (!M) throw new Error('prop ' + name);
  const root = new THREE.Group(), g = new THREE.Group(); root.name = 'found-' + name; g.add(M.mesh); g.scale.setScalar(o.size || 1.25); g.position.y = o.up || .34; g.rotation.set(-.35, .5, .18); M.mesh.castShadow = !V.light; root.add(g); V.S.add(root); V.ground.put(root, x, y, z, o.q || 0); let t = 0;
  return { root, step(dt) { t += dt; if (!o.calm) g.rotation.z = .18 + Math.sin(t * 1.7) * .06 + Math.sin(t * 4.1) * .02; }, end() { root.removeFromParent(); } };
}
