/* villager-far.js · a villager from afar: one small picture that turns to whoever looks, until one comes near enough for the real one
   ─────────────────────────────────────────────────────────────────
   A villager made for one place costs as much as a whole person, wherever one stands. This costs one drawing of two triangles (four with the golden mark), and the real one is fetched only
   when somebody walks up. As crowd3d.js does it for a full village, for somebody who has a body of their own.
     const F = await far({ src, cell: [wide, high], light })      F.root into the villager's own group, whose ground is at nought and whose face looks along +z
     F.step(eye, day, mark)       eye: [x, z] of whoever looks, in that group; day: 0 to 1; mark: the golden mark over the head         F.end()
   The picture: SIDES views in a row, from the front round to the back (the other three are the same, mirrored), then the mark. Made by tools/coach-picture.mjs. */
import * as THREE from './vendor/three-0.160.0.module.min.js';
export const SIDES = 5;
const TAU = Math.PI * 2, NIGHT = [.42, .44, .74];      // crowd3d.js tints its pictures the same
export async function far(o) {
  const [w, h] = o.cell, T = await new THREE.TextureLoader().loadAsync(o.src); T.colorSpace = THREE.SRGBColorSpace; T.anisotropy = o.light ? 1 : 4; T.generateMipmaps = true; T.minFilter = THREE.LinearMipmapLinearFilter;
  const g = new THREE.BufferGeometry(), n = SIDES + 1, x = w / 2, uv = new Float32Array(16); g.setAttribute('position', new THREE.Float32BufferAttribute([-x, 0, 0, x, 0, 0, x, h, 0, -x, h, 0, -x, h * .5, .01, x, h * .5, .01, x, h * 1.5, .01, -x, h * 1.5, .01], 3)); g.setAttribute('uv', new THREE.BufferAttribute(uv, 2)); g.setIndex([0, 1, 2, 0, 2, 3, 4, 5, 6, 4, 6, 7]);
  const cell = (at, i, flip) => { const a = (i + (flip ? 1 : 0)) / n, b = (i + (flip ? 0 : 1)) / n; uv.set([a, 0, b, 0, b, 1, a, 1], at); }; cell(8, SIDES, false);
  const m = new THREE.Mesh(g, new THREE.MeshBasicMaterial({ map: T, transparent: true, toneMapped: false })), root = new THREE.Group(); root.name = 'far'; root.add(m); let was = 99;
  return { root,
    step(eye, day, mark) {
      const a = Math.atan2(eye[0], eye[1]), i = Math.min(SIDES - 1, Math.round(Math.abs(a - Math.round(a / TAU) * TAU) / (Math.PI / 4))) * (a < 0 ? -1 : 1); m.rotation.y = a; if (i !== was) { was = i; cell(0, Math.abs(i), i < 0); g.attributes.uv.needsUpdate = true; }
      g.setDrawRange(0, mark ? 12 : 6); m.material.color.setRGB(...NIGHT.map(k => k + (1 - k) * day));
    },
    end() { root.removeFromParent(); g.dispose(); m.material.dispose(); T.dispose(); } };
}
