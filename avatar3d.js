/* avatar3d.js · the character in the middle of the ring (character.js), as the real 3D model.
   The owner, 26 Dec 2026: "Better use your 3d models instead so that the user can start zooming in and out and rotating the avatar here".
   character.js decides who stands there and what a press means; this draws it and holds the camera.
     const V = await open(stage, { calm, lite, only })   the picture lies over all of the stage and lets every press through. only: nothing behind draws meanwhile
     await V.show(id, look, from)   somebody else, or the same one with other eyes. from: () => { x, y, h }, where the head of the picture is on the stage
                                    and how high: the model begins exactly there and steps out of it. settled: a promise, what it waits for before that
     V.hide()   V.wake(on)   V.end()
     V.zoom(z)  0 the whole body .. FACE the head with all that is on it .. 1 the eyes      V.at()  where the camera is going
     V.turn(dx, dy)  a finger, in points      V.let_go(v)  let go of, with that speed      V.react(moment)
   Turned away, it comes round again by itself after a little while, and it looks at whoever looks at it.
   Nothing here knows about accounts, shells or rooms. */
import * as THREE from './vendor/three-0.160.0.module.min.js';
import { loadCharacter } from './characters3d.js?v=2.1062.0';

export const FACE = .7;
const FOV = 22, TAN = Math.tan(FOV * Math.PI / 360), clamp = (x, a, b) => Math.min(b, Math.max(a, x)), mix = (a, b, t) => a + (b - a) * t;
/* the way of asking for a place on the graphics chip that the whole site uses (app-common.js); Origin doesn't load that file */
const GL = window.TPGL || { renderer: (k, make) => GL.r || (GL.r = make(document.createElement('canvas'))), free: r => r.domElement.remove(), awake: () => true, only() {} };

/* a soft spot on the floor: without it the feet float */
let spotMap = null;
function spot() {
  if (!spotMap) { const c = document.createElement('canvas'); c.width = c.height = 128; const x = c.getContext('2d'), g = x.createRadialGradient(64, 64, 4, 64, 64, 62); g.addColorStop(0, 'rgba(28,38,56,.50)'); g.addColorStop(.45, 'rgba(28,38,56,.26)'); g.addColorStop(1, 'rgba(28,38,56,0)'); x.fillStyle = g; x.fillRect(0, 0, 128, 128); spotMap = new THREE.CanvasTexture(c); spotMap.colorSpace = THREE.SRGBColorSpace; }
  const m = new THREE.Mesh(new THREE.PlaneGeometry(1, 1).rotateX(-Math.PI / 2), new THREE.MeshBasicMaterial({ map: spotMap, transparent: true, depthWrite: false })); m.position.y = .002; return m;
}

/* How large it is, standing: the whole of it, its bare head, and its head with whatever is on it. A hat is never cut off; the tips of
   a crest and of long ears may run out of the frame up close, or their faces would stay small */
const HEADS = /^(head|jaw|ear|crest)/i, TIPS = /^(ear|crest)/i;
function measure(c) {
  c.root.updateMatrixWorld(true); const v = new THREE.Vector3(), inv = c.root.matrixWorld.clone().invert(), box = () => new THREE.Box3(), all = box(), bare = box(), core = box(), head = box(); let wide = 0;
  const under = (o, b) => { for (let p = o; p; p = p.parent) if (p === b) return true; return false; };
  c.root.traverseVisible(m => {
    if (!m.isMesh || !m.geometry.attributes.position || m.material.transparent && m.material.opacity < .1) return;
    const P = m.geometry.attributes.position, K = m.geometry.attributes.skinIndex, W = m.geometry.attributes.skinWeight, body = m === c.mesh, st = Math.max(1, P.count / 6000 | 0), on = !m.isSkinnedMesh && under(m, c.bones.head);
    const names = body ? c.skeleton.bones.map(b => TIPS.test(b.name) ? 2 : HEADS.test(b.name) ? 1 : 0) : null;
    if (m.isSkinnedMesh && !body && m.geometry.attributes.position.count === c.mesh.geometry.attributes.position.count) return;      // the coat: the same surface once more
    for (let i = 0; i < P.count; i += st) {
      if (m.isSkinnedMesh) m.getVertexPosition(i, v); else v.fromBufferAttribute(P, i); v.applyMatrix4(m.matrixWorld).applyMatrix4(inv);
      all.expandByPoint(v); wide = Math.max(wide, Math.hypot(v.x, v.z));
      if (body) { let k = 0; for (let j = 1; j < 4; j++) if (W.getComponent(i, j) > W.getComponent(i, k)) k = j; const q = names[K.getComponent(i, k)]; if (q) { bare.expandByPoint(v); if (q === 1) core.expandByPoint(v); } } else if (on) head.expandByPoint(v);
    }
  });
  bare.min.lerp(core.min, .5); bare.max.lerp(core.max, .5); head.union(bare);
  const eyes = new THREE.Vector3(); (c.sockets.face || c.bones.head).getWorldPosition(eyes).applyMatrix4(inv);
  return { all, bare, head, wide, eyes, look: c.info.face.eye.x + c.info.face.eye.rx };
}

export async function open(stage, o = {}) {
  const R = GL.renderer('ring', canvas => new THREE.WebGLRenderer({ canvas, alpha: true, antialias: true, powerPreference: 'low-power' })), canvas = R.domElement;
  R.setClearColor(0, 0); R.shadowMap.enabled = !o.lite; R.shadowMap.type = THREE.PCFSoftShadowMap; canvas.className = 'car-3d'; canvas.setAttribute('aria-hidden', 'true'); stage.appendChild(canvas);
  const S = new THREE.Scene(), C = new THREE.PerspectiveCamera(FOV, 1, .05, 60), turner = new THREE.Group(), floor = spot(); S.add(turner, floor);
  /* the light of the pictures: soft from everywhere, a warm one from the left above, a cool edge from behind */
  S.add(new THREE.HemisphereLight('#ffffff', '#d9cfc6', 1.75)); const sun = new THREE.DirectionalLight('#fff4e2', 1.75); sun.position.set(-2.6, 5.2, 5.4); sun.target.position.set(0, .9, 0); S.add(sun, sun.target); const edge = new THREE.DirectionalLight('#dcecff', .75); edge.position.set(3.2, 3.4, -4.5); S.add(edge);
  if (!o.lite) { sun.castShadow = true; sun.shadow.mapSize.set(2048, 2048); Object.assign(sun.shadow.camera, { left: -1.7, right: 1.7, top: 1.9, bottom: -1.7, near: 1, far: 14 }); sun.shadow.bias = -.0006; sun.shadow.normalBias = .018; sun.shadow.radius = 5; }

  let W = 0, H = 0, dots = 0, dead = false, on = true, seen = false, raf = 0, last = 0, clock = 0, seq = 0, slow = 0, n = 0;
  let who = null, size = null, z = 0, zTo = 0, yaw = 0, yawTo = 0, pitch = 0, pitchTo = 0, spin = 0, held = false, free = 0, born = 1, from = null, still = 0;
  const T = new THREE.Vector3(), eye = new THREE.Vector3();
  const sharp = () => Math.min(window.devicePixelRatio || 1, o.lite ? 1.75 : 3) * (1 - .22 * dots);
  function fit() { const w = stage.clientWidth, h = stage.clientHeight; if (!w || !h || w === W && h === H && !fit.now) return; fit.now = false; W = w; H = h; if (GL.size) GL.size(R, w, h, sharp()); else { R.setPixelRatio(sharp()); R.setSize(w, h, false); } C.aspect = w / h; if (who) draw(0); }

  /* Where the head is on the stage and how many points a unit of the model has there: that is all the camera needs. h: head middle, s: scale */
  function shot(k) {
    const b = size, top = b.all.max.y, s0 = Math.min(H * .84 / top, W * .94 / (2 * Math.min(b.wide, 1.05))), foot = H * .94, h0 = (b.bare.min.y + b.bare.max.y) / 2, hd = b.head, hw = Math.max(hd.max.x, -hd.min.x) * 2, hh = hd.max.y - hd.min.y;
    const s1 = Math.max(s0 * 1.15, Math.min(W * 1.04 / hw, H * .94 / hh, W * .37 / b.look)), h1 = (hd.min.y + hd.max.y) / 2, s2 = Math.max(s1 * 1.12, Math.min(W * .40 / b.look, s1 * 2)), a = { s: s0, y: h0, sy: foot - h0 * s0, w: 0, p: .10 }, f = { s: s1, y: h1, sy: H / 2, w: 1, p: .02 }, e = { s: s2, y: b.eyes.y, sy: H * .5, w: 1, p: 0 };
    const go = (A, B, q) => { const s = A.s * Math.pow(B.s / A.s, q), t = (s - A.s) / (B.s - A.s || 1); return { s, y: mix(A.y, B.y, t), sy: mix(A.sy, B.sy, t), w: mix(A.w, B.w, t), p: mix(A.p, B.p, t), sx: W / 2 }; };
    return k <= FACE ? go(a, f, k / FACE) : go(f, e, (k - FACE) / (1 - FACE));
  }
  function aim() {
    let q = shot(z); if (from && born < 1) { const t = 1 - Math.pow(1 - born, 3), b = size.bare, p = { s: from.h / (b.max.y - b.min.y), y: (b.min.y + b.max.y) / 2 }; const s = p.s * Math.pow(q.s / p.s, t), y = mix(p.y, q.y, t); q = { ...q, s, y, sy: mix(from.y, q.sy, t), sx: mix(from.x, q.sx, t), p: mix(0, q.p, t) }; }
    const d = H / (2 * TAN * q.s), up = clamp(q.p + pitch, -.35, .8), z0 = (size.bare.min.z + size.bare.max.z) / 2 * q.w; T.set(0, q.y, z0).applyAxisAngle(THREE.Object3D.DEFAULT_UP, yaw);
    eye.set(0, Math.sin(up), Math.cos(up)); C.position.copy(T).addScaledVector(eye, d); C.near = Math.max(.02, d * .1); C.far = d + 8; C.setViewOffset(W, H, W / 2 - q.sx, H / 2 - q.sy, W, H); C.lookAt(T); C.updateProjectionMatrix();
  }
  function step(dt) {
    const k = r => o.calm ? 1 : 1 - Math.exp(-dt * r); clock += dt; if (born < 1) born = o.calm ? 1 : Math.min(1, born + dt / .62);
    z += (zTo - z) * k(9); if (Math.abs(z - zTo) < .0005) z = zTo;
    if (!held) { yawTo += spin * dt; spin *= Math.exp(-dt * 3.2); free += dt; if (free > 2.2) { spin = 0; const near = Math.round(yawTo / (2 * Math.PI)) * 2 * Math.PI; yawTo += (near - yawTo) * k(3.2); pitchTo += -pitchTo * k(3.2); if (near && Math.abs(yaw - near) < .01) { yaw -= near; yawTo -= near; } } }
    yaw += (yawTo - yaw) * k(18); pitch += (pitchTo - pitch) * k(14); if (zTo === 0 && !held) pitchTo *= 1 - k(6);
    const away = Math.abs(Math.atan2(Math.sin(yaw), Math.cos(yaw))); turner.rotation.y = yaw; aim(); who.lookAt(away < 1.7 && isFinite(C.position.z) ? C.position : null); who.update(dt, clock);
    floor.scale.set(size.wide * 1.75, 1, size.wide * 1.45);
  }
  function draw(dt) { if (!who || !W) return; step(dt); R.render(S, C); }
  /* Thirty pictures a second while it only breathes, all the screen can while somebody turns it. A device that can't is given fewer dots, and in the end the picture back */
  const busy = () => held || born < 1 || Math.abs(z - zTo) > .001 || Math.abs(yaw - yawTo) > .002 || Math.abs(spin) > .05 || Math.abs(pitch - pitchTo) > .002;
  function loop(t) {
    raf = 0; if (dead || !on || !who) return; raf = requestAnimationFrame(loop); const gone = t - last; if (document.hidden || gone < (busy() ? 7 : 30) || !seen && !loop.first || !GL.awake(R, busy() ? 17 : 33)) return;
    last = t; loop.first = false; if (o.only && GL.only) GL.only(R); draw(Math.min(.05, gone / 1000 || .016));
    if (gone < 400 && ++n > 15) { slow = slow * .93 + gone * .07; if (n > 50 && slow > 48) { n = slow = 0; if (dots < 2 && !(GL.held && GL.held())) { dots++; fit.now = true; fit(); } else if (slow > 90 || ++still > 1) { if (o.tired) o.tired(); } } }
  }
  const go = () => { if (!raf && !dead && on && who) { last = performance.now(); raf = requestAnimationFrame(loop); } };
  const eyes = window.IntersectionObserver ? new IntersectionObserver(e => { seen = e[e.length - 1].isIntersecting; }) : (seen = true, null); if (eyes) eyes.observe(stage);
  const sizes = window.ResizeObserver ? new ResizeObserver(fit) : null; if (sizes) sizes.observe(stage); fit();

  async function show(id, look, f, settled) {
    const my = ++seq, c = await loadCharacter(id, { detail: 'full', fur: !o.lite, shadows: !o.lite, seed: 'me', calm: o.calm, look }); if (dead || my !== seq) { c.dispose(); return false; }
    const same = who && who.id === c.id, was = who; c.pose('stand', { instant: true }); c.express('smile', { instant: true }); c.update(0, clock); const sz = measure(c);
    if (!same) { S.add(c.root); c.root.position.y = -50; if (R.compileAsync) try { await R.compileAsync(S, C); } catch (e) {} c.root.removeFromParent(); c.root.position.y = 0; await settled; if (dead || my !== seq) { c.dispose(); return false; } }
    if (same) { c.goOn(was.goesOn()); } else {
      z = zTo; yaw = yawTo = o.calm ? 0 : -.55; pitch = pitchTo = spin = 0; free = 9; from = f && f(); if (!from || !(from.h > 8)) from = null;      // its picture isn't in sight
      born = from && !o.calm ? 0 : 1; }
    turner.add(c.root); who = c; size = sz; if (was) was.dispose(); fit(); loop.first = true; draw(.016); go(); return true;
  }
  return {
    show, react(m) { if (who) who.react(m); }, hide() { seq++; if (who) { who.dispose(); who = null; } zTo = z = 0; held = false; if (o.only && GL.only) GL.only(null); }, wake(x) { on = x; if (x) go(); else if (o.only && GL.only) GL.only(null); },
    zoom(x) { zTo = clamp(x, 0, 1); }, at: () => zTo, range: () => { const a = shot(0).s, b = shot(1).s; return Math.log(b / a); },
    hold() { held = true; spin = 0; free = 0; yawTo = yaw; }, turn(dx, dy) { yawTo += dx * .0105; if (zTo > .05) pitchTo = clamp(pitchTo + dy * .005, -.3, .6); free = 0; }, let_go(v) { held = false; free = 0; spin = o.calm ? 0 : clamp(v * 10.5, -9, 9); },
    set(y) { yaw = yawTo = y; }, nudge(d) { yawTo += d * .6; free = spin = 0; }, face() { free = 9; }, id: () => who && who.id, info: () => ({ calls: R.info.render.calls, tris: R.info.render.triangles, dots, ms: slow, W, H, z, yaw, size, dpr: sharp() }), frame: dt => draw(dt || .016), scene: () => ({ S, C, R, who, turner }),
    end() { dead = true; cancelAnimationFrame(raf); if (eyes) eyes.disconnect(); if (sizes) sizes.disconnect(); if (who) who.dispose(); who = null; floor.geometry.dispose(); floor.material.dispose(); if (sun.shadow.map) sun.shadow.map.dispose(); if (GL.only) GL.only(null); GL.free(R); }
  };
}
