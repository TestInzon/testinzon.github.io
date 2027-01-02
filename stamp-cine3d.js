/* stamp-cine3d.js: Stamp the Word's opening film in 3D, loaded by stamp-cine.js.
   The owner, 25 Dec 2026: "epic scenes like both other games, but this time the
   characters are about to start doing a test", "3D countdown and all. with all
   the characters present".
   Over the lake that mirrors the Mountain, up the river from fall to fall to its
   white top, past the tree of life and through the doors; then the hall, everyone at a desk,
   and a golden stamp that brings down the 3, the 2 and the 1.
   Every picture is worked out from one number, e: the milliseconds since the
   film began. All screens show the same moment, a slow one only shows fewer. */
import { THREE, TAU, clamp, lerp, ease, easeOut, back, rnd, soft, clearOf } from './podium3d-kit.js?v=2';
import { petals, puffs, cloudTex } from './mountain3d.js';
import { glide } from './flight-path.js';
import { lens } from './lens.js';
import { world, H, LAKE } from './mountain-world.js';
import { where } from './place-kit.js';
import { top as summit, LIFE, HALL } from './mountain-top.js';
import { hall, desks, numbers, bigStamp, medal, DESK, STOOL, ROOM, HELD, PAPER } from './stamp-hall.js';
import { POSES, KIND_POSES } from './characters3d.js';

/* the film's own marks; stamp-cine.js has the same numbers */
export const T = { river: 2700, tree: 4900, door: 6400, hall: 7300, desk: 8700, count: 10000, beat: 800, end: 12400 };
/* the ending (the owner, 25 Dec 2026, yes to "the ending goes back to this hall too, with papers marked and
   everyone celebrating"): the stamps come down on the papers, everybody holds theirs up, and a golden seal
   stands where the numbers were. Nobody is picked out: who won is the podium's to say, and that comes next */
export const E = { mark: 0, up: 2000, all: 3700, blow: 4150, end: 6000 };
const V = (x, y, z) => new THREE.Vector3(x, y, z), seg = (e, a, b) => clamp((e - a) / (b - a), 0, 1);

/* hands on the desk, and two more ways to sit at a test */
/* how each one sits: how far back, so that no belly goes into the desk; how high, so that short arms come over its edge. And where their stool goes, from the
   point they sit on: its front edge, under the knees, and its top, which carries them (L.sits in tests/clip-kit.mjs) */
const SIT = { dolphin: [-.02, .03, .49, .04], wombat: [-.13, .03, .25, .02], turtle: [-.07, 0, .25, .03], cockatoo: [0, .18, .38, .045], koala: [-.12, 0, .28, .10], platypus: [-.18, .04, .22, .02], kookaburra: [-.25, .03, .20, .04],
  wallaby: [-.04, .11, .16, .04], magpie: [-.27, 0, .22, .04], kangaroo: [0, 0, .31, .02] };
export const EDGE = DESK.z - DESK.d / 2;   // the desk's near edge, from the stool
const W = { a: [.40, -.60, .70], f: [-.42, .02, .90] };
POSES.desk = { sit: 1, L: { a: [.34, -.70, .62], f: [-.30, .06, .95], curl: .3 }, R: { a: [.34, -.70, .62], f: [-.30, .06, .95], curl: .3 } };
POSES.deskThink = { sit: 1, L: { a: [.34, -.70, .62], f: [-.30, .06, .95], curl: .3 }, R: { a: [.40, -.45, .80], f: [-.45, .80, .40], curl: .6 } };
POSES.deskHands = { sit: 1, L: { a: [.75, .10, .45], f: [.20, .95, .25], curl: .1 }, R: { a: [.75, .10, .45], f: [.20, .95, .25], curl: .1 }, fan: 1 };
POSES.deskPray = { ...POSES.pray, sit: 1 };
POSES.deskShow = { sit: 1, L: { a: [.75, .10, .45], f: [.20, .95, .25], curl: .1 }, R: { a: [.80, .20, .45], f: [.15, .97, .20], curl: 1 }, fan: .6 };
KIND_POSES.wings.desk = { sit: 1, L: { a: [.55, -.72, .42], f: [.30, -.40, .86] }, R: { a: [.55, -.72, .42], f: [.30, -.40, .86] }, fan: .15 };
KIND_POSES.fins.desk = { sit: 1, L: W, R: W };
KIND_POSES.wings.deskThink = KIND_POSES.wings.desk; KIND_POSES.fins.deskThink = KIND_POSES.fins.desk;
KIND_POSES.wings.deskPray = { ...KIND_POSES.wings.pray, sit: 1 }; KIND_POSES.fins.deskPray = { ...KIND_POSES.fins.pray, sit: 1 };
KIND_POSES.wings.deskHands = { sit: 1, L: { a: [.80, .45, .20], f: [.72, .66, .2] }, R: { a: [.80, .45, .20], f: [.72, .66, .2] }, fan: 1 }; KIND_POSES.wings.deskShow = KIND_POSES.wings.deskHands;

/* who sits where: the players in front, my own character in the middle, then
   whoever of the ten isn't playing, so the hall is always full */
export const IDS = ['dolphin', 'wombat', 'turtle', 'koala', 'wallaby', 'platypus', 'kookaburra', 'kangaroo', 'cockatoo', 'magpie'];
export function seating(people, tall) {
  const ps = people.slice().sort((a, b) => (b.me ? 1 : 0) - (a.me ? 1 : 0)).slice(0, 12), used = new Set(ps.map(p => p.avatarId));
  for (const id of IDS) if (!used.has(id)) ps.push({ id: 'class-' + id, avatarId: id, name: '', me: false });
  const n = ps.length, rows = []; let left = n;
  const plan = tall ? [3, 4, 3, 4, 4, 4] : [5, 6, 5, 6]; for (let i = 0; left > 0; i++) { const k = i === 0 ? Math.min(plan[0], left) : Math.min(plan[i % plan.length], left); rows.push(k); left -= k; }
  const at = [], gap = tall ? 2.25 : 2.42;
  rows.forEach((k, r) => { const order = [...Array(k).keys()].sort((a, b) => Math.abs(a - (k - 1) / 2) - Math.abs(b - (k - 1) / 2) || a - b); order.forEach(c => { at.push({ x: (c - (k - 1) / 2) * gap, y: r * (tall ? 0.98 : 0.72), z: -r * 2.75, row: r, col: c }); }); });
  /* v2.331.0: in teams mine is beside me: Blue on the left, Gold on the right, on every screen */
  const m = ps.filter(p => p.name || !String(p.id).startsWith('class-')).length;
  if (ps.slice(0, m).some(p => p.team)) {
    const me = ps[0].me ? 1 : 0, rest = ps.slice(me, m).sort((a, b) => (a.team || 3) - (b.team || 3)), left2 = at.slice(me, m).map((s, k) => ({ k: k + me, x: s.x, row: s.row })).sort((a, b) => a.x - b.x || a.row - b.row);
    left2.forEach((s, k) => { ps[s.k] = rest[k]; });
  }
  const out = at.map((s, k) => ({ ...ps[k], ...s }));
  return { seats: out, rows: rows.length };
}

/* o: { people: [{ id, name, avatarId, me }], character(id, opt), lite, tall, font,
   hand (a phone or tablet: the light mountain, everything else in full), rest, gently, keep } */
/* the files this film will ask for on this device, for ahead.js to fetch while the page is quiet: the hall first, it is needed twice */
export function places({ lite, hand, tall }) {
  const s = tall ? 'tall' : 'wide', l = lite || hand ? '-lite' : '', h = lite || hand ? '-half' : '';
  return ['room-' + s + l + '.p3d.gz', 'floor.webp', 'view.webp', ...['far', 'right', 'left'].map(k => 'wall-' + s + '-' + k + '.webp'), 'desk' + (lite ? '-lite' : '') + '.p3d.gz', 'life.p3d.gz', 'river.p3d.gz', 'sky.webp', 'skin.webp', 'land' + (lite ? '-lite' : '') + '.p3d.gz', 'trees' + l + '.p3d.gz', 'trees' + h + '.webp', 'temple' + l + '.p3d.gz', 'near' + h + '.webp', 'far' + h + '.webp'].map(n => where('mountain/' + n));
}
export async function make(o) {
  const lite = !!o.lite;
  const gl = o.gl || window.TPGL.renderer('hall' + (lite ? 0 : 1) + (o.keep ? 'k' : ''), canvas => new THREE.WebGLRenderer({ canvas, antialias: !lite && !o.hand, powerPreference: 'high-performance', preserveDrawingBuffer: !!o.keep })), canvas = gl.domElement;
  /* on a phone the lens (lens.js) smooths the edges, so the screen needn't do it a second time */
  let px = Math.min(window.devicePixelRatio || 1, lite ? 1.25 : 2), Wd = 1, Ht = 1, asp = 1.6, dead = false; const cam = new THREE.PerspectiveCamera(45, 1, 0.3, 3200);
  if (!lite) { gl.shadowMap.enabled = true; gl.shadowMap.type = THREE.PCFSoftShadowMap; }
  const rest = o.rest || (() => Promise.resolve()), glass = lens(gl); glass.off = lite; let look = null;

  /* ---------- outside ---------- */
  let out = null, mt = null;
  async function buildOut() {
    const w = await world({ lite, hand: !!o.hand }); await rest(); const s = await summit({ lite, hand: !!o.hand }); await rest(); if (dead) return;
    const T = cloudTex(), mist = [], sea = []; for (const f of w.falls) for (let k = 0; k < (lite ? 2 : 4); k++) mist.push([f[0] + (rnd(k + f[1]) - .5) * f[4] * 1.6, f[1] + 1 + rnd(k + f[2]) * f[3] * .22, f[2] + 1 + rnd(k + 5) * 1.5, 5 + f[3] * .5, 2.4 + f[3] * .28, .34, 0, 0]);
    for (let i = 0; i < (lite ? 5 : 12); i++) sea.push([(rnd(i + .2) - .5) * 330, 58 + rnd(i + .4) * 46, 70 + rnd(i + .6) * 60, 60 + rnd(i) * 50, 9 + rnd(i + .7) * 9, .34, 0, .5]);
    const fog = puffs(mist.concat(sea), T); fog.renderOrder = 3; const pet = petals(lite ? 50 : 150, 26, .16); s.group.position.y = H;
    const S = new THREE.Scene(), sun = new THREE.DirectionalLight('#fff0cf', 2.4); sun.position.set(46, 60, 58); S.add(w.group, s.group, fog, pet, new THREE.HemisphereLight('#e3f3ff', '#c6dcc8', 2.2), sun);
    mt = { w, tick(t, q) { w.tick(t, q); s.tick(t); s.doors(q.doors || 0); fog.tick(t); pet.tick(t, q.eye); }, twin(cam, k) { if (!k) return w.still(); s.group.visible = fog.visible = pet.visible = false; w.mirror(gl, S, cam, k); s.group.visible = fog.visible = pet.visible = true; }, dispose() { w.dispose(); } }; out = S;
  }

  /* ---------- inside ---------- */
  const tall = !!o.tall, stoneY = tall ? 5.9 : 3.6, big = tall ? 2.35 : 1.95;                  // on a tall screen the numbers stand higher and larger
  await rest(); const room = await hall({ lite, light: lite || !!o.hand, stoneY }), inn = new THREE.Scene(), li = room.light; if (dead) return null;
  inn.background = new THREE.Color(li.bg); inn.fog = new THREE.Fog(...li.fog); inn.add(room.group, new THREE.HemisphereLight(li.sky, li.ground, li.amb));
  const key = new THREE.DirectionalLight(li.key, li.keyK); key.position.set(...li.keyAt); inn.add(key, key.target); const rim = new THREE.DirectionalLight(li.rim, li.rimK); rim.position.set(3, 9, -14); inn.add(rim);
  if (!lite) { key.castShadow = true; key.shadow.mapSize.set(1024, 1024); const c = key.shadow.camera; c.left = -10; c.right = 10; c.top = 9; c.bottom = -9; c.far = 40; key.shadow.bias = -0.0008; key.shadow.normalBias = 0.05; key.target.position.set(0, 0, -2); }
  /* everybody at a desk. Called again when somebody joins or leaves before the start: the new ones are ready before the old ones go */
  let tab = null, actors = [], mine, peek, drop, pray, think, glee, mix = 0;
  const wipe = q => q.traverse(m => { if (m.geometry) m.geometry.dispose(); [].concat(m.material || []).forEach(x => { for (const k in x) if (x[k] && x[k].isTexture) x[k].dispose(); x.dispose(); }); if (m.isInstancedMesh) m.dispose(); });
  async function seat(people) {
  const me = ++mix, seats = seating(people, tall).seats.map(s => { const [back, lift, front, top] = SIT[s.avatarId] || [0, 0, .2, .03]; return { ...s, back, lift, stool: { z: back + front - STOOL.r, h: DESK.seat + lift + top } }; }), tab2 = await desks(seats, { lite, font: o.font }), hold = new THREE.Group(); hold.add(tab2.group); hold.visible = false; await rest();
  const list = []; for (let i = 0; i < seats.length; i++) { const s = seats[i]; if (dead || me !== mix) break; list.push(await (async () => { const c = await o.character(s.avatarId, { detail: lite || s.row > 0 ? 'light' : 'full', look: s.look, seed: s.id, shadows: !lite }); const g = new THREE.Group(); g.position.set(s.x, s.y + DESK.seat + s.lift, s.z + s.back); g.add(c.root); hold.add(g); if (!lite) c.root.traverse(m => { if (m.isMesh) { m.castShadow = true; m.receiveShadow = false; } }); return { s, i, c, g, h: c.height || 2, pose: '', face: '', fresh: true }; })()); if (o.gently) await rest(); }
  if (dead || me !== mix) { list.forEach(a => { try { a.c.dispose(); } catch (x) {} }); wipe(tab2.group); return false; }
  const old = actors, t0 = tab, h0 = holder; actors = list; tab = tab2; holder = hold; hold.visible = true; inn.add(hold); if (h0) { inn.remove(h0); old.forEach(a => { try { a.c.dispose(); } catch (x) {} }); wipe(t0.group); }
  roles(); spot = ''; return true; }
  let holder = null;
  const num = numbers(lite), press = bigStamp(lite), stage = new THREE.Group(); stage.position.set(0, stoneY + 0.06, room.sz); for (const n in num) { num[n].scale.setScalar(big); stage.add(num[n]); } press.scale.setScalar(big / 1.95); stage.add(press); const crown = medal(lite); stage.add(crown); inn.add(stage);
  const pet = petals(lite ? 40 : 110, 17, 0.13); inn.add(pet);
  /* what flies out from under the stamp: gold, and a ring of light */
  const SN = lite ? 46 : 130, sp = new THREE.InstancedMesh(new THREE.OctahedronGeometry(0.1), new THREE.MeshBasicMaterial({ fog: false }), SN), D = new THREE.Object3D(), cc = new THREE.Color(); for (let i = 0; i < SN; i++) sp.setColorAt(i, cc.set(['#ffd24a', '#fff3b8', '#ff8a3c', '#ffffff'][i % 4])); sp.frustumCulled = false; stage.add(sp);
  const ringM = new THREE.MeshBasicMaterial({ color: '#fff2b0', transparent: true, depthWrite: false, side: THREE.DoubleSide, fog: false }), ring = new THREE.Mesh(new THREE.RingGeometry(0.8, 1, 56).rotateX(-Math.PI / 2), ringM); ring.position.y = 0.05; stage.add(ring);
  const dustT = soft('rgba(255,247,226,.9)', 0.2), dust = []; for (let i = 0; i < (lite ? 6 : 12); i++) { const m = new THREE.Mesh(new THREE.PlaneGeometry(1, 1), new THREE.MeshBasicMaterial({ map: dustT, transparent: true, depthWrite: false, fog: false })); stage.add(m); dust.push(m); }

  /* ---------- the parts people play ----------
     one looks over at the next desk, one drops a pencil, one prays, one thinks,
     one can't sit still. Classmates first: a player's own character is only
     given one of these when nobody else sits in front */
  let deep = 3;   // how far behind the front row the last one sits
  function roles() { deep = Math.max(...actors.map(a => -a.s.z));
    const front = actors.filter(a => a.s.row === 0), byCol = front.slice().sort((a, b) => a.s.col - b.s.col); mine = actors[0];
    const pick = (from, not) => from.find(a => !not.includes(a) && !a.s.name) || from.find(a => !not.includes(a) && !a.s.me) || null, near = byCol.filter(a => Math.abs(a.s.col - mine.s.col) === 1), row2 = actors.filter(a => a.s.row > 0);
    peek = pick(near, []); drop = pick(byCol, [peek, mine]) || pick(actors, [peek, mine]); pray = pick(row2, [drop]); think = pick(row2, [drop, pray]); glee = pick(row2, [drop, pray, think]);
  }

  const L0 = V(0, 0, 0), L1 = V(0, 0, 0), eye = cam.position;
  /* what the hands hold (characters3d.js, hold): the palms lie on the desk, on the paper, or close round the stamp.
     A grip's x runs along the thing held, its y from there to the back of the hand */
  const FLAT = new THREE.Quaternion(), ROUND = new THREE.Quaternion().setFromRotationMatrix(new THREE.Matrix4().makeBasis(V(0, 1, 0), V(-.52, 0, -.854).normalize(), V(0, 0, 0).crossVectors(V(0, 1, 0), V(-.52, 0, -.854).normalize()))), SP = { p: V(0, 0, 0), z: 0 },
    UNDER = new THREE.Quaternion().setFromRotationMatrix(new THREE.Matrix4().makeBasis(V(1, 0, 0), V(0, -.80, -.60), V(0, .60, -.80)));   // below a sheet's lower edge
  function hands_(a, how, u = 0) {   // how: '' nothing, 'desk' both on the desk, 'mark' left on the paper, right with the stamp
    if (!how) { if (a.how) { a.c.hold(null); a.how = ''; } return; }
    if (!a.grip) { a.grip = { L: new THREE.Object3D(), R: new THREE.Object3D(), kind: '' }; for (const k of ['L', 'R']) { a.grip[k].userData.r = .004; holder.add(a.grip[k]); } }
    const { L, R } = a.grip, s = a.s, top = s.y + DESK.h, z = s.z + EDGE + .07, wide = a.c.info.kind === 'wings' || a.c.id === 'wommy' ? .38 : .29; L.quaternion.copy(FLAT); R.quaternion.copy(FLAT); L.userData.curl = R.userData.curl = .12; R.userData.r = .004;
    const wing = a.c.info.kind === 'wings'; L.position.set(s.x + (how === 'desk' ? wide : wing ? .36 : .20), top + .002, how === 'mark' && wing ? z + .07 : z);   /* a broad wing lies on the paper's corner, clear of the chest */ R.position.set(s.x - wide, top + .002, z);
    if (how === 'mark') { const k = ease((u + .80) / .34); if (k > 0) { tab.stampAt(a.i, u, SP); SP.p.y += .205; R.position.lerp(SP.p, k); R.quaternion.slerp(ROUND, k); R.userData.r = lerp(.004, .046, k); R.userData.curl = lerp(.12, .95, k); } }
    if (how === 'show') { const b = a.c.bones, f = a.c.bones.foreR.userData.rest.length() + b.handR.userData.rest.length(), S = b.armR.userData.rest || b.armR.position; b.chest.updateWorldMatrix(true, false); R.position.copy(S).add(L0.set(-.74, .42, .52).multiplyScalar(f * (a.c.info.kind === 'wings' ? .6 : a.c.id === 'wally' ? .35 : 1))); b.chest.localToWorld(R.position); R.quaternion.copy(UNDER); R.userData.r = .012; R.userData.curl = .8; }
    a.grip.kind = how === 'show' ? 'sheet' : how === 'mark' && u > -.46 ? 'stamp' : 'flat'; if (a.how !== how) { a.c.hold(how === 'show' ? { R, kind: 'sheet' } : a.grip); a.how = how; }
  }
  /* long feet hang down under the desk: sitting, they would point up, and come through its top as soon as somebody hops */
  const FEET = { wally: .95, roo: .7 }, LEGS = { wommy: -.75, lumi: -.4, koki: -.8, koda: -.6, paddy: -.4, kiki: -.8, maggie: -.45 } /* hanging down, short legs reached lower than what one sits on, and stood in the stool */, droop = a => { const k = FEET[a.c.id], l = LEGS[a.c.id], b = a.c.bones; if (k) for (const q of [b.footL, b.footR]) if (q) q.rotation.x += k; if (l) for (const q of [b.legL, b.legR]) if (q) q.rotation.x += l; };
  function act(a, e, t, dt) {
    const h = e - T.hall, n = (e - T.count) / T.beat, u = n >= 0 ? (n - Math.floor(n)) * T.beat / 1000 : 9, nr = n < 0 ? 0 : 3 - Math.floor(n); let pose = 'desk', face = 'smile', look = null, lean = 0, turn = 0, roll = 0, y = 0;
    const r = rnd(a.i * 3.7 + 1);
    if (n < 0) {
      face = r < 0.3 ? 'worried' : r < 0.6 ? 'determined' : r < 0.8 ? 'happy' : 'excited';
      if (a === peek) { const k = ease((h - 900) / 260) - ease((h - 2250) / 160), side = Math.sign(mine.s.x - a.s.x); look = k > 0.3 ? L1.set(mine.s.x - side * 0.2, mine.s.y + DESK.h - 0.35, mine.s.z + DESK.z + 0.25) : null; roll = -side * 0.13 * k; turn = side * 0.10 * k; face = k > 0.5 ? 'curious' : h > 2250 ? 'oops' : 'smile'; }
      else if (a === drop) { const d = h - 1050; face = d < 480 ? 'focused' : d < 1100 ? 'surprised' : 'oops'; if (d > 200) look = L1.set(a.s.x + 0.4, a.s.y - 0.6, a.s.z + 1.9); if (d > 520) { lean = 0.1; } }
      else if (a === pray) { pose = 'deskPray'; face = 'prayerful'; } else if (a === think) { pose = 'deskThink'; face = 'thinking'; }
      else if (a === glee) { pose = 'deskHands'; face = 'excited'; y = Math.abs(Math.sin(t * 7)) * 0.07; }
      else if (a === mine) { face = h < 1500 ? 'worried' : 'determined'; lean = 0.05 * ease((h - 1500) / 300); }
      if (!look && a !== pray && a !== think) { const w = Math.floor(t * 0.8 + r * 5) % 3; look = w === 0 ? L1.copy(eye) : w === 1 ? L1.set(a.s.x * 0.6, a.s.y + DESK.h - 0.2, a.s.z + 1.6) : L1.set(a.s.x + (r - 0.5) * 6, a.s.y + 1.6, a.s.z + 4); }
      if (a === mine && h > 1300) look = L1.copy(eye);
    } else {
      const jolt = Math.exp(-u * 5.5); y = u < 0.36 ? Math.sin(Math.min(1, u / 0.3) * Math.PI) * (0.13 + r * 0.1) : 0; look = L1.copy(eye);
      if (u < 0.34 && nr === 3) { face = 'surprised'; pose = 'deskHands'; } else if (nr === 3) { face = 'excited'; pose = r > 0.6 ? 'deskHands' : 'desk'; } else if (nr === 2) { face = r > 0.5 ? 'determined' : 'happy'; lean = 0.06; } else { face = r > 0.35 ? 'determined' : 'cheering'; lean = 0.10 + 0.04 * u; }
      roll = (r - 0.5) * 0.12 * jolt;
    }
    const instant = a.fresh || dt > 0.25; a.fresh = false;
    if (a.pose !== pose || instant) { a.c.pose(pose, { hold: 9e9, instant, speed: 12 }); a.pose = pose; } if (a.face !== face || instant) { a.c.express(face, { hold: 9e9, instant }); a.face = face; }
    a.g.position.y = a.s.y + DESK.seat + a.s.lift + y; a.g.rotation.set(0, turn, roll); const b = a.c.bodyTo; b.lean = pose === 'desk' ? Math.max(lean, 0.08) : lean;
    hands_(a, pose === 'desk' && y < .02 ? 'desk' : ''); a.c.lookAt(look || L1.set(a.s.x, a.s.y + 1.4, a.s.z + 6)); a.c.update(instant ? 0.5 : dt, t); droop(a);
  }

  /* ---------- the camera ---------- */
  const fov = f => { if (cam.fov !== f) { cam.fov = f; cam.updateProjectionMatrix(); } };
  function outside(e) {
    const v = fly(e); eye.set(v[0], v[1], v[2]); L0.set(v[3], v[4], v[5]); fov(v[6]); cam.lookAt(L0);
    /* the wide country stays sharp, haze gives it its depth; tree tops passing close by are soft. At the tree of life what lies behind it
       softens, and then the sharpness goes over to the doors */
    const at = ease(seg(e, 4700, 5700)); if (at <= 0) { see(18, 1e4, .24, true); return; }
    const k = ease(seg(e, 6250, 6800)), d = Math.hypot(eye.x - LIFE.x, eye.y - H - 4.9, eye.z - LIFE.z), dd = eye.z - HALL.z - HALL.front; see(lerp(Math.max(4, d - 5.4), Math.max(1.5, dd * .5), k), lerp(d + 1.5, dd + 14, k), .24 * at, true);
  }
  const see = (from, to, open, near, wall) => { look = look || {}; look.from = from; look.to = to; look.open = open; look.near = !!near; look.wall = wall || 0; };
  /* one flight, without a cut: low over the lake, where the Mountain stands twice, above the water and in it; up beside the falls,
     over the white edge, a rest at the tree of life with its twelve fruits, and on through the doors */
  let line = null, lineOf = 0;
  function fly(e) {
    if (!line || lineOf !== asp) { lineOf = asp; const f = tall ? 60 : 42, far = Math.max(12.6, 2 + 4.3 / (Math.tan(f * Math.PI / 360) * asp)), x = LIFE.x, z = LIFE.z, d = tall ? .55 : 1.1, w = tall ? 10 : 0;
      line = glide([[0, -52, LAKE + 3.4, 430, -4, 50, 0, tall ? 56 : 38], [1300, -66, 7.5, 344, -1, 53, 20, tall ? 58 : 41], [T.river, -68, 26, 226, 0, 58, 42, 48 + w], [3500, -50, 54, 152, 0, 76, 40, 50 + w], [4300, -31, 101, 92, -2, 107, 24, 49 + w], [5000, -14, 135, 50 + far - 12.6, -5, 133, 10, 45 + w], [5650, x + 2.6, H + 5.6, z + far + 3, x + d, H + 5, z, f], [6300, x + 1.9, H + 4.4, z + far, x + d + .3, H + 4.9, z, f], [6800, -2.4, H + 3.7, 13, -2.6, H + 4.2, -4, f + 2], [T.hall, 0, H + 2.9, HALL.z + HALL.front + 1, 0, H + 3.4, -14, tall ? 56 : 46]],
        { from: [-8, .6, -40, 0, 1, 0, 1], to: [0, 0, -18, 0, 0, 0, 0] }); }
    return line(e);
  }
  const fitH = w => w / (2 * Math.tan(cam.fov * Math.PI / 360) * asp);                 // how far away w fits across
  const last = { p: V(0, 0, 0), t: V(0, 0, 0) };
  function countView(k) { // the front row below, the stone and its number above; k: how far it has settled
    fov(tall ? 50 : 40); const wide = tall ? 6.1 : 12.3, d = tall ? Math.max(fitH(wide), 12.2) : clamp(fitH(wide) + 0.6, 8.6, 18), top = stoneY + 2.06 * big, y = lerp(tall ? 4.4 : 3.1, tall ? 4.0 : 2.95, k), z = d + lerp(1.1, 0, k) + 0.6;
    last.p.set(lerp(-0.9, 0, k), y, z);
    /* tilt so that the number's head has room above it; with height to spare, the front desks stand near the lower edge */
    const vf = cam.fov * Math.PI / 360, head = Math.atan2(top - y, z - room.sz) + 0.08 - vf, foot = Math.atan2(-y, z - DESK.z - 0.5) + Math.atan(Math.tan(vf) * 0.86); last.t.set(0, y + Math.tan(clamp(Math.max(head, foot), -0.12, 0.42)) * z, 0);
  }
  function inside(e) {
    if (e < T.desk) { // over all the desks, down the middle
      const k = seg(e, T.hall, T.desk), u = easeOut(k); fov(tall ? 60 : 48); eye.set(lerp(3.4, 1.2, u), lerp(8.2, 4.3, u), lerp(17, 10.2, u)); L0.set(0, lerp(3.4, tall ? 4.6 : 2.4, u), -3.5); cam.lookAt(L0); see(3, eye.z + deep + 1.5, .20); return;
    }
    if (e < T.count) { // along the front row, face to face, ending on my own
      const k = seg(e, T.desk, T.count), u = ease(k * 0.96 + 0.04); fov(tall ? 46 : 34); const side = peek ? Math.sign(peek.s.x - mine.s.x) || 1 : 1, x = lerp(mine.s.x + side * (tall ? 1.35 : 1.9), mine.s.x + side * (tall ? 0.42 : 0.6), u), d = clamp(fitH(tall ? 3.1 : 5.2), 5.0, 8); eye.set(x + side * 0.7 * (1 - u), 2.05 - 0.15 * u, DESK.z + d * lerp(1, 0.88, k)); L0.set(x, 1.62, 0); cam.lookAt(L0); see(1, eye.z + .9, .15); return;
    }
    const s = (e - T.count) / 1000, k = easeOut(s / 0.5); countView(ease(k)); eye.copy(last.p); L0.copy(last.t); eye.z -= 0.22 * s;
    const n = s / (T.beat / 1000), u = (n - Math.floor(n)) * T.beat / 1000, q = Math.exp(-u * 9) * (e < T.end ? 1 : 0); eye.y += Math.sin(u * 70) * 0.11 * q; eye.x += Math.sin(u * 53) * 0.05 * q; cam.lookAt(L0); cam.rotation.z += Math.sin(u * 47) * 0.007 * q; see(3, eye.z - room.sz + 1.4, .80, false, eye.z - ROOM.back);
  }

  /* ---------- the stamp and the numbers ---------- */
  function burst(u, n) {
    /* sparks, ring, dust */
    sp.visible = ring.visible = true; const f = (1 - Math.exp(-3 * u)) / 3; for (let i = 0; i < SN; i++) { const a = rnd(i + n * 50) * TAU, v = 9 + rnd(i + n * 31) * 15, w = 3 + rnd(i + n * 17) * 9; D.position.set(Math.cos(a) * (2.3 + v * f), 0.1 + w * f * 1.5 - 5.5 * u * u, Math.sin(a) * (2.3 + v * f)); D.rotation.set(u * 9 + i, u * 7, i); D.scale.setScalar(Math.max(0.001, (0.6 + rnd(i) * 1.1) * (1 - u / 0.72))); D.updateMatrix(); sp.setMatrixAt(i, D.matrix); } sp.instanceMatrix.needsUpdate = true;
    ring.scale.setScalar(2.4 + 5 * easeOut(u / 0.5)); ringM.opacity = 0.9 * Math.max(0, 1 - u / 0.4); dust.forEach((q, i) => { const a = i / dust.length * TAU + n, k = easeOut(u / 0.7), r = 2.6 + 3.2 * k; q.visible = u < 0.7; q.position.set(Math.cos(a) * r, 0.35 + k * 0.7, Math.sin(a) * r); q.scale.setScalar(1.3 + 2.4 * k); q.quaternion.copy(cam.quaternion); q.material.opacity = 0.55 * (1 - k); });
  }
  function blow(e) {
    const s = (e - T.count) / 1000, B = T.beat / 1000, hi = tall ? 13 : 10.5, full = 2.06 * big; for (const n in num) num[n].visible = false; sp.visible = ring.visible = false; for (const m of dust) m.visible = false;
    press.visible = s > -1.2; if (s < -0.16) { press.position.y = lerp(hi + 6, hi, ease((s + 1.2) / 1.0)); press.rotation.y = s * 0.4; return 0; }
    if (s < 0) { const k = (s + 0.16) / 0.16; press.position.y = hi * (1 - k * k * k); return 0; }
    const n = Math.min(2, Math.floor(s / B)), u = s - n * B, nr = 3 - n, up = u < 0.09 ? 0 : easeOut((u - 0.09) / 0.42), lastOne = false, down = clamp((u - (B - 0.15)) / 0.15, 0, 1);
    let y = hi * up; if (down > 0) y = hi * (1 - down * down * down); if (n === 2 && down > 0) y = hi * (1 - down * down * down * 0.0); press.position.y = y; press.rotation.y = 0.3 * n + u * 0.25;
    const m = num[nr], grow = u < 0.09 ? 0 : clamp(back((u - 0.09) / 0.26), 0, 1.12), room_ = Math.max(0.02, y / full); m.visible = u > 0.085; const sy = Math.min(grow, down > 0 ? room_ : 9); m.scale.set(big * (1 + (1 - Math.min(1, sy)) * 0.35), big * Math.max(0.02, sy), big); m.rotation.set(0, lerp(-0.5, 0.06, easeOut((u - 0.09) / 0.35)) + 0.05 * Math.sin(u * 5), 0);
    burst(u, n);
    return Math.exp(-u * 6);
  }

  /* ---------- the ending ---------- */
  const strike = i => { const s = actors[i].s, front = actors.filter(a => a.s.row === 0).length; return s.row === 0 ? 0.42 + (i === 0 ? front - 1 : i - 1) * (0.92 / Math.max(1, front - 1)) : 0.5 + rnd(i * 2.3) * 0.85; };   // mine is the last in front
  const hands = [];
  function joy(a, e, t, dt) {
    const s = e / 1000, u = s - strike(a.i), r = rnd(a.i * 3.7 + 1); let pose = 'desk', face = 'smile', look = null, lean = 0, y = 0, roll = 0;
    if (e < E.up) { face = u < -0.1 ? (r < 0.4 ? 'worried' : 'focused') : u < 0.25 ? 'surprised' : 'excited'; look = L1.set(a.s.x, a.s.y + DESK.h, a.s.z + DESK.z + .45); if (u > 0.5) look = L1.copy(eye); lean = lerp(0.08, 0.15, ease((u + 0.6) / 0.3) * (1 - ease((u - 0.45) / 0.3))) * (a.c.info.kind === 'wings' ? .6 : a.c.id === 'wally' ? .35 : 1); y = u > 0 && u < 0.26 ? Math.sin(u / 0.26 * Math.PI) * 0.06 : 0; }
    else { const w = 6.2 + r * 1.4; pose = 'deskShow'; face = r < 0.34 ? 'cheering' : r < 0.67 ? 'excited' : 'laughing'; look = L1.copy(eye); y = Math.abs(Math.sin(t * w + r * 6)) * (e < E.all ? 0.12 : 0.2); roll = Math.sin(t * w + r * 6) * 0.05; if (Math.abs(e - E.blow - 120) < 160) face = 'surprised'; }
    const instant = a.fresh || dt > 0.25; a.fresh = false;
    if (a.pose !== pose || instant) { a.c.pose(pose, { hold: 9e9, instant, speed: 12 }); a.pose = pose; } if (a.face !== face || instant) { a.c.express(face, { hold: 9e9, instant }); a.face = face; }
    a.g.position.y = a.s.y + DESK.seat + a.s.lift + y; a.g.rotation.set(0, 0, roll); a.c.bodyTo.lean = lean; if (instant) { a.c.lookAt(look); a.c.update(0.5, t); } hands_(a, e < E.up ? 'mark' : 'show', u); a.c.lookAt(look); a.c.update(instant ? 0 : dt, t); droop(a);
    if (e >= E.up) { const q = hands[a.i] = hands[a.i] || { p: V(0, 0, 0), k: 1, z: 0 }, p = a.grip.R.position; q.z = 0.10 + 0.10 * Math.sin(t * 7 + r * 9); const x = -PAPER.w * HELD * .36, y = PAPER.d * HELD * .5 - .02;   // it stands on the hand, by its inner corner
      q.p.set(p.x + x * Math.cos(q.z) - y * Math.sin(q.z), p.y + x * Math.sin(q.z) + y * Math.cos(q.z), p.z); }
  }
  /* the words stand at the foot of the picture, over its lowest `words` (0 to 1): the whole picture moves up until the
     front desks' name plates are above them, on any shape of screen, for a long word as for a short one */
  function lift(words) {
    cam.updateMatrixWorld(); cam.updateProjectionMatrix(); let low = 1; const c = V(0, 0, 0);
    tab.plates.forEach((p, i) => { if (actors[i].s.row === 0) for (const k of [-0.68, 0.68]) low = Math.min(low, c.set(p.position.x + k, p.position.y - 0.15, p.position.z).project(cam).y); });
    const up = Math.max(0, 2 * (words + 0.02) - 1 - low); cam.projectionMatrix.elements[9] -= up; cam.projectionMatrixInverse.copy(cam.projectionMatrix).invert(); return up;
  }
  function endCam(e, words) {
    cam.updateProjectionMatrix();
    if (e < E.up) { // low along the front desks, from the far side to my own
      const k = seg(e, 0, E.up), u = ease(k * 0.94 + 0.03), front = actors.filter(a => a.s.row === 0), far = front.reduce((p, a) => Math.abs(a.s.x - mine.s.x) > Math.abs(p.s.x - mine.s.x) ? a : p, mine), x = lerp(far.s.x * 0.8, mine.s.x, u); fov(tall ? 48 : 36); const d = clamp(fitH(tall ? 3.3 : 5.0), 4.9, 8);
      eye.set(x + (far.s.x > mine.s.x ? 0.5 : -0.5) * (1 - u), lerp(3.35, 2.9, u), DESK.z + d * lerp(0.98, 0.86, k)); L0.set(x, tall ? 2.0 : 1.28, 0.3); cam.lookAt(L0); see(1, eye.z + 1.1, .13); return; }
    if (e < E.all) { // everybody's paper goes up
      const k = seg(e, E.up, E.all), u = easeOut(k); fov(tall ? 50 : 38); const d = clamp(fitH(tall ? 6.3 : 12.6), 8, 17); eye.set(lerp(1.5, 0.3, u), lerp(1.7, 2.2, u), DESK.z + d * lerp(0.92, 1, k)); L0.set(0, tall ? 2.5 : 2.05, -0.6); cam.lookAt(L0); lift(words); see(2, eye.z + deep + 1.5, .18); return; }
    countView(1); eye.copy(last.p); L0.copy(last.t); const s = (e - E.all) / 1000, u = (e - E.blow) / 1000, q = u > 0 ? Math.exp(-u * 8) : 0; eye.z += 0.55 * s; eye.y += 0.12 * s; cam.lookAt(L0); lift(words); eye.y += Math.sin(u * 70) * 0.12 * q; eye.x += Math.sin(u * 53) * 0.05 * q; cam.lookAt(L0); cam.rotation.z += Math.sin(u * 47) * 0.007 * q; see(3, eye.z - room.sz + 1.4, .80, false, eye.z - ROOM.back);
  }
  function crowned(e) { // the great stamp once more; what it leaves standing is the seal
    const u = (e - E.blow) / 1000, hi = tall ? 13 : 10.5; for (const n in num) num[n].visible = false; crown.visible = sp.visible = ring.visible = false; for (const m of dust) m.visible = false; press.visible = e >= E.all; if (e < E.all) return 0;
    if (u < 0) { const k = clamp((u + 0.17) / 0.17, 0, 1); press.position.y = hi * (1 - k * k * k); press.rotation.y = u * 0.4; return 0; }
    press.position.y = hi * 1.3 * (u < 0.09 ? 0 : easeOut((u - 0.09) / 0.5)); press.rotation.y = u * 0.25; const grow = u < 0.09 ? 0 : clamp(back((u - 0.09) / 0.3), 0, 1.12); crown.visible = u > 0.085; crown.scale.set(big * 0.86, big * 0.86 * Math.max(0.02, grow), big * 0.86); crown.rotation.y = lerp(-1.4, 0, easeOut((u - 0.09) / 0.6)) + 0.12 * Math.sin(u * 2.6);
    burst(u, 5); return Math.exp(-u * 3);
  }
  /* confetti over everybody, in the colours of the hall */
  const CN = lite ? 70 : 190, conf = new THREE.InstancedMesh(new THREE.PlaneGeometry(0.15, 0.09), new THREE.MeshBasicMaterial({ side: THREE.DoubleSide, fog: false }), CN); for (let i = 0; i < CN; i++) conf.setColorAt(i, cc.set(['#ffd24a', '#d8382c', '#2f6fc0', '#fffaf0', '#7ed0a0', '#ff9ec4'][i % 6])); conf.frustumCulled = false; conf.visible = false; inn.add(conf);
  function toss(e) { const s = (e - E.up) / 1000; conf.visible = s > 0; if (s <= 0) return; const clear = clearOf(cam, actors.map(a => ({ x: a.s.x, y: a.g.position.y, z: a.s.z, h: (a.c.height || 2) })));
    for (let i = 0; i < CN; i++) { const s0 = i % 3 === 0 ? 0 : (E.blow - E.up) / 1000, u = s - s0 - rnd(i + 5) * 0.12, side = i % 2 ? 1 : -1, w = 1 - Math.exp(-2.6 * Math.max(0, u)); D.position.set(side * (tall ? 4.6 : 8.2) - side * w * (1 + rnd(i) * (tall ? 7 : 13)), 1.6 + w * (4.6 + rnd(i + 11) * 5) - 1.15 * u * u - 0.4 * u + Math.sin(u * 5 + i) * 0.1, lerp(-6, 4.5, rnd(i + 23)) + Math.sin(u * 3 + i) * 0.25); D.rotation.set(u * (5 + i % 5), u * 3 + i, u * (3 + i % 4)); D.scale.setScalar(u > 0 && D.position.y > 0 ? Math.max(0.0001, (0.8 + rnd(i + 2) * 0.7) * clear(D.position)) : 0.0001); D.updateMatrix(); conf.setMatrixAt(i, D.matrix); } conf.instanceMatrix.needsUpdate = true; }
  /* here: the players still in the room; whoever has left keeps a seat, but not a name */
  function finale(e, still, here, words = 0.17) {
    if (dead || !still && asleep()) return; e = clamp(e, 0, E.end); const t = 60 + e / 1000, cut = e < E.up ? 'x' : e < E.all ? 'y' : 'z', dt = was === null || still || spot.length > 1 || !'xyz'.includes(spot) || !spot ? 1 : clamp((e - was) / 1000, 0, 1); was = e;
    if (cut !== spot) { spot = cut; if (cut !== 'z') for (const a of actors) a.fresh = true; } if (here) tab.plates.forEach((p, i) => { p.visible = !actors[i].s.name || here.includes(actors[i].s.id); });
    stage.visible = true; const hit = crowned(e); endCam(e, words); cam.updateMatrixWorld(); for (const a of actors) joy(a, e, t, dt);
    tab.marks(i => e / 1000 - strike(i), e >= E.up ? i => hands[i] : null); toss(e); room.update(t, { hit: hit + (e >= E.blow ? 0.25 : 0) }); pet.tick(t, eye); glass.draw(inn, cam, look); L1.set(0, 0, 0);
  }
  /* the hall as it was before the test, for the next match */
  function reset() { cam.updateProjectionMatrix(); crown.visible = conf.visible = false; tab.plates.forEach(p => { p.visible = true; }); was = null; spot = ''; }

  const asleep = () => { const P = window.TPGL; return !!(P && P.awake) && !P.awake(gl); };   // the chip is behind, or hangs: nothing more for it until it answers
  let was = null, spot = '';
  function draw(e, still, clean) {   // clean: the hall without the stamp and its numbers, for the still pictures
    if (dead || !still && asleep()) return; e = Math.min(e, T.end); const t = 40 + e / 1000, dt = was === null || still ? 1 : clamp((e - was) / 1000, 0, 1); was = e;
    if (e < T.hall) { if (!out) return; outside(e); cam.updateMatrixWorld(); mt.tick(t, { eye, doors: ease(seg(e, T.door + 60, T.door + 620)) }); mt.twin(cam, 1 - ease(seg(e, 1900, T.river))); glass.draw(out, cam, look); return; }
    const cut = e < T.desk ? 'a' : e < T.count ? 'b' : 'c'; if (cut !== spot) { if (spot && 'xyz'.includes(spot)) reset(); spot = cut; for (const a of actors) a.fresh = a.fresh || cut !== 'c'; }
    const hit = blow(e); stage.visible = !clean; inside(e); cam.updateMatrixWorld(); for (const a of actors) act(a, e, t, dt);
    tab.update(t, { jump: e >= T.count ? (() => { const u = ((e - T.count) % T.beat) / 1000; return u < 0.34 ? Math.sin(u / 0.34 * Math.PI) : 0; })() : 0, who: drop ? drop.i : -1, drop: drop ? (e - T.hall - 1050) / 1000 : -1 });
    room.update(t, { hit }); pet.tick(t, eye); glass.draw(inn, cam, look);
  }
  function resize(w, h) { glass.resize(); Wd = w; Ht = h; asp = w / h; cam.aspect = asp; cam.updateProjectionMatrix(); window.TPGL.size(gl, w, h, Math.min(px, Math.sqrt((lite ? 1.1e6 : 2.4e6) / (w * h)))); }
  /* everything drawn once ahead, piece by piece, so that nothing is made during the film. Gives back how long one picture takes */
  async function warm(all) {
    /* its shaders and its pictures first, one picture at a time: 51 MB of them in the first drawing held a slow laptop's lobby for a second (2 Jan 2027) */ const chip = S => window.TPGL.ready(gl, S, cam, null, 8000, () => dead);
    const lost = 260, g = gl.getContext(), buf = new Uint8Array(4), one = async e => { await rest(); let best = 1e9; for (let i = 0; i < 2; i++) { const a = performance.now(); draw(e, true); g.readPixels(0, 0, 1, 1, g.RGBA, g.UNSIGNED_BYTE, buf); best = Math.min(best, performance.now() - a); if (best > lost) break; } return best; }, ms = [];
    if (all) { await rest(); if (!out) await buildOut(); if (dead) return 0; await rest(); await chip(out); if (dead) return 0; await one(300); ms.push(await one(1500)); if (ms[0] > lost && !o.keep) return ms[0];   // hopeless: no more pictures drawn for nothing
      ms.push(await one(5600)); await one(6900); }
    await chip(inn); if (dead) return 0; await one(T.count + 300); ms.push(await one(T.hall + 700)); await one(T.desk + 500); ms.push(await one(T.count + 500)); for (const e of [900, E.up + 300, E.blow + 300]) { await rest(); finale(e, true); } reset(); was = null; spot = ''; return Math.max(...ms);
  }
  /* what a slow device gives up, one thing at a time: first the soft blur, then some of the picture's size, last the shadows. False: nothing left to give */
  function lighter() { if (!glass.off) { glass.off = true; glass.resize(); return true; } if (px > .62) { px = Math.max(0.6, Math.min(px, 1.25) * 0.72); resize(Wd, Ht); return true; } if (key.castShadow) { gl.shadowMap.enabled = false; key.castShadow = false; return true; } return false; }
  /* the outside is only needed once */
  function endOut() { if (!out) return; mt.dispose(); out.traverse(m => { if (m.geometry) m.geometry.dispose(); const l = m.material ? [].concat(m.material) : []; l.forEach(q => { for (const k in q) if (q[k] && q[k].isTexture) q[k].dispose(); if (q.uniforms) for (const k in q.uniforms) { const x = q.uniforms[k].value; if (x && x.isTexture) x.dispose(); } q.dispose(); }); if (m.isInstancedMesh) m.dispose(); }); out = mt = null; }
  function dispose() { if (dead) return; endOut(); dead = true; for (const a of actors) try { a.c.dispose(); } catch (x) {} out = inn; mt = null; const s = inn; s.traverse(m => { if (m.geometry) m.geometry.dispose(); const l = m.material ? [].concat(m.material) : []; l.forEach(q => { for (const k in q) if (q[k] && q[k].isTexture) q[k].dispose(); q.dispose(); }); if (m.isInstancedMesh) m.dispose(); }); out = null; glass.dispose(); window.TPGL.free(gl); }
  if (!await seat(o.people)) return null;
  return { canvas, draw, finale, resize, warm, lighter, endOut, dispose, seat, hasOut: () => !!out, tall, lite, info: () => gl.info.render, look: () => look, blurs: () => !glass.off, pose: (e, ending) => { if (ending) endCam(e, .17); else if (e < T.hall) outside(e); else inside(e); cam.updateMatrixWorld(); return cam; }, actors: () => actors, strike, plates: () => tab.plates, cam };
}
