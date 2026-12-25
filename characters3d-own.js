/* 13 Pages: what each of the ten always wears.
   Wommy's leaf, Lumi's hibiscus and Sunny's scarf are part of their models; the other seven are made here,
   from the character sheets in force: Koda's bucket hat, Paddy's goggles, Kiki's bow tie, Roo's headband,
   Wally's wattle, Finn's neckerchief and Maggie's beret.
   Used by characters3d.js only, so a character wears the same thing in every game. A piece steps aside
   where a game's own clothes sit on the same spot (Character.stepAside).
   Like characters3d.js, this file is never told who the impostor is. */
import * as THREE from './vendor/three-0.160.0.module.min.js';

const TAU = Math.PI * 2, D = Math.PI / 180, V = (x, y, z) => new THREE.Vector3(x, y, z);
const mix = (a, b, t) => a + (b - a) * t, clamp = (x, a = 0, b = 1) => Math.min(b, Math.max(a, x)), soft = (a, b, x) => { const t = clamp((x - a) / (b - a)); return t * t * (3 - 2 * t); };

/* How far the skin is from a middle point, in thousandths: one row for each height y, every 10 degrees from the
   front (half: both sides alike). Measured on both sizes of each model. Models changed? Measure again:
   tests/check-v22250.js fails when a piece and the skin no longer fit. */
export const SKIN = {
  koda: { c: [0, 1.69, 0], tilt: -0.27, roll: 0, half: true, y: [-0.06, -0.02, 0.02, 0.06, 0.1, 0.14, 0.18, 0.22, 0.26], rows: [
    [358,361,367,378,393,410,429,448,464,464,469,483,505,516,511,505,500,498,497],
    [347,349,355,366,379,395,412,430,446,454,467,486,496,496,489,483,480,477,477],
    [330,332,338,348,361,376,392,409,426,437,450,465,469,469,462,457,454,452,451],
    [307,309,316,325,337,352,367,383,399,415,425,437,438,438,431,426,423,421,421],
    [278,280,286,295,306,320,335,350,365,380,388,398,398,394,390,387,384,383,382],
    [243,245,250,258,268,280,293,307,321,335,343,351,351,346,341,339,337,336,335],
    [203,204,208,214,222,232,243,254,264,273,279,282,284,284,283,281,279,277,277],
    [150,151,154,158,164,171,177,184,191,196,199,202,202,202,202,201,200,199,199],
    [55,55,55,54,54,55,56,57,58,61,64,67,67,64,62,61,61,62,64]] },
  paddy: { c: [0, 1.72, 0.02], tilt: -0.3, roll: 0, half: true, y: [-0.06, -0.03, 0, 0.03, 0.06, 0.09], rows: [
    [375,376,380,385,392,400,409,418,428,437,447,454,458,460,460,458,456,455,454],
    [368,369,373,378,384,392,401,410,419,427,435,442,446,449,449,448,447,445,445],
    [357,358,362,367,374,382,390,398,407,416,425,432,434,435,436,436,435,435,435],
    [342,343,347,353,360,368,377,385,394,404,415,421,421,421,421,421,421,421,421],
    [325,326,330,336,343,352,361,369,378,386,395,405,405,405,405,405,405,405,405],
    [303,304,308,314,322,331,340,350,358,368,377,388,388,387,387,388,388,388,388]] },
  kiki: { c: [0, 0.98, 0.1], tilt: 0.07, roll: 0, half: true, y: [-0.16, -0.12, -0.08, -0.04, 0, 0.04], rows: [
    [446,446,443,437,430,422,414,407,401,395,391,389,387,386,386,386,386,386,386],
    [439,438,435,430,424,417,410,403,397,392,388,384,381,379,377,375,374,374,373],
    [429,429,427,423,418,412,406,400,394,389,384,380,376,372,369,366,364,362,362],
    [418,417,416,413,409,404,399,394,390,385,381,376,372,367,363,360,357,355,354],
    [402,402,401,399,397,394,391,388,384,381,377,373,369,364,359,355,351,348,348],
    [385,385,385,385,386,387,389,392,394,395,395,392,386,379,372,365,359,355,353]] },
  roo: { c: [0, 1.59, 0.05], tilt: -0.27, roll: 0, half: true, y: [-0.09, -0.06, -0.03, 0, 0.03, 0.06, 0.09], rows: [
    [241,242,245,250,255,262,268,274,279,281,283,284,283,280,277,273,270,269,268],
    [230,231,234,239,245,251,258,264,268,271,272,273,273,272,268,265,262,260,259],
    [214,215,219,224,231,238,244,251,255,257,260,262,265,262,257,253,251,249,249],
    [194,195,199,204,211,218,226,233,238,241,244,249,249,249,242,236,233,231,230],
    [171,172,176,181,188,195,202,209,215,218,219,222,226,226,218,212,209,207,206],
    [143,144,147,152,159,166,174,182,191,197,197,197,195,194,186,181,177,175,175],
    [109,110,112,116,122,129,137,147,152,153,153,153,153,142,134,129,127,125,125]] },
  finn: { c: [0, 0.95, 0.02], tilt: 0, roll: 0, half: true, y: [-0.24, -0.2, -0.16, -0.12, -0.08, -0.04, 0, 0.04], rows: [
    [306,306,306,306,305,303,300,295,288,278,267,255,244,234,224,216,210,207,205],
    [309,310,310,309,309,307,305,300,292,283,273,262,251,241,231,224,218,214,213],
    [310,310,310,310,309,308,306,301,296,288,278,267,257,248,239,232,226,222,221],
    [309,309,309,308,308,306,303,299,294,289,281,272,263,255,247,241,236,233,232],
    [304,304,304,303,302,301,299,298,299,297,286,276,269,263,257,253,249,247,246],
    [295,295,294,294,293,292,291,291,291,291,287,282,277,271,267,264,262,261,260],
    [279,279,279,278,277,277,279,282,282,283,283,283,280,279,278,278,278,278,279],
    [269,269,268,268,269,270,272,275,280,284,288,288,289,291,293,296,298,300,299]] },
  maggie: { c: [0.03, 1.8, 0.08], tilt: -0.2, roll: -0.2, half: false, y: [-0.06, -0.03, 0, 0.03, 0.06, 0.09, 0.12], rows: [
    [319,322,324,326,326,326,327,328,329,331,333,336,339,340,342,343,342,342,340,337,334,329,325,321,318,315,312,311,309,308,308,308,309,310,313,316],
    [299,302,306,309,310,311,311,312,313,315,316,319,321,323,324,325,325,324,322,320,317,313,310,306,303,300,297,295,293,292,291,291,291,291,293,296],
    [275,279,283,287,289,291,293,293,294,295,297,298,300,302,303,304,304,303,302,300,298,295,291,287,283,280,278,276,274,272,270,269,268,268,270,272],
    [246,250,255,259,262,266,267,269,271,272,274,275,277,278,279,280,280,280,278,276,272,268,265,262,259,256,254,251,249,246,243,240,238,238,239,242],
    [209,213,219,225,231,233,236,238,240,241,243,245,246,248,248,248,248,247,245,242,238,235,233,230,227,224,222,219,216,213,210,207,205,203,203,205],
    [165,169,173,179,184,190,195,199,201,203,204,205,206,206,206,206,205,203,201,199,197,193,190,187,185,183,181,179,178,175,172,169,167,165,163,164],
    [113,114,117,119,123,128,132,136,139,143,145,147,147,148,147,146,144,142,139,137,134,132,130,129,128,128,128,127,126,125,122,119,117,115,113,113]] }
};
class Frame {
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
class Model {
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
const dark = (c, k) => '#' + new THREE.Color(c).multiplyScalar(k).getHexString();
/* a matrix that puts something looking along +z at p, facing yaw, pitch (up) and roll */
const at = (p, yaw = 0, pitch = 0, roll = 0, s = 1) => new THREE.Matrix4().compose(p, new THREE.Quaternion().setFromEuler(new THREE.Euler(-pitch, yaw, roll, 'YXZ')), Array.isArray(s) ? V(...s) : V(s, s, s));

/* ---------- the seven pieces ---------- */
export const PIECES = {
  /* purple bucket hat: a soft crown over the head, a sloping brim with rows of stitches; narrow where the ears come through */
  koda: { bone: 'head', spot: 'head', make(M) {
    const f = F('koda'), c = '#a487b6', s = '#8a6f9e', n = M.light ? 26 : 52, ab = a => Math.abs(((a + 180) % 360 + 360) % 360 - 180);
    const base = a => f.r(a, 0) + .024, reach = a => { a = ab(a); return a < 100 ? mix(mix(.140, .180, soft(15, 60, a)), .06, soft(62, 100, a)) : mix(.06, .165, soft(122, 158, a)); }, drop = a => mix(.062, .140, soft(20, 75, ab(a)) * (1 - soft(100, 170, ab(a))));
    const brim = t => u => { const a = u * 360, e = reach(a); return f.p(a, base(a) + e * t * (1.04 - .04 * t), -.012 - drop(a) * Math.pow(t, 1.15) * Math.sqrt(Math.min(1, e / .14))); };
    const crown = (k, y) => u => { const a = u * 360; return f.p(a, Math.max(base(a) * k, k > .3 && y < .27 ? f.r(a, y) + .02 : 0), y); };
    const under = t => u => { const p = brim(t)(u); p.y -= .014; return p; };
    const R = M.light ? [[under(0), s], [under(1)]] : [[under(0), s], [under(.5)], [under(1)]]; R.push([brim(1.02), c]);
    for (const t of M.light ? [.62] : [.82, .60, .38]) R.push([brim(t + .03)], [brim(t), s], [brim(t - .03), c]);
    R.push([brim(.02)], [crown(1, .002), s], [crown(1.002, .014), c]);
    for (const [k, y] of M.light ? [[1.012, .08], [.955, .18], [.81, .265], [.68, .302]] : [[1.012, .06], [1.0, .115], [.965, .17], [.905, .22], [.81, .265], [.68, .302]]) R.push([crown(k, y)]);
    R.push([crown(.655, .307), s], [crown(.63, .312), c], [crown(.42, .336)], [crown(.2, .346)], [crown(0, .348)]);
    M.rows(R, n, true);
  } },
  /* turquoise swimming goggles pushed up on the forehead, the strap round the back of the head under the ears */
  paddy: { bone: 'head', spot: 'head', make(M) {
    const f = F('paddy'), c = '#189d96', d = '#0d827d', n = M.light ? 26 : 44, a0 = 40, w = a => mix(.037, .027, soft(50, 75, a < 180 ? a : 360 - a));
    const y = a => mix(.045, -.004, soft(35, 95, a < 180 ? a : 360 - a));
    const S = (k, o) => u => { const a = mix(a0, 360 - a0, u), h = y(a) + w(a) * k; return f.p(a, f.r(a, h) + o, h); };
    M.rows([[S(-1, -.004), c], [S(-1, .014)], [S(-.8, .02)], [S(.8, .02)], [S(1, .014)], [S(1, -.004)]], n, false, .35);
    const lens = new Model(M.light), seg = M.light ? 16 : 32, L = p => p.map(([r, z]) => new THREE.Vector2(r, z));
    for (const s of [1, -1]) {
      const p = f.p(s * 26, f.r(26, .075) + .036, .075), m = at(p, s * 20 * D, 27 * D, 0, [1.42, 1.08, 1.05]).multiply(new THREE.Matrix4().makeRotationX(Math.PI / 2));
      /* the cup: from the skin out to the rim and in to the glass */
      M.geo(new THREE.LatheGeometry(L([[.104, -.075], [.108, -.02], [.118, -.004], [.121, .014], [.114, .03], [.102, .035], [.091, .028], [.087, .014], [.086, .002]]), seg), m, c, .8);
      M.geo(new THREE.LatheGeometry(L([[.105, .0345], [.101, .0375], [.097, .0335]]), seg), m, d, .8);
      lens.geo(new THREE.LatheGeometry(L([[.088, .012], [.06, .021], [.03, .025], [.0001, .026]]), seg), m, '#cfe9ea', .30);
      /* two streaks of light on the glass */
      for (const [x, wd, l] of [[-.02, .017, .062], [.012, .008, .05]]) { const sh = new THREE.Shape(); sh.moveTo(-wd, -l); sh.lineTo(wd, -l); sh.lineTo(wd, l); sh.lineTo(-wd, l); const g = new THREE.ShapeGeometry(sh); lens.geo(g, at(p, s * 20 * D, 27 * D, 0, [1.42, 1.08, 1.05]).multiply(new THREE.Matrix4().makeTranslation(x, 0, .0285)).multiply(new THREE.Matrix4().makeRotationZ(-.62)), '#ffffff', .55); }
      /* where the strap takes hold */
      const q = f.p(s * 47, f.r(47, .052) + .016, .052); M.geo(new THREE.SphereGeometry(.05, M.light ? 8 : 12, M.light ? 5 : 8), at(q, s * 56 * D, 12 * D, 0, [1.05, .95, .5]), d, .7);
    }
    const b = [0, .5, 1].map(u => f.p(mix(-8, 8, u), f.r(0, .075) + (u === .5 ? .064 : .052), .078 + (u === .5 ? .012 : 0)));
    M.geo(new THREE.TubeGeometry(new THREE.CatmullRomCurve3(b), 8, .019, 8), null, c, .8);
    M.glass = lens;
  } },
  /* red bow tie with cream dots, on a thin band */
  kiki: { bone: 'chest', spot: 'neck', make(M) {
    const f = F('kiki'), c = '#d2391f', d = '#a5230f', n = M.light ? 26 : 40, y = a => .010 - .036 * Math.cos(a * D);
    const S = (k, o) => u => { const a = u * 360, h = y(a) + .015 * k; return f.p(a, f.r(a, h) + o, h); };
    M.rows([[S(-1, -.006), d], [S(-.9, .010), c], [S(0, .015)], [S(.9, .010), d], [S(1, -.006)]], n, true);
    const o = f.p(0, f.r(0, -.055) + .036, -.055), hx = .205;
    for (const s of [1, -1]) {
      const pt = (u, v, out = 0) => { // u: knot 0, end 1. v: round the cloth, 0 = front
        const sn = Math.sin(v), cs = Math.cos(v), end = Math.sqrt(Math.max(0, 1 - Math.pow(clamp((u - .78) / .30), 2))), H = mix(.030, .100, soft(0, .72, u)) * mix(.80, 1, end), Z = (.022 + .034 * Math.sin(Math.PI * clamp(u * .85 + .06))) * end * (1 + .18 * Math.cos(3 * v) * (1 - u)), x = hx * u - .034 * soft(.5, 1, u) * (1 - sn * sn);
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
    const f = F('roo'), c = '#f76c18', w = '#fff3e6', n = M.light ? 28 : 44, ab = a => a < 180 ? a : 360 - a, hw = a => mix(.056, .052, soft(60, 140, ab(a))), y = a => mix(.022, -.018, soft(40, 120, ab(a)));
    const S = (k, o) => u => { const a = u * 360, h = y(a) + hw(a) * k; return f.p(a, f.r(a, h) + o, h); };
    M.rows([[S(-1, -.006), c], [S(-1, .014)], [S(-.82, .024)], [S(-.20, .029), w], [S(.20, .029), c], [S(.82, .025)], [S(1, .016)], [S(1, -.006)]], n, true);
  } },
  /* a sprig of wattle by the left ear: three yellow blossoms and five leaves */
  wally: { bone: 'head', spot: 'ear', make(M) {
    const o = V(.300, 1.640, .050), A = at(o, 42 * D, 32 * D, 0, 1.28), P = (x, y, z) => V(x, y, z).applyMatrix4(A);
    const leaf = (x, y, z, ang, len, wd, bend, c) => { const k = 6, L = t => { const s = Math.sin(Math.PI * Math.pow(t, .8)); return { x: x + Math.cos(ang) * len * t, y: y + Math.sin(ang) * len * t, z: z + bend * t * t, w: wd * s }; };
      const row = (e, h) => t => { const q = L(t); return P(q.x - Math.sin(ang) * q.w * e, q.y + Math.cos(ang) * q.w * e, q.z + h * Math.sin(Math.PI * t)); };
      M.rows([[row(0, -.004), dark(c, .8)], [row(-1, .002), c], [row(-.12, .010), dark(c, 1.25)], [row(.12, .010), c], [row(1, .002), dark(c, .8)], [row(0, -.004)]], k, false, .15); };
    leaf(.02, .02, -.012, 62 * D, .155, .022, .01, '#5e8f2f'); leaf(-.01, .02, -.016, 112 * D, .15, .021, .0, '#4f7f2a'); leaf(.03, -.01, -.014, 8 * D, .15, .021, -.015, '#5e8f2f'); leaf(.02, -.03, -.016, -38 * D, .15, .021, -.03, '#4f7f2a'); leaf(-.02, -.02, -.018, -80 * D, .12, .019, -.01, '#5e8f2f');
    const puff = (x, y, z, r, k) => { const G = new THREE.IcosahedronGeometry(1, M.light ? 2 : 6), p = G.attributes.position, m = new Map(); let i = k; // every small bump of the blossom has its own height and shade
      r *= 1.28; const hs = []; for (let j = 0; j < p.count; j++) { const q = V(p.getX(j), p.getY(j), p.getZ(j)), key = q.toArray().map(v => v.toFixed(3)).join(); let h = m.get(key); if (h === undefined) { i = (i * 16807 + 11) % 2147483647; h = (i % 1000) / 1000; m.set(key, h); } hs.push(h); q.multiplyScalar(r * (.92 + .17 * h)); p.setXYZ(j, q.x, q.y, q.z); }
      const nn = []; for (let j = 0; j < p.count; j++) { const q = V(p.getX(j), p.getY(j), p.getZ(j)).normalize(); nn.push(q.x, q.y, q.z); } G.setAttribute('normal', new THREE.Float32BufferAttribute(nn, 3));
      const a = new THREE.Color('#dd8a07'), b = new THREE.Color('#ffca28'); M.geo(G, new THREE.Matrix4().setPosition(P(x, y, z)), j => a.clone().lerp(b, .25 + .75 * hs[j])); };
    puff(-.012, .045, .028, .05, 7); puff(.052, .002, .03, .05, 19); puff(-.022, -.038, .03, .046, 31);
  } },
  /* yellow neckerchief: rolled in front with a knot and two short ends, a triangle on the back */
  finn: { bone: 'chest', spot: 'neck', make(M) {
    const f = F('finn'), c = '#f2c743', d = '#cf9f2c', n = M.light ? 32 : 60, ab = u => { const a = u * 360; return a > 180 ? 360 - a : a; };
    const up = a => mix(-.036, .036, soft(4, 66, a)), low = a => a < 100 ? mix(-.100, -.052, soft(0, 74, a)) : mix(-.052, -.215, Math.pow(clamp((a - 108) / 72), 1.1));
    const S = (t, o) => u => { const a = ab(u), h = mix(low(a), up(a), t), front = 1 - soft(70, 135, a), fold = front * (.010 * Math.sin(Math.PI * t) + .006 * Math.cos(TAU * 2 * t + 1.2)); return f.p(u * 360, f.r(a, h) + o + fold, h); };
    const R = [[S(0, -.004), d], [S(0, .016)], [S(.07, .022), c]]; for (const t of M.light ? [.3, .5, .7] : [.18, .3, .4, .5, .6, .72, .84]) R.push([S(t, .024)]); R.push([S(.95, .022), d], [S(1, .016)], [S(1, -.004)]);
    M.rows(R, n, true);
    const o = f.p(0, f.r(0, -.070) + .042, -.070);
    for (const s of [1, -1]) { // the two short ends
      const L = .185, tl = 17 * D * s, E = (e, z) => t => { const w = .016 + .034 * Math.sin(Math.PI * Math.pow(t, .8) * .82), tip = Math.sqrt(1 - Math.pow(clamp((t - .72) / .30), 2)), y = -L * t, x = e * w * tip; return V(o.x + Math.cos(tl) * x - Math.sin(tl) * y + s * .010, o.y - .015 + Math.sin(tl) * x + Math.cos(tl) * y, o.z - .012 + z * Math.sin(Math.PI * clamp(t * .75 + .2)) - .016 * t); };
      M.rows([[E(1, -.004), d], [E(.92, .010), c], [E(.5, .019)], [E(0, .023)], [E(-.5, .019)], [E(-.92, .010), d], [E(-1, -.004)], [E(0, -.012)], [E(1, -.004)]], M.light ? 7 : 12, false);
    }
    M.geo(new THREE.SphereGeometry(.05, M.light ? 11 : 18, M.light ? 7 : 12), at(o, 0, 0, 0, [1.0, .94, .82]), c);
  } },
  /* red beret, pulled down to the left, with a small stalk */
  maggie: { bone: 'head', spot: 'head', make(M) {
    const f = F('maggie'), c = '#b3261f', d = '#861611', n = M.light ? 30 : 48, side = a => Math.cos((a - 112) * D);
    const S = (k, y, dr = 0) => u => { const a = u * 360, m = side(a), r = (.322 + .034 * m) * k; return f.p(a, Math.max(r, y < .11 ? f.r(a, clamp(y, -.05, .12)) + .016 : 0), y - (.022 * m + .006) * dr); };
    const B = (o, y) => u => { const a = u * 360; return f.p(a, f.r(a, 0) + o, y); };
    M.rows([[B(-.004, -.012), d], [B(.018, -.012)], [B(.024, 0)], [B(.022, .022)], [B(.016, .032)], [S(.97, .040, 1), c], [S(1.05, .062, 1)], [S(1.075, .092, 1)], [S(1.03, .125, .8)], [S(.9, .156, .6)], [S(.68, .180, .4)], [S(.42, .194, .2)], [S(.18, .199)], [S(0, .200)]], n, true);
    const p = f.p(0, 0, .19), q = f.p(120, .012, .235), r = f.p(120, .045, .262); M.geo(new THREE.TubeGeometry(new THREE.CatmullRomCurve3([p, q, r]), 6, .0125, 7), null, d); M.geo(new THREE.SphereGeometry(.0135, 8, 6), at(r), d);
  } }
};

/* ---------- the look: the same light as the skin (characters3d.js), a little weave on cloth, a shine on goggles ---------- */
let solid = null, glass = null;
function materials() {
  if (solid) return; const look = (m, key) => {
    m.onBeforeCompile = s => {
      s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\nvarying vec3 vAt; varying float vGloss;').replace('#include <begin_vertex>', '#include <begin_vertex>\nvAt = position; vGloss = color.a;');
      s.fragmentShader = s.fragmentShader.replace('#include <common>', '#include <common>\nvarying vec3 vAt; varying float vGloss;')
        .replace('#include <color_fragment>', key === 'glass' ? '#include <color_fragment>' : `diffuseColor.rgb *= vColor.rgb;
          { vec3 q = vAt * 150.; float w = sin(q.x + sin(q.y * .7)) * sin(q.y + sin(q.z * .6)) * sin(q.z + sin(q.x * .8)); diffuseColor.rgb *= 1. + .055 * w * step(vGloss, .01) * smoothstep(1.2, .3, fwidth(q.x) + fwidth(q.y)); }`)
        .replace('#include <roughnessmap_fragment>', '#include <roughnessmap_fragment>\nroughnessFactor = mix(.8, .24, vGloss);')
        .replace('#include <opaque_fragment>', `{ float fr = 1. - clamp(dot(normal, normalize(vViewPosition)), 0., 1.);
          outgoingLight += diffuseColor.rgb * (.05 + .05 * diffuseColor.rgb) + diffuseColor.rgb * (.14 * fr + .40 * fr * fr * fr); }
        #include <opaque_fragment>`);
    }; m.customProgramCacheKey = () => 'tp-own-' + key; return m; };
  solid = look(new THREE.MeshStandardMaterial({ vertexColors: true, side: THREE.DoubleSide }), 'cloth');
  glass = look(new THREE.MeshStandardMaterial({ vertexColors: true, transparent: true, depthWrite: false }), 'glass');
}
/* the finished shapes, made once for each character and size */
const made = new Map();
function shapes(id, light) {
  const key = id + (light ? '-lite' : ''); let g = made.get(key);
  if (!g) { const M = new Model(light), P = PIECES[id]; P.make(M); g = { solid: M.done(), glass: M.glass ? M.glass.done() : null }; made.set(key, g); }
  return g;
}
/* puts a character's own piece on; the character must stand at rest, as it is made. Gives back the piece, or null */
export function putOn(C, o = {}) {
  const P = PIECES[C.id]; if (!P) return null; materials();
  const g = shapes(C.id, o.detail === 'light'), b = C.bones[P.bone], q = new THREE.Group(); q.name = C.id + '-own'; q.userData.spot = P.spot;
  let w = V(0, 0, 0); for (let n = b; n && n.isBone; n = n.parent) w.add(n.userData.rest); q.position.copy(w).negate();
  const m = new THREE.Mesh(g.solid, solid); m.castShadow = m.receiveShadow = !!o.shadows; m.frustumCulled = o.cull !== false; q.add(m);
  if (g.glass) { const l = new THREE.Mesh(g.glass, glass); l.renderOrder = 1; l.frustumCulled = m.frustumCulled; q.add(l); }
  b.add(q); return q;
}
