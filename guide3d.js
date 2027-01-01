/* guide3d.js · the guide of the village as one sees it (guide.js: what it says and asks): the quokka in a blue cape with a big open book in both paws, and a golden
   mark over its head until one has spoken to it. Its body and clothes are built with the merchants of the road (tools/blender/quokka; characters3d/merchants/quokka,
   guide, mark). This is merchant('guide') of merchants3d.js with nothing it needs from there: once that file is on the site, guide() below can be that one line.
     const M = await guide({ who, light, calm, shadows })     M.root: feet at y 0, looking along +z, 1.3 high
     M.update(dt, now)   M.look(v) who is looked at, in the scene's own measure, or null   M.hello()   M.talk(yes)   M.glad()   M.mark(yes)   M.dispose() */
import * as THREE from './vendor/three-0.160.0.module.min.js';
import * as Wear from './characters3d-wear.js?v=17';
import { loadFolk, follow } from './characters3d.js';
const clamp = (x, a, b) => Math.min(b, Math.max(a, x)), near = (dt, k) => 1 - Math.exp(-dt * k), v = new THREE.Vector3(), V = (x, y, z) => new THREE.Vector3(x, y, z), MARK = '../merchants/mark', EYES = .95;
/* who: the quokka with the open book, or the echidna in the postie's cap by the noticeboard (jobs.js; built by tools/blender/quokka/echidna_body.py, echidna_paint.py, postie.py) */
const WHO = { guide: { body: 'merchants/quokka', suit: '../merchants/guide', seed: 'quokkaguide0', book: true }, postie: { body: 'merchants/echidna', suit: '../merchants/postie', seed: 'echidnapostie' } };
export async function guide(o = {}) {
  const I = WHO[o.who || 'guide'], SUIT = I.suit, lite = o.light ? '-lite' : ''; for (const k of [SUIT, MARK]) Wear.LIST[k] = 'body';
  const [C] = await Promise.all([loadFolk(I.body, { detail: o.light ? 'light' : 'full', seed: I.seed, calm: o.calm, shadows: o.shadows, fur: o.fur }), Wear.fetchAll([SUIT, MARK], o.light)]); for (const k of [SUIT, MARK]) Wear.LIST[k] = 'body';      // two who carry the mark may be made at the same time
  const suit = Wear.mesh(C, SUIT, null, o.light), head = Wear.here.get(SUIT + lite), gold = Wear.mesh(C, MARK, null, o.light); for (const k of [SUIT, MARK]) delete Wear.LIST[k]; if (!suit || !gold) throw new Error(o.who || 'guide');
  const root = new THREE.Group(), body = new THREE.Group(), mark = new THREE.Group(), worn = new THREE.Group(); root.name = 'guide'; worn.name = 'suit'; mark.add(gold.mesh); worn.add(suit.mesh); suit.mesh.castShadow = suit.mesh.receiveShadow = !!o.shadows; suit.mesh.frustumCulled = false; C.root.add(worn); body.add(C.root); root.add(body, mark);
  C.material.color.setRGB(...head.coat); if (C.coat) { C.coat.material.color.copy(C.material.color); C.coat.on.push(worn); C.coat.stale = C.coat.easy = true; }
  /* under the cap the ears go a little out and down, and only stir there: its openings are cut for them */
  const E = head.ears; if (E) { C.earsHeld = true; C.step = () => { for (const [n, g] of [['earL', 1], ['earR', -1]]) { const b = C.bones[n], r = b.userData.rest; b.position.set(r.x + g * E[1], r.y - E[2], r.z); b.rotation.z += g * E[0] * Math.PI / 180; } }; }
  /* both paws hold the edges of the book all the time (tools/blender/quokka/merchants.py, BOOK) */
  if (I.book) { const book = new THREE.Group(), g = { kind: 'book' }; book.position.set(0, .440, .408).sub(C.bones.chest.getWorldPosition(v.clone())); book.rotation.x = -34 * Math.PI / 180; C.bones.chest.add(book);
  for (const [s, k] of [['L', 1], ['R', -1]]) { const b = g[s] = new THREE.Object3D(), n = V(k, 0, .12).normalize(); b.position.set(k * .236, -.050, .052); b.userData = { r: .004, curl: 1 }; b.quaternion.setFromRotationMatrix(new THREE.Matrix4().makeBasis(V(0, 1, 0), n, V(0, 1, 0).cross(n))); book.add(b); } C.hold(g); }
  let look = null, seen = false, away = 9, talks = false, turn = 0, t = 0, size = 0, on = false, hop = 0;
  const M = { root, high: 1.3, character: C, look(p) { look = p ? (look || V(0, 0, 0)).copy(p) : null; if (look && !seen && away > 4) M.hello(); seen = !!look; }, hello() { hop = 1; C.express('happy', { hold: 2 }); if (!I.book) C.react('join'); }, glad() { hop = 1; C.react('finish'); }, talk(yes) { if (talks === !!yes) return; talks = !!yes; C.talk(talks); C.express('smile'); }, mark(yes) { on = !!yes; },
    update(dt, now) {
      const k = o.calm ? 0 : 1; t = now === undefined ? t + dt : now; away = seen ? 0 : away + dt; let y = 0;
      if (look) { root.updateWorldMatrix(true, true); v.copy(look); root.worldToLocal(v); y = clamp(follow(Math.atan2(v.x, v.z), turn), -1.3, 1.3); const far = Math.hypot(v.x, v.z); v.y = clamp(v.y, EYES - far * .16, EYES + far * .17) + 1.4 - EYES; C.lookAt(root.localToWorld(v), true); } else C.lookAt(null);      // a character's eyes are taken for 1.4 high, these are lower
      turn += ((look ? y - clamp(y, -.42, .42) : 0) - turn) * near(dt, 2.4); hop = Math.max(0, hop - dt); body.rotation.y = turn; body.position.y = Math.abs(Math.sin(hop * 2 * Math.PI)) * .05 * k; C.update(dt, t);
      size += ((on ? 1 : 0) - size) * near(dt, on ? 5 : 9); mark.visible = size > .02; if (mark.visible) { mark.position.set(Math.sin(turn) * .02, 1.50 + Math.sin(t * 2.4) * .03 * k, 0); mark.rotation.y = turn + Math.sin(t * 1.2) * .5 * k; mark.scale.setScalar(size); }
    },
    dispose() { root.removeFromParent(); C.dispose(); } };
  M.update(0, o.now || 0); return M;
}
