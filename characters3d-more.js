/* 13 Pages: the accessories a character can get in My house, in 3D (v2.359.0). Two for each of the ten, after the owner's
   twenty pictures (avatars/wear/). Fetched by characters3d-own.js only when somebody wears one, so nobody waits for them.
   place: where it sits (shells.js, ACC): one for each place. spot: which clothes in Impostor it makes way for.
   dyes: the colours that change with a colour from My house, the first is the middle one; everything else keeps its own.
   Like characters3d.js, this file is never told who the impostor is. */
import * as THREE from './vendor/three-0.160.0.module.min.js';
import { Model, Frame, SKIN, dark, at } from './characters3d-own.js?v=11';

const TAU = Math.PI * 2, D = Math.PI / 180, V = (x, y, z) => new THREE.Vector3(x, y, z);
const mix = (a, b, t) => a + (b - a) * t, clamp = (x, a = 0, b = 1) => Math.min(b, Math.max(a, x)), soft = (a, b, x) => { const t = clamp((x - a) / (b - a)); return t * t * (3 - 2 * t); };
const side = a => Math.abs(((a + 180) % 360 + 360) % 360 - 180);      // degrees from the front, either way

/* necks and heads, measured like those in characters3d-own.js */
const MORE_SKIN = {
  lumiN: { c: [0,1.04,0.02], tilt: 0, roll: 0, half: true, y: [-0.24,-0.2,-0.16,-0.12,-0.08,-0.04,0,0.04], rows: [
    [310,315,323,333,343,349,351,339,336,375,457,493,495,524,550,556,556,557,557],
    [283,286,293,304,316,323,325,325,330,492,495,484,487,507,537,542,543,544,544],
    [265,277,287,296,306,312,308,308,308,320,394,467,469,484,520,526,527,528,528],
    [237,251,259,269,281,292,292,290,364,401,419,437,441,458,497,505,507,480,479],
    [201,216,223,233,246,260,269,271,342,377,395,412,419,420,462,479,481,481,482],
    [160,176,183,192,204,217,229,237,259,288,316,376,385,372,415,443,450,455,454],
    [149,152,149,150,153,155,158,162,165,171,267,320,340,339,333,376,413,417,417],
    [193,193,188,184,178,174,173,176,176,179,190,247,287,291,279,299,321,346,348]] },
  lumiH: { c: [0,1.76,-0.02], tilt: -0.34, roll: 0, half: true, y: [-0.16,-0.12,-0.08,-0.04,0,0.04,0.08,0.12,0.16,0.2], rows: [
    [319,322,330,344,371,391,395,412,436,460,486,513,539,562,579,588,595,598,598],
    [308,311,319,330,346,364,383,405,428,453,480,504,531,554,572,584,591,593,594],
    [293,297,304,316,331,349,372,394,417,443,469,495,521,543,561,576,583,587,588],
    [274,278,286,297,313,332,355,380,404,430,454,481,505,529,548,562,571,576,577],
    [251,254,262,274,290,311,334,360,384,410,437,462,487,510,531,545,555,560,561],
    [224,228,235,247,264,284,308,335,361,387,413,439,464,486,507,522,533,539,541],
    [194,196,203,214,230,250,274,303,330,357,383,407,432,454,474,491,503,509,510],
    [158,160,166,177,192,211,236,263,292,319,343,369,391,411,432,449,460,466,468],
    [116,118,123,131,143,162,186,210,241,269,293,316,338,356,374,388,399,406,406],
    [69,71,74,77,88,99,117,143,170,194,219,241,260,276,291,302,311,317,318]] },
  wommyH: { c: [0,1.7,0], tilt: -0.4, roll: 0, half: true, y: [-0.12,-0.08,-0.04,0,0.04,0.08,0.12,0.16,0.2], rows: [
    [258,263,272,285,307,334,366,402,444,484,523,564,598,622,638,645,646,646,644],
    [251,255,265,278,298,326,357,392,431,469,510,547,581,605,618,625,627,626,624],
    [239,243,251,267,286,308,340,377,410,452,489,528,559,582,597,602,603,603,601],
    [221,226,233,246,265,291,322,355,390,427,465,501,532,556,570,575,576,576,574],
    [199,202,211,224,241,265,293,326,360,398,434,470,499,521,535,542,545,544,543],
    [168,172,179,190,207,229,257,290,322,328,414,447,460,479,494,502,504,504,503],
    [133,135,141,149,164,183,210,239,269,274,307,374,441,428,443,452,455,456,455],
    [85,87,90,96,106,118,137,161,193,248,330,358,385,364,373,384,389,390,389],
    [1,1,1,1,1,2,2,4,6,22,300,225,281,209,243,256,270,276,276]] },
  sunnyN: { c: [0,0.74,0], tilt: 0, roll: 0, half: true, y: [-0.24,-0.2,-0.16,-0.12,-0.08,-0.04,0,0.04], rows: [
    [281,281,281,280,279,278,303,359,375,379,379,373,354,228,224,225,227,229,228],
    [271,270,270,269,267,265,287,350,366,371,371,365,346,222,217,214,214,214,214],
    [257,257,256,255,253,250,246,334,351,357,357,352,333,214,210,207,205,204,203],
    [241,241,240,239,237,234,231,303,329,336,336,331,308,206,203,200,199,197,197],
    [222,221,221,220,219,218,216,214,291,305,306,297,200,197,195,193,191,190,190],
    [199,199,199,199,199,198,198,197,196,194,192,190,188,185,184,182,181,180,179],
    [182,182,181,179,179,177,177,177,176,176,175,174,172,171,169,167,165,164,164],
    [232,233,235,237,238,239,239,237,235,231,229,226,223,220,215,211,207,204,202]] },
  rooN: { c: [0,1.08,0.05], tilt: 0, roll: 0, half: true, y: [-0.28,-0.24,-0.2,-0.16,-0.12,-0.08,-0.04,0,0.04], rows: [
    [250,250,247,242,236,231,228,234,251,254,238,234,228,234,240,245,250,253,253],
    [247,246,244,239,233,227,224,241,219,220,220,230,217,220,224,228,233,234,234],
    [241,240,238,234,228,223,220,217,214,213,212,211,207,208,210,212,215,215,216],
    [234,234,231,227,222,217,216,209,206,204,203,203,202,196,197,197,198,199,199],
    [224,224,223,219,215,211,212,203,199,197,196,195,194,185,185,184,184,184,184],
    [213,212,211,209,206,202,202,205,198,195,193,191,180,175,173,172,173,170,170],
    [199,200,199,197,195,193,190,188,190,189,183,174,169,166,163,161,162,158,158],
    [186,188,187,186,184,182,180,179,177,172,168,164,161,157,155,151,149,148,147],
    [267,267,252,211,188,179,176,172,168,166,162,157,154,150,146,142,140,139,138]] },
  wallyN: { c: [0,0.95,0], tilt: 0, roll: 0, half: true, y: [-0.24,-0.2,-0.16,-0.12,-0.08,-0.04,0,0.04], rows: [
    [318,318,319,318,318,318,318,319,319,323,325,321,320,320,321,321,322,322,322],
    [313,313,312,312,311,309,308,307,312,314,315,316,307,307,308,309,310,310,310],
    [305,305,304,302,301,299,297,295,306,304,303,302,301,293,294,295,295,296,296],
    [295,295,294,292,290,287,285,282,293,290,289,288,287,278,279,280,281,281,281],
    [283,282,281,279,276,274,271,268,276,274,273,272,271,264,264,265,265,266,266],
    [269,269,266,265,261,258,255,252,257,255,254,254,253,248,248,249,250,251,251],
    [286,285,277,269,255,247,240,237,233,236,236,234,231,233,231,234,234,235,235],
    [359,359,359,343,311,282,266,257,247,240,236,231,228,225,224,224,222,223,223]] },
  wallyH: { c: [0,1.52,0], tilt: -0.36, roll: 0, half: true, y: [-0.08,-0.04,0,0.04,0.08,0.12,0.16,0.2], rows: [
    [318,319,324,330,339,349,358,368,378,388,398,406,413,417,419,419,418,418,417],
    [306,308,313,319,327,336,346,356,366,374,382,389,395,400,402,403,403,403,402],
    [290,292,297,303,312,321,330,340,349,357,364,370,375,379,382,383,384,384,384],
    [270,272,277,284,292,301,311,321,329,335,341,345,355,357,355,357,358,359,359],
    [246,249,254,260,268,277,286,294,301,307,303,310,348,349,324,325,326,327,327],
    [217,219,224,230,239,247,255,262,267,260,268,330,320,310,288,285,285,285,286],
    [183,185,188,194,202,208,215,225,243,254,287,331,274,233,229,229,230,229,230],
    [142,143,146,149,152,156,157,169,210,200,189,217,149,146,146,144,143,143,142]] },
  maggieN: { c: [0,1.24,0.08], tilt: 0.1, roll: 0, half: true, y: [-0.24,-0.2,-0.16,-0.12,-0.08,-0.04,0,0.04,0.08], rows: [
    [499,497,491,479,464,448,431,416,402,390,379,371,365,361,358,357,356,356,356],
    [495,494,487,476,461,445,428,412,397,386,376,368,362,357,355,353,353,352,352],
    [490,488,481,470,455,439,422,407,392,381,371,363,357,353,350,349,348,348,348],
    [479,478,471,460,446,430,414,399,386,374,364,357,352,348,345,343,342,342,342],
    [464,463,457,446,433,418,403,389,377,367,358,351,346,342,339,338,336,336,336],
    [445,444,438,429,417,404,391,378,368,359,351,345,340,336,333,332,330,330,329],
    [422,421,417,409,399,388,377,366,357,350,343,337,333,330,328,326,325,325,324],
    [397,396,392,387,379,371,363,356,349,344,339,335,332,329,327,325,324,324,323],
    [387,386,383,380,375,369,364,358,353,349,344,340,335,331,328,326,324,322,322]] },
};
const F = id => new Frame(SKIN[id] || MORE_SKIN[id]);

/* ---------- small parts ---------- */
/* a cord, a ribbon or a roll that follows the skin. y, out, r, h: numbers or functions of the angle; colour: one, or a function of the angle */
const val = (x, a) => typeof x === 'function' ? x(a) : x;
function loop(M, f, { y = 0, out = 0, r = .012, h = 0, c, g = 0, n = M.light ? 30 : 60, k = M.light ? 5 : 8, from = 0, to = 360 }) {
  const w = from !== 0 || to !== 360, G = [], idx = [], cols = [], m = w ? n + 1 : n;
  for (let i = 0; i < m; i++) { const a = mix(from, to, i / n), Y = val(y, a), O = val(out, a), R = val(r, a), H = val(h, a) || R; for (let j = 0; j < k; j++) { const t = j / k * TAU, hy = Y + Math.sin(t) * H; G.push(f.p(a, f.r(a, Y) + O + Math.cos(t) * R, hy)); cols.push(val(c, a)); } }
  for (let i = 0; i < n; i++) for (let j = 0; j < k; j++) { const p = i * k + j, q = i * k + (j + 1) % k, s = ((i + 1) % m) * k + j, t = ((i + 1) % m) * k + (j + 1) % k; idx.push(p, q, s, q, t, s); }
  const geo = new THREE.BufferGeometry(); geo.setAttribute('position', new THREE.Float32BufferAttribute(G.flatMap(p => [p.x, p.y, p.z]), 3)); geo.setIndex(idx.map((_, i) => idx[i - i % 3 + [0, 2, 1][i % 3]])); geo.computeVertexNormals();
  if (typeof c !== 'function') return M.geo(geo, null, c, g);
  const N = geo.toNonIndexed(), q = cols.map(x => new THREE.Color(x)); return M.geo(N, null, i => q[Math.min(Math.floor(i / 6 / k), n - 1) * k], g);      // stripes with a clean edge
}
/* where something stands on the skin and which way it looks: +z away from the skin, y up */
const on = (f, a, y, out = 0, o = {}) => at(f.p(a, f.r(a, y) + out, y), a * D + (o.yaw || 0) * D, (o.up || 0) * D, (o.roll || 0) * D, o.s || 1);
const T = (x, y, z) => new THREE.Matrix4().makeTranslation(x, y, z), RZ = a => new THREE.Matrix4().makeRotationZ(a), RX = a => new THREE.Matrix4().makeRotationX(a), RY = a => new THREE.Matrix4().makeRotationY(a), S3 = (x, y, z) => new THREE.Matrix4().makeScale(x, y, z);
const mul = (...m) => m.reduce((a, b) => a.clone().multiply(b));
const ball = (M, m, r, c, g = 0, q = 1) => M.geo(new THREE.SphereGeometry(r, Math.round((M.light ? 8 : 14) * q), Math.round((M.light ? 5 : 9) * q)), m, c, g);
/* one petal or leaf, a soft solid: from the middle outwards along +y. w: half its width, tip: how pointed, bend: how far the end curls up (+z), cup: how hollow */
function blade(M, m, len, w, c, { bend = 0, tip = .5, cup = .3, g = .06, d = .12, vein, q: sg = M.light ? [6, 4] : [10, 7] } = {}) {
  const G = new THREE.SphereGeometry(1, ...sg), p = G.attributes.position;
  for (let i = 0; i < p.count; i++) { let x = p.getX(i), y = p.getY(i), z = p.getZ(i); const t = (y + 1) / 2; x *= w * mix(1, 1 - tip * t * t * 1.4, 1) * mix(.75, 1, soft(0, .4, t)); p.setXYZ(i, x, len * t, z * w * d * 1.6 + bend * t * t + cup * x * x / w); }
  G.computeVertexNormals(); const q = new THREE.Color(c), v = vein && !M.light ? new THREE.Color(vein) : null; G.applyMatrix4(m);
  return M.geo(G, null, v ? i => (i % 11 === 3 || i % 11 === 8) ? v : q : c, g);
}
/* a flower with n petals and a yellow heart */
function flower(M, m, r, c, { n = 5, w = .56, core = '#f7c93b', cr = .2 } = {}) {
  for (let i = 0; i < n; i++) blade(M, mul(m, RZ(i / n * TAU), T(0, r * .06, 0)), r, r * w * .72, c, { tip: .0, bend: r * .12, cup: .25, q: M.light ? [5, 3] : [8, 5] });
  return ball(M, mul(m, T(0, 0, r * .12), S3(1, 1, .7)), r * cr, core, .1, .7);
}
const leaf = (M, m, len, w, c, o = {}) => blade(M, m, len, w, c, { tip: .62, g: .12, vein: dark(c, 1.3), ...o });

/* ---------- the pieces ---------- */
export const PIECES = {
  /* Lumi: pink and white flowers round the neck */
  'turtle-garland': { bone: 'chest', spot: 'neck', place: 'neck', dyes: ['#f0708f'], make(M) {
    const f = F('lumiN'), y = a => mix(-.055, .0, soft(20, 120, side(a))), out = a => mix(.035, .03, soft(60, 140, side(a))), n = M.light ? 12 : 14;
    loop(M, f, { y, out, r: .022, c: '#4d8f3e' });
    for (let i = 0; i < n; i++) { const a = (i + .5) / n * 360, m = on(f, a, y(a), out(a) + .03, { up: 16, roll: i * 40 });
      if (!M.light || i % 2) for (const s of [1, -1]) leaf(M, mul(on(f, a + s * 9, y(a) - .01, out(a) + .012, { up: 10 }), RZ((s > 0 ? -1 : 1) * 125 * D)), .10, .030, '#5aa845');
      flower(M, m, .098, i % 2 ? '#fff4ec' : '#f0708f', { cr: .2 }); }
  } },
  /* a round woven sun hat, tipped back a little, with a coral band */
  'turtle-sunhat': { bone: 'head', spot: 'head', place: 'head', dyes: ['#f0695a', '#c94f43'], make(M) {
    const f = F('lumiH'), c = '#e5bd72', d = '#c4974e', n = M.light ? 30 : 56, y0 = .015, base = a => f.r(a, y0) + .018;
    /* the brim leaves room for the hibiscus over the ear */
    const brim = (t, z = 0) => u => { const a = u * 360, w = mix(.235, .20, soft(30, 160, side(a))) * (1 - .94 * soft(46, 22, Math.abs(a - 85))) * t; return f.p(a, base(a) + w, y0 - w * .34 - .02 * t * t + z + .008 * t * Math.sin(a * 3 * D)); };
    const crown = (y, k) => u => { const a = u * 360; return f.p(a, Math.max(base(a) * k, y < .2 ? f.r(a, y) + .02 : 0), y); };
    const R = [[brim(0, -.012), d], [brim(1, -.012)], [brim(1.03, 0), d]]; for (const t of M.light ? [.96, .5] : [.98, .84, .7, .56, .42, .28, .14]) R.push([brim(t, .008), c], [brim(t - .015, .002), d]);
    R.push([brim(.02, .008), c], [crown(y0 + .012, 1.0), '#c94f43'], [crown(y0 + .018, 1.012), '#f0695a'], [crown(y0 + .075, .985), '#c94f43'], [crown(y0 + .08, .96), c]);
    const top = M.light ? [[.14, .90], [.22, .74], [.29, .45], [.31, .2]] : [[.12, .93], [.16, .87], [.20, .79], [.235, .69], [.265, .57], [.288, .43], [.303, .28], [.31, .13]];
    for (const [y, k] of top) R.push([crown(y, k), c], ...(M.light ? [] : [[crown(y + .006, k - .015), d]])); R.push([crown(.315, 0), c]);
    M.rows(R, n, true);
  } },
  /* Wommy: a gumnut, worn as a cap */
  'wombat-cap': { bone: 'head', spot: 'head', place: 'head', dyes: ['#7f946c', '#5f7250'], make(M) {
    const c = '#7f946c', d = '#5f7250', m = at(V(0, 1.80, -.015), 0, -4 * D, 0, 1), P = p => p.map(([r, y]) => new THREE.Vector2(r, y));
    M.geo(new THREE.LatheGeometry(P([[.001, .02], [.185, -.01], [.215, .005], [.222, .03], [.212, .052], [.196, .058], [.194, .10], [.182, .16], [.155, .215], [.112, .252], [.06, .270], [.036, .276]]), M.light ? 18 : 36), m, (i, p) => new THREE.Color(p.getY(i) < 1.795 ? d : c), .22);
    M.geo(new THREE.LatheGeometry(P([[.036, .27], [.03, .30], [.031, .345], [.042, .368], [.036, .378], [.001, .382]]), M.light ? 9 : 16), m, c, .15);
  } },
  /* a band with one warm lamp, for the burrow */
  'wombat-lamp': { bone: 'head', spot: 'head', place: 'head', dyes: ['#2fb7c6', '#1f8f9d'], make(M) {
    const f = F('wommyH'), c = '#2fb7c6', d = '#1f8f9d', n = M.light ? 30 : 48, y = .0, h = .036, Sx = (k, o) => u => { const a = u * 360; return f.p(a, f.r(a, y + h * k) + o, y + h * k); };
    M.rows([[Sx(-1, -.006), d], [Sx(-1, .013)], [Sx(-.82, .021), c], [Sx(0, .024)], [Sx(.82, .021), d], [Sx(1, .013)], [Sx(1, -.006)]], n, true);
    const m = on(f, 0, y, .015, { up: 12 }), L = p => p.map(([r, z]) => new THREE.Vector2(r, z)), up = mul(m, RX(Math.PI / 2)), sg = M.light ? 14 : 28;
    M.geo(new THREE.BoxGeometry(.15, .10, .03), mul(m, T(0, 0, .012)), '#33383f', .3);
    M.geo(new THREE.LatheGeometry(L([[.001, 0], [.082, 0], [.09, .02], [.09, .05], [.082, .066], [.068, .066], [.064, .052]]), sg), up, '#474d55', .55);
    M.geo(new THREE.LatheGeometry(L([[.066, .05], [.05, .062], [.026, .069], [.0001, .071]]), sg), up, '#ffe27a', .8);
    ball(M, mul(m, T(-.02, .022, .07), S3(1, 1, .3)), .014, '#fffbe0', .8, .6);
  } },
  /* Sunny: binoculars on a strap */
  'cockatoo-binoculars': { bone: 'chest', spot: 'neck', place: 'neck', dyes: ['#1f7f93', '#155f6f'], make(M) {
    const f = F('sunnyN'), c = '#1f7f93', d = '#155f6f', w = '#ecd9b4', low = a => mix(-.115, .0, soft(8, 100, side(a)));
    loop(M, f, { y: low, out: a => mix(.055, .016, soft(34, 74, side(a))), r: .008, h: .015, c: w });
    const m = mul(on(f, 0, -.15, .075, { up: -14 })), L = p => p.map(([r, z]) => new THREE.Vector2(r, z)), sg = M.light ? 12 : 24, face = RX(Math.PI / 2);
    for (const s of [1, -1]) { const q = mul(m, T(s * .062, 0, 0), RX(24 * D), face);
      M.geo(new THREE.LatheGeometry(L([[.001, -.09], [.036, -.09], [.04, -.084], [.04, -.06], [.034, -.056], [.036, -.03], [.05, .02], [.052, .03]]), sg), q, c, .4);
      M.geo(new THREE.LatheGeometry(L([[.052, .028], [.061, .032], [.062, .052], [.056, .06], [.046, .058], [.043, .046]]), sg), q, w, .25);
      M.geo(new THREE.LatheGeometry(L([[.045, .046], [.02, .052], [.0001, .054]]), sg), q, '#23313a', .9);
      ball(M, mul(q, T(-.014, .054, -.014), S3(1, .3, 1)), .009, '#dfeef2', .9, .6); }
    M.geo(new THREE.BoxGeometry(.055, .038, .085), mul(m, RX(24 * D), T(0, 0, -.025)), d, .35);
  } },
  /* a red raincoat, short, with a soft collar and two buttons */
  'cockatoo-raincoat': { bone: 'chest', spot: 'neck', place: 'body', alone: true, dyes: ['#d8322a', '#a8231d'], make(M) {
    const f = F('sunnyN'), c = '#d8322a', d = '#a8231d', n = M.light ? 32 : 60, bump = a => .045 * soft(50, 95, side(a)) * (1 - soft(125, 160, side(a)));
    const C = (y, o) => u => { const a = u * 360, open = 1 - soft(0, 7, side(a)), q = f.r(a, Math.max(y, -.24)); return f.p(a, q + o + bump(a) * clamp(-y / .16) * .5 + .004 * Math.sin(a * 6 * D) * clamp(-y / .2), y - .015 * open * clamp(-y / .1)); };
    const R = [[C(-.27, .012), d], [C(-.275, .040)], [C(-.262, .046), c]]; for (const [y, o] of M.light ? [[-.14, .038], [-.03, .024]] : [[-.22, .044], [-.17, .040], [-.12, .036], [-.075, .032], [-.035, .026]]) R.push([C(y, o)]); R.push([C(.0, .020)]);
    M.rows(R, n, true, .55);
    /* the collar lies open in front, a folded roll round the neck */
    const K = (t, o) => u => { const a = mix(8, 352, u), k = 1 - soft(0, 42, side(a)); return f.p(a, f.r(a, 0) + o, mix(.022, -.062 - .055 * k, t)); };
    M.rows([[K(.02, .004), d], [K(0, .030), c], [K(.2, .046)], [K(.5, .056)], [K(.82, .058)], [K(1, .050), d], [K(1, .034)]], n, false, .55);
    for (const y of [-.135, -.215]) { const m = on(f, 0, y, y < -.2 ? .047 : .04, { up: -6 }); M.geo(new THREE.CylinderGeometry(.024, .026, .014, M.light ? 10 : 18), mul(m, RX(Math.PI / 2)), '#f6e3b8', .5); if (!M.light) for (const s of [1, -1]) ball(M, mul(m, T(s * .007, 0, .008)), .0035, '#b89a62', 0, .5); }
  } },
  /* Koda: gum leaves between the ears, with a few small blossoms */
  'koala-crown': { bone: 'head', spot: 'head', place: 'head', dyes: ['#fff3da', '#f3d9a0'], make(M) {
    const f = F('koda'), y = a => mix(.085, .05, soft(40, 120, side(a))), g = ['#5f9a4a', '#4c8440', '#74ad58'];
    loop(M, f, { y, out: .012, r: .013, c: '#6b5a36' });
    const list = M.light ? [-62, -40, -20, 20, 40, 62, 165, 195] : [-72, -58, -45, -33, -21, -10, 10, 21, 33, 45, 58, 72, 150, 168, 186, 204];
    list.forEach((a, i) => { const k = a > 180 ? a - 360 : a, s = Math.sign(k) || 1, back = Math.abs(k) > 90; for (const [r, l, up] of M.light ? [[58, .22, 10]] : [[mix(28, 62, Math.abs(k) / 75), .22, 4], [mix(74, 116, Math.abs(k) / 75), .19, 20]]) leaf(M, mul(on(f, a, y(a), .02, { up: back ? 4 : up }), RZ((back ? s * (70 + r * .3) : -s * r) * D)), back ? l * .8 : l, .036, g[(i + (up > 8 ? 1 : 0)) % 3], { bend: .02 }); });
    for (const [a, h, r] of [[-6, .0, .036], [5.5, -.006, .042], [0, .044, .030]]) { const m = on(f, a, y(a) + h, .035); ball(M, m, r, '#fff3da'); if (!M.light) for (let i = 0; i < 12; i++) { const t = i * 2.4, q = Math.sqrt((i + .5) / 12) * r; ball(M, mul(m, T(Math.cos(t) * q, Math.sin(t) * q, Math.sqrt(Math.max(0, r * r - q * q)))), .006, '#f3d9a0', 0, .4); } }
  } },
  /* a knitted beanie with one big pompom */
  'koala-beanie': { bone: 'head', spot: 'head', place: 'head', through: { to: { ear: [[0, -.2, 0]] } }, dyes: ['#5ea6dc', '#3f83b8', '#79b9e8'], make(M) {
    const f = F('koda'), c = '#5ea6dc', d = '#3f83b8', e = '#79b9e8', n = M.light ? 36 : 96, rib = (a, k) => k * (M.light ? 0 : 1) * Math.cos(a * 32 * D);
    const S = (y, o, k = 1) => u => { const a = u * 360; return f.p(a, Math.max(f.r(a, y) * k + o, 0) + rib(a, .0045), y); };
    const R = [[S(-.055, -.002), d], [S(-.06, .022)], [S(-.045, .038), c], [S(0, .044)], [S(.045, .040)], [S(.055, .026), d], [S(.06, .018)]], P = (y, k) => u => { const a = u * 360; return f.p(a, (f.r(a, .06) + .02) * k + rib(a, .006 * k), y); };
    for (const [y, k] of M.light ? [[.14, .97], [.24, .82], [.32, .55], [.36, .2]] : [[.08, 1], [.13, .985], [.18, .94], [.23, .86], [.27, .765], [.305, .65], [.335, .50], [.355, .34], [.365, .18]]) R.push([P(y, k), c]); R.push([P(.368, 0)]);
    M.rows(R, n, true);
    const o = f.p(0, 0, .455), G = new THREE.IcosahedronGeometry(.13, M.light ? 2 : 4), p = G.attributes.position, H = new Map(); let s = 5;
    for (let i = 0; i < p.count; i++) { const q = V(p.getX(i), p.getY(i), p.getZ(i)), k = q.toArray().map(x => x.toFixed(3)).join(); if (!H.has(k)) { s = (s * 16807 + 11) % 2147483647; H.set(k, .90 + .2 * (s % 1000) / 1000); } q.multiplyScalar(H.get(k)); p.setXYZ(i, q.x, q.y, q.z); }
    G.computeVertexNormals(); M.geo(G, new THREE.Matrix4().setPosition(o), '#f2e3c9');
  } },
  /* Paddy: a flat straw boater with a plain ribbon */
  'platypus-boater': { bone: 'head', spot: 'head', place: 'head', through: { to: { ear: [[0, -.2, 0]] } }, dyes: ['#2456b8', '#183f8c'], make(M) {
    const m = at(V(0, 1.872, .0), 0, 12 * D, 0, 1), c = '#e8c07a', d = '#c99a52', L = p => p.map(([r, y]) => new THREE.Vector2(r, y)), n = M.light ? 26 : 52, oval = S3(1.06, 1, 1);
    const cols = (i, p, lo) => c, lathe = (P, col, g) => M.geo(new THREE.LatheGeometry(L(P), n), mul(m, oval), col, g);
    lathe([[.30, -.015], [.50, -.032], [.515, -.022], [.50, -.008]], d); lathe([[.50, -.010], [.42, .002], [.41, -.002], [.36, .006], [.345, .002], [.318, .008]], c); // as wide as the head asks for; the ears come through it
    lathe([[.318, .004], [.316, .02]], c); lathe([[.314, .012], [.323, .016], [.322, .088], [.312, .092]], '#2456b8'); lathe([[.313, .012], [.324, .014], [.324, .022]], '#183f8c');
    lathe([[.313, .086], [.311, .150], [.300, .163], [.25, .167], [.24, .163], [.17, .169], [.16, .165], [.08, .170], [.0001, .170]], c);
  } },
  /* one pink water lily on its two leaves, by the left ear */
  'platypus-lily': { bone: 'head', spot: 'ear', place: 'ear', alone: true, dyes: ['#f59bb0', '#e87a95'], make(M) {
    const m = at(V(.235, 1.905, .05), 24 * D, 58 * D, 0, 1.45), pad = (x, y, r, a) => M.geo(new THREE.CylinderGeometry(1, .96, 1, M.light ? 12 : 26, 1, false, a, TAU * .93), mul(m, T(x, y, -.008), RX(Math.PI / 2), S3(r, .012, r)), '#5b9b3f', .3);
    pad(-.105, .0, .115, .6); pad(.085, -.045, .115, 3.4);
    for (const [n, r, w, up, o, c] of M.light ? [[7, .15, .042, .35, 0, '#f59bb0'], [5, .11, .036, .9, .4, '#f59bb0']] : [[9, .165, .038, .22, 0, '#e87a95'], [8, .15, .038, .55, .5, '#f59bb0'], [7, .125, .034, .9, .1, '#f59bb0'], [5, .095, .030, 1.15, .5, '#f59bb0']])
      for (let i = 0; i < n; i++) blade(M, mul(m, RZ((i + o) / n * TAU), T(0, .014, .012), RX(up)), r, w, c, { tip: .6, cup: .5, bend: r * .1, g: .1 });
    const h = mul(m, T(0, 0, .035)); ball(M, h, .032, '#f3b62c', .05, .8); if (!M.light) for (let i = 0; i < 14; i++) { const t = i * 2.4, q = .034 * Math.sqrt((i + .5) / 14); M.geo(new THREE.CylinderGeometry(.0035, .004, .05, 5), mul(h, T(Math.cos(t) * q, Math.sin(t) * q, .035), RX(Math.PI / 2)), '#f8cf4e'); }
  } },
  /* Kiki: a striped scarf, one end always flying */
  'kookaburra-flyscarf': { bone: 'chest', spot: 'neck', place: 'neck', dyes: ['#5ea9dc'], make(M) {
    const f = F('kiki'), w = '#f5e6c8', b = '#5ea9dc', st = a => Math.floor(((a % 360) + 360) % 360 / 24) % 2 ? b : w, n = M.light ? 30 : 75;
    loop(M, f, { y: a => mix(-.085, .010, soft(10, 80, side(a))), out: .030, r: .036, h: .046, c: st, n, k: M.light ? 6 : 10 });
    loop(M, f, { y: a => mix(-.040, .048, soft(10, 80, side(a))), out: .022, r: .030, h: .03, c: a => st(a + 12), n, k: M.light ? 6 : 10 });
    /* the end: out to the side and back, wide and waving */
    const o = f.p(118, f.r(118, 0) + .03, .010), L = .42, P = (t, e, z) => { const k = mix(.035, .085, soft(0, .7, t)); return V(o.x + L * t * .92, o.y + .05 * Math.sin(t * 5) + .10 * t + e * k, o.z - .16 * t + .035 * Math.sin(t * 7 + 1) + z * (1 - .3 * t) - .012 * e * e); };
    const cuts = M.light ? 5 : 7; for (let i = 0; i < cuts; i++) { const a = i / cuts, e = (i + 1) / cuts, c = i % 2 ? w : b, q = z => k => u => { const t = mix(a, e, u); return P(t, k, z); }; M.rows([[q(.012)(-1), c], [q(-.012)(-1)], [q(-.014)(0)], [q(-.012)(1)], [q(.012)(1)], [q(.014)(0)], [q(.012)(-1)]], M.light ? 2 : 4, false); }
    for (let i = 0; i < (M.light ? 3 : 6); i++) { const e = mix(-.85, .85, i / (M.light ? 2 : 5)), p = P(1, e, 0), q = P(1.12, e * 1.06, 0); M.geo(new THREE.TubeGeometry(new THREE.LineCurve3(p, q), 1, .009, 5), null, w); }
    ball(M, at(V(o.x + .01, o.y, o.z), 60 * D, 0, 0, [1, 1.15, .9]), .058, w);
  } },
  /* a golden bell on a red ribbon */
  'kookaburra-bell': { bone: 'chest', spot: 'neck', place: 'neck', dyes: ['#cf3a24', '#a3260f'], make(M) {
    const f = F('kiki'), y = a => mix(-.080, .016, soft(5, 66, side(a)));
    loop(M, f, { y, out: .008, r: .009, h: .022, c: '#cf3a24' });
    const m = mul(on(f, 0, -.170, .062), S3(1.25, 1.25, 1.25)), g = '#e9ad2f', L = p => p.map(([r, q]) => new THREE.Vector2(r, q)), sg = M.light ? 14 : 28;
    M.geo(new THREE.LatheGeometry(L([[.0001, -.066], [.03, -.060], [.052, -.040], [.064, -.012], [.066, -.006], [.072, -.004], [.072, .006], [.066, .008], [.063, .016], [.048, .042], [.026, .058], [.0001, .063]]), sg), m, g, .75);
    M.geo(new THREE.TorusGeometry(.016, .006, 6, M.light ? 8 : 14), mul(m, T(0, .072, 0)), '#c98d1c', .7);
    M.geo(new THREE.BoxGeometry(.06, .008, .02), mul(m, T(0, -.030, .052), RX(.5)), '#7a4c0c', .1); ball(M, mul(m, T(0, -.030, .052)), .011, '#7a4c0c', .1, .7);
    ball(M, mul(m, T(-.024, .022, .050), S3(1, 1.5, .4)), .009, '#fff2c4', .9, .6);
  } },
  /* Roo: a wide bush hat; the ears come through the crown's sides */
  'kangaroo-bushhat': { bone: 'head', spot: 'head', place: 'head', through: {}, dyes: ['#2f6b45', '#204c31'], make(M) {
    const f = F('roo'), c = '#2f6b45', d = '#204c31', n = M.light ? 30 : 56, y0 = -.005, ear = a => soft(62, 92, side(a)) * (1 - soft(150, 175, side(a))), base = a => f.r(a, y0) + .018;
    const brim = (t, z = 0) => u => { const a = u * 360, w = mix(.225, .20, soft(0, 90, side(a))) * t; return f.p(a, base(a) + w, y0 - .035 * Math.sin(t * Math.PI * .5) + .05 * t * t * soft(35, 90, side(a)) * (1 - soft(120, 170, side(a))) + z); };
    const crown = (y, k) => u => { const a = u * 360; return f.p(a, base(a) * k * (1 - .10 * ear(a) * clamp(y / .15)), y - .035 * clamp((y - .16) / .08) * Math.exp(-Math.pow(side(a) / 40, 2)) ); };
    const R = [[brim(0, -.012), d], [brim(.5, -.012)], [brim(1, -.010)], [brim(1.03, .0)], [brim(.98, .010), c], [brim(.5, .008)], [brim(.06, .008)], [crown(.012, 1.02), '#e9dcb8'], [crown(.018, 1.035)], [crown(.062, 1.01)], [crown(.066, .985), c]];
    for (const [y, k] of M.light ? [[.14, .92], [.21, .78], [.235, .5]] : [[.10, .965], [.14, .925], [.18, .87], [.21, .79], [.23, .68], [.236, .5], [.232, .28]]) R.push([crown(y, k)]); R.push([crown(.23, 0)]);
    M.rows(R, n, true);
  } },
  /* a red bandana with white dots, its corner in front */
  'kangaroo-bandana': { bone: 'chest', spot: 'neck', place: 'neck', dyes: ['#c8281f', '#96190f'], make(M) {
    const f = F('rooN'), c = '#c8281f', d = '#96190f', n = M.light ? 36 : 66, low = a => mix(-.215, -.045, Math.pow(clamp(side(a) / 72), .8)), up = a => mix(-.005, .018, soft(20, 130, side(a)));
    const Sx = (t, o) => u => { const a = u * 360, h = mix(low(a), up(a), t), k = 1 - soft(60, 110, side(a)); return f.p(a, f.r(a, Math.max(h, -.24)) + o + k * (.012 * Math.sin(Math.PI * clamp(t * 1.1)) + .004 * Math.cos(t * 9)), h); };
    const R = [[Sx(0, .002), d], [Sx(0, .017)], [Sx(.06, .022), c]]; for (const t of M.light ? [.4, .75] : [.2, .34, .48, .62, .76, .88]) R.push([Sx(t, t > .7 ? .032 : .024)]); R.push([Sx(1, .024), d], [Sx(1, .002)]);
    M.rows(R, n, true);
    for (const [a, t] of M.light ? [[0, .22], [-12, .5], [12, .5], [-30, .5], [30, .5], [0, .75]] : [[0, .2], [-9, .42], [9, .42], [0, .62], [-19, .30], [19, .30], [-20, .62], [20, .62], [-31, .45], [31, .45], [-11, .84], [11, .84], [-34, .8], [34, .8], [-46, .55], [46, .55], [-58, .7], [58, .7]]) { const h = mix(low(a), up(a), t), k = .012 * Math.sin(Math.PI * clamp(t * 1.1)) + .004 * Math.cos(t * 9); M.geo(new THREE.CircleGeometry(M.light ? .013 : .0105, M.light ? 5 : 10), on(f, a, h, (t > .7 ? .032 : .024) + k + .003, { up: t > .7 ? 25 : -8 }), '#fff4e6'); }
    const o = on(f, 180, .0, .03); ball(M, mul(o, S3(1, .85, .8)), .038, c); for (const s of [1, -1]) blade(M, mul(o, T(s * .015, -.01, 0), RZ(s * (Math.PI - .5))), .13, .035, c, { tip: .3 });
  } },
  /* Wally: bottlebrush flowers and leaves between the ears */
  'wallaby-bottlebrush': { bone: 'head', spot: 'head', place: 'head', alone: true, dyes: ['#ee6a86', '#d84a69'], make(M) {
    const f = F('wallyH'), y = a => mix(.10, .085, soft(0, 60, side(a))), brush = (a, r, L, i0) => { const m = mul(on(f, a, y(a), -.01, { up: 12 }), RZ(-r * D)); let i = i0;
      M.geo(new THREE.CylinderGeometry(.030, .034, L, M.light ? 7 : 10), mul(m, T(0, L / 2, 0)), '#d84a69'); const N = M.light ? 22 : 64;
      for (let k = 0; k < N; k++) { i = (i * 16807 + 11) % 2147483647; const t = (k + .5) / N, an = k * 2.4, l = .062 * (.85 + .3 * (i % 100) / 100) * (t > .85 ? 1 - (t - .85) * 2.4 : 1), q = mul(m, T(0, L * t, 0), RY(an), RZ(-(1.15 - t * .75))); M.geo(new THREE.ConeGeometry(M.light ? .013 : .0072, l, M.light ? 3 : 4), mul(q, T(0, .02 + l / 2, 0)), '#ee6a86'); if (!M.light && k % 3 === 0) ball(M, mul(q, T(0, .022 + l, 0)), .0055, '#ffe08a', 0, .35); } };
    loop(M, f, { y, out: .004, r: .012, c: '#6b7a3a', from: -46, to: 46, n: 14 });
    for (const [a, r] of M.light ? [[-40, 62], [-20, 30], [0, 0], [20, -30], [40, -62]] : [[-48, 78], [-40, 55], [-27, 66], [-20, 20], [-8, 40], [8, -40], [20, -20], [27, -66], [40, -55], [48, -78], [-12, 85], [12, -85]]) leaf(M, mul(on(f, a, y(a) - .012, .016, { up: 14 }), RZ(r * D)), .15, .022, r % 2 ? '#5d7f35' : '#4c6c2c');
    brush(-29, -30, .14, 7); brush(-10, -10, .165, 19); brush(10, 10, .165, 31); brush(29, 30, .14, 43);
  } },
  /* a chain of daisies */
  'wallaby-daisy': { bone: 'chest', spot: 'neck', place: 'neck', dyes: ['#fffaf0'], make(M) {
    const f = F('wallyN'), y = a => mix(-.095, .0, soft(5, 130, side(a))), n = M.light ? 11 : 13;
    loop(M, f, { y, out: .012, r: .009, c: '#5f8f3d' });
    for (let i = 0; i < n; i++) { const a = i / n * 360, m = on(f, a, y(a), .028, { up: 10, roll: i * 25 }), k = M.light ? 6 : 9; for (let j = 0; j < k; j++) blade(M, mul(m, RZ(j / k * TAU), T(0, .010, 0)), .048, .0135, '#fffaf0', { tip: 0, bend: .004, cup: 0, q: M.light ? [4, 3] : [6, 4] }); ball(M, mul(m, T(0, 0, .006), S3(1, 1, .6)), .0185, '#f4c02e', 0, .8); }
  } },
  /* Maggie: a hat folded from a sheet of paper */
  'magpie-paperhat': { bone: 'head', spot: 'head', place: 'head', dyes: ['#a9cfe4', '#86b4cd', '#c3e0ef'], make(M) {
    const c = '#a9cfe4', d = '#86b4cd', e = '#c3e0ef', m = at(V(.01, 1.785, .115), 0, 8 * D, -5 * D, 1), W = .355, Z = .275, tri = (p, col) => { const G = new THREE.BufferGeometry(); G.setAttribute('position', new THREE.Float32BufferAttribute(p.flat(), 3)); G.computeVertexNormals(); M.geo(G, m, col, .02); };
    const ring = (h, k, o = 0) => { const L = []; for (let i = 0; i < 28; i++) { const t = i / 28 * TAU, s = Math.sin(t), q = Math.cos(t); L.push([Math.sign(s) * Math.pow(Math.abs(s), .92) * (W * k + o), h, Math.sign(q) * Math.pow(Math.abs(q), .92) * (Z * k + o) * (1 - .30 * Math.pow(Math.abs(s), 3))]); } return L; };
    const wall = (A, B, col) => { for (let i = 0; i < 28; i++) { const j = (i + 1) % 28; tri([A[i], A[j], B[j], A[i], B[j], B[i]], typeof col === 'function' ? col(i) : col); } };
    const lo = ring(-.045, 1, .012), hi = ring(.125, .985, .030), inn = ring(.125, .985, .010), sh = i => i < 7 || i > 20 ? (i % 14 < 7 ? c : e) : d;
    wall(lo, hi, sh); wall(hi, inn, e); wall(ring(-.045, 1, -.012), lo, d);
    /* the peak: a ridge from side to side, two faces folded to a point */
    const top = [0, .50, 0], ridge = inn.map(([x, , z], i) => { return [x * .5, .315, z * .46]; });
    wall(inn.map(([x, h, z]) => [x, h - .03, z]), ridge, sh); for (let i = 0; i < 28; i++) { const j = (i + 1) % 28; tri([ridge[i], ridge[j], top], sh(i)); }
    /* the fold down the middle, and in the brim */
    for (const [A, B] of [[[0, .118, Z + .036], [0, -.045, Z + .018]], [[0, .13, Z * .98], [0, .49, .012]]]) M.geo(new THREE.TubeGeometry(new THREE.LineCurve3(V(...A), V(...B)), 1, .0035, 4), m, d);
  } },
  /* a long striped scarf, tied in front */
  'magpie-scarf': { bone: 'chest', spot: 'neck', place: 'neck', dyes: ['#dfa02a'], make(M) {
    const f = F('maggieN'), w = '#f3e6cb', b = '#dfa02a', st = a => Math.floor(((a % 360) + 372) % 360 / 24) % 2 ? b : w, n = M.light ? 30 : 75, k = M.light ? 6 : 10;
    loop(M, f, { y: a => mix(-.075, -.01, soft(10, 130, side(a))), out: .030, r: .038, h: .055, c: st, n, k }); loop(M, f, { y: a => mix(-.015, .035, soft(10, 130, side(a))), out: .024, r: .032, h: .036, c: a => st(a + 12), n, k });
    for (const [a, tl, L, z] of [[-7, -8, .30, .050], [6, 6, .40, .068]]) { const N = M.light ? 5 : 7, m = mul(on(f, a, -.075, z), RZ(tl * D)), P = (t, e, q) => V(e * mix(.048, .066, t), -L * t, q + .010 * Math.sin(t * 6) - .10 * t * t * .35 - .008 * e * e).applyMatrix4(m);
      for (let i = 0; i < N; i++) { const r = (e, q) => u => P(mix(i / N, (i + 1) / N, u), e, q), c = (i + (a > 0 ? 1 : 0)) % 2 ? w : b; M.rows([[r(-1, .010), c], [r(0, .016)], [r(1, .010)], [r(1, -.010)], [r(0, -.012)], [r(-1, -.010)], [r(-1, .010)]], 2, false); }
      for (let i = 0; i < (M.light ? 3 : 6); i++) { const e = mix(-.85, .85, i / (M.light ? 2 : 5)); M.geo(new THREE.TubeGeometry(new THREE.LineCurve3(P(.99, e, 0), P(1.09, e, .004)), 1, .008, 5), null, w); } }
    ball(M, mul(on(f, 1, -.062, .062), S3(1.1, 1, .75)), .066, b);
  } },
  /* Finn: shells on a cord */
  'dolphin-necklace': { bone: 'chest', spot: 'neck', place: 'neck', dyes: ['#f2938a', '#d8736b'], make(M) {
    const f = F('finn'), y = a => mix(-.088, .070, Math.pow(Math.sin(clamp(side(a) / 84) * Math.PI / 2), 1.25)), out = a => .009 + .014 * soft(60, 84, side(a)) * (1 - soft(104, 126, side(a)));
    loop(M, f, { y, out, r: .0095, c: '#f0e2c4' });
    const shell = (m, r) => { const K = 6, nx = M.light ? 12 : 36, P = (t, u, b = 1) => { const an = mix(-1.18, 1.18, u), w = Math.cos(u * K * TAU), q = r * 1.5 * t * (1 + .022 * w) * (1 - .10 * Math.pow(u * 2 - 1, 2)); return V(Math.sin(an) * q * .80, r * .62 - Math.cos(an) * q, b * (.42 * r * Math.sin(Math.PI * Math.pow(t, .85) * .94) * (1 - .55 * Math.pow(u * 2 - 1, 2)) + .035 * r * t * w)).applyMatrix4(m); };
      M.rows([[u => P(1, u, -.1), '#d8736b'], [u => P(1, u)], ...(M.light ? [.7, .35] : [.94, .8, .64, .48, .32, .16]).map((t, i) => [u => P(t, u), i ? undefined : '#f2938a']), [u => P(.02, u)]].reverse().map(([q, c], i, A) => [q, i ? c : '#f2938a']), nx, false, .28);
      for (const s of [1, -1]) ball(M, mul(m, T(s * r * .20, r * .56, .006), S3(1.4, .8, .6)), r * .17, '#d8736b', .2, .7); };
    for (const [a, r] of [[0, .098], [-24, .060], [24, .060], [-43, .046], [43, .046]]) shell(on(f, a, y(a) - r * .50, .016, { up: -4, roll: a * .5 }), r);
    for (const a of [12, 34, 52, 60, 68]) for (const s of [1, -1]) ball(M, on(f, s * a, y(a), out(a) + .004), .0165, '#fff3dc', .5, .8); // beads between them
  } },
  /* a little swim ring round the neck */
  'dolphin-ring': { bone: 'chest', spot: 'neck', place: 'neck', dyes: ['#e2342b'], make(M) {
    const n = M.light ? 24 : 48, k = M.light ? 8 : 16, o = V(0, .935, .025), P = (a, t) => { const R = .335 + .085 * Math.cos(t); return V(Math.sin(a) * R, .075 * Math.sin(t), Math.cos(a) * R * 1.03).applyAxisAngle(V(1, 0, 0), 7 * D).add(o); };
    for (let i = 0; i < 12; i++) { const c = i % 2 ? '#e2342b' : '#fbf7f0', N = n / 12; M.rows(Array.from({ length: N + 1 }, (_, j) => [u => P((i + j / N - .5) / 12 * TAU, -u * TAU), c]), k, true, .55); }
    M.geo(new THREE.CylinderGeometry(.013, .016, .026, 8), new THREE.Matrix4().setPosition(P(2.5, 1.2)), '#fbf7f0', .4);
  } }
};
