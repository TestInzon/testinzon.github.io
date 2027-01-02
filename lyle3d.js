/* lyle3d.js · Lyle the lyrebird at the start line of the race day circuit, as one sees him (lyle.js: what he says, and the races he lines up)
   ─────────────────────────────────────────────────────────────────
   The owner, 2 Jan 2027: "also let there be another character who can allow to start an actual driving racing match in the overworld's racing area". His body, cap and scarf: tools/blender/folk
   (folk_smooth.py, Lyre; folk_wear.py, lyrebird). He walks, looks and talks as every villager does (folk3d.js); what is his own is the flag of the finish line, held in the feathers of his right wing.
     const M = await lyle({ light, calm, shadows, size, seed })      all that folk() answers, and:
     M.flag(how)     "rest" upright beside him, as he stands · "up" high over his head · "swish" down and round once, then at rest again
     M.mark(yes)     the golden mark over his head, until one has met him      M.dispose() */
import * as THREE from './vendor/three-0.160.0.module.min.js';
import { POSES, KIND_POSES } from './characters3d.js';
import * as Wear from './characters3d-wear.js?v=17';
import { folk } from './folk3d.js?v=2.1122.0';
const HANG = { a: [.30, -.95, .06], f: [.10, -.98, .14] }, own = (name, R, more) => { const p = { L: HANG, R, ...more }; POSES[name] = p; KIND_POSES.wings[name] = p; };
/* upper arm, fore arm: which way each points, outwards, up, forwards. The stick stands across the fore arm, so it is upright while that points forwards */
own('lyleRest', { a: [.86, -.50, .10], f: [-.16, -.04, .98] }); own('lyleUp', { a: [.74, .62, .26], f: [-.08, .34, .94] }, { chest: -.06 }); own('lyleDown', { a: [.72, -.42, .55], f: [.10, -.72, .68] }, { chest: .10 });
const MARK = '../merchants/mark', GRIP = [.016, -.108, .006], LONG = .98, LOW = -.24, W = .46, H = .32;      // from the wing's own hand to where the stick runs through it (folk_smooth.py, Lyre.GRIP)
export async function lyle(o) {
  const M = await folk({ body: 'lyrebird', wear: 'lyrebird-wear', size: 1.06, seed: 'lyle', ...o }), C = M.character, made = [], keep = x => (made.push(x), x);
  C.pose('lyleRest', { instant: true });
  const F = new THREE.Group(); F.name = 'flag'; F.position.set(...GRIP); const wood = keep(new THREE.MeshStandardMaterial({ color: '#c08a4c', roughness: .7 })), gold = keep(new THREE.MeshStandardMaterial({ color: '#f2b92e', roughness: .45, metalness: .2 }));
  const n = o.light ? 6 : 10, pole = new THREE.Mesh(keep(new THREE.CylinderGeometry(.0125, .0135, LONG, n).rotateX(Math.PI / 2)), wood); pole.position.z = LOW + LONG / 2; const knob = new THREE.Mesh(keep(new THREE.SphereGeometry(.026, o.light ? 8 : 14, o.light ? 6 : 10)), gold); knob.position.z = LOW + LONG + .012;
  /* the cloth: eight squares by six, each of one colour, and it moves by itself */
  const nx = o.light ? 8 : 16, ny = o.light ? 6 : 6, P = new Float32Array((nx + 1) * (ny + 1) * 3), at = (i, j) => j * (nx + 1) + i, sq = [[], []]; for (let j = 0; j < ny; j++) for (let i = 0; i < nx; i++) { const a = at(i, j), b = at(i + 1, j), c = at(i, j + 1), d = at(i + 1, j + 1); sq[(Math.floor(i * 8 / nx) + j) % 2].push(a, b, c, b, d, c); }
  const g = keep(new THREE.BufferGeometry()); g.setAttribute('position', new THREE.BufferAttribute(P, 3)); g.setIndex([...sq[0], ...sq[1]]); g.addGroup(0, sq[0].length, 0); g.addGroup(sq[0].length, sq[1].length, 1); const cloth = new THREE.Mesh(g, ['#fbf4e4', '#262931'].map(c => keep(new THREE.MeshStandardMaterial({ color: c, roughness: .86, side: THREE.DoubleSide })))); cloth.frustumCulled = false;
  let t = 0, far = 0, was = null, left = 0, step = 0; const v = new THREE.Vector3(), top = LOW + LONG - .022;
  const wave = () => { const a = o.calm ? .35 : 1; for (let j = 0; j <= ny; j++) for (let i = 0; i <= nx; i++) { const k = i / nx, q = at(i, j) * 3, y = j / ny; P[q] = -.012 - W * k * (1 - .05 * k * (1 + Math.sin(t * 1.9 - k * 3))); P[q + 1] = a * k * (.045 * Math.sin(k * 6.4 - t * 3.1 + y * .8) + .016 * Math.sin(k * 11 - t * 4.7)) + far * k * k; P[q + 2] = top - H * y - .035 * k * k - .012 * k * Math.sin(k * 5 - t * 2.6); } g.attributes.position.needsUpdate = true; g.computeVertexNormals(); }; wave();
  F.add(pole, knob, cloth); F.traverse(m => { if (m.isMesh) m.castShadow = !!o.shadows; }); C.bones.handR.add(F);
  let gold3 = null, on = false, size = 0; const mark = new THREE.Group(); M.root.add(mark); Wear.LIST[MARK] = 'body'; Wear.fetchAll([MARK], o.light).then(() => { Wear.LIST[MARK] = 'body'; gold3 = Wear.mesh(C, MARK, null, o.light); delete Wear.LIST[MARK]; if (gold3) mark.add(gold3.mesh); }).catch(() => {});
  const old = M.update, end = M.dispose;
  return Object.assign(M, {
    hold: F, mark(yes) { on = !!yes; },
    flag(how) { if (how === 'up') { left = 0; C.pose('lyleUp', { speed: 7 }); } else if (how === 'swish') { left = 1.1; C.pose('lyleDown', { speed: 13 }); M.glad(); } else { left = 0; C.pose('lyleRest', { speed: 5 }); } },
    update(dt, now) { t += dt; step += dt; old(dt, now); size += ((on ? 1 : 0) - size) * (1 - Math.exp(-dt * 6)); mark.visible = size > .02; if (mark.visible) { mark.position.set(0, 1.60 + Math.sin(t * 2.4) * (o.calm ? 0 : .03), .06); mark.rotation.y = o.calm ? 0 : Math.sin(t * 1.2) * .5; mark.scale.setScalar(size); } if (left > 0 && (left -= dt) <= 0) C.pose('lyleRest', { speed: 5 });
      if (step < (o.light ? .066 : .03)) return; /* swung, the cloth stays behind a little */ C.bones.handR.getWorldPosition(v); if (was) { const s = Math.min(1, v.distanceTo(was) / step / 3); far += ((o.calm ? 0 : -s * .22) - far) * Math.min(1, step * 9); } (was = was || new THREE.Vector3()).copy(v); step = 0; wave(); },
    dispose() { F.removeFromParent(); made.forEach(x => x.dispose()); end.call(M); } });
}
