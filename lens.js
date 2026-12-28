/* lens.js: depth for our 3D films: a lens that sees one distance sharp and lets the rest grow soft.
   The owner, 26 Dec 2026: "introduce blur, fog, and shadows to create depth. goes for all maps and scenes".
     const eye = lens(gl)              one for each film; costs nothing until it is used
     eye.draw(scene, cam, look)        in place of gl.render(scene, cam). look = null: everything sharp, drawn as before; or
        { from, to,                    all that is between these two distances (metres from the lens) stays perfectly sharp
          open,                        how wide the lens is open: 0.03 gentle, 0.06 a portrait
          near: true }                 things nearer than `from` grow soft too (only where nothing near has to be read)
     eye.off = true                    from now on always sharp: the first thing a slow device gives up
     eye.ready()                       its shaders begun before its first picture (TPGL.built says when they are there)
     eye.resize(), eye.dispose()
   How much a thing blurs follows real glass: open x |1 / its distance - 1 / the nearest sharp distance|, as a share of the
   picture's height, and never more than MOST. So a wide view over a country stays sharp by itself (blurred, it would look
   like a toy); there the haze makes the depth. What it costs: the picture once more at a sixteenth of its size, softened there
   twice, and one last pass that lays the soft one under the sharp one. Limits and numbers: 13pages/depth-check.md */
import { THREE } from './podium3d-kit.js?v=2';
export const MOST = .011;   // the widest a point may spread, as a share of the picture's height
const VERT = 'varying vec2 u; void main(){ u = position.xy * .5 + .5; gl_Position = vec4(position.xy, 0., 1.); }';
const DIST = `uniform sampler2D deep; uniform vec4 z;   // z: near, far, from, to
  float dist(vec2 p){ float d = texture2D(deep, p).r; return z.x * z.y / (z.y - d * (z.y - z.x)); }
  uniform float open; float soft(float d){ return clamp(open * (1. / d - 1. / clamp(d, z.z, z.w)) / ${MOST.toFixed(4)}, -1., 1.); }
`;   // soft: under 0 behind, over 0 before
export function lens(gl) {
  let sharp = null, A = null, B = null, C = null, w = 0, h = 0; const v = new THREE.Vector2(), S = new THREE.Scene(), cam = new THREE.Camera(), quad = new THREE.Mesh(new THREE.BufferGeometry()); S.add(quad); quad.frustumCulled = false;
  quad.geometry.setAttribute('position', new THREE.BufferAttribute(new Float32Array([-1, -1, 0, 3, -1, 0, -1, 3, 0]), 3));
  const U = { map: { value: null }, deep: { value: null }, z: { value: new THREE.Vector4() }, open: { value: 0 }, px: { value: new THREE.Vector2() }, side: { value: 0 }, bl: { value: null }, fr: { value: null }, hasNear: { value: 0 } };
  const mat = (f, uniforms) => new THREE.ShaderMaterial({ uniforms, vertexShader: VERT, fragmentShader: 'varying vec2 u;\n' + f, depthTest: false, depthWrite: false, toneMapped: false });
  /* small: each point counts only as much as it is out of focus, so that nothing sharp glows into what is soft */
  const down = mat(DIST + `uniform sampler2D map; uniform vec2 px; uniform float side; void main(){ vec4 o = vec4(0.); for (int i = 0; i < 4; i++) { vec2 p = u + vec2(i < 2 ? -1. : 1., i == 0 || i == 2 ? -1. : 1.) * px; float s = max(0., soft(dist(p)) * side); s = max(s, side < 0. ? .004 : 0.); o += vec4(texture2D(map, p).rgb * s, s); } gl_FragColor = o * .25; }`, U);
  const blur = mat(`uniform sampler2D map; uniform vec2 px; void main(){ vec4 o = texture2D(map, u) * .204; o += (texture2D(map, u + px * 1.41) + texture2D(map, u - px * 1.41)) * .304; o += (texture2D(map, u + px * 3.29) + texture2D(map, u - px * 3.29)) * .094; gl_FragColor = o; }`, { map: { value: null }, px: { value: new THREE.Vector2() } });
  const last = mat(DIST + `uniform sampler2D map, bl, fr; uniform float hasNear; void main(){ vec4 c = texture2D(map, u); float s = -soft(dist(u)); vec4 b = texture2D(bl, u); if (b.a > .001) c.rgb = mix(c.rgb, b.rgb / b.a, smoothstep(.10, .75, s));
    if (hasNear > .5) { vec4 n = texture2D(fr, u); if (n.a > .002) c.rgb = mix(c.rgb, n.rgb / n.a, smoothstep(.04, .55, n.a)); } gl_FragColor = vec4(c.rgb, 1.); }`, U);
  const small = () => new THREE.WebGLRenderTarget(Math.max(2, w >> 2), Math.max(2, h >> 2), { type: THREE.HalfFloatType, depthBuffer: false });
  function sizes() {
    gl.getDrawingBufferSize(v); if (sharp && v.x === w && v.y === h) return; drop(); w = v.x; h = v.y;
    sharp = new THREE.WebGLRenderTarget(w, h, { samples: 4, depthTexture: new THREE.DepthTexture(w, h, THREE.UnsignedIntType), colorSpace: THREE.SRGBColorSpace }); sharp.isXRRenderTarget = true; sharp.texture.internalFormat = 'RGBA8';   // it keeps the finished colours, just as the screen does
    A = small(); B = small();
  }
  function drop() { for (const r of [sharp, A, B, C]) if (r) { if (r.depthTexture) r.depthTexture.dispose(); r.dispose(); } sharp = A = B = C = null; w = h = 0; }
  const pass = (m, to) => { quad.material = m; gl.setRenderTarget(to); gl.render(S, cam); };
  function soften(from, tmp) { for (let i = 0; i < 2; i++) { const k = (h / 4) * MOST / 3.29 * (i ? 1.15 : .75); blur.uniforms.map.value = from.texture; blur.uniforms.px.value.set(k / from.width, 0); pass(blur, tmp); blur.uniforms.map.value = tmp.texture; blur.uniforms.px.value.set(0, k / from.height); pass(blur, from); } }
  /* a device that can't keep up gives the softness up (TPGL.eased, app-common.js): it fades within a second, and only then the pass is left out */
  let faint = 0, faintAt = 0; const easy = () => { const T = globalThis.TPGL, e = !!(T && T.eased) && T.eased() >= 4, t = performance.now(); const by = Math.min(.1, (t - faintAt) / 1000); faint = !faintAt ? +e : e ? Math.min(1, faint + by) : Math.max(0, faint - by); faintAt = t; return 1 - faint; };
  const me = { off: false,
    draw(scene, c, look) {
      const k = easy(); if (!look || me.off || !(look.open * k > 0)) { gl.render(scene, c); return; }
      sizes(); const auto = gl.shadowMap.autoUpdate; gl.setRenderTarget(sharp); gl.clear(); gl.render(scene, c); gl.shadowMap.autoUpdate = false;
      U.map.value = sharp.texture; U.deep.value = sharp.depthTexture; U.z.value.set(c.near, c.far, look.from, Math.max(look.from + .01, look.to)); U.open.value = look.open * k; U.px.value.set(1 / w, 1 / h); U.side.value = -1; pass(down, A); soften(A, B); U.bl.value = A.texture;
      U.hasNear.value = look.near ? 1 : 0; if (look.near) { C = C || small(); U.side.value = 1; pass(down, C); soften(C, B); U.fr.value = C.texture; }
      pass(last, null); gl.shadowMap.autoUpdate = auto;
    }, ready() { sizes(); for (const [m, to] of [[down, A], [blur, B], [last, null]]) { quad.material = m; gl.setRenderTarget(to); gl.compile(S, cam); } gl.setRenderTarget(null); },
    resize() { if (sharp) drop(); }, dispose() { drop(); quad.geometry.dispose(); [down, blur, last].forEach(m => m.dispose()); } };
  return me;
}
