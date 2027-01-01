/* bread3d.js · how bread is shared (bread.js): a round loaf with a cross cut into it, held out with both hands, broken in two, one half goes over to the friend, and both are eaten out of two paws
     const M = bread3d({ B, V, calm })      B: the land (world-beyond.js) with its workshop B.kit
     M.share(a, b, at, clock)      a gives, b takes; at: the moment on the room's clock, so everybody near sees the same      M.step(dt)      M.end()
   One small model, half a loaf, drawn twice for each sharing; eight loaves at once at most. Nothing is drawn while nobody shares. */
import { THREE } from './impostor-3d/stage.js';
const clamp = (x, a, b) => Math.min(b, Math.max(a, x)), soft = x => { x = clamp(x, 0, 1); return x * x * (3 - 2 * x); }, rnd = i => { const s = Math.sin(i * 91.7 + 47.3) * 43758.5453; return s - Math.floor(s); };
/* seconds: it comes out, it breaks, the other half is caught, up to the mouth, a bite every .24, gone, the hands go back */
export const T = { out: .45, hold: .95, fly: 1.5, up: 1.82, bite: .24, gone: 2.5, end: 2.8 };
export function bread3d(o) {
  const { B, V } = o, K = B.kit, { mat, paint, light } = K, G = V.G, MOST = 8, made = [], keep = x => { made.push(x); return x; }, R = .165, H = .125;
  /* half a loaf: a dome of crust over a flat foot, and where it broke the pale crumb, uneven as torn bread is */
  const half = (() => { const P = [], C = [], n = light ? 10 : 18, m = light ? 5 : 8, at = (i, j) => { const a = i / n * Math.PI, u = j / m, r = R * Math.pow(Math.cos(u * Math.PI / 2), .62) * (1 + .03 * Math.sin(a * 5 + u * 3)), y = H * Math.pow(Math.sin(u * Math.PI / 2), .85); return [Math.cos(a) * r, y, Math.sin(a) * r]; };
    const crust = (x, y, z) => { const s = y / H, cut = Math.min(Math.abs(x), Math.abs(z + .0)), open = s > .42 && (Math.abs(x) < .017 || Math.abs(z - .075 - .02 * Math.sin(x * 20)) < .012); return open ? ['#f6dfae', 1.02] : [s > .75 ? '#c8843c' : s > .3 ? '#b56d2c' : '#94551f', .92 + .16 * rnd(Math.round(x * 90) + Math.round(z * 130)) + (s > .6 && rnd(Math.round(x * 70) * 7 + Math.round(z * 70)) > .72 ? .35 : 0)]; };
    const tri = (a, b, c, f) => { for (const p of [a, b, c]) { P.push(...p); C.push(f ? f : crust(...p)); } };
    for (let j = 0; j < m; j++) for (let i = 0; i < n; i++) { const a = at(i, j), b = at(i + 1, j), c = at(i + 1, j + 1), d = at(i, j + 1); tri(a, c, b); tri(a, d, c); } for (let i = 0; i < n; i++) tri(at(i, 0), at(i + 1, 0), [0, 0, 0], ['#8a4f1e', .8]);
    const e = (k) => { const a = k <= m ? at(0, k) : at(n, 2 * m - k); return [a[0], a[1], a[2] - .012 * rnd(k * 3)]; }; for (let k = 0; k < 2 * m; k++) { const q = ['#f7e6bf', .92 + .14 * rnd(k)]; tri([0, H * .42, .012 * rnd(k)], e(k + 1), e(k), q); }
    const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(P, 3)); g.computeVertexNormals(); return keep(paint(g, (x, y, z, ny, i) => C[i])); })();
  const skin = mat(`attribute vec3 tone; varying vec3 vN, vC; void main(){ vec4 w = modelMatrix * instanceMatrix * vec4(position, 1.); vN = mat3(instanceMatrix) * normal; vC = tone;` + K.TAIL,
    `varying vec3 vN, vC; uniform vec3 uSu, uEye; void main(){ vec3 nn = normalize(vN); if (!gl_FrontFacing) nn = -nn; float l = clamp(dot(nn, normalize(uSu)) * .55 + .47, 0., 1.); vec3 day = vC * mix(vec3(.60, .60, .70), vec3(1.14, 1.08, .98), l), col = mix(day * vec3(.55, .50, .62) + vec3(.03, .025, .03), day, max(uDay, ${K.HIGH})); ${K.HAZE}` + K.OUT, { set: { side: THREE.DoubleSide } });
  const M = new THREE.InstancedMesh(half, skin, MOST * 2); M.name = 'bread'; M.frustumCulled = false; M.matrixAutoUpdate = false; M.count = 0; M.visible = false; M.instanceMatrix.setUsage(THREE.DynamicDrawUsage); M.userData.noShadow = 'a loaf in two hands, for two seconds'; B.group.add(M);
  /* crumbs as it breaks */
  const NC = light ? 7 : 14, crumb = keep(paint(new THREE.TetrahedronGeometry(.012, 0), (x, y, z, ny, i) => [i % 2 ? '#e9c98a' : '#b97636', 1])), F = new THREE.InstancedMesh(crumb, skin, MOST * NC); F.name = 'crumbs'; F.frustumCulled = false; F.matrixAutoUpdate = false; F.count = 0; F.visible = false; F.instanceMatrix.setUsage(THREE.DynamicDrawUsage); F.userData.noShadow = 'crumbs'; B.group.add(F);
  const D = new THREE.Object3D(), list = [];
  /* where somebody's hands and mouth are. Near ones have arms: the loaf is where both paws really get to, and it goes as near to the mouth as they do. The small pictures far off have none, there the height does */
  const who = id => { const p = G.people.get(id); return p && p.tall ? p : null; }, mix = (a, b, k) => [a[0] + (b[0] - a[0]) * k, a[1] + (b[1] - a[1]) * k, a[2] + (b[2] - a[2]) * k], v = new THREE.Vector3(), SIZE = 1.12, r = R * SIZE, GRIP = r * .90, BACK = -.07, FORE = .05, out_ = r - .035;   // the paws lie at the loaf's sides, a little behind its middle
  const plain = (p, x, y, z) => { const q = p.q || 0, t = p.tall || 1.2, c = Math.cos(q), s = Math.sin(q); return [p.x + (p.ax || 0) + s * z * t + c * x, p.y + y * t, p.z + (p.az || 0) + c * z * t - s * x]; };
  const mouths = new Map(), mouthOf = w => { let m = mouths.get(w.id); if (m) return m; const P = w.mesh.geometry.attributes.position, k = w.info.face && w.info.face.mouth; let y = k ? k.y : 0, z = -9; for (let i = 0; i < P.count; i++) { const X = P.getX(i) * 2.2, Y = P.getY(i) * 2.2, Z = P.getZ(i) * 2.2; if (Math.abs(X) < .07 && Z > z && (k ? Math.abs(Y - y) < .05 : Y > w.armAt.L.y)) { z = Z; if (!k) m = Y; } } if (!k) y = m; mouths.set(w.id, m = [0, y, z]); return m; };
  const V3 = (x, y, z) => new THREE.Vector3(x, y, z), paw = k => { const b = new THREE.Object3D(), n = V3(k, 0, .10).normalize(); b.userData = { r: .012, curl: .55 }; b.quaternion.setFromRotationMatrix(new THREE.Matrix4().makeBasis(V3(0, 1, 0), n, V3(0, 1, 0).cross(n))); return b; };
  /* arms: null for whoever has none free (a rod, a wheel, far away) */
  const arms = p => {
    const w = p.w; if (!w || !w.hold || !w.armAt || !w.skinAt || w.grips || p.riding || p.act && (p.act.rod || p.act.two)) return null; const chest = w.bones.chest, head = w.bones.head; if (!chest || !head || !w.armAt.L || !w.armAt.R) return null;
    w.root.updateWorldMatrix(true, true); const c = w.root.worldToLocal(chest.getWorldPosition(V3(0, 0, 0))), S = {}, long = Math.min(...['L', 'R'].map(s => { S[s] = (w.bones['arm' + s].userData.rest || w.bones['arm' + s].position).clone(); return w.bones['fore' + s].userData.rest.length() + w.bones['hand' + s].userData.rest.length(); })) + .05;
    const far = at => Math.hypot(at.x + GRIP - S.L.x, at.y + .03 - S.L.y, at.z + BACK - S.L.z); let best = null;
    for (let up = 0; up <= .36; up += .03) for (const out of [r + .03, r + .005]) { const y = .56 + up; if (up && y > w.armAt.L.y - .10) continue; const at = w.skinAt(y, 0, out).clone(), no = Math.max(0, far(at) - long) * 9 + up * .4 + (out < r + .02 ? .08 : 0); if (!best || no < best.no) best = { no, at }; }
    const m = mouthOf(w), eat = V3(m[0], m[1] - .07, m[2] + .015).sub(c), lo = best.at.clone(); lo.z -= out_; let k = 1; for (; k > .2; k -= .05) { v.copy(lo).lerp(eat, k); v.z += Math.sin(k * Math.PI) * .05; if (far(v) <= long * 1.14) break; }
    const g = { kind: 'loaf', L: paw(1), R: paw(-1) }, from = {}; for (const s of ['L', 'R']) { chest.add(g[s]); from[s] = chest.worldToLocal(w.bones['hand' + s].getWorldPosition(V3(0, 0, 0))); }
    w.hold(g); return { w, p, g, S, whole: best.at, long: long * 1.18, from, chest, lo, hi: v.clone(), t0: null, end() { if (w.grips === g) w.hold(null); g.L.removeFromParent(); g.R.removeFromParent(); } };
  };
  /* a place in the chest's own space, as the land counts */
  /* the loaf stays between the paws: where they can't get to, it doesn't go either. back: how far behind its middle they hold it */
  const near = (A, c, back, grip) => { const S = A.S.L, d = v.set(c[0] + grip - S.x, c[1] + .03 - S.y, c[2] + back - S.z), l = d.length(), q = A.long * .97 / l; return l <= A.long * .97 ? c : [c[0], S.y + d.y * q - .03, Math.max(A.lo.z, S.z + d.z * q - back)]; };
  const flat = (A, x, y, z) => { A.chest.localToWorld(v.set(x, y, z)); return K.P.back(K.id, v); };
  /* k: 0 before the chest, 1 at the mouth */
  const held = (A, k) => { const a = A.lo, b = A.hi; return [a.x + (b.x - a.x) * k, a.y + (b.y - a.y) * k, a.z + (b.z - a.z) * k + Math.sin(k * Math.PI) * .05]; };
  const put = (A, s, x, y, z, k) => { const f = A.from[s], b = A.g[s]; b.position.set(f.x + (x - f.x) * k, f.y + (y - f.y) * k, f.z + (z - f.z) * k + Math.sin(k * Math.PI) * .04); const S = A.S[s], d = v.copy(b.position).sub(S).length(); if (d > A.long) b.position.copy(S).addScaledVector(v, A.long / d); };
  const stop = e => { for (const k of ['A', 'Z']) if (e[k]) { e[k].end(); e[k] = null; } }, turn = a => Math.atan2(Math.sin(a), Math.cos(a));
  return { get on() { return list.length; }, get all() { return list; }, mesh: M,
    share(a, b, at, clock) { if (list.length >= MOST) stop(list.shift()); list.push({ a, b, at, clock, A: 0, Z: 0 }); },
    step() {
      if (!list.length && !M.visible) return; let n = 0, c = 0;
      for (let i = list.length - 1; i >= 0; i--) {
        const e = list[i], t = (e.clock() - e.at) / 1000, a = who(e.a), z = who(e.b); if (t > T.end || !a || !z) { stop(e); list.splice(i, 1); continue; } if (t < 0) continue;
        for (const [k, p, from] of [['A', a, 0], ['Z', z, T.hold + .2]]) { if (e[k] === 0 && t >= from) e[k] = arms(p); else if (e[k] && (e[k].w !== p.w || e[k].w.grips !== e[k].g)) { e[k].end(); e[k] = null; } }
        const A = e.A, Z = e.Z, up = soft(t / T.out), apart = soft((t - T.hold) / .16) * .09, own = soft((t - T.hold - .2) / .36), fly = clamp((t - T.hold - .12) / (T.fly - T.hold - .12), 0, 1), lift = soft((t - T.fly) / (T.up - T.fly)), back = 1 - soft((t - T.gone) / (T.end - T.gone)), bites = clamp(Math.floor((t - T.up) / T.bite) + 1, 0, 3), size = t > T.gone ? 0 : SIZE * (1 - bites * .2), nib = t > T.up && !o.calm ? Math.sin((t - T.up) / T.bite * Math.PI * 2) * .012 : 0;
        /* the giver: the whole loaf in both hands, one half in each, then the own half in both */
        const g0 = A ? near(A, own > 0 ? mix(A.whole.toArray(), held(A, lift), own) : A.whole.toArray(), BACK + (FORE - BACK) * own, GRIP) : null, half0 = A ? flat(A, g0[0] + (1 - own) * apart, g0[1] + nib - (1 - up) * .10, g0[2]) : mix(plain(a, (1 - own) * apart, .44, .36), plain(a, 0, .62, .34), lift), q0 = (a.q || 0) + (1 - own) * Math.PI / 2;
        if (A) { const s = Math.max(.35, size / SIZE), x = g0[0], y = g0[1] + .03, k = up * back; put(A, 'L', x + (1 - own) * (apart + GRIP) + own * GRIP * s, y, g0[2] + BACK + (FORE - BACK) * own, k); const giving = soft((t - T.hold) / .22) * (1 - own); put(A, 'R', x - (1 - own) * (apart + GRIP) - own * GRIP * s, y + giving * .05, g0[2] + BACK + (FORE - BACK) * own + giving * .10, k); }
        /* the other one: both hands come out for it, and it is theirs */
        const g1 = Z ? near(Z, held(Z, lift), FORE, GRIP) : null, catch_ = Z ? flat(Z, g1[0], g1[1] + nib, g1[2]) : mix(plain(z, 0, .44, .36), plain(z, 0, .62, .34), lift), q1 = z.q || 0; if (Z) { const s = Math.max(.35, size / SIZE), k = soft((t - T.hold - .2) / .3) * back; put(Z, 'L', g1[0] + GRIP * s, g1[1] + .03, g1[2] + FORE, k); put(Z, 'R', g1[0] - GRIP * s, g1[1] + .03, g1[2] + FORE, k); }
        const W0 = A && near(A, A.whole.toArray(), BACK, GRIP), from = A ? flat(A, W0[0] - apart, W0[1] - (1 - up) * .10, W0[2]) : plain(a, -apart, .44, .36), p1 = fly >= 1 ? catch_ : mix(from, catch_, fly); if (fly < 1) p1[1] += Math.sin(fly * Math.PI) * (.16 + .05 * Math.hypot(catch_[0] - from[0], catch_[2] - from[2]));
        if (size > 0) for (const s of [0, 1]) { const p = s ? p1 : half0, q = s ? (a.q || 0) - Math.PI / 2 + turn(q1 - (a.q || 0) + Math.PI / 2) * soft(fly) : q0; D.position.set(...p); D.rotation.set(s && !o.calm ? Math.sin(fly * Math.PI) * .7 : 0, q, 0, 'YXZ'); D.scale.setScalar(Math.max(.001, up * (bites ? size : SIZE) * (1 + .10 * Math.sin(clamp(t / T.out, 0, 1) * Math.PI)))); D.updateMatrix(); M.setMatrixAt(n++, D.matrix); }
        if (!o.calm) { const burst = (t0, x, y, z_, m, base) => { for (let j = 0; j < m; j++) { const u = t - t0 - .02, s = 1 - u / .8; if (u < 0 || s <= 0) break; const g = rnd(j * 3 + base) * 6.283, k = .2 + .4 * rnd(j + 5 + base); D.position.set(x + Math.cos(g) * k * u, Math.max(a.y + .01, y + .04 + (.8 * rnd(j + 9) + .25) * u - 2.9 * u * u), z_ + Math.sin(g) * k * u); D.rotation.set(u * 9 * rnd(j), u * 7, g); D.scale.setScalar(.6 + .9 * rnd(j + 2)); D.updateMatrix(); F.setMatrixAt(c++, D.matrix); } };
          const m = A ? flat(A, ...W0) : plain(a, 0, .44, .36); burst(T.hold, m[0], m[1], m[2], NC, 1); } }
      M.count = n; M.visible = n > 0; if (n) M.instanceMatrix.needsUpdate = true; F.count = c; F.visible = c > 0; if (c) F.instanceMatrix.needsUpdate = true;
    },
    end() { for (const e of list) stop(e); list.length = 0; M.removeFromParent(); F.removeFromParent(); for (const x of made) x.dispose(); } };
}
