/* The places Impostor can be played in. Each one is a world built in Blender, stands round the same
   table at the same height with the same lamp above it, and moves by time alone, so every phone
   shows the same thing at the same moment. A place never knows who the impostor is.
   place = { group, update(t, {calm, dim, flash}), light: {...}, wall: distance for the shadow, floor } */
import { THREE, P } from './stage.js';
import { WEAR } from './wardrobe.js';
export const FLOOR = -1.9;
export const box = (L, w, h, d, c, p, r) => P(L, new THREE.BoxGeometry(w, h, d), c, p, r);
export const cyl = (L, a, b, h, c, p, r, n = 16) => P(L, new THREE.CylinderGeometry(a, b, h, n), c, p, r);
export function flicker(t, s = 0) { return 0.86 + 0.09 * Math.sin(t * 9 + s) + 0.05 * Math.sin(t * 23 + s * 3); }

/* scenery shots: { d seconds, out: the set outside, at(u) -> [lens, looking at, up-down view in degrees], still picture at u = 1 }. All slow: a push, a drift to the right, a pan. */
const mixV = (a, b, u) => a.map((v, i) => v + (b[i] - v) * u), slow = u => u * 0.75 + u * u * (3 - 2 * u) * 0.25;
export const B = (d, p0, p1, q0, q1, f0, f1, o = {}) => ({ d, ...o, at: u => { const k = slow(u); return [mixV(p0, p1, k), mixV(q0, q1, k), f0 + (f1 - f0) * k]; } });
/* each place is a file of its own, fetched when somebody first looks at it. It gives the place itself (as above), and on it
   set: { table(kit, R), stools(kit, seats), lamp(kit) }, wear (ten outfits) and load() for its world. */
const MORE = { study: () => import('./place-study.js'), village: () => import('./place-village.js'), library: () => import('./place-library.js'), lodge: () => import('./place-lodge.js'), train: () => import('./place-train.js'), camp: () => import('./place-camp.js'), bridge: () => import('./place-bridge.js') };
export const PLACES = {};
export const ready = async id => { if (!PLACES[id] && MORE[id]) { const m = (await MORE[id]()).default; if (m.load) await m.load(); if (m.wear) WEAR[id] = m.wear; PLACES[id] = m; } };

export const makeTable = (kit, R, place) => PLACES[place].set.table(kit, R);
export const makeLamp = (kit, place) => PLACES[place].set.lamp(kit); // hangs at the same spot in every place, so the light on every face is the same
