/* world-bottles.js · bottles that drift on the sea, each with a verse in it: a reason to sail out (the owner, 30 Dec 2026: "Add more boats near the village square? As if going out exploring!")
     bottles({ B, V, near, clock, day, lang, calm, play, host })  →  { list, left(x, z, far), step(dt), end() }
        B      the land (world-beyond.js), with its workshop B.kit        near   near.js        day()  the number of today (shells.js counts the days)        host   where a verse floats
   Six a day, in other places every day and for everybody the same: two before the harbour's mouth, the others round the island and on the lake. Something glitters over each,
   so that one sees it from afar; whoever steers a boat has them on the sonar too. Whoever comes near takes it out of the water, by boat, swimming or on what floats over the sea.
   Its verse is the player's own choice, as with a fish (verse-quest.js), and it brings what a fish brings, at once, within the same ten a day (shells.js, "bottle").
   A miss costs nothing: the bottle goes back into the water and waits there. The ten are full: one may read the others all the same, for the joy of it.
   Each finds their own; nothing of it goes over the wire. Two draws, and none while no bottle is in reach. Checked by tests/check-v2-bottles.js and tests/bottles.mjs. */
import { THREE } from './impostor-3d/stage.js';
//__BOTTLES_START__
/* where they may drift: deep water, reached by boat from the harbour, no farther from land than one sees. From each row so many a day */
export const PLACES = [[2, [[136, -64], [144, -104], [168, -40], [168, -80], [112, -136]]], [1, [[96, -184], [104, -248], [96, -216]]], [1, [[168, 56], [152, 104], [120, 128], [128, 168], [144, 136]]], [1, [[48, 160], [32, 208], [16, 168], [-8, 224], [-24, 192], [-56, 216], [-80, 152]]], [1, [[-136, 120], [-168, 104], [-168, 72], [-176, 40], [-200, 8], [-240, 0], [-224, -96]]]];
/* today's: [[x, z], …]. Each row goes on by as many places as it has bottles, so none lies where one lay yesterday, and as the rows are of different lengths hardly two days are alike */
export function today(day) { const L = []; PLACES.forEach(([n, P], r) => { for (let i = 0; i < n; i++) L.push(P[(day * (n > 1 ? n : r + 1 < P.length ? r + 1 : 2) + i) % P.length]); }); return L; }
export const key = (day, i) => 'b' + day.toString(36) + '_' + i;
//__BOTTLES_END__
const W = {
  open: ['Open the bottle', '병 열어 보기'], hint: ['Something glitters out on the water. Go and look!', '바다에서 무언가 반짝여요. 가 볼까요?'],
  title: ['A verse in a bottle. Complete it, and {n} are yours.', '병 속에 말씀이 있어요. 완성하면 {n}를 드려요.'], fun: ['A verse in a bottle. Today’s ten are full, so this one is for the joy of it.', '병 속에 말씀이 있어요. 오늘 열 번은 다 채웠으니 기쁨으로 읽어요.'],
  missed: ['Back into the sea it goes', '병이 다시 바다로 갔어요'], after: ['It costs nothing. It floats right here, with other words hidden.', '잃는 것은 없어요. 바로 여기 떠 있고, 다음에는 다른 말이 가려져요.'], more: ['{n} of {m} today, fish and bottles together', '오늘 {m}번 중 {n}번째, 물고기와 병을 합쳐서'],
  rest: ['{n} more bottles drift out there today.', '오늘 바다에 병이 {n}개 더 떠 있어요.'], one: ['One more bottle drifts out there today.', '오늘 바다에 병이 하나 더 떠 있어요.'], none: ['That was today’s last bottle. New ones drift in tomorrow!', '오늘 병은 다 찾았어요. 내일 새로 떠내려와요!'], back: ['The bottle floats here until you’re ready.', '준비될 때까지 병이 여기 떠 있을 거예요.']
};
const BOTTLE = '<path d="M9.5 2.5h5M10.3 2.7v4.6C8 8.3 6.5 10 6.5 12.5V19A2.5 2.5 0 0 0 9 21.5h6a2.5 2.5 0 0 0 2.5-2.5v-6.5c0-2.5-1.5-4.2-3.8-5.2V2.7"/><path d="M9.8 13h4.4M9.8 16h4.4"/>';
const S = 1.3, SMALL = .62 /* in the hand: in the water it is larger, or nobody sees it from a boat */, clamp = (x, a, b) => Math.min(b, Math.max(a, x)), soft = x => { x = clamp(x, 0, 1); return x * x * (3 - 2 * x); };
export function bottles(o) {
  const { B, V, near } = o, K = B.kit, { W: land, mat } = K, sea = land.water, G = V.G, low = K.light, g = new THREE.Group(), made = [], eye = K.eye; g.name = 'bottles'; B.group.add(g); let gone = false, t = 0, day = -1, wait = 0, busy = false; const list = [];
  const ko = () => o.lang() === 'ko', l = (p, x) => p[ko() ? 1 : 0].replace(/\{(\w+)\}/g, (q, k) => x && x[k] !== undefined ? x[k] : q);
  const store = v => { const k = 'tp_bottles|' + (typeof RRG !== 'undefined' && RRG.user ? RRG.user.uid : 'guest'); try { if (v) localStorage.setItem(k, JSON.stringify(v)); else return JSON.parse(localStorage.getItem(k) || '{}') || {}; } catch (e) {} return {}; };
  const top = (x, z) => { const h = V.water && V.water.height ? V.water.height(x, z) : null; return h == null || !isFinite(h) ? sea : h; };
  const own = () => { const w = window.TPSquare && window.TPSquare.water; return !!(w && w.aboard); };

  /* ── one bottle ── a round body, a long neck, a cork. The roll of paper in it is worked out where one looks through the glass, so it has room inside and turns with it */
  const body = new THREE.LatheGeometry([[0, 0], [.13, .005], [.165, .035], [.170, .08], [.170, .36], [.155, .42], [.105, .475], [.062, .51], [.055, .55], [.055, .62], [.070, .625], [.070, .655], [.052, .66], [.052, .662], [.046, .72], [0, .725]].map(p => new THREE.Vector2(p[0] * S, p[1] * S)), low ? 12 : 20), N = 6; made.push(body);
  const glass = mat(`varying vec3 vN, vL, vE; varying float vW; uniform vec3 uEye; void main(){ mat3 m = mat3(instanceMatrix); vec4 w = modelMatrix * instanceMatrix * vec4(position, 1.); vN = m * normal; vL = position; vE = transpose(m) * (w.xyz - uEye); vW = w.y;` + K.TAIL,
    `varying vec3 vN, vL, vE; varying float vW; uniform vec3 uSu, uEye; void main(){ vec3 n = normalize(vN), e = normalize(vE), q = vL / ${S.toFixed(2)}; float cork = step(.659, q.y); vec3 sun = normalize(uSu), look = normalize(vP - uEye); float f = 1. - abs(dot(n, look)), l = clamp(dot(n, sun) * .55 + .50, 0., 1.);
      vec3 c = mix(vec3(.30, .66, .58), vec3(.72, .95, .88), f * f); c = mix(c, vec3(.16, .42, .40), smoothstep(.45, .0, f) * .35 * (1. - cork));
      /* the roll inside: a cylinder along the bottle; a red ribbon round its middle, its paper's edge as a line */
      float A = dot(e.xz, e.xz), Bq = dot(q.xz, e.xz), C = dot(q.xz, q.xz) - .0092, D = Bq * Bq - A * C; if (D > 0. && cork < .5) { float k = (-Bq - sqrt(D)) / max(A, 1e-5); vec3 h = q + e * k; if (h.y > .055 && h.y < .405) { vec3 r = vec3(h.x, 0., h.z) / .096; float s = clamp(dot(r, -e) , 0., 1.), rib = step(abs(h.y - .23), .030), line = smoothstep(.02, .0, abs(atan(h.x, h.z) - 1.1 - .12 * sin(h.y * 20.))); vec3 p = mix(vec3(1., .94, .78), vec3(.80, .12, .14), rib); p *= mix(.62, 1.06, s); p = mix(p, p * .66, line * (1. - rib)); c = mix(p, c, .10 + .55 * f * f); } }
      c = mix(c, vec3(.74, .52, .32) * (.86 + .14 * sin(q.y * 190. + q.x * 60.)), cork); vec3 day = c * mix(vec3(.66, .74, .88), vec3(1.12, 1.08, 1.), l); vec3 hv = normalize(sun - look); day += (pow(max(dot(n, hv), 0.), 60.) * .9 + smoothstep(.90, .99, dot(n, normalize(vec3(-look.z, .55, look.x) - look * .55))) * .30) * (1. - cork);
      vec3 col = mix(day * vec3(.36, .42, .66) + vec3(.03, .04, .06), day, uDay); ${K.HAZE}` + K.OUT);
  const M = new THREE.InstancedMesh(body, glass, N); M.name = 'bottles'; M.frustumCulled = false; M.matrixAutoUpdate = false; M.instanceMatrix.setUsage(THREE.DynamicDrawUsage); M.count = 0; M.visible = false; M.userData.noShadow = 'it floats low in the water'; g.add(M);
  /* ── and what glitters over it ── a star of light with four points, larger the farther away one is, so that it is still one from a hundred metres */
  const quad = new THREE.PlaneGeometry(2, 2); made.push(quad); const star = mat(`attribute vec4 iS; varying vec2 vU; varying float vA; uniform vec3 uEye; void main(){ vec3 c = iS.xyz, f = c - uEye; float d = length(f); f /= d; vec3 r = normalize(cross(f, vec3(0., 1., 0.))), u = cross(r, f); float s = (.34 + d * .0135) * (.70 + .30 * abs(iS.w)); vU = position.xy; vA = iS.w * smoothstep(165., 115., d); vec4 w = vec4(c + (r * position.x + u * position.y) * s, 1.);` + K.TAIL,
    `varying vec2 vU; varying float vA; void main(){ vec2 q = abs(vU); float r = length(q), a = max(smoothstep(.16, 0., q.x * (1. + q.y * 7.)) * smoothstep(1., .1, q.y), smoothstep(.16, 0., q.y * (1. + q.x * 9.)) * smoothstep(.78, .1, q.x)) + .55 * smoothstep(.42, 0., r); a *= vA; if (a < .01) discard; gl_FragColor = vec4(mix(vec3(1., .80, .34), vec3(1., .99, .90), smoothstep(.2, .9, a)), min(a, 1.));\n#include <colorspace_fragment>\n}`, { set: { transparent: true, depthWrite: false, blending: THREE.AdditiveBlending } });
  const Q = new THREE.InstancedBufferGeometry(); Q.index = quad.index; Q.setAttribute('position', quad.attributes.position); const IS = new THREE.InstancedBufferAttribute(new Float32Array(N * 4), 4); IS.setUsage(THREE.DynamicDrawUsage); Q.setAttribute('iS', IS); Q.instanceCount = 0; made.push(Q); const G_ = new THREE.Mesh(Q, star); G_.name = 'glitter'; G_.frustumCulled = false; G_.renderOrder = 6; G_.userData.noShadow = 'light'; G_.visible = false; g.add(G_);

  /* today's, without those already read: on another device too, for the account keeps the last keys */
  function fill() {
    day = o.day(); list.forEach((b, i) => near.drop('bottle:' + i)); list.length = 0; const s = store(), had = s.d === day ? s.i || [] : [], took = window.TPShells && window.TPShells.world().took || [];
    today(day).forEach(([x, z], i) => { const b = { i, x, z, y: sea, t: i * 1.7, on: had.includes(i) || took.includes(key(day, i)) ? 'read' : 'sea', key: key(day, i), k: 0 }; if (B.field.ground(x, z) > sea - .6) b.on = 'read'; /* the land has changed there: none on dry ground */ list.push(b); if (b.on === 'read') return;
      near.add({ id: 'bottle:' + i, at: () => [b.x, b.z], r: 7, icon: BOTTLE, word: W.open, first: true, in: true, air: true, /* out here one is always in something, a boat or the water: it comes before "Get out" and "Dive"; whoever swims counts as not standing on the ground (near.js) */ can: () => b.on === 'sea' && !busy && reach(b) && !!window.TPQuest, go: () => take(b) }); });
  }
  function reach(b) { const m = G.me; const w = window.TPSquare && window.TPSquare.water; if (!m || m.y > sea + 4.5 || w && (w.fishing || w.dive && w.dive.on || w.under && w.under.on)) return false; return Math.hypot(m.x - b.x, m.z - b.z) < (own() ? 7 : m.riding ? 5.5 : 4.4); }
/* it stands on an open hand, beside the chest, the one one sees just now: where that is comes from this one's own arm and girth, as with a fish that has been caught (fish3d.js, keeps), and it leans with the boat (boat3d.js, rock) */
  const off = new THREE.Vector3(), V3 = THREE.Vector3; let held = null, side = 1;
  const spot = w => { if (w.bottleAt || !w.girth || !w.armAt) return w.bottleAt || (w.bottleAt = new V3(.36, .42, .42)); const k = w.root.scale.x || 1, A = w.armAt.L, g_ = w.girth(), long = w.bones.foreL.userData.rest.length() + w.bones.handL.userData.rest.length(), y = A.y - long * .46, r = g_[clamp(Math.floor(y / .05), 0, g_.length - 1)], v = new V3(r[0] + .13, A.y - long * .80, r[1] * .62 + .17), to = v.clone().sub(A), m = long * 1.06 + .03; if (to.length() > m) v.copy(A).addScaledVector(to.normalize(), m); return w.bottleAt = v; };
  const hand = m => { const w = m.w, k = w && w.root ? w.root.scale.x : 1; off.copy(w ? spot(w) : new V3(.3, .4, .4)); off.x *= side; off.y -= .012; off.multiplyScalar(k); if (m.rock) off.applyQuaternion(m.rock); const n = Math.sin(m.q), c = Math.cos(m.q); return [m.x + off.x * c + off.z * n, m.y + off.y, m.z - off.x * n + off.z * c]; };
  function grasp(m) { const w = m.w; if (held || !w || !w.hold || !w.root || m.riding && !own() || m.mv && m.mv.s && m.mv.s.mode !== 'ground' && !own()) return; const was = w.grips || null, L = new THREE.Object3D(); const x = new V3(1, 0, .25 * side).normalize(), y = new V3(0, -1, 0); L.quaternion.setFromRotationMatrix(new THREE.Matrix4().makeBasis(x, y, x.clone().cross(y))); L.position.copy(spot(w)); L.position.x *= side; L.userData = { r: .03, curl: .22 }; w.root.add(L);
    const grips = { ...(was || {}), [side > 0 ? 'L' : 'R']: L, kind: 'bottle' }; held = { w, root: L, was, grips }; w.hold(grips); }
  function release() { if (!held) return; const { w, root, was, grips } = held; held = null; if (w.grips === grips) w.hold(was); root.removeFromParent(); }
  async function take(b) {
    const m = G.me; if (busy || !m) return; busy = true; near.did('bottle'); { const a = eye.x - m.x, c = eye.z - m.z, g_ = (m.w && m.w.grips) || {}; side = a * Math.cos(m.q) - c * Math.sin(m.q) >= 0 ? 1 : -1; if (g_[side > 0 ? 'L' : 'R'] && !g_[side > 0 ? 'R' : 'L']) side = -side; } b.on = 'up'; b.by = m; b.k = 0; b.from = [b.x, b.y, b.z]; setTimeout(() => { if (!gone && b.on === 'up') grasp(m); }, 420); o.play('k-fish-out', .8); if (V.water && V.water.ripple) V.water.ripple(b.x, b.z, .35, 1.4); await wait_(1100); if (gone) return; b.on = 'hand'; b.flash = 1; o.play('k-lib-page', .8);
    const w = () => window.TPShells ? window.TPShells.world() : { fish: 0, most: 10, pays: 6 }, free = w().fish < w().most, n = window.TPShells ? window.TPShells.amount(w().pays) : '6'; await wait_(350); if (gone) return;
    let r = {}; try { r = await window.TPQuest.ask({ f: talk(), kind: 'fish', tries: false, title: free ? W.title.map((s, i) => s.replace('{n}', () => n)) : W.fun, missed: W.missed, after: W.after, fish: { key: b.key, f: 'bottle' }, more: () => l(W.more, { n: w().fish, m: w().most }) }); } catch (e) { console.warn('bottle', e); }
    if (gone) return; release(); if (r.ok) { b.on = 'gone'; b.k = 0; const s = store(), had = s.d === day ? s.i || [] : []; store({ d: day, i: had.concat(b.i) }); if (m.w && m.w.express) m.w.express('happy'); document.dispatchEvent(new CustomEvent('tp-did', { detail: { what: 'bottle' } })); const left = list.filter(q => q.on === 'sea').length; near.say(left > 1 ? W.rest.map(s => s.replace('{n}', left)) : left ? W.one : W.none, { of: 'bottle', rank: 2, ms: 4600 }); }
    else { b.on = 'back'; b.k = 0; b.from = [b.x, b.y, b.z]; if (r.ok !== false) near.say(W.back, { of: 'bottle', rank: 2, ms: 3600 }); }
    busy = false;
  }
  function wait_(ms) { return new Promise(ok => setTimeout(ok, ms)); }
  /* the verse floats beside whoever holds the bottle, the sea behind them (float.js) */
  function talk() { if (!window.TPFloat) return null; const f = window.TPFloat({ V, host: o.host, at: () => G.me ? [G.me.x, G.me.z] : null, high: 1, calm: o.calm, play: o.play2, label: W.open[ko() ? 1 : 0], quiet: true, cam: false /* the eyes stay where they are: beside a swimmer they went under water */ }); f.firm = true; return f; }

  const D = new THREE.Object3D(), mx = new THREE.Matrix4();
  function draw(b, dt) {
    b.t += dt; const a = b.t, drift = [Math.sin(a * .11 + b.i) * 1.1, Math.cos(a * .09 + b.i * 2) * 1.1]; let lean = .95 + .16 * Math.sin(a * 1.1), roll_ = .10 * Math.sin(a * .8 + 1), q = a * .10 + b.i, s = 1;
    const home = [b.x0 ??= b.x, b.z0 ??= b.z], x = home[0] + drift[0], z = home[1] + drift[1], y = top(x, z) - .13 + .02 * Math.sin(a * 1.7); b.flash = Math.max(0, (b.flash || 0) - dt * 1.3);
    if (b.on === 'sea') { b.x = x; b.z = z; b.y = y; if (V.water && V.water.ripple && (b.ring = (b.ring || 0) - dt) < 0) { b.ring = 2.6; if (Math.hypot(x - eye.x, z - eye.z) < 26) V.water.ripple(x, z, .16, .9); } } else { const m = b.by || G.me; if (!m) return 0; b.k += dt; const h = hand(m), up = b.on === 'up', back = b.on === 'back', k = soft(b.k / (up ? 1 : .8)), arc = Math.sin(Math.PI * k) * (up ? .7 : .8);
      const A = up ? b.from : back ? b.from : h, Z = back ? [x, y, z] : h; b.x = A[0] + (Z[0] - A[0]) * k; b.y = A[1] + (Z[1] - A[1]) * k + (up || back ? arc : .02 * Math.sin(a * 2)); b.z = A[2] + (Z[2] - A[2]) * k; if (b.on === 'hand' || b.on === 'gone') { b.x = h[0]; b.z = h[2]; b.y = h[1]; }
      if (!back) b.y = Math.max(b.y, top(b.x, b.z) + .04); /* whoever swims holds it over the water */ const stand = back ? 1 - k : up ? k : 1; lean *= 1 - stand; q = q * (1 - stand) + (m.q + .5) * stand; roll_ *= 1 - stand; s = 1 - (1 - SMALL) * stand; if (b.on === 'gone') { s *= 1 - soft(b.k / .5); if (b.k > .5) { b.on = 'read'; near.drop('bottle:' + b.i); return 0; } } if (back && b.k > .8) { b.on = 'sea'; o.play('k-fish-plop-2', .7); if (V.water && V.water.ripple) V.water.ripple(x, z, .35, 1.4); } }
    D.position.set(b.x, b.y, b.z); D.rotation.set(lean, q, roll_, 'YXZ'); D.scale.setScalar(Math.max(s, .001)); D.updateMatrix(); return 1;
  }
  const api = { list, today: () => today(day), fill,
    /* those that still drift within so many metres, the nearest first (the sonar, boats.js) */
    left(x, z, far) { return list.filter(b => b.on === 'sea').map(b => ({ x: b.x, z: b.z, d: Math.hypot(b.x - x, b.z - z) })).filter(b => b.d < far).sort((a, b) => a.d - b.d); }, take: i => take(list[i]), grasp(p, s) { side = s || 1; grasp(p); }, release, /* pictures of all ten: tests/bottles.mjs */
    step(dt) {
      if (gone || !G.me) return; dt = Math.min(dt, .05); t += dt; if ((wait -= dt) < 0) { wait = 2; if (!busy && o.day() !== day) fill(); const m = G.me, L = api.left(m.x, m.z, 125)[0]; if (L && L.d > 12 && (own() || m.riding) && Math.hypot(m.x, m.z) > 85) near.say(W.hint, { hint: 'bottle', rank: 3, can: () => !busy }); }
      let n = 0, k = 0; for (const b of list) { if (b.on === 'read') continue; const d = Math.hypot(b.x - eye.x, b.z - eye.z); if (b.on === 'sea' && (d > 170 || d > 25 && !K.sees(b.x, b.z))) continue; if (!draw(b, dt)) continue; if (d < 110 || b.on !== 'sea') M.setMatrixAt(n++, D.matrix);
        const p = (t * .42 + b.i * .37) % 1, wink = o.calm() ? .75 : Math.pow(Math.max(0, Math.sin(p * Math.PI)), 3) * (1 + .15 * Math.sin(t * 19 + b.i)), A = b.on === 'sea' ? wink * (d < 7 ? .45 : 1) : b.flash * 1.2; if (A > .02) IS.setXYZW(k++, b.x, b.y + (b.on === 'sea' ? .62 : .35), b.z, A); }
      M.count = n; M.visible = n > 0; if (n) M.instanceMatrix.needsUpdate = true; Q.instanceCount = k; G_.visible = k > 0; if (k) IS.needsUpdate = true;
    },
    end() { if (gone) return; gone = true; release(); g.removeFromParent(); for (const x of made) x.dispose(); list.forEach((b, i) => near.drop('bottle:' + i)); } };
  fill(); return api;
}
