/* The snowy lodge: a log house in the snow above a village, its great room with the fire, and the white valley round it, all one world:
   the windows look out on the slope and the mountains, and from outside one looks in on the table itself. Built and lit in Blender
   (tools/blender/places/lodge.py and sets.py → places3d/); what moves is added here: the fire, the kettle, the rocking chair, the
   cuckoo in its clock, falling snow, a skier on the slope, a sledge, and whoever comes through the room. */
import { THREE, TAU, HP, canvasTex, specks, rnd, clamp, lerp } from './stage.js';
import { FLOOR, B, flicker } from './places.js';
import { person, folkReady, way, walk, shades } from './folk.js';
import { falling, flock } from './scenery.js';
import { coat, vest, knit, scarf, beanie, muffs, goggles, puffer } from './wardrobe.js';
import { world, makeWorld, halos, smoke, shape, PROP, flames } from './world.js';
let W = null, Q = null; const A = 8.8;
const FAR = { fog: [60, 500] };
const BROLL = {
  sky: B(5, [-27, 17, 43], [-11.2, 0.9, 15.4], [1, 3, 0], [-1.4, -0.3, 1.4], 46, 40, FAR),
  bird: B(4.4, [-9, 27, 21], [-1, 26, 21], [-6, 0, 6], [1, 0, 6], 44, 44, FAR),
  yard: B(4.2, [-15.5, 0.4, 18.5], [-13.2, 0.5, 18.0], [-4, 1.6, 8], [0.4, 1.9, 7], 48, 44, FAR),
  slope: B(4.2, [19, 1.6, 23], [22, 1.8, 21], [52, 5, -16], [40, 2.6, -4], 46, 42, { fog: [60, 500], ski: 1 }),
  fire: B(3.8, [1.6, 0.5, -2.6], [0.6, 0.1, -3.8], [0, -0.4, -8], [0, -0.7, -8], 44, 36, { lit: 1 }),
  window: B(4, [-2.2, 0.8, -3.4], [-3.4, 1.0, -4.8], [-5.8, 1.5, -9], [-6.1, 1.6, -9], 46, 40, { lit: 1, fog: [60, 500] }),
  cuckoo: B(3.6, [3.4, 1.6, -2.8], [3.9, 2.0, -3.6], [3.1, 2.8, -8.4], [3.05, 3.0, -8.4], 34, 27, { lit: 1, cuckoo: 1 }) };
/* who is about: as in place-village.js; the roads here: 0 east past the front, 1 west, 2 south to the village, 3 and 4 the wings right and left */
const LAP = 180;
const ROUND = [[6.7, 5.7], [6.5, 0], [5.6, -4.6], [2.6, -5.9], [-2.6, -5.9], [-5.6, -4.6], [-6.5, 0], [-6.7, 5.7]], back = L => L.slice().reverse(), beside = (L, d) => L.map(([x, z]) => { const r = 1 + d / Math.hypot(x, z); return [x * r, z * r]; }); // round the table, past the fire
const WALK = [['hedgehog', { n: 6, coat: '#7a4a5a', basket: 1 }, 3, ROUND, 4, 0.42, 3, 0.85], ['mouse', { kid: 1, n: 3, coat: '#c08a3a' }, 4, back(beside(ROUND, -1.05)), 3, 0.42, 5, 0.9], ['rabbit', { kid: 1, n: 8, coat: '#5a9a7a' }, 3, beside(ROUND, 0), 4, 0.42, 3, 0.83],
  ['badger', { police: 1, lantern: 1, n: 1 }, 0, [], 1, 0.8, 3, 0.5], ['fox', { n: 2, coat: '#3f6b8a' }, 1, [], 0, 0.8, 3, 0.09], ['frog', { n: 5, coat: '#a8506a' }, 2, [], 0, 0.5, 2, 0.81]];
const skyIn = (x, y, z) => Math.abs(x) < A + 1.3 && Math.abs(z) < A + 1.3 && y < FLOOR + 16 - Math.abs(x) * 0.7 || Math.abs(x) < A + 6 && Math.abs(z - 6) < 2.4 && y < FLOOR + 4.6;
function lodge(kit) {
  const g = new THREE.Group(), w = makeWorld(W, kit, { haze: [30, 330, 0.72], night: '#4a5f9e', day: '#d3e4f4', skyN: ['#0d1a45', '#31488c', '#7f8fc8'], skyD: ['#4c9be2', '#a9d5f2', '#ffeed6'], moon: [-0.42, 0.36, -0.84], sun: [-10, 9, -9.5] }), o3 = new THREE.Object3D(); w.group.position.y = FLOOR; g.add(w.group);
  const put = (n, x = 0, y = 0, z = 0, up = g) => { const m = new THREE.Mesh(shape(Q, [n]), PROP); m.position.set(x, up === g ? y + FLOOR : y, z); up.add(m); return m; }, [fx, fy, fz] = W.fire;
  const puffs = smoke(W.chim, kit.light ? 5 : 8); puffs.points.position.y = FLOOR; g.add(puffs.points);
  const small = halos(W.bulb.map(([x, y, z, k]) => [x, y, z, k])); small.points.position.y = FLOOR; g.add(small.points);
  // the hearth: flames, sparks, the kettle on its hook, and the fire's light on whoever sits there
  const tong = flames(9); tong.mesh.position.set(fx, FLOOR + fy, fz - 0.12); tong.mesh.scale.set(1.75, 1.05, 0.8); g.add(tong.mesh);
  const glow = kit.light ? null : new THREE.PointLight('#ff8a3c', 20, 12, 1.5); if (glow) { glow.position.set(fx, FLOOR + 1.4, fz + 1.2); g.add(glow); }
  const sparks = specks(kit.light ? 28 : 50, [1.6, 2.6, 0.8, FLOOR + 0.5], 0.012, '#ffb13a', { twinkle: 1, speed: 1.4 }); sparks.position.set(fx, 0, fz); g.add(sparks);
  const kettle = new THREE.Group(); kettle.position.set(fx + 0.70, FLOOR + 2.02, fz + 0.06); put('kettle', 0, -1.05, 0, kettle); g.add(kettle); const steam = smoke([[fx + 1.12, 1.42, fz + 0.06]], 5); steam.points.position.y = FLOOR; steam.points.scale.set(1, 1, 1);
  const rock = new THREE.Group(); rock.position.set(6.0, FLOOR + 1.60, -6.95); rock.rotation.y = HP + 1.15; const chair = put('rocker', 0, -1.60, 0, rock); g.add(rock);
  // the clock: hands, pendulum, and who lives in it
  const [cx, cy, cz] = W.clock, h1 = put('hand0', cx, cy - 0.08, cz + 0.255), h2 = put('hand1', cx, cy - 0.08, cz + 0.265), pend = put('pend', cx, cy - 0.42, cz + 0.10), bird = put('cuckoo', cx, cy + 0.34, cz);
  // outside: snow, a skier on the slope, somebody pulling a sledge, birds
  const snow = falling(g, kit.light ? 260 : 620, { box: [44, 24, 44], size: 0.065, speed: 1.4, wind: 1.0 });
  const skier = person(kit, 'fox', { n: 9, coat: '#3f86b0' }); skier.g.add(new THREE.Mesh(shape(Q, ['skis']), PROP)); skier.g.rotation.order = 'YZX'; g.add(skier.g); const P = new THREE.CatmullRomCurve3(W.piste.map(p => new THREE.Vector3(...p)));
  const rider = person(kit, 'rabbit', { kid: 1, n: 5, coat: '#d8503c' }), sledge = put('sledge'); rider.g.position.set(-0.05, 0.12, 0); rider.step(0, true); rider.sit?.(1.1); sledge.add(rider.g);
  const who = [], folk = WALK.slice(0, kit.light ? 5 : 6).map(([k, o, a, inside, b, side, laps, from]) => { const p = person(kit, k, o); g.add(p.g); who.push(p); return walk(p, way(W.roads, a, inside, b, side, FLOOR), LAP / laps, from); }), feet = shades(who); g.add(feet.mesh);
  const birds = flock(g, 5, { k: 1.3, glide: 1 }), a0 = new THREE.Vector3(), b0 = new THREE.Vector3();
  let stage = false;
  return { group: g, wall: 6.9, floor: FLOOR, broll: BROLL, far: 900, cull(cam) { const p = cam.position; w.parts.skin.userData.away = stage || Math.abs(p.x) < A && Math.abs(p.z) < A && p.y < 8; w.cull(cam); }, clear(how = 1) { w.clear(how); stage = !!how; /* the winners' stage is seen from inside */ },
    light: { sky: '#9fb0ea', ground: '#7a4a34', amb: 0.95, key: '#ffcf94', keyK: 34, moon: '#a9c4ff', moonK: 1.0, moonAt: [-4, 6, -9], fog: ['#4a5f9e', 40, 400], rim: '#bcd2ff', bg: '#31488c' }, day: { sky: '#eaf3ff', ground: '#c9a07c', amb: 1.45, moon: '#fff0cc', moonK: 2.0, at: [-10, 9, -9.5], fog: '#d3e4f4', bg: '#a9d5f2', lamp: 0.6 },
    update(t, o) {
      const D = o.day || 0, k = { day: D, dim: o.dim, bad: o.bad, cam: o.cam, vh: o.vh }, bt = o.bt ?? t; w.update(t, k); small.tick(t, k); puffs.tick(t, k); sparks.tick(t); tong.tick(t); if (glow) glow.intensity = 20 * flicker(t, 2) * (1 - 0.5 * (o.dim || 0)) * (1 - 0.35 * D);
      kettle.rotation.z = Math.sin(t * 1.4) * 0.05; chair.parent.rotation.z = Math.sin(t * 1.5) * 0.09; pend.rotation.z = Math.sin(t * Math.PI * 1.5) * 0.3; h2.rotation.z = -t * 0.02 - 0.2; h1.rotation.z = -1.1; const ct = o.cuckoo ? (o.k || 0) * 3 : t % 17, pop = ct < 4 ? Math.abs(Math.sin(ct * Math.PI)) ** 0.5 : 0; bird.visible = pop > 0.02; bird.position.z = cz + 0.02 + pop * 0.36;
      snow.tick(t, o.cam, skyIn); const u = (o.ski !== undefined ? 0.30 + (o.k || 0) * 0.5 : t * 0.075) % 1; P.getPointAt(u, a0); P.getPointAt(Math.min(1, u + 0.01), b0); skier.g.visible = u < 0.98; const sw = Math.sin(u * 44) * 1.4, dx = b0.x - a0.x, dz = b0.z - a0.z, l = Math.hypot(dx, dz) || 1; skier.g.position.set(a0.x - dz / l * sw, FLOOR + a0.y + 0.05, a0.z + dx / l * sw); skier.g.rotation.set(Math.cos(u * 44) * -0.2, Math.atan2(-dz, dx) - Math.cos(u * 44) * 0.5, Math.atan2(b0.y - a0.y, l)); skier.step(0, true);
      for (const p of folk) p(bt); const f = who[4]; if (f) { const r = f.g.rotation.y, on = f.g.visible; sledge.visible = on; sledge.position.set(f.g.position.x - Math.cos(r) * 1.55, f.g.position.y, f.g.position.z + Math.sin(r) * 1.55); sledge.rotation.y = r; } if (kit.light && o.cam) who.forEach(p => { if (p.g.position.distanceToSquared(o.cam) > 900) p.g.visible = false; }); feet.tick();
      birds.tick(t, (i, q, v) => { const e = (q * 3 + 12) % 96 - 48; v.set(-e + Math.abs(i - 2) * 1.2, 17 + Math.sin(q * 0.7 + i) * 0.8, -34 + (i - 2) * 1.6); }); } };
}
const mesh = (n, kit, x = 0, y = 0, z = 0) => { const m = new THREE.Mesh(shape(Q, [n]), PROP); m.position.set(x, y, z); m.castShadow = m.receiveShadow = !kit.light; return m; };
lodge.load = async () => { [W, Q] = await Promise.all([world('lodge'), world('lodge-props'), folkReady()]); };
export default Object.assign(lodge, {
  set: {
  table(kit, R) { // cocoa for everyone, biscuits, a wreath of fir round a thick candle
    const g = new THREE.Group(), s = Math.min(1.25, R * 0.52), t = mesh('table', kit); t.scale.set(R / 2.1, 1, R / 2.1); g.add(t);
    const cloth = new THREE.Mesh(new THREE.CircleGeometry(0.86 * s, 48), new THREE.MeshLambertMaterial({ map: canvasTex(512, 512, (c, w, h) => { c.fillStyle = '#f1ece0'; c.fillRect(0, 0, w, h); c.strokeStyle = '#b5453a'; c.lineWidth = 8; c.beginPath(); c.arc(w / 2, h / 2, w * 0.45, 0, TAU); c.stroke(); c.strokeStyle = '#b5453a'; c.lineWidth = 9; for (let k = 0; k < 6; k++) { const a = k * TAU / 6, x = w / 2, y = h / 2; c.beginPath(); c.moveTo(x + Math.cos(a) * 90, y + Math.sin(a) * 90); c.lineTo(x + Math.cos(a) * 200, y + Math.sin(a) * 200); c.stroke(); for (const q of [0.35, -0.35]) { c.beginPath(); c.moveTo(x + Math.cos(a) * 150, y + Math.sin(a) * 150); c.lineTo(x + Math.cos(a + q) * 190, y + Math.sin(a + q) * 190); c.stroke(); } } }) })); cloth.rotation.x = -HP; cloth.position.y = 0.214; cloth.receiveShadow = !kit.light;
    const f = new THREE.Mesh(new THREE.SphereGeometry(0.034, 10, 8), kit.flame || (kit.flame = new THREE.MeshBasicMaterial({ color: '#ffe2a6' }))); f.scale.y = 1.9; f.position.y = 0.212 + 0.345; g.add(cloth, mesh('wreath', kit, 0, 0.212, 0), f, mesh('biscuits', kit, 0.60 * s, 0.212, -0.62 * s));
    [[0.98, 0.28, 0.5], [-0.88, 0.55, 2.4], [-0.80, -0.62, 3.6]].forEach(([x, z, r], i) => { const m = mesh('mug' + i, kit, x * s, 0.212, z * s); m.rotation.y = r; g.add(m); }); g.userData.top = 0.22; return g; },
  stools(kit, at) { const m = new THREE.InstancedMesh(shape(Q, ['stool']), PROP, at.length), o = new THREE.Object3D(); at.forEach(([x, z], i) => { o.position.set(x, 0, z); o.rotation.y = i * 1.3; o.updateMatrix(); m.setMatrixAt(i, o.matrix); }); m.castShadow = m.receiveShadow = !kit.light; m.frustumCulled = false; return m; },
  lamp(kit) { const g = new THREE.Group(); g.position.y = 4.25; const L = []; for (let k = 0; k < 6; k++) { const a = k / 6 * TAU + 0.26; L.push([Math.cos(a) * 0.98, 0.08, Math.sin(a) * 0.98, 0.55]); } const f = new THREE.Mesh(shape(Q, ['flame']), kit.flame || (kit.flame = new THREE.MeshBasicMaterial({ color: '#ffe2a6' }))), h = halos(L); h.tick(0, { day: 0.25 }); h.always = 1; g.add(new THREE.Mesh(shape(Q, ['lantern']), PROP), f, h.points); return g; } },
  wear: {
    finn(T) { puffer(T, { c: '#e8573f', c2: '#f3f6fb', edge: '#1f4e86' }); beanie(T, '#1f4e86', '#f3f6fb', '#ffd76a', 0.27, { z: 0.135, nod: -0.34, up: -0.075 }); }, // the ice swimmer, warm again
    wommy(T) { knit(T, { c: '#b43c2e', c2: '#f3ead6', cuff: '#7d2419', pat: 'tree' }); scarf(T, '#4f6b3a', '#e8dcb8'); }, // the tree-planter's jumper
    lumi(T) { vest(T, { c: '#e98bb0', edge: '#fdf3f6', btn: '#fdf3f6', shirt: '#fdf3f6', cuff: '#e98bb0', span: 94, side: 64 }); scarf(T, '#fdf3f6', '#e98bb0'); }, // the ice skater
    koki(T) { knit(T, { c: '#2f6ea8', c2: '#fdf8e6', cuff: '#fee23d', pat: 'snow', cut: 0.15 }); }, // the ski-school teacher, the crest left free
    koda(T) { knit(T, { c: '#7a8896', c2: '#f4f8fb', cuff: '#4d5a68', pat: 'snow' }); scarf(T, '#a9cf8f', '#5f8a4c'); }, // by the fire with eucalyptus tea
    paddy(T) { coat(T, { c: '#8a5a34', edge: '#efe2c8', lapel: '#efe2c8', btn: '#5b3420', belt: '#5b3420', buckle: '#e8c871', top: 26, bottom: 14 }); scarf(T, '#3b7fa6', '#dfe8ea'); }, // the trapper of nothing but good stories, in sheepskin
    kiki(T) { puffer(T, { c: '#2f7a74', c2: '#e8c06a', edge: '#8a5a34' }); goggles(T, '#8a5a34', '#7fd0e8', -0.13); }, // mountain rescue
    roo(T) { knit(T, { c: '#d8873a', c2: '#fff1dc', cuff: '#a8552b', pat: 'diamond' }); muffs(T, '#fff1dc', '#a8552b'); }, // the snowball champion
    wally(T) { puffer(T, { c: '#ffc83a', c2: '#e2873b', edge: '#8b4a26' }); scarf(T, '#c8503c', '#fff1dc'); }, // first time in the snow
    maggie(T) { coat(T, { c: '#2b3140', edge: '#f3f1ea', lapel: '#f3f1ea', btn: '#e9b83b', top: 28, bottom: 16 }); beanie(T, '#f3f1ea', '#2b3140', '#e9b83b', 0.33, { up: -0.08 }); } // the sleigh driver
  }
});
