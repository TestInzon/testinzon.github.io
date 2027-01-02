/* 13 Pages: what each of the ten always wears.
   Wommy's leaf, Lumi's hibiscus and Sunny's scarf are part of their models; the other seven are made here,
   from the character sheets in force: Koda's bucket hat, Paddy's goggles, Kiki's bow tie, Roo's headband,
   Wally's wattle, Finn's neckerchief and Maggie's beret.
   Used by characters3d.js only, so a character wears the same thing in every game. A piece steps aside
   where a game's own clothes sit on the same spot (Character.stepAside).
   Like characters3d.js, this file is never told who the impostor is. */
import * as THREE from './vendor/three-0.160.0.module.min.js';
import * as Wear from './characters3d-wear.js?v=17';

const TAU = Math.PI * 2, D = Math.PI / 180, V = (x, y, z) => new THREE.Vector3(x, y, z);
const mix = (a, b, t) => a + (b - a) * t, clamp = (x, a = 0, b = 1) => Math.min(b, Math.max(a, x)), soft = (a, b, x) => { const t = clamp((x - a) / (b - a)); return t * t * (3 - 2 * t); };

/* How far the skin is from a middle point, in thousandths: one row for each height y, every 10 degrees from the
   front (half: both sides alike). Measured on both sizes of each model. Models changed? Measure again:
   tests/check-v22250.js fails when a piece and the skin no longer fit. */
export const SKIN = {
  koda: { c: [0, 1.61, 0], tilt: -0.42, roll: 0, half: true, y: [-0.1, -0.06, -0.02, 0.02, 0.06, 0.1, 0.14, 0.17, 0.195], rows: [
    [339,342,349,361,378,401,428,458,486,503,515,528,540,552,547,539,533,528,526],
    [324,326,333,345,361,383,409,439,471,491,504,516,528,541,538,533,526,523,521],
    [302,305,311,323,340,361,386,415,447,463,479,494,510,526,525,521,516,513,511],
    [275,277,284,295,311,331,356,384,417,435,454,472,491,509,508,504,500,497,496],
    [243,245,251,261,275,294,318,345,377,428,442,456,471,485,487,484,480,478,477],
    [206,208,213,221,234,250,271,296,325,362,384,406,427,449,455,458,456,455,453],
    [161,162,167,174,184,197,214,235,260,287,321,362,375,390,403,411,413,416,414],
    [116,117,121,127,134,145,158,178,197,220,247,275,301,322,340,353,360,365,365],
    [64,64,66,69,75,84,93,106,125,145,165,191,217,244,263,280,289,296,299]] },
  paddy: { c: [0, 1.712, 0.02], tilt: -0.43, roll: 0, half: true, y: [-0.12, -0.08, -0.04, 0, 0.04, 0.08, 0.12], rows: [
    [359,361,367,377,390,405,423,442,462,483,501,512,518,519,517,512,507,503,501],
    [353,355,361,370,382,397,414,433,452,471,487,497,503,503,502,498,493,490,488],
    [343,345,351,360,372,387,403,420,438,455,471,481,486,486,485,481,477,474,473],
    [330,332,338,347,359,373,389,405,422,438,453,463,467,468,468,464,461,458,457],
    [313,315,320,329,341,354,369,385,402,418,431,445,447,448,448,446,443,441,440],
    [291,293,299,308,319,332,347,362,378,394,407,419,422,425,425,424,422,421,420],
    [264,266,271,280,291,304,318,333,349,364,378,388,392,396,398,398,397,396,396]] },
  kiki: { c: [0, 1.04, 0.1], tilt: 0, roll: 0, half: true, y: [-0.16, -0.12, -0.08, -0.05, -0.02, 0, 0.02, 0.04, 0.06, 0.09], rows: [
    [420,419,420,419,419,418,417,415,412,410,406,402,398,394,390,387,384,383,383],
    [410,409,410,410,411,410,410,408,406,403,398,393,388,382,377,373,370,368,367],
    [397,397,397,398,399,400,401,399,398,395,390,384,378,371,365,360,355,353,352],
    [385,385,385,387,389,390,391,391,390,386,381,375,368,361,354,348,344,341,340],
    [369,369,369,372,374,376,377,377,376,373,368,362,355,347,340,334,330,327,326],
    [362,362,363,364,366,368,368,368,366,363,357,350,343,336,329,324,319,317,316],
    [374,374,375,378,381,384,386,386,383,376,366,355,342,332,323,316,312,308,308],
    [391,391,393,396,401,406,409,411,407,401,390,377,362,348,335,324,316,312,311],
    [404,403,406,410,416,421,426,428,426,420,409,395,379,363,349,337,329,323,321],
    [416,418,420,425,431,438,443,446,446,439,429,413,397,380,365,353,343,338,335]] },
  roo: { c: [0, 1.53, 0.05], tilt: -0.39, roll: 0, half: true, y: [-0.09, -0.06, -0.03, 0, 0.03, 0.06, 0.09], rows: [
    [254,256,260,267,275,281,284,288,292,296,298,299,299,297,294,289,285,282,281],
    [250,251,254,259,265,271,276,282,286,289,290,290,289,287,284,280,276,274,273],
    [242,243,246,251,257,263,269,273,278,280,281,281,280,277,273,270,267,265,264],
    [231,232,235,240,247,253,259,264,267,269,270,269,268,265,261,258,255,253,252],
    [217,218,222,227,232,239,246,251,253,255,255,256,257,252,248,244,241,240,239],
    [200,201,205,210,215,222,228,233,235,237,239,242,243,237,231,226,224,222,221],
    [180,181,184,189,195,201,205,210,211,213,216,220,220,217,209,203,200,198,197]] },
  /* Finn and Kiki: the neck itself, up to where the head begins. The arms are left out: what goes round a neck lies above them */
  finn: { c: [0, 0.95, 0.02], tilt: 0, roll: 0, half: true, y: [-0.24, -0.2, -0.16, -0.12, -0.08, -0.04, 0, 0.03, 0.05, 0.07, 0.09, 0.11, 0.13], rows: [
    [305,305,305,305,304,302,299,294,287,277,267,255,243,233,224,216,210,206,205],
    [309,309,309,309,308,307,303,299,292,283,273,262,251,241,232,224,218,214,213],
    [309,309,309,309,309,307,304,301,294,286,277,267,257,248,239,232,227,223,222],
    [308,307,306,305,304,302,300,299,294,288,281,272,263,255,248,242,237,234,233],
    [303,302,301,300,298,297,297,298,298,297,295,287,270,263,258,253,250,249,248],
    [293,292,291,290,288,288,289,292,295,295,293,286,276,272,269,266,265,263,263],
    [280,279,278,277,276,276,276,276,277,278,279,280,280,280,280,281,281,281,281],
    [272,271,271,270,270,271,271,275,288,291,294,297,287,286,286,289,292,293,295],
    [271,272,271,270,270,271,273,278,287,302,307,298,294,294,296,300,303,306,308],
    [277,279,275,276,276,277,282,286,296,306,312,309,306,309,310,313,317,320,322],
    [293,291,290,288,287,289,293,300,310,321,326,325,323,324,327,331,335,337,340],
    [316,314,312,307,305,305,309,317,327,337,343,344,342,343,346,350,354,357,358],
    [339,338,335,329,324,322,326,334,344,353,359,361,362,364,366,371,374,377,379]] },
  maggie: { c: [0.045, 1.775, 0.12], tilt: -0.3, roll: -0.21, half: false, y: [-0.06, -0.03, 0, 0.03, 0.06, 0.09, 0.12], rows: [
    [292,293,295,297,298,299,301,303,306,310,315,321,328,334,340,344,347,348,348,347,345,341,338,334,331,327,324,320,315,310,306,302,298,295,293,292],
    [273,275,277,280,282,283,285,288,290,294,298,303,309,314,320,325,328,329,330,329,328,326,323,320,318,313,309,305,300,294,289,284,280,276,274,273],
    [251,252,255,258,261,264,266,269,272,275,279,283,288,293,299,303,307,308,309,309,309,308,306,303,299,295,290,285,280,276,270,264,259,254,252,250],
    [224,225,228,231,234,238,242,245,249,253,256,261,265,270,275,279,283,285,286,287,287,285,282,279,274,270,266,262,257,251,245,239,233,228,225,223],
    [192,193,196,199,202,206,210,215,219,223,227,232,237,241,246,250,254,256,257,257,256,254,251,247,243,240,237,233,228,222,215,209,203,197,194,192],
    [153,154,156,159,162,166,170,174,178,183,188,193,197,202,206,210,213,215,215,215,214,212,209,206,203,201,198,195,191,185,178,171,165,160,156,154],
    [103,103,104,106,109,112,115,118,122,126,130,134,138,142,146,149,151,153,154,154,153,152,150,149,147,146,146,143,140,133,127,120,114,109,106,104]] }
};
export class Frame {
  constructor(o) { this.o = o; this.q = new THREE.Quaternion().setFromEuler(new THREE.Euler(o.tilt, 0, o.roll, 'ZXY')); this.c = V(...o.c); }
  /* skin: angle in degrees from the front, positive to the character's own left */
  r(a, y) {
    const { rows: R, y: Y, half } = this.o; a = ((a % 360) + 360) % 360; if (half && a > 180) a = 360 - a;
    const n = R[0].length, q = a / 10, i = Math.floor(q), f = q - i, at = r => mix(r[i % n], r[half ? Math.min(i + 1, n - 1) : (i + 1) % n], f);
    let k = 0; while (k < Y.length - 2 && y > Y[k + 1]) k++; return mix(at(R[k]), at(R[k + 1]), clamp((y - Y[k]) / (Y[k + 1] - Y[k]))) / 1000;
  }
  p(a, r, y) { return V(Math.sin(a * D) * r, y, Math.cos(a * D) * r).applyQuaternion(this.q).add(this.c); }
}
const F = id => new Frame(SKIN[id]);

/* ---------- a small modeller: everything ends up in one mesh with painted corners ---------- */
export class Model {
  constructor(light) { this.light = light; this.pos = []; this.nor = []; this.col = []; this.idx = []; }
  /* c: colour, g: gloss 0 cloth .. 1 polished */
  geo(G, m, c, g = 0) {
    if (m) G.applyMatrix4(m); if (!G.attributes.normal) G.computeVertexNormals();
    const o = this.pos.length / 3, P = G.attributes.position, N = G.attributes.normal, k = typeof c === 'function' ? null : new THREE.Color(c);
    for (let i = 0; i < P.count; i++) { this.pos.push(P.getX(i), P.getY(i), P.getZ(i)); this.nor.push(N.getX(i), N.getY(i), N.getZ(i)); const q = k || c(i, P); this.col.push(q.r, q.g, q.b, g); }
    if (G.index) for (const i of G.index.array) this.idx.push(i + o); else for (let i = 0; i < P.count; i++) this.idx.push(i + o);
    G.dispose(); return this;
  }
  /* a skin of rows: rows[j] = [f(u) -> Vector3, colour]; u runs 0..1 along a row. Where two rows meet with another colour, the edge is crisp.
     wrap: the row closes on itself. */
  rows(rows, n, wrap, g = 0) {
    const pos = [], idx = [], cols = [], w = wrap ? n : n + 1; let prev = -1, was = null;
    const put = (f, c) => { const o = pos.length / 3; for (let i = 0; i < w; i++) { const p = f(i / n); pos.push(p.x, p.y, p.z); cols.push(c); } return o; };
    for (const [f, c0] of rows) { const c = c0 === undefined ? was : c0; if (prev >= 0) { let a = prev, b; if (c !== was && was !== null) b = put(f, was); else b = put(f, c);
      for (let i = 0; i < n; i++) { const j = wrap ? (i + 1) % n : i + 1; idx.push(a + i, a + j, b + i, a + j, b + j, b + i); }
      prev = c !== was && was !== null ? put(f, c) : b; } else prev = put(f, c); was = c; }
    const G = new THREE.BufferGeometry(); G.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); G.setIndex(idx); G.computeVertexNormals();
    const C = new Map(); return this.geo(G, null, i => { let q = C.get(cols[i]); if (!q) C.set(cols[i], q = new THREE.Color(cols[i])); return q; }, g);
  }
  done() { const G = new THREE.BufferGeometry(); G.setAttribute('position', new THREE.Float32BufferAttribute(this.pos, 3)); G.setAttribute('normal', new THREE.Float32BufferAttribute(this.nor, 3)); G.setAttribute('color', new THREE.Float32BufferAttribute(this.col, 4)); G.setIndex(this.idx); G.computeBoundingSphere(); return G; }
}
export const dark = (c, k) => '#' + new THREE.Color(c).multiplyScalar(k).getHexString();
/* a matrix that puts something looking along +z at p, facing yaw, pitch (up) and roll */
export const at = (p, yaw = 0, pitch = 0, roll = 0, s = 1) => new THREE.Matrix4().compose(p, new THREE.Quaternion().setFromEuler(new THREE.Euler(-pitch, yaw, roll, 'YXZ')), Array.isArray(s) ? V(...s) : V(s, s, s));

/* ---------- the seven pieces ---------- */
export const PIECES = {
  /* purple bucket hat: a soft crown over the head, a sloping brim with rows of stitches; narrow where the ears come through */
  koda: { bone: 'head', spot: 'head', through: { to: { ear: [[0, -.2, 0]] } }, make(M) {
    const f = F('koda'), c = '#a88dbd', s = '#87709c', n = M.light ? 26 : 52, ab = a => Math.abs(((a + 180) % 360 + 360) % 360 - 180);
    const base = a => f.r(a, 0) + .022, ear = a => soft(80, 108, ab(a)) * (1 - soft(132, 168, ab(a))); // 1 where an ear comes through
    const out = a => mix(mix(.150, .165, soft(10, 70, ab(a))), .105, soft(120, 170, ab(a))) * (1 - .55 * ear(a)), fall = a => mix(mix(.170, .262, soft(15, 80, ab(a))), .120, soft(120, 170, ab(a))) * (1 - .62 * ear(a));
    const brim = t => u => { const a = u * 360, k = .010 * t * Math.cos(a * 3 * D); return f.p(a, Math.max(base(a) + out(a) * t * (1.10 - .10 * t), f.r(a, -fall(a) * t) + .014) + k * .5, -.004 - fall(a) * Math.pow(t, .92) + k); };
    const crown = (k, h) => u => { const a = u * 360, y = h * .86; return f.p(a, Math.max(base(a) * k, k > .55 && y < .195 ? f.r(a, y) + .018 : 0), y); };
    const under = t => u => { const p = brim(t)(u); p.y -= .015; return p; };
    const R = M.light ? [[under(0), s], [under(1)]] : [[under(0), s], [under(.5)], [under(1)]]; if (!M.light) R.push([u => { const p = brim(1.03)(u); p.y -= .008; return p; }]); R.push([brim(1.02), c]);
    for (const t of M.light ? [.62] : [.86, .68, .50, .32]) R.push([brim(t + .025)], [brim(t), s], [brim(t - .025), c]);
    R.push([brim(.03)], [crown(1.006, .004), s], [crown(1.002, .016), c]);
    for (const [k, y] of M.light ? [[.975, .10], [.89, .21], [.79, .29], [.665, .346]] : [[.992, .06], [.965, .115], [.925, .17], [.875, .225], [.81, .280], [.735, .322], [.665, .346]]) R.push([crown(k, y)]);
    R.push([crown(.64, .353), s], [crown(.615, .358), c], [crown(.44, .374)], [crown(.2, .386)], [crown(0, .388)]);
    M.rows(R, n, true);
  } },
  /* turquoise swimming goggles pushed up on the forehead, the strap round the back of the head under the ears */
  paddy: { bone: 'head', spot: 'head', make(M) {
    const f = F('paddy'), c = '#1fb0a8', d = '#0f8a85', n = M.light ? 26 : 44, a0 = 52, w = () => .036;
    const y = a => -.075 * soft(45, 145, Math.min(a, 360 - a)); /* down under the ears, never through one */
    const S = (k, o) => u => { const a = mix(a0, 360 - a0, u), h = y(a) + w(a) * k; return f.p(a, f.r(a, h) + o, h); };
    M.rows([[S(-1, -.004), c], [S(-1, .014)], [S(-.8, .02)], [S(.8, .02)], [S(1, .014)], [S(1, -.004)]], n, false, .35);
    const lens = new Model(M.light), seg = M.light ? 16 : 32, L = p => p.map(([r, z]) => new THREE.Vector2(r, z));
    for (const s of [1, -1]) {
      const p = f.p(s * 35, f.r(35, -.012) + .042, -.012), m = at(p, s * 27 * D, 20 * D, 0, [1.46, 1.24, 1.08]).multiply(new THREE.Matrix4().makeRotationX(Math.PI / 2));
      /* the cup: from the skin out to the rim and in to the glass */
      M.geo(new THREE.LatheGeometry(L([[.092, -.135], [.106, -.03], [.118, -.004], [.121, .014], [.114, .03], [.102, .035], [.091, .028], [.087, .014], [.086, .002]]), seg), m, c, .8);
      M.geo(new THREE.LatheGeometry(L([[.105, .0345], [.101, .0375], [.097, .0335]]), seg), m, d, .8);
      lens.geo(new THREE.LatheGeometry(L([[.088, .012], [.06, .021], [.03, .025], [.0001, .026]]), seg), m, '#cfe9ea', .30);
      /* two streaks of light on the glass */
      for (const [x, wd, l] of [[-.02, .017, .062], [.012, .008, .05]]) { const sh = new THREE.Shape(); sh.moveTo(-wd, -l); sh.lineTo(wd, -l); sh.lineTo(wd, l); sh.lineTo(-wd, l); const g = new THREE.ShapeGeometry(sh); lens.geo(g, at(p, s * 27 * D, 20 * D, 0, [1.46, 1.24, 1.08]).multiply(new THREE.Matrix4().makeTranslation(x, 0, .0285)).multiply(new THREE.Matrix4().makeRotationZ(-.62)), '#ffffff', .55); }
      /* where the strap takes hold */
      const q = f.p(s * 60, f.r(60, 0) + .016, 0); M.geo(new THREE.SphereGeometry(.05, M.light ? 8 : 12, M.light ? 5 : 8), at(q, s * 66 * D, 8 * D, 0, [1.15, .95, .5]), d, .7);
    }
    const b = [0, .5, 1].map(u => f.p(mix(-12, 12, u), f.r(0, .015) + (u === .5 ? .058 : .054), .015 + (u === .5 ? .012 : 0)));
    M.geo(new THREE.TubeGeometry(new THREE.CatmullRomCurve3(b), 8, .019, 8), null, c, .8);
    M.glass = lens;
  } },
  /* red bow tie with cream dots, on a thin band */
  kiki: { bone: 'chest', spot: 'neck', make(M) {
    const f = F('kiki'), c = '#d2391f', d = '#a5230f', n = M.light ? 26 : 40, y = a => mix(-.082, .018, soft(8, 66, Math.min(a, 360 - a)));
    const S = (k, o) => u => { const a = u * 360, h = y(a) + .019 * k; return f.p(a, f.r(a, h) + o, h); };
    M.rows([[S(-1, -.006), d], [S(-.9, .010), c], [S(0, .016)], [S(.9, .010), d], [S(1, -.006)]], n, true);
    const o = f.p(0, f.r(0, y(0)) + .040, y(0)), hx = .208;
    for (const s of [1, -1]) {
      const pt = (u, v, out = 0) => { // u: knot 0, end 1. v: round the cloth, 0 = front
        const sn = Math.sin(v), cs = Math.cos(v), end = Math.sqrt(Math.max(0, 1 - Math.pow(clamp((u - .78) / .30), 2))), H = mix(.034, .104, soft(0, .70, u)) * mix(.66, 1, end), Z = (.024 + .046 * Math.sin(Math.PI * clamp(u * .85 + .06))) * mix(.55, 1, end) * (1 + .16 * Math.cos(3 * v) * (1 - u)), x = hx * u - .010 * soft(.5, 1, u) * (1 - sn * sn);
        return V(o.x + s * x, o.y + sn * (H + out), o.z + cs * (Z + out) - x * x * 1.0); };
      const U = M.light ? [.02, .3, .6, .8, .92, 1] : [.02, .15, .3, .45, .6, .72, .82, .9, .96, 1], k = M.light ? 12 : 24, R = U.map((u, i) => [w => pt(u, s * w * TAU), i ? undefined : d]); R[1][1] = c;
      const e = pt(1, 0), z = o.z - hx * hx * 1.0; R.push([w => { const p = pt(1, s * w * TAU); return V(mix(p.x, e.x, .55), mix(p.y, o.y, .4), z); }], [() => V(e.x - s * .004, o.y, z)]);
      M.rows(R, k, true);
      /* the dots lie on the cloth, front and back */
      for (const [u, v, r] of [[.27, .25, .013], [.47, 1.02, .0145], [.45, -.72, .0145], [.66, .12, .016], [.86, .95, .0145], [.84, -.80, .0145], [.5, Math.PI - .6, .014], [.72, Math.PI + .5, .014]]) {
        const p = pt(u, v, .0015), n1 = pt(u + .03, v, .0015).sub(p), n2 = pt(u, v + .06, .0015).sub(p), nn = n1.cross(n2).normalize(); if (nn.z * Math.cos(v) < 0) nn.negate();
        M.geo(new THREE.SphereGeometry(r, M.light ? 7 : 12, M.light ? 2 : 3, 0, TAU, 0, Math.PI / 2), new THREE.Matrix4().compose(p, new THREE.Quaternion().setFromUnitVectors(V(0, 1, 0), nn), V(1, .22, 1)), '#fbe3c8');
      }
    }
    M.geo(new THREE.SphereGeometry(.042, M.light ? 10 : 16, M.light ? 7 : 12), at(V(o.x, o.y, o.z + .010), 0, 0, 0, [.92, 1.08, .95]), c);
  } },
  /* orange headband with one white stripe */
  roo: { bone: 'head', spot: 'head', make(M) {
    const f = F('roo'), c = '#fb7220', w = '#fff3e6', n = M.light ? 28 : 44, ab = a => a < 180 ? a : 360 - a, hw = () => .058, y = () => 0;
    const S = (k, o) => u => { const a = u * 360, h = y(a) + hw(a) * k; return f.p(a, f.r(a, h) + o, h); };
    M.rows([[S(-1, -.006), c], [S(-1, .014)], [S(-.82, .024)], [S(-.22, .029), w], [S(.22, .029), c], [S(.82, .025)], [S(1, .016)], [S(1, -.006)]], n, true);
  } },
  /* a sprig of wattle at the root of the left ear, as on the sheet: three round blossoms pressed into the corner between ear and head, four
     leaves that begin behind them on the fur. press: where the skin lies in their shade (characters3d.js) */
  wally: { bone: 'head', spot: 'ear', press: [[.190, 1.506, .014, .056], [.212, 1.500, -.046, .045], [.236, 1.442, -.018, .050], [.205, 1.480, -.012, .050]], make(M) {
    const leaf = (a, b, out, wd, bow, c) => { const k = M.light ? 7 : 12, A = V(...a), B = V(...b), d = B.clone().sub(A), n = V(...out), s = d.clone().cross(n).normalize(); n.crossVectors(s, d).normalize();
      const row = (e, h) => u => { const t = Math.sin(u * Math.PI / 2), w = wd * Math.pow(Math.sin(Math.PI * Math.pow(mix(.06, 1, t), 1.08)), .54) * e; return A.clone().addScaledVector(d, t).addScaledVector(n, bow * Math.sin(Math.PI * t) + h * Math.sin(Math.PI * clamp(t * .96 + .04)) - Math.abs(e) * wd * .16).addScaledVector(s, w); };
      M.rows([[row(0, -.007), dark(c, .72)], [row(-1, 0), dark(c, .86)], [row(-.94, .005), c], [row(-.40, .012)], [row(-.10, .008), dark(c, 1.12)], [row(0, .003), dark(c, .74)], [row(.10, .008), dark(c, 1.12)], [row(.40, .012), c], [row(.94, .005)], [row(1, 0), dark(c, .86)], [row(0, -.007), dark(c, .72)]], k, false, .12); };
    leaf([.180, 1.522, -.004], [.074, 1.638, .052], [.45, .25, .86], .030, .010, '#8f9240'); leaf([.204, 1.506, -.060], [.262, 1.612, -.036], [.66, -.20, .72], .024, .006, '#84863a'); leaf([.228, 1.440, -.028], [.346, 1.406, -.092], [.62, .55, .56], .028, .012, '#8f9240'); leaf([.232, 1.432, -.014], [.346, 1.328, -.056], [.66, .40, .64], .030, .008, '#84863a');
    /* each blossom is a ball of many short yellow threads, darker towards its middle */
    const puff = (x, y, z, r, k) => { const c = V(x, y, z), n = 420, w = r * .135, m = new THREE.Matrix4(), cols = ['#f3a80c', '#ffc526', '#f9b513', '#ffd038'].map(e => new THREE.Color(e)), low = new THREE.Color('#cf8608'); let i = k;
      if (M.light) { const G = new THREE.IcosahedronGeometry(1, 2), p = G.attributes.position, H = new Map(), hs = []; for (let j = 0; j < p.count; j++) { const v = V(p.getX(j), p.getY(j), p.getZ(j)), key = v.toArray().map(e => e.toFixed(3)).join(); let h = H.get(key); if (h === undefined) { i = (i * 16807 + 11) % 2147483647; h = (i % 1000) / 1000; H.set(key, h); } hs.push(h); v.multiplyScalar(r * (.92 + .24 * h)); p.setXYZ(j, v.x, v.y, v.z); }
        G.setAttribute('normal', new THREE.Float32BufferAttribute(Array.from(p.array, e => e / r), 3)); const a = new THREE.Color('#dc970c'), b = new THREE.Color('#ffcf34'); M.geo(G, m.setPosition(c), j => a.clone().lerp(b, .2 + .8 * hs[j])); return; }
      M.geo(new THREE.IcosahedronGeometry(r * .84, 1), m.setPosition(c), '#e2a010');
      const G = new THREE.BufferGeometry(), pos = [], nor = [], idx = [], col = [];
      for (let j = 0; j < n; j++) { i = (i * 16807 + 11) % 2147483647; const h = (i % 1000) / 1000, e = (i % 7919) / 7919, t = clamp(1 - 2 * (j + .5) / n + (e - .5) * .16, -1, 1), a = j * 2.39996 + (h - .5) * 1.1, d = V(Math.cos(a) * Math.sqrt(1 - t * t), t, Math.sin(a) * Math.sqrt(1 - t * t)), u = V(d.y, d.z, d.x).cross(d).normalize(), v = u.clone().cross(d), o = pos.length / 3, put = (q, f) => { pos.push(q.x, q.y, q.z); nor.push(d.x, d.y, d.z); col.push(f); };
        put(c.clone().addScaledVector(d, r * (.99 + .10 * e)), cols[i % 4]); for (let b = 0; b < 3; b++) { const g = b * TAU / 3 + h * 6; put(c.clone().addScaledVector(d, r * .62).addScaledVector(u, w * Math.cos(g)).addScaledVector(v, w * Math.sin(g)), low); idx.push(o, o + 1 + (b + 1) % 3, o + 1 + b); } }
      G.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); G.setAttribute('normal', new THREE.Float32BufferAttribute(nor, 3)); G.setIndex(idx); M.geo(G, null, j => col[j]); };
    puff(.190, 1.506, .014, .058, 7); puff(.212, 1.500, -.046, .045, 19); puff(.236, 1.442, -.018, .051, 31);
  } },
  /* yellow neckerchief: rolled in front with a knot and two short ends, a triangle on the back */
  finn: { bone: 'chest', spot: 'neck', make(M) {
    const f = F('finn'), c = '#f2c743', d = '#cf9f2c', n = M.light ? 32 : 60, ab = u => { const a = u * 360; return a > 180 ? 360 - a : a; };
    const up = a => mix(-.044, .090, soft(14, 90, a)), low = a => a < 100 ? mix(-.108, .034, soft(8, 84, a)) : mix(.034, -.170, Math.pow(clamp((a - 108) / 72), 1.1)), over = (a, h) => .026 * soft(62, 84, a) * (1 - soft(104, 126, a)) * soft(.075, .035, h); // over: it lies on the flipper's root
    const S = (t, o) => u => { const a = ab(u), h = mix(low(a), up(a), t), front = 1 - soft(70, 135, a), fold = front * (.010 * Math.sin(Math.PI * t) + .006 * Math.cos(TAU * 2 * t + 1.2)) + over(a, h); return f.p(u * 360, f.r(a, h) + o + fold, h); };
    const R = [[S(0, -.004), d], [S(0, .016)], [S(.07, .022), c]]; for (const t of M.light ? [.3, .5, .7] : [.18, .3, .4, .5, .6, .72, .84]) R.push([S(t, .024)]); R.push([S(.95, .022), d], [S(1, .016)], [S(1, -.004)]);
    M.rows(R, n, true);
    const o = f.p(0, f.r(0, -.079) + .042, -.079);
    for (const s of [1, -1]) { // the two short ends
      const L = .215, tl = 24 * D * s, E = (e, z) => t => { const w = .014 + .040 * Math.sin(Math.PI * Math.pow(t, .8) * .80), tip = Math.sqrt(1 - Math.pow(clamp((t - .62) / .39), 1.7)), y = -L * t, x = e * w * tip; return V(o.x + Math.cos(tl) * x - Math.sin(tl) * y + s * .010, o.y - .015 + Math.sin(tl) * x + Math.cos(tl) * y, o.z - .012 + z * Math.sin(Math.PI * clamp(t * .75 + .2)) - .016 * t); };
      M.rows([[E(1, -.004), d], [E(.92, .010), c], [E(.5, .019)], [E(0, .023)], [E(-.5, .019)], [E(-.92, .010), d], [E(-1, -.004)], [E(0, -.012)], [E(1, -.004)]], M.light ? 7 : 12, false);
    }
    M.geo(new THREE.SphereGeometry(.05, M.light ? 11 : 18, M.light ? 7 : 12), at(o, 0, 0, 0, [1.0, .94, .82]), c);
  } },
  /* red beret, pulled down to the left, with a small stalk */
  maggie: { bone: 'head', spot: 'head', make(M) {
    const f = F('maggie'), c = '#bb2a22', d = '#8c1914', n = M.light ? 30 : 64, side = a => Math.cos((a - 118) * D);
    const S = (k, y, dr = 0) => u => { const a = u * 360, m = side(a), r = (.312 + .046 * m) * k; return f.p(a, Math.max(r, y < .11 ? f.r(a, clamp(y, -.05, .12)) + .016 : 0), y - (.046 * m + .008) * dr + .004 * dr * Math.sin(a * 5 * D) + (M.light ? 0 : .017) * (Math.sqrt(Math.abs(Math.sin((a + 9 * Math.sin(a * D)) * 4.5 * D))) - .75) * soft(.10, .50, k) * (1 - soft(.95, 1.14, k))); };
    const B = (o, y) => u => { const a = u * 360; return f.p(a, f.r(a, 0) + o, y); };
    M.rows([[B(-.004, -.012), d], [B(.016, -.012)], [B(.020, .004)], [S(.95, .008, 1), c], [S(1.09, .014, 1)], [S(1.17, .042, 1)], [S(1.19, .080, 1)], [S(1.14, .120, .88)], [S(1.02, .155, .66)], [S(.80, .186, .42)], [S(.52, .204, .2)], [S(.24, .209)], [S(0, .206)]], n, true);
    const p = f.p(0, 0, .19), q = f.p(120, .012, .235), r = f.p(120, .045, .262); M.geo(new THREE.TubeGeometry(new THREE.CatmullRomCurve3([p, q, r]), 6, .0125, 7), null, d); M.geo(new THREE.SphereGeometry(.0135, 8, 6), at(r), d);
  } }
};

/* ---------- the look: the same light as the skin (characters3d.js), a little weave on cloth, a shine on goggles ---------- */
/* cloth: soft creases, uneven dye and a fine weave, all worked out in the model's own space, so they stay put when it moves */
const CLOTH = `
uniform mat3 normalMatrix;
float dot3(vec3 p) { p = fract(p * .3183099 + vec3(.1, .2, .3)); p *= 17.; return fract(p.x * p.y * p.z * (p.x + p.y + p.z)); }
float soft3(vec3 x) { vec3 i = floor(x), f = fract(x); f = f * f * (3. - 2. * f);
  return mix(mix(mix(dot3(i), dot3(i + vec3(1, 0, 0)), f.x), mix(dot3(i + vec3(0, 1, 0)), dot3(i + vec3(1, 1, 0)), f.x), f.y), mix(mix(dot3(i + vec3(0, 0, 1)), dot3(i + vec3(1, 0, 1)), f.x), mix(dot3(i + vec3(0, 1, 1)), dot3(i + vec3(1, 1, 1)), f.x), f.y), f.z); }
float weave3(vec3 p) { return .5 * soft3(p * vec3(60., 260., 60.)) + .5 * soft3(p * vec3(260., 60., 260.)); }
`;
let solid = null, glass = null;
function materials() {
  if (solid) return; const look = (m, key) => {
    m.onBeforeCompile = s => {
      s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\nvarying vec3 vAt; varying float vGloss;').replace('#include <begin_vertex>', '#include <begin_vertex>\nvAt = position; vGloss = color.a;');
      s.fragmentShader = s.fragmentShader.replace('#include <common>', '#include <common>\nvarying vec3 vAt; varying float vGloss;' + (key === 'glass' ? '' : CLOTH))
        .replace('#include <color_fragment>', key === 'glass' ? '#include <color_fragment>' : `diffuseColor.rgb *= vColor.rgb;
          float fine = smoothstep(1.4, .35, fwidth(vAt.x) * 150. + fwidth(vAt.y) * 150.); /* before the if, see gDot in characters3d.js */
          if (vGloss < .01) {
            diffuseColor.rgb *= 1. + .20 * (soft3(vAt * 11.) - .5) + .16 * (soft3(vAt * 34.) - .5) + .17 * fine * (weave3(vAt) - .45); }`)
        .replace('#include <normal_fragment_maps>', key === 'glass' ? '#include <normal_fragment_maps>' : `#include <normal_fragment_maps>
          if (vGloss < .01) { float e = .006; vec3 dent = vec3(soft3((vAt + vec3(e, 0., 0.)) * 16.), soft3((vAt + vec3(0., e, 0.)) * 16.), soft3((vAt + vec3(0., 0., e)) * 16.)) - soft3(vAt * 16.); normal = normalize(normal - normalMatrix * dent * 1.5);
            diffuseColor.rgb *= mix(.62, 1., smoothstep(-.85, .25, dot(normal, normalize(normalMatrix * vec3(0., 1., 0.))))); /* darker underneath */ }   /* soft creases */`)
        .replace('#include <roughnessmap_fragment>', '#include <roughnessmap_fragment>\nroughnessFactor = mix(.8, .24, vGloss);')
        .replace('#include <opaque_fragment>', `{ float fr = 1. - clamp(dot(normal, normalize(vViewPosition)), 0., 1.);
          outgoingLight += diffuseColor.rgb * (.05 + .05 * diffuseColor.rgb) + diffuseColor.rgb * (.14 * fr + .40 * fr * fr * fr); }
        #include <opaque_fragment>`);
    }; m.customProgramCacheKey = () => 'tp-own-' + key; return m; };
  solid = look(new THREE.MeshStandardMaterial({ vertexColors: true, side: THREE.DoubleSide }), 'cloth');
  glass = look(new THREE.MeshStandardMaterial({ vertexColors: true, transparent: true, depthWrite: false }), 'glass');
}
/* Another colour for what a character always wears (My house). The same colours as the pictures in avatars/looks/.
   skin: for the three whose piece is part of the model, where that colour sits in its skin (characters3d.js, dyed) */
const DYES = { sky: '#4aa8ec', mint: '#4fcfa0', sun: '#f7c531', coral: '#f4695c', rose: '#f291b8', lav: '#9d84d8', navy: '#33508f', cream: '#f6ead6' };
const WEARS = { koala: 'koda', platypus: 'paddy', kookaburra: 'kiki', kangaroo: 'roo', wallaby: 'wally', dolphin: 'finn', magpie: 'maggie', wombat: 'wommy', turtle: 'lumi', cockatoo: 'koki' };
/* the three whose piece is part of the model: where its colour sits in the skin, its place, and which loose part of the model it is */
const IN_SKIN = { wommy: { dye: [1.62, .55, .55, .42], spot: 'ear', is: b => b.min.x > .3 && b.min.y > 1.7 }, lumi: { dye: [5.72, .42, .50, .30], spot: 'ear', is: b => b.min.x > .2 && b.min.y > 1.5 }, koki: { dye: [3.42, .5, .50, .28], spot: 'neck', is: b => b.min.y > .5 && b.max.y < .8 && b.max.x - b.min.x > .45 } };
export function dyeOf(id, look) {
  const m = /^c-([a-z]+)-([a-z]+)$/.exec(look && look.col || ''); if (!m || WEARS[m[1]] !== id || !DYES[m[2]]) return null;
  return { hex: DYES[m[2]], skin: IN_SKIN[id] && IN_SKIN[id].dye };
}
/* The other accessories (My house, characters3d-more.js), fetched only when somebody wears one. look.acc: { 'a-koala-crown': 'own' | 'sky' },
   look.off: 'koala' leaves what it always wears at home, also with nothing else on; so does a piece on the same place, or one that says so (alone) */
export const MORE = {};
let more = null;
/* Those built in Blender are small files of their own (characters3d-wear.js); the first twenty are drawn by characters3d-more.js. Only what is worn is fetched */
export function needs(look, light) {
  const keys = Object.keys(look && look.acc || {}).map(k => k.replace(/^a-/, '')); if (!keys.length) return null;
  const old = keys.some(k => !Wear.knows(k)) && !Object.keys(MORE).length ? (more = more || import('./characters3d-more.js?v=20').then(m => Object.assign(MORE, m.PIECES))) : null, list = keys.some(Wear.knows) ? Wear.fetchAll(keys, light) : null;
  return old || list ? Promise.all([old, list]) : null;
}
const PLACE = {};      // what the rest needs to know of a file: its place, and which clothes in Impostor it makes way for
const pieceOf = key => MORE[key] || (Wear.knows(key) ? PLACE[key] = PLACE[key] || { file: true, alone: Wear.ALONE.includes(key), place: Wear.LIST[key], spot: Wear.LIST[key] === 'body' ? 'neck' : Wear.LIST[key] } : null);
export function wearing(id, look) {
  const acc = Object.entries(look && look.acc || {}).map(([k, c]) => { const m = /^a-([a-z]+)-([a-z]+)$/.exec(k), P = m && WEARS[m[1]] === id && pieceOf(m[1] + '-' + m[2]); return P ? { P, key: m[1] + '-' + m[2], hex: DYES[c] || null } : null; }).filter((a, i, A) => a && A.findIndex(x => x && x.P.place === a.P.place) === i);      // one for each place
  const spot = (PIECES[id] || IN_SKIN[id]).spot, off = WEARS[look && look.off] === id || acc.some(a => a.P.place === spot || a.P.alone);
  return { acc, own: !off };
}
/* the model without the piece that is part of it */
const without = new WeakMap(), pieceIn = new WeakMap();
function pieceOfSkin(g, id) {      // the corners of that piece
  if (pieceIn.has(g)) return pieceIn.get(g);
  const p = g.attributes.position, I = g.index.array, n = p.count, u = Array.from({ length: n }, (_, i) => i), f = x => { while (u[x] !== x) x = u[x] = u[u[x]]; return x; }, seen = new Map(), B = new Map(), v = new THREE.Vector3();
  for (let i = 0; i < n; i++) { const k = [p.getX(i), p.getY(i), p.getZ(i)].map(x => Math.round(x * 2e4)).join(); if (seen.has(k)) u[f(i)] = f(seen.get(k)); else seen.set(k, i); }
  for (let i = 0; i < I.length; i += 3) { u[f(I[i])] = f(I[i + 1]); u[f(I[i])] = f(I[i + 2]); }
  for (let i = 0; i < n; i++) { const r = f(i); if (!B.has(r)) B.set(r, new THREE.Box3()); B.get(r).expandByPoint(v.set(p.getX(i), p.getY(i), p.getZ(i)).multiplyScalar(2.2)); }
  const gone = new Set([...B].filter(([, b]) => IN_SKIN[id].is(b)).map(([r]) => r)), on = new Uint8Array(n); for (let i = 0; i < n; i++) if (gone.has(f(i))) on[i] = 1; pieceIn.set(g, on); return on;
}
function bare(g, id) {
  if (without.has(g)) return without.get(g); const on = pieceOfSkin(g, id), I = g.index.array, J = []; for (let i = 0; i < I.length; i += 3) if (!on[I[i]]) J.push(I[i], I[i + 1], I[i + 2]);
  const o = new THREE.BufferGeometry(); for (const k in g.attributes) o.setAttribute(k, g.attributes[k]); o.setIndex(J); o.boundingSphere = g.boundingSphere; o.boundingBox = g.boundingBox; without.set(g, o); return o;
}
/* the same model with that piece marked, so that a colour finds it on any skin (characters3d.js, dyed) */
const marks = new WeakMap();
export function marked(g, id) {
  if (marks.has(g)) return marks.get(g); const o = new THREE.BufferGeometry(); for (const k in g.attributes) o.setAttribute(k, g.attributes[k]); o.setIndex(g.index); o.setAttribute('cpiece', new THREE.BufferAttribute(new Float32Array(pieceOfSkin(g, id)), 1)); o.boundingSphere = g.boundingSphere; o.boundingBox = g.boundingBox; marks.set(g, o); return o;
}
/* every painted corner keeps its own light and dark; other colours in the piece (dots, stitches, straps) stay. main: the colours that change, where a piece names them */
function dye(geo, hex, names) {
  const g = geo.clone(), a = g.attributes.color, n = a.itemSize, A = new Float32Array(a.count * n), T = new THREE.Color(hex), c = new THREE.Color(), lum = q => .3 * q.r + .55 * q.g + .15 * q.b, count = {}, h0 = {}, h1 = {}; let best = '', k = 0;
  for (let i = 0; i < a.count; i++) { const q = c.setRGB(a.getX(i), a.getY(i), a.getZ(i)).getHexString(); count[q] = (count[q] || 0) + 1; if (count[q] > k) { k = count[q]; best = q; } }
  const only = names && new Set(names.map(x => x.replace('#', ''))), main = new THREE.Color(names ? names[0] : '#' + best), L = lum(main); main.getHSL(h0);
  for (let i = 0; i < a.count; i++) {
    c.setRGB(a.getX(i), a.getY(i), a.getZ(i)); c.getHSL(h1); const far = Math.abs(h1.h - h0.h);
    if (only ? only.has(c.getHexString()) : !(h0.s >= .25 && (h1.s < .25 && h1.l > .5 || Math.min(far, 1 - far) > .12))) { const r = lum(c) / L; c.setRGB(Math.min(1, T.r * r), Math.min(1, T.g * r), Math.min(1, T.b * r)); }
    A[i * n] = c.r; A[i * n + 1] = c.g; A[i * n + 2] = c.b; if (n > 3) A[i * n + 3] = a.getW(i);
  }
  g.setAttribute('color', new THREE.BufferAttribute(A, n)); return g;
}
/* ---------- a hat with room for what grows through it ----------
   (The owner, 26 Dec 2026: hats keep "the right ratio against the body, may just need to be cut to let the fin and ears through".)
   A hat is as wide as the head asks for; where a fin or an ear comes through it has an opening, a little wider than that part in all its
   movements, with a rolled hem, and dark inside. Give through() a hat as it sits on somebody who stands as made; it gives back the hat to draw. */
const GROWTHS = new WeakMap(), GAP = .049, HEM = .0095;
/* the points of a fin or of both ears, with every turn an ear makes in a hat (earsHeld in characters3d.js), as the hat meets them */
export const growths = C => whole(growing(C));
/* the same, with rests: a third of a second in one go on a slow laptop, with the first hat on a head with ears (2 Jan 2027) */
function* growing(C) {
  const g = C.mesh.geometry; let L = GROWTHS.get(g); if (L) return L; L = []; const p = g.attributes.position, si = g.attributes.skinIndex, ix = g.index.array, N = C.skeleton.bones.map(b => b.name), v = i => V(p.getX(i) * 2.2, p.getY(i) * 2.2, p.getZ(i) * 2.2), rest = n => { const w = V(0, 0, 0); for (let b = C.bones[n]; b && b.isBone; b = b.parent) w.add(b.userData.rest); return w; };
  const cloud = function* (on, turns, name) { const P = [], seen = new Set(), put = q => { const k = (Math.round(q.x / .022) + 500) * 1e6 + (Math.round(q.y / .022) + 500) * 1e3 + Math.round(q.z / .022) + 500; if (!seen.has(k)) { seen.add(k); P.push(q.x, q.y, q.z); } }, mid = V(0, 0, 0); let n = 0; for (let i = 0; i < ix.length; i += 3) { if (i % 1500 === 1497) yield; if (on(ix[i]) + on(ix[i + 1]) + on(ix[i + 2]) < 2) continue; const t = [ix[i], ix[i + 1], ix[i + 2]], a = t.map(v), c = a[0].clone().add(a[1]).add(a[2]).divideScalar(3), nn = a[1].clone().sub(a[0]).cross(a[2].clone().sub(a[0])).normalize(); mid.add(c); n++;
      const m = Math.max(1, Math.ceil(Math.max(a[0].distanceTo(a[1]), a[1].distanceTo(a[2]), a[2].distanceTo(a[0])) / .024)); for (let i = 0; i <= m; i++) for (let j = 0; i + j <= m; j++) { const q = V(0, 0, 0).addScaledVector(a[0], 1 - (i + j) / m).addScaledVector(a[1], i / m).addScaledVector(a[2], j / m); for (const f of turns) for (const d of [0, .03]) put(f(q.clone().addScaledVector(nn, -d))); } } if (n) L.push({ name, P: Float32Array.from(P), mid: mid.divideScalar(n) }); };
  for (const [s, k] of [['L', 1], ['R', -1]]) if (C.bones['ear' + s]) { const o = rest('ear' + s), turns = [[0, 0], [.036, 0], [-.036, 0], [0, .072 * k], [0, -.066 * k]].map(([x, z]) => { const e = new THREE.Euler(x, 0, z); return q => q.sub(o).applyEuler(e).add(o); }); yield* cloud(i => N[si.getX(i)] === 'ear' + s, turns, 'ear' + s); }
  if (C.info.kind === 'fins') { /* the fin belongs to the head: it is what stands out of the round of the skull along the middle */ const o = V(0, C.info.head.top - .45, (C.info.head.front + C.info.head.back) / 2), side = [], bin = q => Math.round(Math.atan2(q.z - o.z, q.y - o.y) * 12); for (let i = 0; i < p.count; i++) if (N[si.getX(i)] === 'head') { const q = v(i), x = Math.abs(q.x); if (x > .10 && x < .24) { const b = bin(q), r = Math.hypot(q.y - o.y, q.z - o.z); for (const j of [b - 1, b, b + 1]) side[j + 40] = Math.max(side[j + 40] || 0, r); } }
    yield* cloud(i => { const q = v(i); return N[si.getX(i)] === 'head' && q.z < -.05 && Math.abs(q.x) < .13 && Math.hypot(q.y - o.y, q.z - o.z) > (side[bin(q) + 40] || 9) + .012; }, [q => q], 'fin'); }
  GROWTHS.set(g, L); return L;
}
const FIELDS = new WeakMap(), U = .02, FAR = .11, LIM = FAR * FAR / (U * U);
/* how far a point is from a growth, and from the way its opening goes on: written into a small lattice, then softened, so that the edge has no corners. Once for a character */
const whole = g => { for (;;) { const r = g.next(); if (r.done) return r.value; } };      // a piece of work made in steps, all at once
function* lattice(C, to) {
  const all = yield* growing(C); let had = FIELDS.get(all); if (!had) FIELDS.set(all, had = new Map()); const key = JSON.stringify(to || 0); if (had.has(key)) return had.get(key);
  yield; const out = []; for (const q of all) { let L = q.P; for (const w0 of (to || {})[q.name.replace(/[LR]$/, '')] || []) { const w = [w0[0] * (/R$/.test(q.name) ? -1 : 1), w0[1], w0[2]], n = Math.ceil(Math.hypot(...w) / .035), seen = new Set(), M = []; for (let k = 0; k <= n; k++) for (let i = 0; i < L.length; i += 3) { const x = L[i] + w[0] * k / n, y = L[i + 1] + w[1] * k / n, z = L[i + 2] + w[2] * k / n, h = (Math.round(x / .028) + 500) * 1e6 + (Math.round(y / .028) + 500) * 1e3 + Math.round(z / .028) + 500; if (!seen.has(h)) { seen.add(h); M.push(x, y, z); } } L = M; }
    const b = new THREE.Box3(), v = V(0, 0, 0); for (let i = 0; i < L.length; i += 3) b.expandByPoint(v.set(L[i], L[i + 1], L[i + 2])); b.expandByScalar(FAR); const n = b.getSize(v).toArray().map(x => Math.ceil(x / U) + 2), D = new Float32Array(n[0] * n[1] * n[2]).fill(LIM), o = b.min.toArray(), R = Math.ceil(FAR / U);
    yield; for (let i = 0; i < L.length; i += 3) { if (i % 3000 === 2997) yield; const p = (L[i] - o[0]) / U, q = (L[i + 1] - o[1]) / U, r = (L[i + 2] - o[2]) / U, a = Math.round(p), c = Math.round(q), d = Math.round(r); for (let z = Math.max(0, d - R); z <= Math.min(n[2] - 1, d + R); z++) for (let y = Math.max(0, c - R); y <= Math.min(n[1] - 1, c + R); y++) { const e = (y - q) * (y - q) + (z - r) * (z - r); if (e >= LIM) continue; const s = Math.sqrt(LIM - e), x0 = Math.max(0, Math.ceil(p - s)), x1 = Math.min(n[0] - 1, Math.floor(p + s)); for (let x = x0, j = (z * n[1] + y) * n[0] + x0; x <= x1; x++, j++) { const f = e + (x - p) * (x - p); if (f < D[j]) D[j] = f; } } }
    for (let j = 0; j < D.length; j++) D[j] = Math.sqrt(D[j]) * U;
    for (const step of [1, n[0], n[0] * n[1]]) { const Q = D.slice(); for (let j = step; j < D.length - step; j++) D[j] = Q[j] * .5 + (Q[j - step] + Q[j + step]) * .25; } out.push({ b, n, D, o }); yield; }
  had.set(key, out); return out;
}
/* o: hem (colour), gap, to: { fin: [[0, -.2, 0], [0, 0, -.4]] } an opening that goes on to the edge, first down, then back; an ear's is given for the left one */
/* the same hat on the same head is cut once: a scene that is made anew finds it here (v2.639.0). By the hat's own points, not by its name */
const CUTS = new Map();
export const through = (C, geo, o) => whole(opening(C, geo, o));
/* the same, one step after the other, for whoever makes a scene while the page is in use */
export function* opening(C, geo, o = {}) {
  let h = 2166136261; for (const k of ['position', 'color']) { const l = geo.attributes[k].array, b = new Uint32Array(l.buffer, l.byteOffset, l.byteLength >> 2); for (let i = 0; i < b.length; i++) { h = Math.imul(h ^ b[i], 16777619); h ^= h >>> 15; } } if (geo.index) h = Math.imul(h ^ geo.index.count, 16777619);
  const key = [C.id, C.mesh.geometry.attributes.position.count, geo.attributes.position.count, h >>> 0, o.gap || 0, o.hem || '', o.both ? 1 : 0, o.shell ? 1 : 0, JSON.stringify(o.to || 0)].join('|'), had = CUTS.get(key);
  if (had) { if (!had.G) return geo; C.earsHeld = true; const G = had.G.clone(); G.userData.cut = had.G.userData.cut; return G; }
  const r = yield* cutThrough(C, geo, o); if (CUTS.size > 63) CUTS.delete(CUTS.keys().next().value); CUTS.set(key, { G: r === geo ? null : r.clone() }); return r;
}
function* cutThrough(C, geo, o) {
  const gap = o.gap ?? GAP; geo.computeBoundingBox(); const fields = (yield* lattice(C, o.to)).filter(f => f.b.intersectsBox(geo.boundingBox)); if (!fields.length) return geo; const n4 = geo.attributes.color.itemSize, hem = new THREE.Color(o.hem || '#000000');
  const F = (x, y, z) => { let f = FAR; for (const { b, n, D, o } of fields) { if (x <= b.min.x || x >= b.max.x || y <= b.min.y || y >= b.max.y || z <= b.min.z || z >= b.max.z) continue; const X = (x - o[0]) / U, Y = (y - o[1]) / U, Z = (z - o[2]) / U, i = Math.floor(X), j = Math.floor(Y), k = Math.floor(Z), u = X - i, v = Y - j, w = Z - k, q = (k * n[1] + j) * n[0] + i, r = n[0], t = n[0] * n[1], l = q => (D[q] * (1 - u) + D[q + 1] * u) * (1 - v) + (D[q + r] * (1 - u) + D[q + r + 1] * u) * v; f = Math.min(f, l(q) * (1 - w) + l(q + t) * w); } return f - gap; };
  const g0 = geo.index ? geo.toNonIndexed() : geo, P = g0.attributes.position.array, Nn = g0.attributes.normal.array, K = g0.attributes.color.array, S = 6 + n4; let T3 = [];
  for (let i = 0; i < P.length / 3; i += 3) { const t = []; for (let k = 0; k < 3; k++) { const j = i + k; t.push([P[j * 3], P[j * 3 + 1], P[j * 3 + 2], Nn[j * 3], Nn[j * 3 + 1], Nn[j * 3 + 2], ...K.slice(j * n4, j * n4 + n4)]); } T3.push(t); }
  const mix2 = (a, b, k) => { const q = new Array(S); for (let i = 0; i < S; i++) q[i] = a[i] + (b[i] - a[i]) * k; const l = Math.hypot(q[3], q[4], q[5]) || 1; q[3] /= l; q[4] /= l; q[5] /= l; return q; }, first = (a, b) => a[0] !== b[0] ? a[0] < b[0] : a[1] !== b[1] ? a[1] < b[1] : a[2] < b[2], half = (a, b) => first(a, b) ? mix2(a, b, .5) : mix2(b, a, .5), len = (a, b) => Math.hypot(a[0] - b[0], a[1] - b[1], a[2] - b[2]), light = C.mesh.geometry.attributes.position.count < 6000, fine = light ? .05 : .03, STEP = light ? .03 : .024;
  /* near an opening the hat gets smaller triangles; an edge is halved or not by what it is itself, so neighbours agree */
  const long = (a, b) => { const l = len(a, b); if (l <= fine) return false; if (l < .1) return Math.abs(F((a[0] + b[0]) / 2, (a[1] + b[1]) / 2, (a[2] + b[2]) / 2)) < l * .6 + .004; return fields.some(({ b: c }) => ['x', 'y', 'z'].every((m, k) => Math.min(a[k], b[k]) < c.max[m] - .04 && Math.max(a[k], b[k]) > c.min[m] + .04)); };
  for (let r = 0; r < 6; r++) { const O = []; let any = false; for (const t of T3) { const [a, b, c] = t, e = [long(a, b), long(b, c), long(c, a)], k = e[0] + e[1] + e[2]; if (!k) { O.push(t); continue; } any = true; const m = [e[0] && half(a, b), e[1] && half(b, c), e[2] && half(c, a)]; if (k === 3) O.push([a, m[0], m[2]], [m[0], b, m[1]], [m[2], m[1], c], [m[0], m[1], m[2]]); else for (let i = 0; i < 3; i++) { const j = (i + 1) % 3, h = (i + 2) % 3, A = t[i], Q = t[j], R = t[h]; if (k === 1 && e[i]) O.push([A, m[i], R], [m[i], Q, R]); if (k === 2 && !e[i]) O.push([A, Q, m[j]], [A, m[j], m[h]], [m[h], m[j], R]); } } T3 = O; if (!any) break; yield; }
  /* cut */
  const keep = [], edge = [], f = q => F(q[0], q[1], q[2]), cross = (a, fa, b, fb) => { if (!first(a, b)) [a, fa, b, fb] = [b, fb, a, fa]; let k0 = 0, k1 = 1, f0 = fa, f1 = fb, k = 0, q = null; for (let n = 0; n < 5; n++) { k = Math.min(k1 - (k1 - k0) * .05, Math.max(k0 + (k1 - k0) * .05, k0 + (k1 - k0) * f0 / (f0 - f1))); q = mix2(a, b, k); const v = f(q); if (Math.abs(v) < 4e-4) break; if (v < 0 === f0 < 0) { k0 = k; f0 = v; } else { k1 = k; f1 = v; } } return q; }; /* on the line itself, not only near it: neighbours find the same point */ let cut = 0;
  for (const t of T3) { const w = t.map(f), inn = w.map(x => x < 0), k = inn[0] + inn[1] + inn[2]; if (!k) { keep.push(t); continue; } cut++; if (k === 3) continue; const i = k === 1 ? inn.indexOf(true) : inn.indexOf(false), A = t[i], Q = t[(i + 1) % 3], R = t[(i + 2) % 3], x = cross(A, w[i], Q, w[(i + 1) % 3]), y = cross(A, w[i], R, w[(i + 2) % 3]); if (k === 1) { keep.push([x, Q, R], [x, R, y]); edge.push([y, x]); } else { keep.push([A, x, y]); edge.push([x, y]); } }
  if (!cut) return geo; C.earsHeld = true; yield;
  if (!o.hem) { const n = new Map(); let top = 0; for (const [q] of edge) { const c = q.slice(6, 9), k = c.map(x => Math.round(x * 40)).join(), m = (n.get(k) || 0) + 1; n.set(k, m); if (m > top) { top = m; hem.setRGB(c[0] * .72, c[1] * .72, c[2] * .72); } } }      // the hat's own colour, a little darker
  /* what is left over in small pieces goes: looked for near the opening only */
  const grid = new Map(), id = q => { if (q.id) return q.id; const c = [0, 1, 2].map(k => Math.floor(q[k] / .003)), key = (i, j, k) => (c[0] + i + 1e3) * 1e8 + (c[1] + j + 1e3) * 1e4 + c[2] + k + 1e3; for (let i = -1; i < 2; i++) for (let j = -1; j < 2; j++) for (let k = -1; k < 2; k++) { const l = grid.get(key(i, j, k)); if (l) for (const o of l) if (Math.abs(o[0] - q[0]) + Math.abs(o[1] - q[1]) + Math.abs(o[2] - q[2]) < .0012) return q.id = o.id; } const h = key(0, 0, 0); if (!grid.has(h)) grid.set(h, []); grid.get(h).push(q); return q.id = ++ids; }; let ids = 0;
  const up = [], find = k => { while (up[k] !== k) k = up[k] = up[up[k]]; return k; }, close = keep.filter(t => t.some(q => f(q) < .05)), whole = new Set(), gone = new Set(), size = new Map(); for (const t of close) { const q = t.map(id); for (const k of q) if (up[k] === undefined) up[k] = k; up[find(q[0])] = find(q[1]); up[find(q[1])] = find(q[2]); } for (const t of close) { const r = find(t[0].id); if (t.some(q => f(q) >= .05)) whole.add(r); if (!size.has(r)) size.set(r, new THREE.Box3()); for (const q of t) size.get(r).expandByPoint(V(q[0], q[1], q[2])); } for (const [r, b] of size) if (!whole.has(r) && b.getSize(V(0, 0, 0)).length() < .16) gone.add(r); const still = q => !q.id || up[q.id] === undefined || !gone.has(find(q.id));
  yield; const out = keep.filter(t => still(t[0])), pos = [], nor = [], col = [], push = (q, c) => { pos.push(q[0], q[1], q[2]); nor.push(q[3], q[4], q[5]); for (let i = 0; i < n4; i++) col.push(c ? c[i] : q[6 + i]); };
  for (const t of out) for (const q of t) push(q);
  /* the inside, seen through the opening: the same cloth in the dark (both: the cloth is drawn on both sides as it is) */
  if (!o.both || o.shell) for (const t of out) if (!o.shell || t.some(q => o.shell.brim(q))) for (const i of [0, 2, 1]) { const q = t[i].slice(); for (let k = 0; k < 3; k++) { q[3 + k] *= -1; q[6 + k] *= .42; } push(q); }
  /* the hem: a rolled edge along the cut */
  const next = new Map(), into = new Map(); for (const [a, b] of edge) if (still(a) && id(a) !== id(b)) { if (!next.has(id(a))) next.set(id(a), []); next.get(id(a)).push([a, b]); into.set(id(b), (into.get(id(b)) || 0) + 1); } const H = [hem.r, hem.g, hem.b, 0], sides = light ? 4 : 6, more = k => next.has(k) && next.get(k).length;
  const lines = [], starts = [...next.keys()].filter(k => next.get(k).length > (into.get(k) || 0)); for (const k0 of [...starts, ...next.keys()]) while (more(k0)) { let k = k0, way = null; const L = [], here = new Set(); while (more(k) && !here.has(k)) { here.add(k); const l = next.get(k); let j = 0; if (way && l.length > 1) { let c = -9; l.forEach(([a, b], i) => { const w = V(b[0] - a[0], b[1] - a[1], b[2] - a[2]).normalize().dot(way); if (w > c) { c = w; j = i; } }); } const [a, b] = l.splice(j, 1)[0]; const at = q => Object.assign(V(q[0], q[1], q[2]), { n: V(q[3], q[4], q[5]), c: [q[6] * .74, q[7] * .74, q[8] * .74, 0] }); if (!L.length) L.push(at(a)); L.push(at(b)); way = L[L.length - 1].clone().sub(L[Math.max(0, L.length - 3)]).normalize(); k = id(b); } lines.push(L); }
  for (let any = true; any;) { any = false; for (let i = 0; i < lines.length; i++) for (let j = 0; j < lines.length; j++) if (i !== j && lines[i] && lines[j] && lines[i][lines[i].length - 1].distanceTo(lines[j][0]) < .004) { lines[i].push(...lines[j].slice(1)); lines[j] = null; any = true; } }
  /* a brim has two sides: the cut between them is closed */
  const rimmed = lines.filter(Boolean).flat(); for (const L of lines) { if (!L) continue; if (o.shell) brimEnds(L, o.shell, push); const mate = L.map(q => { if (o.shell) return null; let best = null, d = .085; for (const r of rimmed) { if (r.n.dot(q.n) > -.3) continue; const e = Math.hypot(r.x - q.x, r.z - q.z) * 2 + Math.abs(r.y - q.y); if (e < d) { d = e; best = r; } } q.w = best ? .0055 : HEM; if (!best) q.c = H; return best; }); let j = 0, far = 0; for (let i = 1; i < L.length; i++) { far += L[i].distanceTo(L[i - 1]); if (mate[i] && i < L.length - 1 && mate[i + 1] && far < STEP) continue; const a = L[j], b = L[i], c = mate[i], e = mate[j]; j = i; far = 0; if (!c || !e || c.distanceTo(e) > .1) continue; for (const [x, y, z] of [[a, b, c], [a, c, e]]) { const n = y.clone().sub(x).cross(z.clone().sub(x)); if (n.lengthSq() < 1e-14) continue; n.normalize(); for (const g of [1, -1]) for (const q of g > 0 ? [x, y, z] : [x, z, y]) push([q.x, q.y, q.z, n.x * g, n.y * g, n.z * g], a.c); } } }
  /* a hat with a band: the crown and the band are cut one behind the other. One hem goes round the whole opening instead, along the outermost surface */
  if (o.shell) { lines.length = 0; lines.push(...contour(o.shell, F).filter(L => L.reduce((s, q, i) => i ? s + q.distanceTo(L[i - 1]) : 0, 0) > .24).map(L => L.map(q => Object.assign(q, { w: .0105, c: H })))); }
  for (const L of lines) { if (!L) continue; const ring = L.length > 6 && L[0].distanceTo(L[L.length - 1]) < .004; if (ring) L.pop(); if (L.length < 4) continue;
    for (let r = 0; r < 4; r++) { const M = L.map((q, i) => ring || (i && i < L.length - 1) ? q.clone().multiplyScalar(2).add(L[(i + 1) % L.length]).add(L[(i + L.length - 1) % L.length]).divideScalar(4) : q.clone()); M.forEach((q, i) => L[i].copy(q)); const Q = L.map((q, i) => (L[(i + 1) % L.length].w + L[(i + L.length - 1) % L.length].w + q.w * 2) / 4); Q.forEach((w, i) => { if (ring || (i && i < L.length - 1)) L[i].w = w; }); }
    const R = []; let acc = 1; for (let i = 0; i < L.length; i++) { acc += i ? L[i].distanceTo(L[i - 1]) : 0; if (acc > STEP || (!ring && i === L.length - 1)) { R.push(L[i]); acc = 0; } } if (R.length < 3) continue; const m = R.length, rim = R.map((q, i) => { const d = R[ring ? (i + 1) % m : Math.min(i + 1, m - 1)].clone().sub(R[ring ? (i + m - 1) % m : Math.max(i - 1, 0)]).normalize(), u = V(-d.y, d.x, 0).lengthSq() > .02 ? V(-d.y, d.x, 0).normalize() : V(0, -d.z, d.y).normalize(), w = d.clone().cross(u); return Array.from({ length: sides }, (_, j) => { const a = j / sides * Math.PI * 2; return u.clone().multiplyScalar(Math.cos(a)).addScaledVector(w, Math.sin(a)); }).map(n => [q.x + n.x * q.w, q.y + n.y * q.w, q.z + n.z * q.w, n.x, n.y, n.z]); });
    for (let i = 0; i < (ring ? m : m - 1); i++) { const a = rim[i], b = rim[(i + 1) % m]; let best = 0, low = 9; for (let s = 0; s < sides; s++) { let d = 0; for (let j = 0; j < sides; j++) d += Math.hypot(a[j][0] - b[(j + s) % sides][0], a[j][1] - b[(j + s) % sides][1], a[j][2] - b[(j + s) % sides][2]); if (d < low) { low = d; best = s; } } for (let j = 0; j < sides; j++) { const j1 = (j + 1) % sides, A = a[j], Q = a[j1], X = b[(j + best) % sides], Y = b[(j1 + best) % sides]; for (const q of [A, Q, X, Q, Y, X]) push(q, R[i].c); } }
    if (!ring) for (const [i, w] of [[0, 1], [m - 1, -1]]) { const e = R[i].clone().sub(R[i + w]).normalize(), tip = R[i].clone().addScaledVector(e, R[i].w * .8), T1 = [tip.x, tip.y, tip.z, e.x, e.y, e.z]; for (let j = 0; j < sides; j++) { const A = rim[i][j], Q = rim[i][(j + 1) % sides]; for (const q of w > 0 ? [Q, A, T1] : [A, Q, T1]) push(q, R[i].c); } } }
  yield; /* each point once */
  const at = new Map(), ix = [], P1 = [], N1 = [], C1 = [], Q = new Int32Array(pos.length / 3 * 9), of = []; for (let i = 0; i < pos.length / 3; i++) {
    let h = 0; for (let j = 0; j < 3; j++) { Q[i * 9 + j * 3] = Math.round(pos[i * 3 + j] * 2e4); Q[i * 9 + j * 3 + 1] = Math.round(nor[i * 3 + j] * 50); Q[i * 9 + j * 3 + 2] = Math.round(col[i * n4 + j] * 200); } for (let j = 0; j < 9; j++) { h = Math.imul(h ^ Q[i * 9 + j], 0x9E3779B1); h ^= h >>> 15; }
    let l = at.get(h), o; if (!l) at.set(h, l = []); for (const k of l) { let same = true; for (let j = 0; j < 9; j++) if (Q[of[k] * 9 + j] !== Q[i * 9 + j]) { same = false; break; } if (same) { o = k; break; } }
    if (o === undefined) { l.push(o = P1.length / 3); of.push(i); for (let j = 0; j < 3; j++) { P1.push(pos[i * 3 + j]); N1.push(nor[i * 3 + j]); } for (let j = 0; j < n4; j++) C1.push(col[i * n4 + j]); } ix.push(o); }
  const G = new THREE.BufferGeometry(); G.setAttribute('position', new THREE.Float32BufferAttribute(P1, 3)); G.setAttribute('normal', new THREE.Float32BufferAttribute(N1, 3)); G.setAttribute('color', new THREE.Float32BufferAttribute(C1, n4)); G.setIndex(ix); G.computeBoundingSphere(); G.userData.cut = cut; return G;
}
/* the end of a brim beside an opening: its cut goes out along the underside, round the rim and back on top. The two ways are joined like a zip */
function brimEnds(L, shell, push) {
  const roll = L[0].distanceTo(L[L.length - 1]) < .004 && L.every(q => q.distanceTo(L[0]) < .2), on = L.map(q => roll || shell.brim([q.x, q.y, q.z]) || shell.foot([q.x, q.y, q.z]));      // roll: a brim like a tube
  for (let a = 0, b; a < L.length; a = b + 1) { b = a; if (!on[a]) continue; while (b + 1 < L.length && on[b + 1]) b++; const Q = L.slice(a, b + 1), n = Q.length, m = Q[0].clone().lerp(Q[n - 1], .5); if (n < 6 || Q[0].distanceTo(Q[n - 1]) > .12) continue;
    let k = 0; Q.forEach((q, i) => { if (q.distanceTo(m) > Q[k].distanceTo(m)) k = i; }); if (k < 2 || k > n - 3) continue;
    const A = Q.slice(0, k + 1), B = Q.slice(k).reverse(), T = [], N = V(0, 0, 0); for (let i = 0, j = 0; i < A.length - 1 || j < B.length - 1;) { const x = i < A.length - 1 ? A[i + 1].distanceTo(B[j]) : 9, y = j < B.length - 1 ? A[i].distanceTo(B[j + 1]) : 9; if (x <= y) T.push([A[i], A[++i], B[j]]); else T.push([A[i], B[j + 1], B[j++]]); }
    for (const [x, y, z] of T) N.add(y.clone().sub(x).cross(z.clone().sub(x))); N.normalize(); for (const t of T) for (const g of [1, -1]) for (const q of g > 0 ? t : [t[0], t[2], t[1]]) push([q.x, q.y, q.z, N.x * g, N.y * g, N.z * g], A[0].c); }
}
/* the line round an opening on a hat's outermost surface: at(a, k) gives its point, a: 0 to na round the head, k: 0 to nk upwards */
function contour({ at, na, nk }, F) {
  const P = [], v = []; for (let k = 0; k <= nk; k++) for (let a = 0; a < na; a++) { const p = at(a, k); P.push(p); v.push(F(p.x, p.y, p.z)); } const id = (a, k) => k * na + (a + na) % na, on = new Map(), next = new Map();
  const cut = (i, j) => { const key = i < j ? i + '|' + j : j + '|' + i; if (!on.has(key)) { let [a, b] = i < j ? [i, j] : [j, i], k0 = 0, k1 = 1, f0 = v[a], f1 = v[b], q = null; for (let n = 0; n < 6; n++) { const k = k0 + (k1 - k0) * Math.min(.95, Math.max(.05, f0 / (f0 - f1))); q = P[a].clone().lerp(P[b], k); const f = F(q.x, q.y, q.z); if (Math.abs(f) < 3e-4) break; if (f < 0 === f0 < 0) { k0 = k; f0 = f; } else { k1 = k; f1 = f; } } on.set(key, q); } return key; };
  const link = (a, b) => { for (const [x, y] of [[a, b], [b, a]]) { if (!next.has(x)) next.set(x, []); next.get(x).push(y); } };
  for (let k = 0; k < nk; k++) for (let a = 0; a < na; a++) { const c = [id(a, k), id(a + 1, k), id(a + 1, k + 1), id(a, k + 1)], e = []; for (let i = 0; i < 4; i++) if (v[c[i]] < 0 !== v[c[(i + 1) % 4]] < 0) e.push(cut(c[i], c[(i + 1) % 4])); for (let i = 0; i + 1 < e.length; i += 2) link(e[i], e[i + 1]); }
  const out = [], had = new Set(), walk = k0 => { const L = []; let k = k0; while (k && !had.has(k)) { had.add(k); L.push(on.get(k)); k = next.get(k).find(x => !had.has(x)); } if (L.length > 6 && next.get(k0).length === 2) L.push(L[0].clone()); if (L.length > 5) out.push(L); }; for (const [k, l] of next) if (l.length === 1 && !had.has(k)) walk(k); for (const k of next.keys()) if (!had.has(k)) walk(k); return out;
}
/* the finished shapes, made once for each piece, size and colour */
const made = new Map();
function shapes(key0, P, light, hex) {
  const key = key0 + (light ? '-lite' : '') + (hex || ''); let g = made.get(key);
  if (!g && hex) { const own = shapes(key0, P, light); g = { solid: dye(own.solid, hex, P.dyes), glass: own.glass }; made.set(key, g); }
  if (!g) { const M = new Model(light); P.make(M); g = { solid: M.done(), glass: M.glass ? M.glass.done() : null }; made.set(key, g); }
  return g;
}
/* the same with its openings, for this body's fin or ears */
function opened(C, key, P, hex, o, geo) { const k = cutKey(C.id, key, hex, o.detail === 'light'); let g = made.get(k); if (!g) made.set(k, g = through(C, geo, { ...P.through, both: true })); if (g !== geo) C.earsHeld = true; return g; }
/* The openings in what somebody wears, cut in pieces of a few milliseconds before the character itself is made: in one go they held the page for a fifth
   of a second on our computer, longer on a phone. make: the body alone, which nobody sees. What goes wrong here is simply done in one go later */
const cutKey = (id, key, hex, light) => key + (light ? '-lite' : '') + (hex || '') + '|' + id, turnOf = () => new Promise(go => { const c = new MessageChannel(); c.port1.onmessage = () => { c.port1.close(); go(); }; c.port2.postMessage(0); });
export async function cutAhead(id, o, make) {
  const on = wearing(id, o.look), P = PIECES[id], to = dyeOf(id, o.look), light = o.detail === 'light', all = on.acc.map(a => [a.key, a.P, a.hex]); if (on.own && P) all.push([id, P, to && to.hex]);
  const l = all.filter(([k, P, hex]) => P.through && !P.file && !made.has(cutKey(id, k, hex, light))); if (!l.length) return;
  const C = make({ detail: o.detail, fur: false, bare: true }); let t0 = performance.now(); const breathe = async () => { if (performance.now() - t0 > 6) { await turnOf(); t0 = performance.now(); } };
  try { for (const [key, P, hex] of l) { const g = shapes(key, P, light, hex), way = opening(C, g.solid, { ...P.through, both: true }); await breathe(); for (let r = way.next(); ; r = way.next()) { if (r.done) { made.set(cutKey(id, key, hex, light), r.value); break; } await breathe(); } } } catch (x) { console.warn('cut ahead', x); } finally { C.dispose(); }
}
function piece(C, key, P, hex, o) {
  if (P.file) return built(C, key, P, hex, o); materials(); const g = shapes(key, P, o.detail === 'light', hex), b = C.bones[P.bone], q = new THREE.Group(); q.name = C.id + '-own'; q.userData.key = key; q.userData.spot = P.spot;
  let w = V(0, 0, 0); for (let n = b; n && n.isBone; n = n.parent) w.add(n.userData.rest); q.position.copy(w).negate();
  const m = new THREE.Mesh(P.through ? opened(C, key, P, hex, o, g.solid) : g.solid, solid); m.castShadow = m.receiveShadow = !!o.shadows; m.frustumCulled = o.cull !== false; q.add(m);
  if (g.glass) { const l = new THREE.Mesh(g.glass, glass); l.renderOrder = 1; l.frustumCulled = m.frustumCulled; q.add(l); }
  b.add(q); return q;
}
/* one from a file: on its bone like the others, or, on the body, following the same bones as the skin under it */
function built(C, key, P, hex, o) {
  const w = Wear.mesh(C, key, hex, o.detail === 'light'), q = new THREE.Group(), b = w && w.bone ? C.bones[w.bone] : C.root; q.name = C.id + '-own'; q.userData.key = key; q.userData.spot = P.spot; q.userData.thick = P.place === 'body' && w ? w.thick || .024 : 0; q.userData.legs = Wear.LEGS.includes(key); q.userData.under = q.userData.thick || /-sailor$/.test(key) /* a collar as wide as the shoulders */; if (w && Wear.EARS.includes(key)) C.earsHeld = true;
  if (w && w.bone) { const r = V(0, 0, 0); for (let n = b; n && n.isBone; n = n.parent) r.add(n.userData.rest); q.position.copy(r).negate(); }
  if (w && w.crest && C.bones.crest) C.bones.crest.scale.setScalar(q.userData.crest = w.crest);      // a hat presses the crest down
  if (w) { w.mesh.castShadow = w.mesh.receiveShadow = !!o.shadows; w.mesh.frustumCulled = o.cull !== false; q.add(w.mesh); }
  b.add(q); return q;
}
/* what hangs round the neck lies over the clothes: as much wider, all round, as the cloth is thick */
function over(q, cloth) { const f = 1 + cloth / .30, z = .04; q.position.x *= f; q.position.z = (q.position.z - z) * f + z; q.scale.x *= f; q.scale.z *= f; }
/* on: what hangs round the neck lies down, as on a motorbike's tank; 'seat': somebody sits in a car */
export function hang(C, on) {
  if (C.own && C.id === 'kiki') Wear.hang(C.own, on === 'fly' && on);      // her bow would sit in the glider's bar
  for (const q of C.acc || []) { if (!q.userData.legs) Wear.hang(q, on); if (q.userData.place === 'body' || /-lifeshield$/.test(q.userData.key)) Wear.gather(q, C.id, on === 'seat', on === true); const big = !!((on === 'seat' || C.packed) && BACK.test(q.userData.key) || on === 'seat' && /-net$/.test(q.userData.key)) /* a net full of fish lay over the steering wheel's foot */; if (big !== !!q.userData.left) { q.userData.left = big; q.visible = !big; } }
}
/* one thing on the back at a time: in a car the seat is behind it, and with a folded glider there (ride-pack.js, C.packed) there is no room either. The others wait */
const BACK = /-(throneseat|lifeshield|scepter|pillar|sheaf|swag|suitcase)$/;
/* puts on what a character wears; it must stand at rest, as it is made. Gives back its own piece, or null when that is part of the model or
   left off; the others are in C.acc */
export function putOn(C, o = {}) {
  if (o.bare) { C.acc = []; return null; }
  const on = wearing(C.id, o.look), P = PIECES[C.id], to = dyeOf(C.id, o.look);
  const put = (key, P, hex) => { const q = piece(C, key, P, hex, o); q.userData.place = P.place || P.spot; q.userData.press = P.press; return q; };      // its place, for a game that brings clothes of its own
  C.acc = on.acc.map(a => put(a.key, a.P, a.hex));
  if (!on.own && !P) C.mesh.geometry = bare(C.mesh.geometry, C.id);
  const own = on.own && P ? put(C.id, P, to && to.hex) : null, cloth = Math.max(0, ...C.acc.map(q => q.userData.thick || 0));
  if (cloth) [own, ...C.acc].forEach(q => { if (q && !q.userData.thick && q.userData.spot === 'neck') over(q, cloth); });
  return own;
}
