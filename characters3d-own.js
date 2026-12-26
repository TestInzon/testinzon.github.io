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
  koda: { c: [0, 1.63, 0], tilt: -0.42, roll: 0, half: true, y: [-0.1, -0.06, -0.02, 0.02, 0.06, 0.1, 0.14, 0.18, 0.22, 0.26, 0.3], rows: [
    [374,376,384,395,411,430,451,473,496,503,511,525,546,557,553,548,543,539,537],
    [370,372,380,391,406,424,444,465,487,495,503,517,537,548,542,537,533,530,529],
    [364,367,373,384,398,415,434,455,476,491,508,529,538,538,530,524,519,517,516],
    [355,357,363,374,387,403,421,440,460,475,491,510,517,517,511,506,502,499,498],
    [341,343,349,359,372,387,404,422,442,462,475,490,493,489,486,483,481,479,478],
    [322,324,330,340,352,367,382,399,417,435,446,458,460,458,456,455,453,452,452],
    [299,301,306,315,326,340,354,369,384,400,411,423,421,421,420,420,419,419,418],
    [272,273,278,286,295,307,319,333,345,357,365,371,375,377,377,377,377,377,377],
    [239,240,244,250,257,266,276,286,296,306,313,317,320,322,323,323,323,323,323],
    [195,196,199,203,208,215,222,228,233,239,244,249,251,251,252,253,252,252,252],
    [125,125,127,128,131,134,137,141,142,142,144,146,145,145,145,147,147,147,147]] },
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
  koda: { bone: 'head', spot: 'head', make(M) {
    const f = F('koda'), c = '#a88dbd', s = '#87709c', n = M.light ? 26 : 52, ab = a => Math.abs(((a + 180) % 360 + 360) % 360 - 180);
    const base = a => f.r(a, 0) + .022, ear = a => soft(80, 108, ab(a)) * (1 - soft(132, 168, ab(a))); // 1 where an ear comes through
    const out = a => mix(mix(.150, .165, soft(10, 70, ab(a))), .105, soft(120, 170, ab(a))) * (1 - .55 * ear(a)), fall = a => mix(mix(.170, .262, soft(15, 80, ab(a))), .120, soft(120, 170, ab(a))) * (1 - .62 * ear(a));
    const brim = t => u => { const a = u * 360, k = .010 * t * Math.cos(a * 3 * D); return f.p(a, Math.max(base(a) + out(a) * t * (1.10 - .10 * t), f.r(a, -fall(a) * t) + .014) + k * .5, -.004 - fall(a) * Math.pow(t, .92) + k); };
    const crown = (k, y) => u => { const a = u * 360; return f.p(a, Math.max(base(a) * k, k > .55 && y < .30 ? f.r(a, y) + .018 : 0), y); };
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
    const y = () => 0;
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
  /* a sprig of wattle by the left ear: three yellow blossoms and five leaves */
  wally: { bone: 'head', spot: 'ear', make(M) {
    const o = V(.318, 1.625, -.035), A = at(o, 56 * D, 30 * D, 0, 1.46), P = (x, y, z) => V(x, y, z).applyMatrix4(A);
    const leaf = (x, y, z, ang, len, wd, bend, c) => { const k = 6, L = t => { const s = Math.sin(Math.PI * Math.pow(t, .8)); return { x: x + Math.cos(ang) * len * t, y: y + Math.sin(ang) * len * t, z: z + bend * t * t, w: wd * s }; };
      const row = (e, h) => t => { const q = L(t); return P(q.x - Math.sin(ang) * q.w * e, q.y + Math.cos(ang) * q.w * e, q.z + h * Math.sin(Math.PI * t)); };
      M.rows([[row(0, -.004), dark(c, .8)], [row(-1, .002), c], [row(-.12, .010), dark(c, 1.25)], [row(.12, .010), c], [row(1, .002), dark(c, .8)], [row(0, -.004)]], k, false, .15); };
    leaf(-.03, .03, -.012, 122 * D, .165, .027, .0, '#657f33'); leaf(.02, .03, -.014, 68 * D, .135, .024, .0, '#516d29'); leaf(.03, -.02, -.012, -14 * D, .160, .027, -.015, '#657f33'); leaf(.01, -.04, -.014, -56 * D, .165, .027, -.025, '#516d29'); leaf(-.03, -.02, -.018, 182 * D, .06, .015, -.02, '#657f33');
    const puff = (x, y, z, r, k) => { const G = new THREE.IcosahedronGeometry(1, M.light ? 2 : 5), p = G.attributes.position, m = new Map(); let i = k; // every small bump of the blossom has its own height and shade
      r *= 1.46; const hs = []; for (let j = 0; j < p.count; j++) { const q = V(p.getX(j), p.getY(j), p.getZ(j)), key = q.toArray().map(v => v.toFixed(3)).join(); let h = m.get(key); if (h === undefined) { i = (i * 16807 + 11) % 2147483647; h = (i % 1000) / 1000; m.set(key, h); } hs.push(h); q.multiplyScalar(r * (.80 + .36 * h)); p.setXYZ(j, q.x, q.y, q.z); }
      G.computeVertexNormals(); const fn = G.attributes.normal, nn = []; for (let j = 0; j < p.count; j++) { const q = V(p.getX(j), p.getY(j), p.getZ(j)).normalize().multiplyScalar(.55).add(V(fn.getX(j), fn.getY(j), fn.getZ(j)).multiplyScalar(.45)).normalize(); nn.push(q.x, q.y, q.z); } G.setAttribute('normal', new THREE.Float32BufferAttribute(nn, 3));
      const a = new THREE.Color('#c87404'), b = new THREE.Color('#ffc922'); M.geo(G, new THREE.Matrix4().setPosition(P(x, y, z)), j => a.clone().lerp(b, .15 + .85 * Math.sqrt(hs[j]))); };
    puff(-.030, .034, .024, .042, 7); puff(.036, .022, .022, .032, 19); puff(.006, -.036, .024, .038, 31); puff(.030, -.078, .012, .020, 43);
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
   look.off: 'koala' leaves what it always wears at home; so does a piece on the same place, or one that says so (alone) */
export const MORE = {};
let more = null;
export const needs = look => look && look.acc && !Object.keys(MORE).length ? (more = more || import('./characters3d-more.js?v=5').then(m => Object.assign(MORE, m.PIECES))) : null;
export function wearing(id, look) {
  const acc = Object.entries(look && look.acc || {}).map(([k, c]) => { const m = /^a-([a-z]+)-([a-z]+)$/.exec(k), P = m && WEARS[m[1]] === id && MORE[m[1] + '-' + m[2]]; return P ? { P, key: m[1] + '-' + m[2], hex: DYES[c] || null } : null; }).filter((a, i, A) => a && A.findIndex(x => x && x.P.place === a.P.place) === i);      // one for each place
  const spot = (PIECES[id] || IN_SKIN[id]).spot, off = acc.length && (WEARS[look.off] === id || acc.some(a => a.P.place === spot || a.P.alone));
  return { acc, own: !off };
}
/* the model without the piece that is part of it */
const without = new WeakMap();
function bare(g, id) {
  if (without.has(g)) return without.get(g);
  const p = g.attributes.position, I = g.index.array, n = p.count, u = Array.from({ length: n }, (_, i) => i), f = x => { while (u[x] !== x) x = u[x] = u[u[x]]; return x; }, seen = new Map(), B = new Map(), v = new THREE.Vector3();
  for (let i = 0; i < n; i++) { const k = [p.getX(i), p.getY(i), p.getZ(i)].map(x => Math.round(x * 2e4)).join(); if (seen.has(k)) u[f(i)] = f(seen.get(k)); else seen.set(k, i); }
  for (let i = 0; i < I.length; i += 3) { u[f(I[i])] = f(I[i + 1]); u[f(I[i])] = f(I[i + 2]); }
  for (let i = 0; i < n; i++) { const r = f(i); if (!B.has(r)) B.set(r, new THREE.Box3()); B.get(r).expandByPoint(v.set(p.getX(i), p.getY(i), p.getZ(i)).multiplyScalar(2.2)); }
  const gone = new Set([...B].filter(([, b]) => IN_SKIN[id].is(b)).map(([r]) => r)), J = []; for (let i = 0; i < I.length; i += 3) if (!gone.has(f(I[i]))) J.push(I[i], I[i + 1], I[i + 2]);
  const o = new THREE.BufferGeometry(); for (const k in g.attributes) o.setAttribute(k, g.attributes[k]); o.setIndex(J); o.boundingSphere = g.boundingSphere; o.boundingBox = g.boundingBox; without.set(g, o); return o;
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
/* the finished shapes, made once for each piece, size and colour */
const made = new Map();
function shapes(key0, P, light, hex) {
  const key = key0 + (light ? '-lite' : '') + (hex || ''); let g = made.get(key);
  if (!g && hex) { const own = shapes(key0, P, light); g = { solid: dye(own.solid, hex, P.dyes), glass: own.glass }; made.set(key, g); }
  if (!g) { const M = new Model(light); P.make(M); g = { solid: M.done(), glass: M.glass ? M.glass.done() : null }; made.set(key, g); }
  return g;
}
function piece(C, key, P, hex, o) {
  materials(); const g = shapes(key, P, o.detail === 'light', hex), b = C.bones[P.bone], q = new THREE.Group(); q.name = C.id + '-own'; q.userData.spot = P.spot;
  let w = V(0, 0, 0); for (let n = b; n && n.isBone; n = n.parent) w.add(n.userData.rest); q.position.copy(w).negate();
  const m = new THREE.Mesh(g.solid, solid); m.castShadow = m.receiveShadow = !!o.shadows; m.frustumCulled = o.cull !== false; q.add(m);
  if (g.glass) { const l = new THREE.Mesh(g.glass, glass); l.renderOrder = 1; l.frustumCulled = m.frustumCulled; q.add(l); }
  b.add(q); return q;
}
/* puts on what a character wears; it must stand at rest, as it is made. Gives back its own piece, or null when that is part of the model or
   left off; the others are in C.acc */
export function putOn(C, o = {}) {
  const on = wearing(C.id, o.look), P = PIECES[C.id], to = dyeOf(C.id, o.look);
  const put = (key, P, hex) => { const q = piece(C, key, P, hex, o); q.userData.place = P.place || P.spot; return q; };      // its place, for a game that brings clothes of its own
  C.acc = on.acc.map(a => put(a.key, a.P, a.hex));
  if (!on.own && !P) C.mesh.geometry = bare(C.mesh.geometry, C.id);
  return on.own && P ? put(C.id, P, to && to.hex) : null;
}
