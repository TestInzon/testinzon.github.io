/* sprint-dust.js · the little cloud behind whoever sprints: earth on grass, pale on stone and planks, drops in water. One puff for each foot that comes down (square-walk.js)
     const D = dust({ S, light, put(object, x, y, z) })      D.puff(x, y, z, q, kind)   q: which way they run      D.step(dt)      D.live   how many are in the air */
import * as THREE from './vendor/three-0.160.0.module.min.js';
const LOOK = { grass: ['#f3e8c8', .8], stone: ['#f3ece0', .72], sand: ['#f6e6bd', .85], water: ['#f8fdff', .95] };
export function dust({ S, light, put }) {
  const MOST = light ? 8 : 22, L = []; let map = null, last = 0;
  const cloud = () => map || (map = (() => { const c = document.createElement('canvas'); c.width = c.height = 64; const x = c.getContext('2d'); for (const [a, b, r] of [[32, 34, 22], [22, 36, 15], [42, 37, 15], [32, 24, 15]]) { const g = x.createRadialGradient(a, b, 0, a, b, r); g.addColorStop(0, 'rgba(255,255,255,.75)'); g.addColorStop(.55, 'rgba(255,255,255,.34)'); g.addColorStop(1, 'rgba(255,255,255,0)'); x.fillStyle = g; x.fillRect(0, 0, 64, 64); } return new THREE.CanvasTexture(c); })());
  const one = () => { let p = L.find(e => e.t >= e.T); if (p) return p; if (L.length >= MOST) return null; const m = new THREE.Sprite(new THREE.SpriteMaterial({ map: cloud(), transparent: true, depthWrite: false, opacity: 0 })); m.raycast = () => {}; m.name = 'dust'; m.renderOrder = 3; S.add(m); L.push(p = { m, t: 1, T: 1 }); return p; };
  return {
    get live() { return L.filter(e => e.t < e.T).length; },
    puff(x, y, z, q, kind) { const k = LOOK[kind] || LOOK.grass; for (let i = 0; i < (light ? 1 : 2); i++) { const p = one(); if (!p) return; const r = ((last = (last + 7) % 20) / 20 - .5) * 2, wet = kind === 'water'; Object.assign(p, { t: 0, T: wet ? .42 : .7 + .16 * i, x: x - Math.sin(q) * .16 + Math.cos(q) * r * .12, y: y + .06, z: z - Math.cos(q) * .16 - Math.sin(q) * r * .12, vx: -Math.sin(q) * (.5 + .4 * i) + Math.cos(q) * r * .4, vz: -Math.cos(q) * (.5 + .4 * i) - Math.sin(q) * r * .4, vy: wet ? 1.5 : .42 + .16 * i, g: wet ? 5 : .3, from: wet ? .10 : .16, to: wet ? .34 : .62 + .24 * i, o: k[1] }); p.m.material.color.set(k[0]); p.m.material.rotation = r * 3; p.m.visible = true; } },
    step(dt, day = 1) { for (const p of L) { if (p.t >= p.T) { p.m.visible = false; continue; } p.t += dt; const u = Math.min(1, p.t / p.T), f = Math.exp(-dt * 3); p.x += p.vx * dt; p.y += p.vy * dt; p.z += p.vz * dt; p.vx *= f; p.vz *= f; p.vy -= p.g * dt; p.m.scale.setScalar(p.from + (p.to - p.from) * Math.sqrt(u)); p.m.material.opacity = p.o * (1 - u) * Math.min(1, u * 8) * (.35 + .65 * day); put(p.m, p.x, p.y + p.m.scale.x * .36, p.z); } }      // on the ground, not half in it
  };
}
