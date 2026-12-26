/* podium3d-impostor.js: Impostor's side of the winner podium.
   The place the group voted for and the clothes of that place, both taken from
   Impostor's own film (impostor-3d/places.js, impostor-3d/wardrobe.js), so a place
   added there has its podium at once.
   room(id, day)        the place, as podium3d-scene.js wants one
   dress(c, id)         puts a character (characters3d.js) in its clothes
   Nothing here is told who anybody was: a podium only knows points. */
import { THREE, crowd, rnd } from './podium3d-kit.js?v=2';
import { PLACES, ready as fetchPlace } from './impostor-3d/places.js';
import { dress as wear } from './impostor-3d/wardrobe.js';
import { toon, glowMat } from './impostor-3d/stage.js';
import { setQuality } from './impostor-3d/kit.js';

/* ---------- the place ---------- */
const mix = (a, b, k) => '#' + new THREE.Color(a).lerp(new THREE.Color(b), k).getHexString();
export const has = id => !!PLACES[id];
/* some places are files of their own: have it here before the podium is built (without it, the detective's room stands in) */
export const ready = id => fetchPlace(id).catch(() => {});
export function room(id, day) {
  const D = day ? 1 : 0;
  return async function (o) {
    setQuality(o.lite ? 0.55 : 0.85);
    const kit = { mat: toon({ rim: 1 }), set: toon({}), ink: null, glow: glowMat(), win: glowMat() }, p = PLACES[id](kit), L = p.light, N = p.day || L, g = new THREE.Group();
    /* nothing of the place may stand between the camera and the podium: what is
       nearer than the podium's front is left out, but for the ground */
    const inside = p.wall < 7.2, K = inside ? 1.55 : 1.3, cut = [new THREE.Plane(new THREE.Vector3(0, 0, -1), o.front + 2.6), new THREE.Plane(new THREE.Vector3(0, -1, 0), 0.2)];
    p.group.scale.setScalar(K); p.group.position.set(0, -p.floor * K - 0.02, inside ? -1.2 : -2.4); g.add(p.group);
    if (p.clear) p.clear(); if (p.apron) p.group.add(p.apron()); // ground right up to the camera, where a place has an edge
    p.group.traverse(m => { m.castShadow = false; if (m.isPointLight || m.isSpotLight) m.distance *= K; });
    p.group.traverse(m => { if (m.isMesh && m.material) for (const q of [].concat(m.material)) if (!q.uniforms && q.side !== THREE.BackSide) { q.clippingPlanes = cut; q.clipIntersection = true; } });
    /* the townsfolk stand behind the podium and cheer */
    const spots = [], n = o.lite ? 9 : inside ? 15 : 26, w = o.half + 3.4;
    for (let i = 0; i < n; i++) { const r = i % 2, k = Math.floor(i / 2) - (n / 2 - 1) / 2, x = k * (inside ? 1.25 : 1.2) + r * 0.6 + (rnd(i) - 0.5) * 0.3, z = -3.6 - r * 1.35 - rnd(i + 5) * 0.4 + Math.abs(x) * 0.07; spots.push([x, r * 0.3, z, -x * 0.06]); }
    for (const s of [1, -1]) for (let i = 0; i < (o.lite ? 2 : 4); i++) spots.push([s * (w + 0.9 + (i % 2) * 1.1 + rnd(i) * 0.3), 0, -0.6 - Math.floor(i / 2) * 1.5, -s * 0.75]);
    const folk = crowd(spots, [mix(L.sky, N.sky, D), D ? 0.12 : 0.26]); g.add(folk);
    const F = L.fog, bg = D ? N.bg : L.bg;
    return { group: g, clip: true,
      light: { bg, fog: [D ? N.fog || F[0] : F[0], F[1] * K + 12, F[2] * K + 24], sky: mix(L.sky, N.sky, D), ground: mix(L.ground, N.ground, D), amb: D ? 1.9 : 1.55, key: D ? '#fff1d2' : L.key, keyK: D ? 2.3 : 2.1, keyAt: [5, 11, 10], rim: D ? N.moon : L.moon, rimK: D ? 1.2 : 1.9, beam: '#ffe9b8', beamK: D ? 0.2 : 0.4 },
      update(t, s) { if (p.far && s.cam && s.cam.far < p.far * K) { s.cam.far = p.far * K; s.cam.updateProjectionMatrix(); } p.update(t + 40, { calm: false, dim: 0, day: D, bt: t + 40, cam: s.cam && s.cam.position }); if (p.cull && s.cam) p.cull(s.cam); folk.tick(t, s.calm ? 0.4 : s.joy); },
      lighter() { folk.visible = false; } };
  };
}

/* ---------- the clothes ----------
   The film's own wardrobe, measured and cut on the character as it stands. */
export function dress(c, place, lite) {
  /* standing up, arms out, at the origin: the way the wardrobe measures */
  const at = c.root.parent; c.root.removeFromParent();
  for (const b of Object.values(c.bones)) { b.quaternion.identity(); b.scale.setScalar(1); b.position.copy(b.userData.rest); } c.root.updateMatrixWorld(true);
  const made = wear(c, place, { cloth: new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.8 }), light: !!lite }) || [], gone = c.dispose.bind(c);
  if (at) at.add(c.root);
  c.dispose = () => { for (const d of made) try { d(); } catch (e) {} gone(); };
}
