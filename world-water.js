/* world-water.js — v2.729.0 · the water of the world, one for all: the village's river, and every lake and sea there will be
   ─────────────────────────────────────────────────────────────────
   The owner, 28 Dec 2026: "while it's clear, it has like deep areas and shallow areas visible from atop as well"; "if possible, waves and ripples.
   Waves that happen naturally and ripples that appear when you're walking through them or, driving through them or boating through them."
   One looks down and sees the bed, pale turquoise where it is shallow, dark blue where it drops; looking far over it one sees the sky in it.
   Small waves run to the shore and break there in a line of foam. At night the lamps nearby stand in it.
     const W = await worldWater({ parts, box: [x0, z0, x1, z1], level, light, u, onto(material), wear(material), flow(x, z), calm, rough, lamps })
        parts   the meshes that make the ground: how deep it is, is read off them        flow   metres a second it runs, [x, z], or left out
        rough   how high the waves are out in the open, in metres (a river .035, the sea .12)      wear   world-shadow.js: who floats throws a shadow on it
        open   [r0, r1]: that far from the middle this water goes over into the sea outside, grain by grain with the land there (SEAM in world-beyond.js): no shore, no foam along that line
     W.mesh                       into the scene
     W.height(x, z)               where the surface stands there just now, waves and all: whatever floats is put there
     W.depth(x, z)                how deep it is there; 0 or less: land
     W.runs(x, z)                 [x, z] metres a second: what drifts goes along
     W.ripple(x, z, k, size)      a ring that grows to so many metres. k 0..1: a step .25, a float .15, a jump .7. At most one every .35 m of way; what is too much is dropped
     W.step(dt, { eye, day, fine })        W.end()
   Low and Ultra low: the same colours without looking through, no waves, eight rings. */
import * as THREE from './vendor/three-0.160.0.module.min.js';
/* a water one goes by boat on is left out where boat3d.js, Lids, has marked the inside of a hull */
export const WATERTIGHT = { stencilWrite: true, stencilRef: 1, stencilFunc: THREE.NotEqualStencilFunc };
const clamp = (x, a, b) => Math.min(b, Math.max(a, x)), step = (a, b, x) => { const t = clamp((x - a) / (b - a), 0, 1); return t * t * (3 - 2 * t); };
/* four long waves that never come together again: [which way, how many to the metre, how fast, how high] ; the same sum here and in the picture */
const SEA = [[.86, .51, .62, .9, .40], [-.38, .92, .95, 1.25, .28], [.99, -.12, 1.55, 1.7, .19], [-.71, -.70, 2.30, 2.2, .13]];
const f = n => { const s = String(n); return /\./.test(s) ? s : s + '.'; };
const LONG = 'vec3 longWave(vec2 p, float t){ vec3 o = vec3(0.); float a; ' + SEA.map(([x, z, k, w, h]) => `a = dot(p, vec2(${f(x * k)}, ${f(z * k)})) + t * ${f(w)}; o += vec3(sin(a) * ${f(h)}, cos(a) * ${f(h * x * k)}, cos(a) * ${f(h * z * k)}); `).join('') + 'return o; }';
const VERT = n => `attribute vec2 run; uniform float uT, uRough; uniform sampler2D uBed; uniform vec4 uBedAt; varying vec3 vW; varying vec2 vRun; varying float vD; varying vec3 vSl; ${LONG}
  void main(){ vec4 w = modelMatrix * vec4(position, 1.); vW = w.xyz; vRun = run; ${n ? 'float d = texture2D(uBed, (w.xz - uBedAt.xy) * uBedAt.zw).r; vec3 l = longWave(w.xz, uT) * uRough * smoothstep(.05, 1.3, d); w.y += l.x; vSl = l;' : 'vSl = vec3(0.);'} vec4 p = viewMatrix * w; vD = -p.z; gl_Position = projectionMatrix * p; }`;
const FRAG = (rich, n, lamps, brook, soft, open) => { const Q = brook ? 'vSn' : 'vW.xz'; return `
  uniform float uDay, uDim, uBad, uT, uRough, uGlare; uniform vec2 uLimb; uniform vec3 uHoN, uHoD, uHz, uHn, uHd, uEye, uLow, uMoon; uniform sampler2D uBed; uniform vec4 uBedAt; uniform vec4 uRing[${n}]; uniform vec4 uRings; uniform vec4 uLamp[${lamps || 1}];
  varying vec3 vW, vSl; varying vec2 vRun; varying float vD; ${brook ? 'varying vec2 vSn; varying vec3 vBr;' : ''}${soft ? ' varying float vIn;' : ''} //SUN//
  float wH(vec2 p){ vec3 a_ = fract(vec3(p.xyx) * .1031 + .29); a_ += dot(a_, a_.yzx + 9.73); return abs(fract((a_.x + a_.y) * a_.z) * 2. - 1.); }
  float wN(vec2 p){ vec2 i = floor(p), f = fract(p); f = f * f * (3. - 2. * f); vec4 h = vec4(wH(i), wH(i + vec2(1., 0.)), wH(i + vec2(0., 1.)), wH(i + vec2(1.))); return mix(mix(h.x, h.y, f.x), mix(h.z, h.w, f.x), f.y); }
  /* the small ones: how the surface leans */
  vec2 chop(vec2 p, float t){ vec2 q = p + .35 * vec2(sin(p.y * 1.3 + t * .7), sin(p.x * 1.1 - t * .6)); float a = dot(q, vec2(3.1, 1.7)) + t * 1.9, b = dot(q, vec2(-2.3, 3.7)) + t * 2.3, c = dot(q, vec2(5.9, -4.3)) - t * 2.9, d = dot(q, vec2(-7.1, -5.3)) + t * 3.3;
    return (vec2(3.1, 1.7) * cos(a) * .012 + vec2(-2.3, 3.7) * cos(b) * .010 + vec2(5.9, -4.3) * cos(c) * .0055 + vec2(-7.1, -5.3) * cos(d) * .004); }
  /* light that the waves gather on the bed: thin bright lines, crossing */
  float net1(vec2 p, float t){ p += .30 * vec2(sin(p.y * 2.1 + t), cos(p.x * 1.8 - t * .9)); p += .16 * vec2(sin(p.y * 4.7 - t * 1.3), cos(p.x * 5.1 + t)); vec2 q = abs(fract(p) - .5); return max(q.x, q.y) * 2.; }
  float net(vec2 p, float t){ float a = net1(p * .92, t * .8), b = net1(vec2(p.x * .81 - p.y * .59, p.x * .59 + p.y * .81) * 1.23 + 5., -t * .7); return pow(a, 6.) * .55 + pow(b, 6.) * .55 + pow(a * b, 5.) * 1.5; }
  void main(){
    float dep = ${brook ? 'mix(vBr.x * (1. - vBr.y * vBr.y), .45, vBr.z)' : 'texture2D(uBed, (vW.xz - uBedAt.xy) * uBedAt.zw).r'}, wide = max(length(dFdx(${soft ? 'vSn' : 'vW.xz'})), length(dFdy(${soft ? 'vSn' : 'vW.xz'}))); vec3 e = uEye - vW; float far = length(e); e /= far; e.y = max(e.y, .02);
    ${soft ? '/* between banks of earth its rim comes and goes like that of any brook, and at its mouth it melts into the lake: no straight side of a ribbon lies on the sand */ float ri = (1. - smoothstep(.70, .98, abs(vBr.y) + .16 * smoothstep(.10, .5, vSl.x) + (.30 + .30 * smoothstep(.10, .5, vSl.x)) * (wN(vec2(vSn.x * .8, sign(vBr.y) * 9. + vSn.y * .6)) - .5) + .16 * (wN(vec2(vSn.x * 2.6, vSn.y * 3.4)) - .5))) * smoothstep(0., 1., vIn + .5 * (wN(vW.xz * .9) - .5) * step(vIn, .99)); if (ri < .02) discard;' : ''}
    /* what runs along runs in two turns that fade into one another: it neither tears nor piles up */
    vec2 g = vSl.yz; float still = 1. - smoothstep(.06, .42, wide); g *= mix(.35, 1., still);
    ${rich && brook ? 'if (still > .02) g += (chop(vSn, uT) * .9 + chop(vSn * 1.7 + 9., uT) * .5) * still;' : rich ? 'float pa = fract(uT * .14), pb = fract(uT * .14 + .5), k = abs(pa * 2. - 1.); if (still > .02) g += mix(chop(vW.xz - vRun * pa * 7.1, uT), chop(vW.xz - vRun * pb * 7.1 + 17., uT), k) * still * (.35 + .65 * smoothstep(0., .8, dep)) * (1. - .55 * smoothstep(7., 40., far));' : ''}
    /* the rings of whoever walks, drives, rows or fishes here */
    float crest = 0.; if (uRings.w > .5 && distance(vW.xz, uRings.xy) < uRings.z) for (int i = 0; i < ${n}; i++) { vec4 r = uRing[i]; if (r.w < .004) continue; vec2 d = vW.xz - r.xy; float l = length(d), w = .10 + .09 * r.z, x = (l - r.z) / w; if (abs(x) > 2.6) continue; float s = exp(-x * x) * r.w; g += d / max(l, .05) * sin(x * 2.6) * s * .55; crest += s * (.5 + .5 * cos(x * 2.6)); }
    vec3 nn = normalize(vec3(-g.x, 1., -g.y)); float fr = .02 + .98 * pow(1. - max(dot(nn, e), 0.), 5.); fr = min(fr, .82) * (.55 + .45 * smoothstep(0., .5, dep));
    vec3 r = reflect(-e, nn); r.y = abs(r.y); vec3 lum = mix(vec3(.30, .34, .60), vec3(1.), uDay) * mix(1., uDim, 1. - uDay);
    vec3 sky = mix(mix(uHn, vec3(.012, .017, .085), pow(r.y, .55)), mix(uHd, vec3(.075, .33, .78), pow(r.y, .55)), uDay);
    /* reef and weed on the bed: darker patches, soft at the rim */
    float weed = 0.; if (${brook ? 'false' : 'dep > .45'}) weed = smoothstep(.50, .74, wN(vW.xz * .21) * .72 + wN(vW.xz * .83 + 7.) * .28) * smoothstep(.45, 1.2, dep);
    vec3 pale = mix(vec3(.028, .115, .23), vec3(.085, .56, .60), uDay), deep = mix(vec3(.006, .022, .085), vec3(.008, .125, .33), uDay);
    vec3 body = mix(pale, deep, smoothstep(.25, 2.6, dep + weed * .5)); body = mix(body, body * vec3(.55, .72, .62), weed * .55);${open ? ` float out_ = length(vW.xz), sea_ = smoothstep(${f(open[0] - 34)}, ${f(open[0])}, out_); body = mix(body, mix(vec3(.075, .40, .60), vec3(.035, .21, .44), smoothstep(2.2, 7.5, dep)) * mix(vec3(.13, .19, .34), vec3(1.), uDay), sea_ * .85); /* and takes the sea's colour on the way there */` : ''}
    float a = 1. - exp(-max(dep, 0.) * (.62 + .30 * weed) / max(e.y, .30)); a = clamp(a + .10 * smoothstep(0., .15, dep), 0., .97);
    vec3 light_ = body * a; ${rich ? 'float sh = uDay * smoothstep(.06, .4, dep) * (1. - smoothstep(.5, 2.4, dep)) * still * max(e.y, 0.); if (sh > .01) sh *= ' + (brook ? 'net(vSn, uT)' : 'mix(net(vW.xz - vRun * pa * 1.07, uT), net(vW.xz - vRun * pb * 1.07 + 17., uT), k)') + '; /* in the same two turns: times the page\'s age the lines on the bed drew together more and more where the current changes */ light_ += vec3(.30, .34, .25) * sh * .42;' : 'light_ += mix(vec3(.05, .055, .085), vec3(.50, .44, .28), uDay) * (1. - a) * (1. - .45 * weed); a = 1.;'}
    vec3 col = light_ * (1. - fr) + sky * fr; float op = 1. - (1. - a) * (1. - fr);
    /* small waves that run up to the land, and the line where they end */
    float foam = 0.; if (dep < .64) { float n0 = wN(${Q} * .9 + 3.), way = dep * 3.4 + uT * .21 + n0 * .8, line = smoothstep(.80, .97, .5 + .5 * sin(way * 6.2832)) * smoothstep(.62, .12, dep) * smoothstep(.0, .10, dep), rim = smoothstep(.085 + .05 * n0, .02, dep + .022 * sin(uT * 1.3 + n0 * 9.)); if (line > .01) line *= .25 + .55 * wN(${Q} * 3.1 + uT * .2);
      foam = clamp(line * ${rich ? 'still' : '.8 * still'} + rim * .75, 0., 1.); } ${brook ? `/* where it drops it is white, in long streaks; elsewhere a few light ones go along */ float st = wN(vec2(vSn.x * 1.1, vSn.y * 5.5)) * .65 + wN(vec2(vSn.x * 2.9, vSn.y * 11.)) * .35, fast = smoothstep(.07, .30, vSl.x); foam = foam * mix(1., .35, vBr.z) + smoothstep(.56 - .30 * fast, .90 - .30 * fast, st) * (.30 + .70 * fast) * (1. - .5 * smoothstep(.1, .6, wide)); foam = clamp(foam, 0., .95);` : ''} foam = max(foam, clamp(crest * .42 * (1. - smoothstep(.2, .9, wide)), 0., .55)); vec3 white = vec3(.92, .96, .97) * lum;
    /* a glint here and there, so that it is never a flat sheet */
    float gli = 0.; { vec2 q_ = ${Q}; q_.y += .5 * sin(q_.x * .45 + .6 * sin(q_.y * .8)); gli = smoothstep(.50, .86, wN(vec2(q_.x * .8 ${brook ? '' : '- uT * .22'}, q_.y * 4.2 + .35 * sin(uT * .9 + q_.x * .7)))) * smoothstep(.34, .72, wN(${Q} * .31 + 7.)) * exp(-far * .012) * smoothstep(5., 24., far) * (1. - smoothstep(.14, .34, wide)); } /* soft streaks the current draws, here and there. They were the crests of two sines, pale dots in rows all over the river, which came and went as the eye came down with a jump (the owner, 2 Jan 2027) */ col += gli * lum * .07;
    ${rich ? `vec3 sun; if (uDay > .5) sun = sunOnWater(vec3(0.), vW, uEye, uLow, uT, uGlare * (uDay * 2. - 1.)); else sun = sunOnWater(vec3(0.), vW, uEye, uMoon, uT, uGlare * (1. - uDay * 2.) * .34) * vec3(.62, .74, 1.15);
    if (uDay < .9) for (int i = 0; i < ${lamps}; i++) { vec4 L = uLamp[i]; if (L.w < .01) continue; vec3 l = L.xyz - vW; float m = length(l); l /= m; vec3 h = normalize(l + e); float q = length(vec2(h.x + g.x * 1.6, h.z + g.y * 1.6)) / max(h.y, .05); sun += vec3(1., .60, .24) * L.w * exp(-q * q * 95.) * (1. - uDay) * (1.4 / (1. + m * .06)); }
    col += sun; op = max(op, clamp(max(sun.r, max(sun.g, sun.b)), 0., 1.));` : ''}
    col = mix(col, white, foam); op = mix(op, 1., foam); float hz = 1. - exp(-pow(max(0., vD - uHz.x) / uHz.y, 1.15)); hz = min(hz, uHz.z) * (1. - .3 * uDay); col = mix(col, mix(uHn * mix(1., uDim, .6), uHd, uDay) * op, hz); { float l_ = uLimb.y * smoothstep(.62 * uLimb.x, .985 * uLimb.x, vD); col = mix(col, mix(uHoN, uHoD, uDay) * op, l_); } /* as land-light.js, LIMB */
    ${soft ? 'col *= ri; op *= ri; ' : ''}${open ? `{ float s_ = (out_ - ${f(open[0])}) / ${f(open[1] - open[0])}; if (s_ >= fract(52.9829189 * fract(dot(gl_FragCoord.xy, vec2(.06711056, .00583715)))) * .999 + .001) discard; } ` : ''}gl_FragColor = vec4(col / max(op, .001), op);\n#include <colorspace_fragment>\n}`; };

/* how deep it is: the ground's own faces, seen from above, a height every half metre */
export function bedOf(parts, box, level, cell = .5, open = null) {
  const [x0, z0, x1, z1] = box, nx = Math.ceil((x1 - x0) / cell) + 1, nz = Math.ceil((z1 - z0) / cell) + 1, H = new Float32Array(nx * nz).fill(1e9), a = new THREE.Vector3(), b = new THREE.Vector3(), c = new THREE.Vector3();
  for (const m of parts) { const P = m.geometry.attributes.position, I = m.geometry.index, n = m.userData.end ? m.userData.end * 3 : I ? I.count : P.count /* without its plainer versions for the distance */, at = i => I ? I.getX(i) : i; m.updateWorldMatrix(true, false); /* each corner belongs to six faces: put in its place once (2 Jan 2027: a quarter of a second on a slow laptop) */ const W = new Float64Array(P.count * 3); for (let i = 0; i < P.count; i++) { a.fromBufferAttribute(P, i).applyMatrix4(m.matrixWorld); W[i * 3] = a.x; W[i * 3 + 1] = a.y; W[i * 3 + 2] = a.z; } const set = (v, i) => { v.x = W[i * 3]; v.y = W[i * 3 + 1]; v.z = W[i * 3 + 2]; };
    for (let i = 0; i < n; i += 3) { set(a, at(i)); if (a.y > level + 9) continue; set(b, at(i + 1)); set(c, at(i + 2));
      const lx = Math.min(a.x, b.x, c.x), hx = Math.max(a.x, b.x, c.x), lz = Math.min(a.z, b.z, c.z), hz = Math.max(a.z, b.z, c.z); if (Math.min(a.y, b.y, c.y) > level + .8 || hx < x0 || lx > x1 || hz < z0 || lz > z1) continue; const D = (b.x - a.x) * (c.z - a.z) - (c.x - a.x) * (b.z - a.z); if (D > -1e-9) continue; /* seen from below, or a wall */
      for (let j = Math.max(0, Math.ceil((lz - z0) / cell)); j <= Math.min(nz - 1, Math.floor((hz - z0) / cell)); j++) for (let k = Math.max(0, Math.ceil((lx - x0) / cell)); k <= Math.min(nx - 1, Math.floor((hx - x0) / cell)); k++) { const x = x0 + k * cell, z = z0 + j * cell, u = ((x - a.x) * (c.z - a.z) - (c.x - a.x) * (z - a.z)) / D, v = ((b.x - a.x) * (z - a.z) - (x - a.x) * (b.z - a.z)) / D; if (u < -1e-4 || v < -1e-4 || u + v > 1.0001) continue; const y = a.y + (b.y - a.y) * u + (c.y - a.y) * v, q = j * nx + k; if (y < H[q]) H[q] = y; } } }
  /* a point that fell between two shapes is as deep as those around it */
  for (let r = 0; r < 2; r++) { const G = H.slice(); for (let j = 1; j < nz - 1; j++) for (let k = 1; k < nx - 1; k++) { const i = j * nx + k; if (G[i] < 1e8) continue; let s = 0, n = 0; for (const o of [-1, 1, -nx, nx, -nx - 1, -nx + 1, nx - 1, nx + 1]) if (G[i + o] < level) { s += G[i + o]; n++; } if (n > 4) H[i] = s / n; } }
  /* where the ground ends in deep water the water goes on: as deep as it was at the last of the ground */
  if (open) for (let r = 0, m = Math.ceil((open[1] - open[0] + 5) / cell); r < m; r++) { const G = H.slice(); for (let j = 1; j < nz - 1; j++) for (let k = 1; k < nx - 1; k++) { const i = j * nx + k; if (G[i] < 1e8 || Math.hypot(x0 + k * cell, z0 + j * cell) < open[0] - 8) continue; let s = 0, n = 0; for (const o of [-1, 1, -nx, nx]) if (G[i + o] < level - .3) { s += G[i + o]; n++; } if (n) H[i] = s / n; } }
  const D = new Float32Array(nx * nz); for (let i = 0; i < D.length; i++) D[i] = H[i] > 1e8 ? -1.5 : Math.max(-1.5, level - H[i]);
  return { D, nx, nz, x0, z0, cell, at(x, z) { const u = (x - x0) / cell, v = (z - z0) / cell, i = Math.floor(u), j = Math.floor(v); if (i < 0 || j < 0 || i >= nx - 1 || j >= nz - 1) return -1.5; const p = u - i, q = v - j, o = j * nx + i; return (D[o] * (1 - p) + D[o + 1] * p) * (1 - q) + (D[o + nx] * (1 - p) + D[o + nx + 1] * p) * q; } };
}
/* t: how the surface stands; the same four waves as in the picture */
const swell = (x, z, t) => { let h = 0; for (const [a, b, k, w, u] of SEA) h += Math.sin((a * x + b * z) * k + t * w) * u; return h; };

/* the rings on a water: u has uRing and uRings. runs(x, z): which way the water carries them; wet(x, z): is there water; most: how wide one may grow */
function ringsOn(u, N, runs, wet, calm, most = 6) {
  const L = [...Array(N)].map(() => ({ k: 0 })); u.uRing = { value: L.map(() => new THREE.Vector4()) }; u.uRings = { value: new THREE.Vector4() };
  return { get count() { return L.filter(r => r.k > 0).length; },
    ripple(x, z, k = .25, size = 1) { if (calm && calm() || !(k > 0) || !wet(x, z)) return false; let r = L.find(r => !r.k); if (!r) { r = L.reduce((a, b) => a.k * (1 - a.t / a.life) < b.k * (1 - b.t / b.life) ? a : b); if (r.k * (1 - r.t / r.life) > k * .6) return false; } r.x = x; r.z = z; r.k = clamp(k, .05, 1); r.size = clamp(size, .3, most); r.t = 0; r.life = .75 + r.size * .42; return true; },
    step(dt) { let n = 0, X = 0, Z = 0;
      L.forEach((r, i) => { const v = u.uRing.value[i]; if (!r.k) { v.w = 0; return; } r.t += dt; const a = r.t / r.life; if (a >= 1) { r.k = 0; v.w = 0; return; } const [fx, fz] = runs(r.x, r.z); r.x += fx * dt; r.z += fz * dt; v.set(r.x, r.z, r.size * (1 - (1 - a) * (1 - a)), r.k * (1 - a) * Math.min(1, a * 9)); n++; X += r.x; Z += r.z; });
      if (n) { X /= n; Z /= n; let R = 0; L.forEach(r => { if (r.k) R = Math.max(R, Math.hypot(r.x - X, r.z - Z) + r.size + .8); }); u.uRings.value.set(X, Z, R, n); } else u.uRings.value.w = 0; } };
}
export function worldWater(o) {
  const lite = !!o.light, N = lite ? 8 : 24, LAMPS = 5, level = o.level, keep_ = o.keep || {} /* the same bed for the clear water and the plain one */, bed = keep_.bed || (keep_.bed = bedOf(o.parts, o.box, level, .5, o.open)), { D, nx, nz, x0, z0, cell } = bed, rough = lite ? 0 : o.rough ?? .035, runs = o.flow || (() => [0, 0]);
  const half = new Uint16Array(D.length); for (let i = 0; i < D.length; i++) half[i] = THREE.DataUtils.toHalfFloat(D[i]); const tex = new THREE.DataTexture(half, nx, nz, THREE.RedFormat, THREE.HalfFloatType); tex.minFilter = tex.magFilter = THREE.LinearFilter; tex.needsUpdate = true;
  const u = { ...o.u, uT: { value: 0 }, uBed: { value: tex }, uBedAt: { value: new THREE.Vector4(x0 - cell / 2, z0 - cell / 2, 1 / (nx * cell), 1 / (nz * cell)) }, uRough: { value: rough }, uLamp: { value: [...Array(lite ? 1 : LAMPS)].map(() => new THREE.Vector4()) }, uMoon: { value: o.moon || new THREE.Vector3(.4, .24, -.8).normalize() }, uEye: o.u.uEye || { value: new THREE.Vector3() } };
  const rings = ringsOn(u, N, runs, (x, z) => bed.at(x, z) >= .02, o.calm);
  /* the sheet: only where there is water, a face every so many metres. It goes a little way under the bank, so no gap can show */
  const S = lite ? 4 : 1.5, sx = Math.ceil((o.box[2] - x0) / S), sz = Math.ceil((o.box[3] - z0) / S), id = new Map(), pos = [], run = [], ix = [], P = (i, j) => { const k = j * (sx + 1) + i; let q = id.get(k); if (q === undefined) { id.set(k, q = pos.length / 3); const x = x0 + i * S, z = z0 + j * S; pos.push(x, level, z); run.push(...runs(x, z)); } return q; };
  for (let j = 0; j < sz; j++) for (let i = 0; i < sx; i++) { let wet = false; for (let a = 0; a <= S && !wet; a += .5) for (let b = 0; b <= S && !wet; b += .5) if (bed.at(x0 + i * S + a, z0 + j * S + b) > -.12) wet = true; if (wet) { const a = P(i, j), b = P(i + 1, j), c = P(i, j + 1), d = P(i + 1, j + 1); ix.push(a, c, b, b, c, d); } }
  const geo = new THREE.BufferGeometry(); geo.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); geo.setAttribute('run', new THREE.Float32BufferAttribute(run, 2)); geo.setIndex(ix);
  const mat = new THREE.ShaderMaterial({ uniforms: u, vertexShader: VERT(!lite), fragmentShader: FRAG(!lite, N, LAMPS, false, false, o.open).replace('//SUN//', lite ? '' : o.sun), transparent: !lite, depthWrite: true, ...WATERTIGHT }); mat.name = 'world-water';
  if (o.wear) o.wear(mat); if (o.onto) o.onto(mat); const mesh = new THREE.Mesh(geo, mat); mesh.name = 'water'; mesh.frustumCulled = false; mesh.renderOrder = -2; mesh.userData.box = new THREE.Box3(new THREE.Vector3(x0, level - .2, z0), new THREE.Vector3(o.box[2], level + .2, o.box[3]));
  let t = o.clock ? o.clock() / 1000 % 3600 : 0, lampT = 0;
  /* lamps close to the water, with how bright each is */
  const near = (o.lamps || []).filter(l => { for (let a = 0; a < 12; a++) for (const r of [2, 6, 11]) if (bed.at(l[0] + Math.cos(a * .5236) * r, l[2] + Math.sin(a * .5236) * r) > .1) return true; return false; });
  const W = { mesh, bed, material: mat, uniforms: u, level, get count() { return rings.count; }, faces: ix.length / 3,
    depth: (x, z) => bed.at(x, z), height: (x, z) => rough ? level + swell(x, z, t) * rough * step(.05, 1.3, bed.at(x, z)) : level, runs: (x, z) => runs(x, z),
    ripple: rings.ripple,
    step(dt, k) { t += dt; u.uT.value = t; /* a clock of its own: height() and the picture must agree */ if (k.eye) u.uEye.value.set(...k.eye); rings.step(dt);
      if (!lite && near.length && (lampT -= dt) < 0) { lampT = .5; const e = u.uEye.value, L = near.map(l => [Math.hypot(l[0] - e.x, l[2] - e.z), l]).sort((a, b) => a[0] - b[0]); u.uLamp.value.forEach((v, i) => { const l = L[i]; if (l) v.set(l[1][0], l[1][1], l[1][2], (l[1][3] || .8) * (1 - step(38, 60, l[0]))); else v.w = 0; }); } },
    end() { geo.dispose(); mat.dispose(); tex.dispose(); } };
  return W;
}

/* a small river between its banks, on its own slope: worldStream({ line: [[x, z, level, half its width], …] a metre apart, down the river, stone: metres between kerbs at its start,
   the rest as above }) → { mesh, near(x, z): metres from its middle, minus half its width (below 0: in it), and at which point; height, depth, runs, step(dt, k), end() } */
/* the same line with its falls bent: over the lip, down in a bow, out at the foot. Each row: [x, z, level, half its width, how much it falls there 0 to 1, metres along the water] */
function bent(L) {
  const R = [], n = L.length, high = i => i > 0 && i < n && L[i - 1][2] - L[i][2] > 2;
  for (let i = 0; i < n; i++) { const b = L[i], a = L[i - 1]; if (high(i)) for (let k = 1; k < 5; k++) { const t = k / 5, h = Math.pow(t, .62) * .9 + t * .1, y = t * t * (1.6 - .6 * t); R.push([a[0] + (b[0] - a[0]) * h, a[1] + (b[1] - a[1]) * h, a[2] + (b[2] - a[2]) * y, a[3] + (b[3] - a[3]) * t + .10 * Math.sin(t * 3.1416), .35 + .65 * step(0, .4, t)]); } R.push([...b, high(i) ? 1 : high(i + 1) ? .16 : 0]); }
  /* white water goes on a while below each fall and gathers a little before the next */ let s = 0; R.forEach((r, i) => { const p = R[i - 1], d = p ? Math.hypot(r[0] - p[0], r[1] - p[1], (r[2] - p[2]) * .55) : 0; s += d; r[5] = s; if (p) r[4] = Math.max(r[4], p[4] * Math.exp(-d * .75)); });
  return R;
}
export function worldStream(o) {
  const L = o.line, n = L.length, lite = !!o.light, LAMPS = 5, RINGS = lite ? 3 : 6 /* whoever jumps in or wades, as in the big waters */, FAST = 1.15, soft = !!o.soft, U = lite ? soft ? [-1, -.4, .4, 1] : [-1, 0, 1] : [-1, -.66, -.33, 0, .33, .66, 1], m = U.length, pos = [], run = [], sn = [], br = [], sl = [], ix = [], S = [0], T = [];
  for (let i = 1; i < n; i++) S.push(S[i - 1] + Math.hypot(L[i][0] - L[i - 1][0], L[i][1] - L[i - 1][1]));
  const M = soft ? bent(L) : L, N = M.length, along = i => soft ? M[i][5] : S[i];
  for (let i = 0; i < n; i++) { const a = L[Math.max(0, i - 1)], b = L[Math.min(n - 1, i + 1)], l = Math.hypot(b[0] - a[0], b[1] - a[1]) || 1; T.push([(b[0] - a[0]) / l, (b[1] - a[1]) / l]); }
  for (let i = 0; i < N; i++) { const a = M[Math.max(0, i - (soft ? 2 : 1))], b = M[Math.min(N - 1, i + (soft ? 2 : 1))], l = Math.hypot(b[0] - a[0], b[1] - a[1]) || 1, tx = (b[0] - a[0]) / l, tz = (b[1] - a[1]) / l, drop = soft ? M[i][4] : Math.max(0, (a[2] - b[2]) / l), k = soft ? 0 : 1 - step(o.stone - 1, o.stone + 1.5, S[i]);
    for (const u of U) { const w = M[i][3] + (soft ? .34 : k > .5 ? .06 : .16), x = M[i][0] - tz * u * w, z = M[i][1] + tx * u * w; let y = M[i][2]; if (soft && o.ground) y = Math.max(y, Math.min(y + 1.6, o.ground(x, z) + .05)); /* no corner of the ground cuts it: it lies on the banks and ends in its own soft rim */ pos.push(x, y, z); run.push(tx * FAST, tz * FAST); sn.push(along(i), u * w); br.push(.40, u * w / M[i][3], k); sl.push(drop); } if (i) for (let j = 0; j < m - 1; j++) { const a = (i - 1) * m + j; ix.push(a, a + 1, a + m, a + 1, a + m + 1, a + m); } }
  const g = new THREE.BufferGeometry(), at = (k, v, c) => g.setAttribute(k, new THREE.Float32BufferAttribute(v, c)); at('position', pos, 3); at('run', run, 2); at('sn', sn, 2); at('br', br, 3); at('fall', sl, 1); if (o.soft) at('inn', M.flatMap((q, i) => U.map(() => Math.min(1, (along(N - 1) - along(i)) / 6))), 1); g.setIndex(ix);
  const u = { ...o.u, uT: { value: 0 }, uRough: { value: 0 }, uBed: { value: null }, uBedAt: { value: new THREE.Vector4() }, uLamp: { value: [...Array(lite ? 1 : LAMPS)].map(() => new THREE.Vector4()) }, uMoon: { value: o.moon || new THREE.Vector3(.4, .24, -.8).normalize() } };
  const rings = ringsOn(u, RINGS, (x, z) => runs(x, z), (x, z) => find(x, z)[0] < 0, o.calm, 2.2); /* in a small river a ring ends at its banks soon */
  const mat = new THREE.ShaderMaterial({ uniforms: u, side: THREE.DoubleSide, transparent: !lite || !!o.soft, depthWrite: !soft, polygonOffset: soft, polygonOffsetFactor: -1.5, polygonOffsetUnits: -6, fragmentShader: FRAG(!lite, RINGS, LAMPS, true, !!o.soft).replace('//SUN//', lite ? '' : o.sun),
    vertexShader: `attribute vec2 run, sn; attribute vec3 br; attribute float fall; ${o.soft ? 'attribute float inn; varying float vIn; ' : ''}uniform float uT; varying vec3 vW, vSl, vBr; varying vec2 vRun, vSn; varying float vD; void main(){ ${o.soft ? 'vIn = inn; ' : ''} vec4 w = modelMatrix * vec4(position, 1.); vW = w.xyz; vRun = run; vBr = br; vSl = vec3(fall, 0., 0.); vSn = vec2(sn.x - uT * ${f(FAST)} * (1. + min(fall, .3) * 0.), sn.y); vec4 p = viewMatrix * w; vD = -p.z; gl_Position = projectionMatrix * p; }` }); mat.name = 'world-stream';
  if (o.wear) o.wear(mat); if (o.onto) o.onto(mat); const mesh = new THREE.Mesh(g, mat); mesh.name = 'water-stream'; mesh.frustumCulled = false; mesh.renderOrder = o.soft ? 2 /* over the lake it runs into */ : -2; g.computeBoundingBox(); mesh.userData.box = g.boundingBox.clone();
  let t = o.clock ? o.clock() / 1000 % 600 : 0, lampT = 0; const near = (o.lamps || []).filter(l => L.some(p => Math.hypot(p[0] - l[0], p[1] - l[2]) < 13));
  const find = (x, z) => { let d = 1e9, k = 0; for (let i = 0; i < n; i++) { const q = Math.hypot(L[i][0] - x, L[i][1] - z); if (q < d) { d = q; k = i; } } let best = d, e = k; for (const i of [k - 1, k]) if (i >= 0 && i < n - 1) { const [ax, az] = L[i], bx = L[i + 1][0] - ax, bz = L[i + 1][1] - az, h = clamp(((x - ax) * bx + (z - az) * bz) / (bx * bx + bz * bz || 1), 0, 1), q = Math.hypot(ax + bx * h - x, az + bz * h - z); if (q <= best) { best = q; e = i + h; } } return [best - L[k][3], e]; };
  const runs = (x, z) => { const k = Math.min(n - 1, Math.round(find(x, z)[1])); return [T[k][0] * FAST, T[k][1] * FAST]; };
  const level = e => { const i = Math.min(n - 2, Math.floor(e)); return L[i][2] + (L[i + 1][2] - L[i][2]) * (e - i); };
  return { mesh, material: mat, line: L, near: (x, z) => find(x, z)[0], height(x, z) { return level(find(x, z)[1]); }, depth(x, z) { const [d] = find(x, z); return d < 0 ? .42 : -1; }, runs, ripple: rings.ripple, get count() { return rings.count; },
    step(dt, k) { t += dt; u.uT.value = t; rings.step(dt); if (!lite && near.length && (lampT -= dt) < 0) { lampT = .5; const e = u.uEye.value, Q = near.map(l => [Math.hypot(l[0] - e.x, l[2] - e.z), l]).sort((a, b) => a[0] - b[0]); u.uLamp.value.forEach((v, i) => { const l = Q[i]; if (l) v.set(l[1][0], l[1][1], l[1][2], (l[1][3] || .8) * (1 - step(30, 50, l[0]))); else v.w = 0; }); } },
    end() { g.dispose(); mat.dispose(); } };
}
