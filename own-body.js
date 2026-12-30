/* own-body.js — v2.962.0 · through one's own eyes (Change view) one sees oneself on looking down: tummy, paws, feet, clothes (the owner, 30 Dec 2026: "First person view should
   allow to see body when looking far down enough"). Only on this device: nobody else sees anything of it.
     const own = ownBody({ calm });
     own.eye(me, yaw, down, dt, cut, out)   where the eyes are, in the place's own metres (out), while `me` still stands flat on the map. yaw: where one looks. down: how far, radians
     own.q                                  how the body is turned for my own picture: it comes along with the eyes, as a neck turns only so far
     own.seen                               false in a somersault or as a ball: there one would look into oneself
     own.bare(w, on)                        the head with all on it (ears, bill, hat, glasses) goes for the picture through the eyes; the shadow was drawn before, whole
   On a ride the eyes are ride3d.js's own; only the head goes the same way. */
import * as THREE from './vendor/three-0.160.0.module.min.js';

const clamp = (x, a, b) => Math.min(b, Math.max(a, x)), turnTo = (a, b) => { const d = b - a; return d - Math.round(d / (Math.PI * 2)) * Math.PI * 2; }, near = (a, b, k, dt) => a + (b - a) * (1 - Math.exp(-dt * k));
const ease = k => k * k * (3 - 2 * k);
const NECK = .7;                                     // as far as a head turns before the body comes along
/* and right at the bottom one leans out over one's tummy, or nobody round would ever see their own feet */
const OVER = { finn: .36, wommy: .62, lumi: .40, koki: .32, koda: .62, paddy: .60, kiki: .32, roo: .14, wally: .14, maggie: .32 };
/* how far the eyes come forward on the way down, past one's own chest: a head bends at the neck */
const REACH = { finn: .20, wommy: .24, lumi: .24, koki: .20, koda: .22, paddy: .22, kiki: .20, roo: .14, wally: .16, maggie: .20 };
/* Sunny is so small that the water would hide all of her from her own eyes: for them alone she swims a little higher */
const UP = { koki: .3 };
const TURNS = /^(flip|ball|twirl)$/, UNDER = /^(dig|ball)$/, HEAD = /^(head|ear|face|eyes)$/;

export function ownBody({ calm, blocked } = {}) {
  const v = new THREE.Vector3(), c = new THREE.Vector3(), off = new THREE.Vector3(); let had = null, over = 0, q = 0, bend = 0, low = 0;
  /* never into a wall one stands against */
  const reach = (me, yaw, b, least, h) => { if (blocked) while (b > least && blocked(me.x + off.x + Math.sin(yaw) * (b + .12), me.y + h, me.z + off.z + Math.cos(yaw) * (b + .12))) b -= .06; return Math.max(least, b); };
  let over_ = .3, up_ = 0, who = null; const F = { q: 0, tilt: 0 /* leaning out, the eyes look back at one's own toes */, seen: true,
    eye(me, yaw, down, dt, cut, out) {
      who = me; const w = me.w, B = w.bones, root = w.root; if (had !== w) { had = w; cut = true; let y = 0; for (let b = B.head; b && b.isBone; b = b.parent) y += (b.userData.rest || b.position).y; const f = ((w.info.sockets || {}).face || [])[1]; over = ((f ? f[1] : me.tall / root.scale.y) - y) * root.scale.y; } /* between the eyes as the model has them: Lumi's sit higher than where a name hangs, Sunny's lower */ if (calm) dt *= 3;
      /* the body: the way one goes, or, standing, where one looks; whoever walks backwards goes on looking ahead */
      const free = !me.riding && !me.act && !(me.mv && me.mv.s && /^(climb|ledge|over|chute|nap)$/.test(me.mv.s.mode)); let to = me.q; if (free) { const d = turnTo(yaw, me.q), v_ = Math.hypot(me.vx, me.vz); to = yaw + (v_ > .5 ? Math.abs(d) > 1.9 ? turnTo(0, d + Math.PI) : clamp(d, -1.1, 1.1) : clamp(turnTo(yaw, cut ? yaw : q), -NECK, NECK) * (1 - low)); }
      q = cut ? to : q + turnTo(q, to) * (1 - Math.exp(-dt * (free ? 9 : 30))); F.q = q; root.rotation.y = q;
      B.head.updateWorldMatrix(true, false); v.setFromMatrixPosition(B.head.matrixWorld); c.setFromMatrixPosition(B.chest.matrixWorld); const s = me.mv && me.mv.s, up = v.y - c.y; F.seen = !(s && (TURNS.test(s.kind || '') && s.mode === 'air' || UNDER.test(s.mode))) && up > -.05;
      /* bent forward, in a leap or swimming, the eyes are ahead of the shoulders and not over them: nobody sees their own back */ c.subVectors(v, c).normalize(); { const k = ease(clamp((Math.acos(clamp(c.y, -1, 1)) - .35) / .6, 0, 1)) * (s && /^(swim|dive)$/.test(s.mode) ? .4 : .75); v.x += c.x * over * k; v.z += c.z * over * k; v.y -= over * k * (1 - Math.max(0, c.y)); }
      v.x -= me.x; v.y -= me.y; v.z -= me.z; if (cut) off.copy(v); else { off.x = near(off.x, v.x, 14, dt); off.z = near(off.z, v.z, 14, dt); off.y = near(off.y, v.y, 9, dt); }
      low = Math.pow(clamp(down / 1.3, 0, 1), 1.2); bend = near(bend, reach(me, yaw, low * (REACH[w.id] || .2) + (s && s.mode === 'swim' ? UP[w.id] ? .5 : 0 : 1) * ease(clamp((down - 1.1) / .36, 0, 1)) * (over_ = OVER[w.id] || .3), low * (REACH[w.id] || .2), off.y + over), cut ? 1e3 : 12, dt); const lean = Math.max(0, bend - low * (REACH[w.id] || .2)); F.tilt = lean * .74; up_ = near(up_, s && s.mode === 'swim' ? UP[w.id] || 0 : 0, cut ? 1e3 : 5, dt); return out.set(me.x + off.x + Math.sin(yaw) * bend, me.y + off.y + over - lean * .34 + up_, me.z + off.z + Math.cos(yaw) * bend); },
    /* what is worn at the neck and on the body keeps the head it was cut for, or its collar would be drawn into the neck in spikes: it bends by a copy of the bones, taken while the head is still there */
    bare(w, on) { const h = w.bones.head, list = [];
      /* the water stands right at a swimmer's neck: a band, a chain, a scarf or a collar would be cut in two by it, one half dry and one a ghost, so what is worn is left out of this one picture */
      if (on && who && who.w === w && !who.riding && who.mv && who.mv.s && who.mv.s.mode === 'swim') w.dry = [w.own, ...(w.acc || [])].filter(q => q && q.visible && !HEAD.test(q.userData.spot || '') && ((q.visible = false), true)); else if (!on && w.dry) { for (const q of w.dry) q.visible = true; w.dry = null; }
      if (on ? up_ > .002 && who && who.w === w && !who.riding : w.up) { w.root.position.y += on ? (w.up = up_) : -w.up; if (!on) w.up = 0; w.root.updateMatrixWorld(true); }
      if (on) { const worn = [w.own, ...(w.acc || [])].filter(q => q && q.visible && !HEAD.test(q.userData.spot || '')); for (const q of worn) q.traverse(m => { if (m.isSkinnedMesh) list.push(m); }); if (list.length) { const k = w.skeleton, c = w.cut || (w.cut = Object.assign(new THREE.Skeleton(k.bones, k.boneInverses), { update() {} })); k.update(); c.boneMatrices.set(k.boneMatrices.subarray(0, c.boneMatrices.length)); if (!c.boneTexture) c.computeBoneTexture(); c.boneTexture.needsUpdate = true; for (const m of list) { m.userData.bones = m.skeleton; m.skeleton = c; } w.stands = list; } }
      else if (w.stands) { for (const m of w.stands) m.skeleton = m.userData.bones; w.stands = null; }
      h.scale.setScalar(on ? .001 : 1); h.updateMatrixWorld(true); }
  };
  return F;
}
