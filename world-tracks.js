/* world-tracks.js · the ground remembers who went over it: prints in sand and snow, tracks behind wheels, and grass that bends aside
   ─────────────────────────────────────────────────────────────────
   The owner, 30 Dec 2026: "What's missing for immersion in our game?", "Start on all of it", "The 15 biomes should also have … the immersion tactics implemented there".
     const T = tracks({ S, P, id, map, u, light })
       T.foot(p, v, f)        somebody's foot came down (together3d.js; f: { x, z, q } the foot, null for whoever has none and hops)
       T.wheels(p)            somebody rides here, once a picture
       T.step(dt, me, near)   once a picture; T.bend: where the grass gives way (ground-near.js), in the place's own metres
       T.under(p)             what somebody stands on: grass, sand, snow, road, stone, wood, water, or air
     Everything is one mesh of small flat pieces that lie on the ground and change what is drawn under them, darker or lighter by a little; the oldest goes first.
     It is drawn on everybody's own device from the steps it sees anyway: nothing goes over the wire.
     A place may say it in its own land file (head.feel.ground, square/WORLD.md): { sand: { keep: 40, deep: 1 }, … }; whatever says nothing has these: */
import { THREE } from './impostor-3d/stage.js';
import { HEAD } from './land-light.js?v=2.1184.0';
/* keep: seconds until it is gone; deep: how clearly one sees it (0: none there) */
export const GROUND = { snow: { keep: 46, deep: 1 }, sand: { keep: 34, deep: .85 }, road: { keep: 14, deep: .34 }, grass: { keep: 7, deep: .16 }, stone: null, wood: null, water: null };
/* whose feet: 0 pads and toes, 1 three thin toes, 2 a web, 3 one long foot, 4 a smooth hollow */
const FEET = { roo: [3, .15, .33], wally: [3, .14, .30], koda: [0, .17, .20], wommy: [0, .18, .20], koki: [1, .20, .22], sunny: [1, .20, .22], kiki: [1, .20, .22], maggie: [1, .20, .22], lumi: [2, .20, .22], paddy: [2, .20, .22], finn: [4, .34, .30] };
const WHEELS = { car: [5, 1, .19], motorbike: [6, 0, .13], skateboard: [6, 0, .16] };
export function tracks(o) {
  const { map, P, id, light } = o, N = light ? 110 : 360, g = new THREE.InstancedBufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute([-.5, 0, -.5, .5, 0, -.5, .5, 0, .5, -.5, 0, .5], 3)); g.setIndex([0, 2, 1, 0, 3, 2]); g.instanceCount = 0;
  const at = new THREE.InstancedBufferAttribute(new Float32Array(N * 4), 4), lie = new THREE.InstancedBufferAttribute(new Float32Array(N * 4), 4), how = new THREE.InstancedBufferAttribute(new Float32Array(N * 4), 4); for (const [k, a] of [['iAt', at], ['iLie', lie], ['iHow', how]]) { a.setUsage(THREE.DynamicDrawUsage); g.setAttribute(k, a); }
  const SEAM = .12 /* metres a piece of track runs into the next */, LAST = light ? 18 : 40 /* pieces that are fading because their place is needed */, uNow = { value: 0 }, uPut = { value: 0 }, uGo = { value: 0 }; let n = 0, t = 0, set = GROUND;
  const m = P.round(new THREE.ShaderMaterial({ uniforms: { ...o.u, uNow, uPut, uGo }, transparent: true, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -3, polygonOffsetUnits: -6, blending: THREE.CustomBlending, blendSrc: THREE.DstColorFactor, blendDst: THREE.SrcColorFactor /* half is nothing, less is darker, more is lighter */,
    vertexShader: HEAD + `attribute vec4 iAt, iLie, iHow; uniform float uNow, uPut; varying vec2 vU; varying vec3 vK; varying float vL;
      void main(){ float age = (uNow - iHow.x) / iHow.y; vU = position.xz * 2.; vL = iLie.w; vK = vec3(mod(iHow.w, 10.), iHow.z * smoothstep(1., .55, age) * smoothstep(0., .16, uNow - iHow.x + .02) /* it comes softly, and goes softly before a newer one takes its place */ * smoothstep(0., ${LAST}., ${N}. - mod(uPut - 1. - float(gl_InstanceID), ${N}.)), step(9.5, iHow.w));
        float c = cos(iAt.w), s = sin(iAt.w); vec2 q = position.xz * iLie.zw, r = vec2(q.x * c + q.y * s, -q.x * s + q.y * c); vec4 w = vec4(iAt.x + r.x, iAt.y + dot(r, iLie.xy), iAt.z + r.y, 1.); if (age >= 1.) w.y -= 900.;
        vP = w.xyz; vec4 p = viewMatrix * w; vD = -p.z; vK.y *= 1. - smoothstep(18., 34., vD); gl_Position = projectionMatrix * p; }`,
    fragmentShader: HEAD + `varying vec2 vU; varying vec3 vK; varying float vL; uniform float uGo; vec2 gW; /* how wide a dot of the screen is: asked first of all in main. Behind an if, neighbouring dots disagree and some phones draw dotted lines (tests/check-v24830.js) */
      float pad(vec2 p, vec2 c, vec2 r){ return 1. - length((p - c) / r); }
      float toe(vec2 p, vec2 a, vec2 b, float r){ vec2 d = b - a; float k = clamp(dot(p - a, d) / dot(d, d), 0., 1.); return 1. - length(p - a - d * k) / (r * mix(1.25, .8, k)); }
      float shape(vec2 p){ float k = vK.x, x = abs(p.x);
        if (k < .5) return max(pad(p, vec2(0., -.22), vec2(.62, .56)), max(pad(vec2(x, p.y), vec2(.24, .60), vec2(.21, .27)), pad(vec2(x, p.y), vec2(.66, .36), vec2(.20, .25))));
        if (k < 1.5) return max(max(toe(p, vec2(0., -.2), vec2(0., .86), .13), toe(vec2(x, p.y), vec2(0., -.2), vec2(.64, .56), .13)), toe(p, vec2(0., -.2), vec2(0., -.84), .12));
        if (k < 2.5) { float a = max(max(toe(p, vec2(0., -.6), vec2(0., .82), .17), toe(vec2(x, p.y), vec2(0., -.6), vec2(.66, .60), .17)), pad(p, vec2(0., -.55), vec2(.34, .36))), w = min(1. - smoothstep(.0, .9, x - (p.y + .8) * .46) * 2., .74 - p.y) * step(-.7, p.y); return max(a, min(w, .22)); }
        if (k < 3.5) return max(pad(p, vec2(0., -.52), vec2(.50, .44)), max(toe(p, vec2(0., -.5), vec2(0., .80), .34), pad(vec2(x, p.y), vec2(.52, .22), vec2(.20, .34))));
        if (k < 4.5) return pad(p, vec2(0.), vec2(.92));
        float w = k < 5.5 ? .11 : .5, e = k < 5.5 ? abs(x - .86) : x, z = p.y * vL * 3.3, f = gW.x, g = max(w, f * 1.5); /* never thinner than the picture can show; paler instead (main, below) */
        /* the notches: none where they would be finer than the picture can show, and none while one rushes past them. At nine metres a second a notch is where the next one was a picture ago, so they jumped and flickered */
        return (1. - e / g) * .9 - .42 * smoothstep(.12, .0, abs(fract(z + e / w * .45) - .5) - .12) * (1. - smoothstep(.12, .35, gW.y * vL * 3.3 + f / w * .45)) * (1. - uGo); }
      void main(){ gW = fwidth(vU); bool wheel = vK.x > 4.5; float d = shape(vU), a = vK.y * smoothstep(1.02, .86, max(abs(vU.x), wheel ? 0. : abs(vU.y))); if (wheel) { float w = vK.x < 5.5 ? .11 : .5; a *= min(1., w / max(1e-4, gW.x * 1.5)) * clamp((1. - abs(vU.y)) * vL / ${SEAM * 4}, 0., 1.); /* one piece fades out while the next comes in, so no seam is darker or lighter */ } if (a < .02 || d < -.45) discard;
        float in_ = smoothstep(-.06, .48, d), rim = smoothstep(-.45, -.10, d) * (1. - smoothstep(-.10, .06, d)); /* pressed in, and a small wall pushed up round it that catches the light */
        float light_ = mix(.55, 1., uDay); vec3 c = vec3(.5) - in_ * a * mix(vec3(.105, .125, .150), vec3(.165, .125, .070), vK.z) * light_ + rim * a * .075 * light_; gl_FragColor = vec4(c, 1.); }` }), id);
  m.side = THREE.DoubleSide; const mesh = new THREE.Mesh(g, m); mesh.name = 'tracks'; mesh.frustumCulled = false; mesh.renderOrder = 1; mesh.raycast = () => {}; mesh.userData.noShadow = 'prints in the ground'; mesh.visible = false; o.S.add(mesh);
  const slope = (x, z) => { const s = map.slope ? map.slope(x, z) : [0, 0]; return s.map(v => Math.max(-.8, Math.min(.8, v || 0))); };
  const put = (x, z, q, kind, w, l, on, k = 1) => { const r = set[on]; if (!r || !r.deep) return; const i = n++ % N, [a, b] = slope(x, z); at.setXYZW(i, x, map.height(x, z) + .012, z, q); lie.setXYZW(i, a, b, w, l); how.setXYZW(i, t, r.keep * (light ? .7 : 1), Math.min(1, r.deep * k), kind + (on === 'snow' ? 10 : 0)) /* in snow it is bluer, in sand and earth browner */; uPut.value = n; for (const A of [at, lie, how]) { A.addUpdateRange(i * 4, 4); A.needsUpdate = true; } g.instanceCount = Math.min(n, N); last = t + r.keep; };
  const me_ = []; let go_ = 0, last = -1; m.addEventListener('dispose', () => g.dispose()); mesh.onAfterRender = () => { for (const A of [at, lie, how]) A.clearUpdateRanges(); };
  /* ── what somebody stands on: a roof or a wall is stone or wood to the ear, whatever lies under it ── */
  const under = p => { const x = p.x, z = p.z, y0 = map.height(x, z); if (map.deep && map.deep(x, z) > .03 && (!p.mv || p.y < y0 + .5)) return 'water'; if (p.mv && p.y > y0 + .45) return 'stone'; return map.kind(x, z) || 'grass'; };
  /* ── grass: me and the nearest few, each with a short memory, so that it rises again slowly ── */
  const B = light ? 6 : 12, bend = { value: Array.from({ length: B }, () => new THREE.Vector4(0, 0, .001, 0)) }, was = []; let since = 0;
  return { mesh, bend, under, get live() { return t < last ? Math.min(n, N) : 0; }, get count() { return n; },
    /* a place's own words on it (its land file) */
    say(more) { set = { ...GROUND }; for (const k in more || {}) set[k] = more[k] ? { ...(GROUND[k] || { keep: 20, deep: .5 }), ...more[k] } : null; },
    foot(p, v, f) { if (p.riding || p.mv && p.mv.air) return; const on = under(p); if (!set[on]) return; const F = FEET[p.w.id] || FEET.koda, x = f ? f.x : p.x + p.ax, z = f ? f.z : p.z + p.az; if (p.mv && p.y > map.height(x, z) + .3) return; const s = f || F[0] !== 3 ? [0] : [-.12, .12] /* who hops lands on both at once */; for (const e of s) put(x + e * Math.cos(p.q), z - e * Math.sin(p.q), f ? f.q : p.q, F[0], F[1] * 1.35, F[2] * 1.35, on, v > 3.3 ? 1 : .86); },
    wheels(p) { const r = p.riding, W = r && WHEELS[r.kind]; if (!W || r.off || (r.h || 0) > .12) { p.rut = null; return; } const e = p.rut, sx = Math.sin(r.q), sz = Math.cos(r.q), x = r.x - sx * r.V.long * .55, z = r.z - sz * r.V.long * .55; if (!e) { p.rut = [x, z]; return; } const dx = x - e[0], dz = z - e[1], l = Math.hypot(dx, dz), L = light ? .9 : .46; if (l < L) return; p.rut = [x, z]; if (l > 4) return; const mx = (x + e[0]) / 2, mz = (z + e[1]) / 2, on = map.kind(mx, mz); if (map.deep && map.deep(mx, mz) > .03) return; put(mx, mz, Math.atan2(dx, dz), W[0], W[1] ? r.V.wide * 2.0 : W[2] * 2, l + SEAM * 2, on, .9); },
    step(dt, me, near) { t += dt; uNow.value = t; { const v = me ? Math.hypot(me.x - (me_[0] ?? me.x), me.z - (me_[1] ?? me.z)) / Math.max(dt, .004) : 0; if (me && dt > 0) { me_[0] = me.x; me_[1] = me.z; go_ += (Math.min(1, Math.max(0, (v - 1.5) / 2.5)) - go_) * Math.min(1, dt * 5); uGo.value = go_; } } mesh.visible = t < last; since += dt; if (since > .16) { since = 0; if (me) { was.unshift([me.x, me.z, me.riding ? 1.5 : .62]); if (was.length > (light ? 2 : 5)) was.pop(); } }
      const L = []; for (const p of near) { if (L.length >= B) break; const flat = !(p.y > map.height(p.x, p.z) + .8); if (flat) L.push([p.x + (p.ax || 0), p.z + (p.az || 0), p.riding ? 1.35 : .66, 1]); } was.forEach((w, i) => { if (L.length < B) L.push([w[0], w[1], w[2], .8 - i * .15]); });
      bend.value.forEach((v, i) => { const e = L[i]; if (e) v.set(...e); else v.set(0, 0, .001, 0); }); },
    end() { mesh.removeFromParent(); m.dispose(); } };
}
