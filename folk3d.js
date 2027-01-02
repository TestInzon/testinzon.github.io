/* folk3d.js · the villagers who stroll in 13 Overworld, as one sees them: seven bodies of our own (tools/blender/folk: a possum, a bilby, a numbat, a quoll, a sugar glider, a pelican, a frilled lizard),
   each in as many coats and clothes as a place asks for (folk-<place>.js). What they say and where they go: folk.js.
     const M = await folk({ body, wear, coat, size, seed, light, calm, shadows })      coat: [r, g, b] by which the picture of the skin is multiplied; a coat of its own has brows of its own shade too
     M.root        feet at y 0, looking along +z       M.high      how tall with ears and hat, metres       M.eyes      how high the eyes are
     M.look(v)     who is looked at, in the scene's own measure, or null      M.talk(yes)     M.hello()     M.glad()     M.sit(yes)     on a bench .49 high
     M.walk(x, z, q, vx, vz)     where it stands on the flat ground, which way it faces and how it moves, metres a second: real steps, no foot slides (walk3d.js). Before every update
     M.update(dt, now)     once a picture      M.stands     how far it has turned on the spot to whom it looks at      M.dispose() */
import * as THREE from './vendor/three-0.160.0.module.min.js';
import { dressed } from './characters3d-wear.js?v=17';
import { loadFolk, follow } from './characters3d.js';
import { stride } from './walk3d.js?v=2.1144.0';
const clamp = (x, a, b) => Math.min(b, Math.max(a, x)), near = (dt, k) => 1 - Math.exp(-dt * k), V = new THREE.Vector3();
/* eyes: their height; waddle: how much it rocks from foot to foot, where that is more than the others; frill: how far a frill is open at rest; seat: how high its body is over the bench, and how far back, when it sits */
const SEAT = [.44, .06], BODY = { possum: { eyes: .985, high: 1.36 }, bilby: { eyes: .985, high: 1.62 }, numbat: { eyes: .985, high: 1.36 }, quoll: { eyes: .985, high: 1.32 }, glider: { eyes: .985, high: 1.36 },
  pelican: { eyes: 1.062, high: 1.44, waddle: .10, seat: [.44, -.12] }, lizard: { eyes: 1.018, high: 1.36, frill: .80 }, lyrebird: { eyes: 1.018, high: 1.42, waddle: .08, seat: [.44, -.10] } };
export async function folk(o) {
  const B = BODY[o.body], size = o.size || 1, seed = String(o.seed || o.body), root = new THREE.Group(), body = new THREE.Group(); root.name = 'folk-' + seed; root.add(body); body.scale.setScalar(size);
  const C = await loadFolk('merchants/' + o.body, { detail: o.light ? 'light' : 'full', seed, calm: o.calm, shadows: o.shadows, fur: o.fur }), W = await dressed(C, '../merchants/' + o.wear + (o.light ? '-lite' : ''));
  const worn = new THREE.Group(); worn.name = 'worn'; worn.add(W.mesh); W.mesh.castShadow = W.mesh.receiveShadow = !!o.shadows; W.mesh.frustumCulled = false; C.root.add(worn); body.add(C.root);
  if (o.coat) { C.material.color.setRGB(...o.coat); const u = C.material.userData.u; if (u && u.uBrowC) u.uBrowC.value.setRGB(.10, .055, .035); }
  if (C.coat) { C.coat.material.color.copy(C.material.color); C.coat.on.push(worn); C.coat.stale = C.coat.easy = true; }
  const E = W.head.ears; if (E) C.earsHeld = true;      // under a hat the ears go a little out and down, and only stir there: its openings are cut for them
  let look = null, talks = false, turn = 0, open = B.frill || 1, pop = 0, gait = null, on = null, sits = 0, sat = false;
  C.step = () => {
    if (on && gait && !sat) { gait.wear(on[0], on[1], on[2]);
      /* rocking over the foot that stands */
      const F = gait.feet, up = f => f && f.t < 1 ? Math.sin(Math.PI * f.t) : 0, k = (B.waddle || .035) * clamp(gait.speed / .7, 0, 1) * (o.calm ? .4 : 1) * (up(F.L) - up(F.R)); C.bones.root.rotation.z -= k; if (C.bones.head) C.bones.head.rotation.z += k * .7; }
    if (E) for (const [n, g] of [['earL', 1], ['earR', -1]]) { const b = C.bones[n], r = b.userData.rest; b.position.set(r.x + g * E[1], r.y - E[2], r.z); b.rotation.z += g * E[0] * Math.PI / 180; }
    if (C.bones.frill) C.bones.frill.scale.set(open, open, 1);
  };
  const M = { root, body, character: C, high: B.high * size, eyes: B.eyes * size, kind: B, get stands() { return turn; }, /* the finer body takes over from the lighter one: turned and posed as it stands, head and all */ goOn(old) { C.goOn(old.character.goesOn()); turn = old.stands; },
    sit(yes) { if (sat === !!yes) return; sat = !!yes; C.pose(sat ? 'sit' : 'stand', { speed: 7 }); if (gait) { gait.off(); gait.here(); } },
    walk(x, z, q, vx, vz) { on = [x / size, z / size, q + turn || 1e-6 /* walk3d.js takes 0 for "not yet" */, vx / size, vz / size]; if (!gait) gait = stride(C, !!o.calm, o.step); },
    look(p) { look = p ? (look || new THREE.Vector3()).copy(p) : null; }, talk(yes) { if (talks === !!yes) return; talks = !!yes; C.talk(talks); C.express('smile'); },
    hello() { C.react('join'); pop = 1.4; }, glad() { C.react('finish'); pop = 1.6; }, pop() { pop = 1.4; }, /* along with somebody's song, unless they talk */ sway(s) { if (!talks) C.sway(s); },
    update(dt, now) {
      let y = 0; const eyes = M.eyes, v = on ? Math.hypot(on[3], on[4]) : 0; if (on) { gait.step(dt, on[0], on[1], on[2], on[3], on[4], 0); } sits += ((sat ? 1 : 0) - sits) * near(dt, 6); { const S = B.seat || SEAT; body.position.set(0, S[0] * sits, -S[1] * sits); }
      if (look) { root.updateWorldMatrix(true, true); V.copy(look); root.worldToLocal(V); y = clamp(follow(Math.atan2(V.x, V.z), turn), -1.3, 1.3); const far = Math.hypot(V.x, V.z); V.y = clamp(V.y, eyes - far * .16, eyes + far * .17) + 1.4 - eyes; C.lookAt(root.localToWorld(V), true); } else C.lookAt(null);
      turn += ((look && v < .12 && !sat ? y - clamp(y, -.42, .42) : 0) - turn) * near(dt, 2.4); body.rotation.y = turn; pop = Math.max(0, pop - dt);
      if (B.frill) open += ((pop > 0 ? 1.06 : B.frill) - open) * near(dt, pop > 0 ? 14 : 3); C.update(dt, now);
    },
    dispose() { root.removeFromParent(); C.dispose(); } };
  M.update(0, o.now || 0); return M;
}
