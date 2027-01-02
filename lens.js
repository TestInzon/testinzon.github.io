/* lens.js: depth for our 3D films: a lens that sees one distance sharp and lets the rest grow soft, the more the farther away it is.
   The owner, 26 Dec 2026: "introduce blur, fog, and shadows to create depth. goes for all maps and scenes".
   The owner, 28 Dec 2026: "ensure the distance blurs more when things are far away and less when things are closer. [...] it should be a
   gradiented blur", not "one setting of blur".
     const eye = lens(gl)              one for each film; costs nothing until it is used
     eye.draw(scene, cam, look)        in place of gl.render(scene, cam). look = null: everything sharp, drawn as before; or
        { from, to,                    all that is between these two distances (metres from the lens) stays perfectly sharp
          open,                        how wide the lens is open: a small number keeps even the farthest things only a little soft
          wall,                        where the place ends, if that is close behind `to`: then the wall gets all that this lens gives
          still: true,                 one picture to keep (a photo): with the lens on any device, however slow
          clear: true,                 the open sky, where nothing was drawn into the depth, stays sharp: it is soft by itself, and stars and the moon's face were gone (the owner's picture, 30 Dec 2026)
        near: true }                 things nearer than `from` grow soft too (only where nothing near has to be read)
     eye.ready()                       its shaders begun before its first picture (TPGL.built says when they are there)
     eye.off = true                    from now on always sharp: the first thing a slow device gives up
     eye.resize(), eye.dispose()
   How soft something behind is: softness(look, its distance), a share of the picture's height. It begins at nothing right behind `to` and
   grows without a step: a third of the way at 1.5 x `to`, half at 2 x, three quarters at 4 x, and it never quite arrives. That is how real
   glass does it, and on a floor that runs away from the lens it is the same step more for every line of the picture. Only the very
   farthest comes near MOST; so nothing stands at one strength (before v2.694.0 everything a metre or two behind the faces did).
   A wide view over a country stays sharp by itself (blurred, it would look like a toy); there the haze makes the depth.
   How it is drawn: five pictures in a row, from sharp to MOST, each about twice as soft as the one before (the soft ones at a quarter and
   an eighth of the width). The last pass takes for each dot the two between which it lies, and mixes them so that the width comes out right.
   What it costs: about 5 looks-up a dot, as before. Limits and numbers: 13pages/depth-check.md; the check: tests/blur.mjs */
import { THREE } from './podium3d-kit.js?v=2';
export const MOST = .018;   // how wide the farthest thing of all spreads, as a share of the picture's height
const LOW = .33, HIGH = .6, NEAR = .011;   // the two soft pictures between the first and the last, as a share of MOST; and how wide what is too near spreads
/* what the farthest thing gets: as much as real glass gives there, but never more than MOST; and how much of the way it is to the end */
const most = ({ to, open, wall }) => { const all = wall > to ? 1 - to / wall : 1; return Math.min(open / Math.max(.01, to) * all, MOST) / all; };
export const softness = (look, d) => d > look.to ? Math.min(MOST, most(look) * (1 - look.to / d)) : 0;
const VERT = 'varying vec2 u; void main(){ u = position.xy * .5 + .5; gl_Position = vec4(position.xy, 0., 1.); }';
const DIST = `uniform sampler2D deep; uniform vec4 z; uniform float far, wide;   // z: near, far, from, to
  float dist(vec2 p){ float d = texture2D(deep, p).r; return z.x * z.y / (z.y - d * (z.y - z.x)); }
  float behind(float d){ return clamp(far * (1. - z.w / d), 0., 1.); }             // 0 sharp ... 1 as soft as MOST
  float counts(float s){ s = clamp(s / ${LOW}, 0., 1.); return max(s * s, .004); }  // how much a point tells in the soft pictures: hardly anything while it is nearly sharp, or it would glow
  float before(float d){ return clamp(wide * (1. / d - 1. / z.z), 0., 1.); }       // what is nearer than \`from\`
`;
export function lens(gl, marks = false /* does the scene use the stencil, as the village's boats do (boat3d.js, Lids)? */) {
  let sharp = null, A = null, B = null, C = null, M = null, G = null, D = null, E = null, N = null, w = 0, h = 0; const v = new THREE.Vector2(), S = new THREE.Scene(), cam = new THREE.Camera(), quad = new THREE.Mesh(new THREE.BufferGeometry()); S.add(quad); quad.frustumCulled = false;
  quad.geometry.setAttribute('position', new THREE.BufferAttribute(new Float32Array([-1, -1, 0, 3, -1, 0, -1, 3, 0]), 3));
  const U = { map: { value: null }, deep: { value: null }, z: { value: new THREE.Vector4() }, far: { value: 0 }, wide: { value: 0 }, one: { value: 0 }, tap: { value: 0 }, px: { value: new THREE.Vector2() }, side: { value: 0 }, b0: { value: null }, b1: { value: null }, b2: { value: null }, b3: { value: null }, ab: { value: null }, fr: { value: null }, hasNear: { value: 0 }, open_: { value: 0 } };
  const mat = (f, uniforms) => new THREE.ShaderMaterial({ uniforms, vertexShader: VERT, fragmentShader: 'varying vec2 u;\n' + f, depthTest: false, depthWrite: false, toneMapped: false });
  /* small: each point counts only as much as it is out of focus, so that nothing sharp glows into what is soft */
  const down = mat(DIST + `uniform sampler2D map; uniform vec2 px; uniform float side; void main(){ vec4 o = vec4(0.); for (int i = 0; i < 4; i++) { vec2 p = u + vec2(i < 2 ? -1.5 : 1.5, i == 0 || i == 2 ? -1.5 : 1.5) * px; float d = dist(p), s = side < 0. ? counts(behind(d)) : before(d); o += vec4(texture2D(map, p).rgb * s, s); } gl_FragColor = o * .25; }`, U);
  /* how soft it is round about, sharp things left out. Where a lamp or a wire hangs before something farther away, the softness then goes over from one to the
     other; by its own distance alone each dot of the edge would change at once, and the edge would stand there sharp */
  const about = mat(DIST + `uniform vec2 px; void main(){ vec2 o = vec2(0.); for (int i = 0; i < 4; i++) { float s = behind(dist(u + vec2(i < 2 ? -1. : 1., i == 0 || i == 2 ? -1. : 1.) * px)), k = counts(s); o += vec2(s * k, k); } gl_FragColor = vec4(o * .25, 0., 1.); }`, U);
  const blur = mat(`uniform sampler2D map; uniform vec2 px; void main(){ vec4 o = texture2D(map, u) * .204; o += (texture2D(map, u + px * 1.41) + texture2D(map, u - px * 1.41)) * .304; o += (texture2D(map, u + px * 3.29) + texture2D(map, u - px * 3.29)) * .094; gl_FragColor = o; }`, { map: { value: null }, px: { value: new THREE.Vector2() } });
  /* two pictures of widths a and b mixed by the squares of the widths look like one of the width between them */
  const last = mat(DIST + `uniform sampler2D map, b0, b1, b2, b3, ab, fr; uniform float hasNear, one, tap, open_; uniform vec2 px; vec3 of(vec4 b, vec3 c){ return b.a > .001 ? b.rgb / b.a : c; } float way(float s, float a, float b){ return clamp((s * s - a * a) / (b * b - a * a), 0., 1.); }
    /* open sky all round this dot, as far as anything soft before it spreads */ float air(){ if (open_ < .5 || texture2D(deep, u).r < 1.) return 0.; float k = 1.; for (int i = 0; i < 8; i++) { float a = float(i) * .7854; k = min(k, step(1., texture2D(deep, u + vec2(cos(a) * px.x / px.y, sin(a)) * (i / 2 * 2 == i ? .013 : .007)).r)); } return k; }
    void main(){ vec4 c = texture2D(map, u); float s = behind(dist(u)); if (air() > .5) s = 0.; else if (s > .002) { vec2 a = texture2D(ab, u).rg; float m = a.x / a.y; s = mix(min(s, m), m, smoothstep(.12, .4, s)); }
      if (s > ${HIGH}) c.rgb = mix(of(texture2D(b2, u), c.rgb), of(texture2D(b3, u), c.rgb), way(s, ${HIGH}, 1.));
      else if (s > ${LOW}) c.rgb = mix(of(texture2D(b1, u), c.rgb), of(texture2D(b2, u), c.rgb), way(s, ${LOW}, ${HIGH}));
      else if (s > .002) { vec2 q = px * tap; vec3 l = of(texture2D(b0, u + q) + texture2D(b0, u - q) + texture2D(b0, u + vec2(q.x, -q.y)) + texture2D(b0, u + vec2(-q.x, q.y)), c.rgb); c.rgb = s < one ? mix(c.rgb, l, way(s, 0., one)) : mix(l, of(texture2D(b1, u), c.rgb), way(s, one, ${LOW})); }
      if (hasNear > .5) { vec4 n = texture2D(fr, u); if (n.a > .002) c.rgb = mix(c.rgb, n.rgb / n.a, smoothstep(.04, .55, n.a)); } gl_FragColor = vec4(c.rgb, 1.); }`, U);
  const small = (n, format = THREE.RGBAFormat) => new THREE.WebGLRenderTarget(Math.max(2, w >> n), Math.max(2, h >> n), { type: THREE.HalfFloatType, format, depthBuffer: false });
  function sizes() {
    gl.getDrawingBufferSize(v); if (sharp && v.x === w && v.y === h) return; drop(); w = v.x; h = v.y;
    sharp = new THREE.WebGLRenderTarget(w, h, { samples: 4, stencilBuffer: marks, depthTexture: marks ? new THREE.DepthTexture(w, h, THREE.UnsignedInt248Type, undefined, undefined, undefined, undefined, undefined, undefined, THREE.DepthStencilFormat) : new THREE.DepthTexture(w, h, THREE.UnsignedIntType), colorSpace: THREE.SRGBColorSpace, minFilter: THREE.NearestFilter, magFilter: THREE.NearestFilter /* each colour with its own distance: a mixture at an edge would glow */ }); sharp.isXRRenderTarget = true; sharp.texture.internalFormat = 'RGBA8';   // it keeps the finished colours, just as the screen does
    A = small(2); B = small(2); M = small(2); G = small(3); D = small(3); E = small(3); N = small(3);
  }
  function drop() { for (const r of [sharp, A, B, C, M, G, D, E, N]) if (r) { if (r.depthTexture) r.depthTexture.dispose(); r.dispose(); } sharp = A = B = C = M = G = D = E = N = null; w = h = 0; }
  const pass = (m, to) => { quad.material = m; gl.setRenderTarget(to); gl.render(S, cam); };
  /* softens `from` by the width s (a share of the height) and leaves it in `to`; 1.8: how wide the five looks-up of blur are, in steps */
  function soften(from, tmp, to, s) { const k = s / 1.8; blur.uniforms.map.value = from.texture; blur.uniforms.px.value.set(k * h / w, 0); pass(blur, tmp); blur.uniforms.map.value = tmp.texture; blur.uniforms.px.value.set(0, k); pass(blur, to); }
  /* a device that can't keep up gives the softness up (TPGL.eased, app-common.js): it fades within a second, and only then the pass is left out */
  let faint = 0, faintAt = 0; const easy = () => { const T = globalThis.TPGL, e = !!(T && T.eased) && T.eased() >= 4, t = performance.now(); const by = Math.min(.1, (t - faintAt) / 1000); faint = !faintAt ? +e : e ? Math.min(1, faint + by) : Math.max(0, faint - by); faintAt = t; return 1 - faint; };
  const me = { off: false,
    draw(scene, c, look) {
      const k = look && look.still ? 1 : easy(); if (!look || me.off || !(look.open * k > 0)) { gl.render(scene, c); return; }
      sizes(); const auto = gl.shadowMap.autoUpdate; gl.setRenderTarget(sharp); gl.clear(); gl.render(scene, c); gl.shadowMap.autoUpdate = false;
      U.map.value = sharp.texture; U.deep.value = sharp.depthTexture; const to = Math.max(look.from + .01, look.to), low = LOW * MOST, high = HIGH * MOST, tiny = Math.min(3 / h, low * .8), more = (a, b, own) => Math.sqrt(Math.max(0, b * b - a * a - (own / h) ** 2));   // 3 dots: as wide as a quarter picture is by itself (2.2), read at four places; own: what a small picture adds without any softening
      U.z.value.set(c.near, c.far, look.from, to); U.far.value = most({ open: look.open, to, wall: look.wall }) * k / MOST; U.wide.value = look.open * k / NEAR; U.one.value = tiny / MOST; U.tap.value = Math.sqrt(Math.max(0, (tiny * h) ** 2 - 4.84)); U.px.value.set(1 / w, 1 / h); U.side.value = -1;
      pass(about, B); soften(B, E, N, high); U.ab.value = N.texture; pass(down, A); soften(A, B, M, more(0, low, 2.2)); soften(M, E, G, more(low, high, 4)); soften(G, E, D, more(high, MOST, 0)); [U.b0.value, U.b1.value, U.b2.value, U.b3.value] = [A.texture, M.texture, G.texture, D.texture];
      U.open_.value = look.clear ? 1 : 0; U.hasNear.value = look.near ? 1 : 0; if (look.near) { C = C || small(2); U.side.value = 1; pass(down, C); soften(C, B, C, NEAR * .45); soften(C, B, C, NEAR * .68); U.fr.value = C.texture; }
      pass(last, null); gl.shadowMap.autoUpdate = auto;
    }, ready() { sizes(); for (const [m, to] of [[about, B], [down, A], [blur, B], [last, null]]) { quad.material = m; gl.setRenderTarget(to); gl.compile(S, cam); } gl.setRenderTarget(null); },
    resize() { if (sharp) drop(); }, dispose() { drop(); quad.geometry.dispose(); [about, down, blur, last].forEach(m => m.dispose()); } };
  return me;
}
