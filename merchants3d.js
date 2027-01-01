/* merchants3d.js: the quokkas who sell along the road, and the white dove at the lake (tools/blender/quokka). One body for the whole family, with bones, fur, hands and
   faces like the ten characters', in another shade each, and for every place a shop to carry on the back, a hat and clothes that belong there.
   (The owner, 29 Dec 2026: "Let's do quokkas".)
     const M = await merchant(place, { light, calm, seed })     place: an id of the world (WORLD.md); 'lake' is the dove
     M.root            an Object3D: feet at y 0, looking along +z, about 1.3 high (1.7 with what is on the back); put it where the place says
     M.update(dt, now) once a frame       M.look(v)  who is looked at, in the scene's own measure, or null
     M.hello()         waves    M.glad()  a page was won: both arms up, a small hop    M.talk(yes)  while its window is open
     M.dispose()
     'guide' is no merchant: the one in the village who asks which verses the world should give, with an open book in both paws. M.mark(false) takes the golden mark over its head away
   It answers whoever comes: turns its head and eyes, then the body a little, waves once. `light` takes the small files. */
import * as THREE from './vendor/three-0.160.0.module.min.js';
import { built, dressed } from './characters3d-wear.js?v=17';
import { loadFolk, follow } from './characters3d.js';
export const MERCHANTS = ['village', 'harvest', 'circuit', 'beach', 'outback', 'camp', 'bridge', 'city', 'study', 'train', 'lodge', 'blossom', 'library', 'lake', 'mountain'];      // at the hall on the Mountain's top a second dove
const clamp = (x, a = 0, b = 1) => Math.min(b, Math.max(a, x)), near = (dt, k) => 1 - Math.exp(-dt * k), v = new THREE.Vector3();
export async function merchant(place, o = {}) {
  const dove = /^(lake|mountain|dove)$/.test(place), guide = place === 'guide', seed = o.seed || 0, root = new THREE.Group(), body = new THREE.Group(); root.name = 'merchant-' + place; root.add(body);
  let look = null, seen = false, talks = false, yaw = 0, pit = 0, turn = 0, away = 9, glad = 0, t = 0;
  const kind = dove ? 'dove' : 'quokka', eyes = dove ? .87 : .95, name = '../merchants/' + (dove ? 'dove' : place) + (o.light ? '-lite' : '');
  const C = await loadFolk('merchants/' + kind, { detail: o.light ? 'light' : 'full', seed: kind + place + seed, calm: o.calm, shadows: o.shadows, fur: o.fur }), W = await dressed(C, name); W.mesh.castShadow = W.mesh.receiveShadow = !!o.shadows; W.mesh.frustumCulled = false;
  const worn = new THREE.Group(); worn.name = 'shop'; worn.add(W.mesh); C.root.add(worn); body.add(C.root); C.material.color.setRGB(...W.head.coat); if (C.coat) { C.coat.material.color.copy(C.material.color); C.coat.on.push(worn); C.coat.stale = C.coat.easy = true; /* a few milliseconds of it at a time: in one go it stopped a slow phone for half a second (v2.788.0) */ }
  /* under a hat the ears go a little out and down, and only stir there: its openings are cut for them (open_ in tools/blender/quokka/kit.py) */
  const E = W.head.ears; if (E) { C.earsHeld = true; C.step = () => { for (const [n, g] of [['earL', 1], ['earR', -1]]) { const b = C.bones[n], r = b.userData.rest; b.position.set(r.x + g * E[1], r.y - E[2], r.z); b.rotation.z += g * E[0] * Math.PI / 180; } }; }
  /* the one with the open book (tools/blender/quokka/merchants.py, BOOK): both paws hold its edges all the time, and a golden mark hangs over the head until it is taken away */
  let mark = null, hop = 0; if (guide) {
    const book = new THREE.Group(); book.position.set(0, .440, .408).sub(C.bones.chest.getWorldPosition(v.clone())); book.rotation.x = -34 * Math.PI / 180; C.bones.chest.add(book); const g = { kind: 'book' };
    for (const [s, k] of [['L', 1], ['R', -1]]) { const b = g[s] = new THREE.Object3D(); b.position.set(k * .236, -.050, .052); b.userData = { r: .004, curl: 1 }; b.quaternion.setFromRotationMatrix(new THREE.Matrix4().makeBasis(new THREE.Vector3(0, 1, 0), new THREE.Vector3(k, 0, .12).normalize(), new THREE.Vector3().crossVectors(new THREE.Vector3(0, 1, 0), new THREE.Vector3(k, 0, .12).normalize()))); book.add(b); }
    C.hold(g); const m = await built('../merchants/mark' + (o.light ? '-lite' : '')); mark = new THREE.Group(); mark.name = 'mark'; for (const n in m.parts) mark.add(m.parts[n]); mark.userData.drop = m.drop; root.add(mark);
  }
  const M = { root, place, height: dove ? 1.16 : 1.3, character: C,
    look(p) { look = p ? (look || new THREE.Vector3()).copy(p) : null; if (look && !seen && away > 4) M.hello(); seen = !!look; },
    hello() { if (guide) { hop = 1; C.express('happy', { hold: 2 }); } else if (!glad) C.react('join'); return M; }, mark(yes) { if (mark) mark.visible = !!yes; return M; }, glad() { glad = 1.5; C.react('finish'); return M; }, talk(yes) { talks = !!yes; C.talk(talks); C.express('smile'); return M; },
    update(dt, now) {
      t = now === undefined ? t + dt : now + seed * 3.1; away = seen ? 0 : away + dt; glad = Math.max(0, glad - dt); let y = 0, p = 0;
      if (look) { root.updateWorldMatrix(true, false); v.copy(look); root.worldToLocal(v); y = clamp(follow(Math.atan2(v.x, v.z), turn), -1.3, 1.3); p = clamp(-Math.atan2(v.y - eyes, Math.hypot(v.x, v.z)), -.55, .35); }
      yaw += (y - yaw) * near(dt, 6); pit += (p - pit) * near(dt, 6); turn += ((look ? y - clamp(y, -.42, .42) : 0) - turn) * near(dt, 2.4); body.rotation.y = turn; if (mark) { hop = Math.max(0, hop - dt); body.position.y = Math.abs(Math.sin(hop * 2 * Math.PI)) * .05 * (o.calm ? 0 : 1); mark.position.set(Math.sin(turn) * .02, 1.50 + Math.sin(t * 2.4) * .025 * (o.calm ? 0 : 1), 0); mark.rotation.y = turn + Math.sin(t * 1.2) * .35 * (o.calm ? 0 : 1); }      // the head leads, the body follows: a head turned far would meet the shop on the back
      if (look) { root.updateWorldMatrix(true, true); v.copy(look); root.worldToLocal(v); const far = Math.hypot(v.x, v.z); v.y = clamp(v.y, eyes - far * .16, eyes + far * .17) + 1.4 - eyes; C.lookAt(root.localToWorld(v), true); } else C.lookAt(null);      // a character's eyes are taken for 1.4 high, theirs are lower
      C.update(dt, t);
    },
    dispose() { root.removeFromParent(); C.dispose(); if (mark && mark.userData.drop) mark.userData.drop(); } };
  M.update(0, o.now); return M;
}
