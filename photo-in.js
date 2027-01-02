/* photo-in.js — v2.707.0 · several people walking about in a photo, live
   The owner, 28 Dec 2026 (on a call): "it's more like … enter into that world with your 3D model of a person, to just see that moment in time"; "if you were
   on the mountain once, and your friend wasn't, then you can go to that memory together … so that your friend can live through that memory vicariously".
   The people of that day stand there in a soft gold (photo3d.js), and whoever steps in walks round them in their own colours (together3d.js). First
   everybody sees it from the angle it was taken, three seconds of it; then they are in it.
   It knows no page and no wire, so a garage (visit-live.js) and the world use it the same way. How to: 13pages/friends-together/memories/README.md

     const X = await enter({ at, recipe, me, clock, said, stepped, calm, lite, still })
       at        the element that gets the picture, as its first child         recipe   what TPPhoto.read() gave
       me        my id    clock()   the server's time    said(m)   where I walk, to be sent (TPWay.write)    still()   false: they have gone meanwhile
     X.G         the company: add, leave, told, do, tapAt, push, heads … as in together3d.js      X.M   the moment: play, light, heads
     await X.come(id, { avatarId, look, name, way, n })      somebody steps in: at the place they said, or at the n-th free one beside the people of that day
     X.shot      a promise of the flat picture made anew (a canvas), for who may keep it
     X.walking   the first look is over        X.again()   the three seconds once more       X.size()       X.end() */
import * as THREE from './vendor/three-0.160.0.module.min.js';
import { moment } from './photo3d.js?v=2.1161.0';
import { company } from './together3d.js?v=2.1161.0';
import { survey } from './walk3d.js?v=2.1161.0';

const ease = t => { t = Math.min(1, Math.max(0, t)); return t * t * (3 - 2 * t); }, FOV = 34;
export async function enter(o) {
  const c = document.createElement('canvas'), size = () => [o.at.clientWidth, o.at.clientHeight]; c.className = 'mem-3d'; c.setAttribute('aria-hidden', 'true'); o.at.prepend(c);
  let M, G = null; try { M = await moment(c, o.recipe, { calm: o.calm, lite: o.lite, size, also: () => G ? [...G.people.values()].filter(Boolean).map(p => p.w.root) : [] }); } catch (e) { c.remove(); throw e; } if (o.still && !o.still()) { M.end(); c.remove(); return null; }
  const W = M.W, shot = Promise.resolve(M.shot(o.lite ? 1200 : 1600)); let dead = false, raf = 0, last = 0, walk = -1, played = false;
  /* where one can go: nobody walks through the people of that day either */
  const spots = M.who.map(q => { const p = q.w.root.position, m = new THREE.Mesh(new THREE.BoxGeometry(.5, 1.2, .5), new THREE.MeshBasicMaterial()); m.position.set(p.x, p.y + .6, p.z); W.S.add(m); return m; }), skip = M.who.map(q => q.w.root); if (W.H) skip.push(W.H.stage().who.root);
  const floor = W.map ? W.map(spots) : survey(W.S, skip, 1.95, { ramp: W.land && W.land.ramp, wet: W.land && W.land.wet }); for (const m of spots) { W.S.remove(m); m.geometry.dispose(); m.material.dispose(); }
  G = company({ S: W.S, C: W.C, R: W.R, floor, lite: o.lite, calm: o.calm, clock: o.clock, said: o.said, stepped: o.stepped, draw: () => W.draw(), also: M.who.map(q => q.w.root.position), turn: () => W.swing || Math.PI });
  const mid = [0, 0]; for (const q of M.who) { mid[0] += q.w.root.position.x / M.who.length; mid[1] += q.w.root.position.z / M.who.length; } const cam = o.recipe.cam, yaw = Math.atan2(cam[0] - cam[3], cam[2] - cam[5]); G.look.yaw = G.look.to.yaw = Math.max(-(W.swing || 9), Math.min(W.swing || 9, yaw));
  /* beside the people of that day, never before them: the first at one end of them, the second at the other, whoever comes later a step behind those. The
     n-th place is the same on every page, so that two who step in at once don't stand in each other */
  const side = [Math.cos(yaw), -Math.sin(yaw)], ahead = [Math.sin(yaw), Math.cos(yaw)], along = M.who.map(q => (q.w.root.position.x - mid[0]) * side[0] + (q.w.root.position.z - mid[1]) * side[1]), ends = [Math.min(...along, 0), Math.max(...along, 0)], places = [];
  const lies = (x, z) => (x - mid[0]) * side[0] + (z - mid[1]) * side[1];      // where one is seen from the front: nobody hides behind another
  for (let n = 0; n < 12; n++) { const right = n % 2, row = n >> 1; let got = null; for (const s of [1.3, 1.6, 1.05, 2, 2.5]) { for (const k of [right, 1 - right]) for (const f of [.35, 0, .8, -.4, 1.3, 1.9]) { if (got) break; const a = ends[k] + (k ? 1 : -1) * (s + row * 1.25), b = f + row * .3, x = mid[0] + side[0] * a + ahead[0] * b, z = mid[1] + side[1] * a + ahead[1] * b; if (floor.clear(x, z) && places.every(p => Math.abs(lies(...p) - lies(x, z)) > 1.05)) got = [x, z]; } if (got) break; }
    if (!got) for (let r = 1.6; r < 5 && !got; r += .2) for (let t = -2.4; t <= 2.4 && !got; t += .3) { const x = mid[0] + Math.sin(yaw + t) * r, z = mid[1] + Math.cos(yaw + t) * r; if (floor.clear(x, z) && places.every(p => Math.hypot(p[0] - x, p[1] - z) > 1.25)) got = [x, z]; } places.push(got || mid); }
  const eye = new THREE.Vector3(), turn = new THREE.Quaternion(); let fov = 0;
  const seen = on => { for (const p of G.people.values()) if (p) { p.w.root.visible = on; p.spot.visible = on; } };
  const step = (dt, real) => { M.step(dt, real); if (walk < 0) { seen(false); eye.copy(W.C.position); turn.copy(W.C.quaternion); fov = W.C.fov; G.step(dt); if (!G.me || !played) { W.C.position.copy(eye); W.C.quaternion.copy(turn); W.C.updateMatrixWorld(); return; } walk = 0; if (o.walks) o.walks(); }
    seen(true); walk = o.calm ? 1 : Math.min(1, walk + real / 1.5); const k = ease(walk); if (W.C.clearViewOffset) W.C.clearViewOffset(); W.C.fov = fov + (FOV - fov) * k; G.step(dt); if (k < 1) { W.C.position.lerpVectors(eye, W.C.position, k); W.C.quaternion.slerpQuaternions(turn, W.C.quaternion, k); } W.C.updateProjectionMatrix(); W.C.updateMatrixWorld(); };
  const loop = t => { if (dead) return; raf = requestAnimationFrame(loop); if (document.hidden || t - last < (o.lite ? 30 : 14) || window.TPGL.awake && !window.TPGL.awake(W.R, o.lite ? 33 : 17)) return; const real = Math.min(.4, (t - last) / 1000 || .016); last = t; step(Math.min(.05, real), real); W.draw(); if (o.drawn) o.drawn(); };
  const on = () => M.size(); window.addEventListener('resize', on); raf = requestAnimationFrame(loop); requestAnimationFrame(() => c.classList.add('on'));
  setTimeout(() => { if (dead) return; const then = () => { played = true; M.light(1); }; if (o.calm) then(); else M.play(then); }, o.calm ? 900 : 1300);
  return { G, M, W, shot, floor, el: c, get walking() { return walk >= 0; }, again() { M.light(0); M.play(() => M.light(1)); }, size: on,
    async come(id, i) { const at = i.way ? null : places[(i.n || 0) % places.length], q = at ? Math.atan2(mid[0] - at[0], mid[1] - at[1]) : 0, p = await G.add(id, { avatarId: i.avatarId, look: i.look, name: i.name, me: id === o.me, way: i.way, at: at ? [...at, q] : [0, 2, 0] }); if (p && id === o.me) { p.way = window.TPWay.stands(p.x, p.z, p.q, o.clock()); o.said(p.way); } return p; },
    end() { dead = true; cancelAnimationFrame(raf); window.removeEventListener('resize', on); G.end(); M.end(); c.classList.remove('on'); setTimeout(() => c.remove(), 300); } };
}
