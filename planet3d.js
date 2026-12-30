/* The world's shape (the owner, 28 Dec 2026: "like a planet almost", "really immersive"). Every place is flat ground of its own (x east, z south,
   y up, metres), and everything is worked out there: walking, riding, bumping, jumping, what goes over the wire. Only the picture is round:
   the chip lays each point of a place onto a ball, and each place sits at its own spot of it. So no map had to be made again.
     const P = planet({ R, places: { village: { at: [lat, lon, turn] }, … } })      degrees; turn: which way the place's north looks
     P.here(id)            the scene is drawn round this place: where its middle lies is 0, 0, 0
     P.round(material, id) this material lies on the ball, in that place's metres. Works for three's own materials and for shaders
     P.put(obj, id, x, y, z, q, lean)   stands something small on the ball, upright, turned by q
     P.show(id, x, y, z, v)  P.back(id, v)   a point of a place in the scene, and the other way round: [x, y, z]
     P.look(camera, id, eye, at)        the camera, said in the place's own metres
     P.over(id, x, z, q)   in whose ground one is nearer the middle: { place, x, z, q } in its metres
     P.sees(camera)        then P.seen(id, box, m): is any of it in the picture and this side of the horizon
   A room one walks into (Stamp's hall, world-hall.js) is larger inside than its house, so it has metres of its own: x from 4000 on, its middle at 5000. It isn't round, and in the
   scene it stands three kilometres up, out of sight of everything on the ball: whoever is inside sees nobody outside, and the other way round, without anybody having to think of it */
import { THREE } from './impostor-3d/stage.js';
const V = (x, y, z) => new THREE.Vector3(x, y, z), UP = V(0, 1, 0), Q = () => new THREE.Quaternion();
export const BALL = 'uniform mat4 uPl; uniform float uBall; vec4 onBall(vec3 w){ float l = length(w.xz), a = l / uBall, k = l > .001 ? sin(a) / l : 1. / uBall, r = uBall + w.y; return uPl * vec4(w.x * k * r, cos(a) * r, w.z * k * r, 1.); }\n';
export const ROOM = { from: 4000, x: 5000, up: 3000 };
export function planet(o) {
  const R = o.R, uBall = { value: R }, T = {}, a = V(), b = V(), n = V(), ax = V(), q1 = Q(), q2 = Q(), q3 = Q(), M = new THREE.Matrix4(); let now = '';
  for (const id in o.places) { const [lat, lon, turn = 0] = o.places[id].at.map(x => x * Math.PI / 180), t = Q().setFromAxisAngle(V(0, 1, 0), lon).multiply(Q().setFromAxisAngle(V(1, 0, 0), Math.PI / 2 - lat)).multiply(Q().setFromAxisAngle(V(0, 1, 0), turn)); T[id] = { id, q: t, m: { value: new THREE.Matrix4() }, i: new THREE.Matrix4(), r: Q() }; }
  const flat = (v, x, y, z) => { if (x > ROOM.from) return v.set(x - ROOM.x, R + ROOM.up + y, z); const l = Math.hypot(x, z), g = l / R, k = l > 1e-3 ? Math.sin(g) / l : 1 / R, r = R + y; return v.set(x * k * r, Math.cos(g) * r, z * k * r); };
  const tilt = (q, x, z) => { if (x > ROOM.from) return q.identity(); const l = Math.hypot(x, z); return l < 1e-4 ? q.identity() : q.setFromAxisAngle(ax.set(z / l, 0, -x / l), l / R); };
  const P = {
    R, T, get place() { return now; },
    here(id) { now = id; const inv = T[id].q.clone().invert(); for (const k in T) { const t = T[k]; t.r.multiplyQuaternions(inv, t.q); t.m.value.makeRotationFromQuaternion(t.r).setPosition(0, 0, 0); M.makeTranslation(0, -R, 0); t.m.value.premultiply(M); t.i.copy(t.m.value).invert(); } return P; },
    show(id, x, y, z, v = V()) { return flat(v, x, y, z).applyMatrix4(T[id].m.value); },
    back(id, v) { a.copy(v).applyMatrix4(T[id].i); if (a.y > R + ROOM.up / 2) return [a.x + ROOM.x, a.y - R - ROOM.up, a.z]; const r = a.length(), g = Math.acos(Math.min(1, Math.max(-1, a.y / r))), s = Math.hypot(a.x, a.z) || 1; return [a.x / s * g * R, r - R, a.z / s * g * R]; },
    turn(id, x, z, q = 0, out = Q()) { return out.copy(T[id].r).multiply(tilt(q1, x, z)).multiply(q2.setFromAxisAngle(UP, q)); },
    put(obj, id, x, y, z, q = 0, lean) { P.show(id, x, y, z, obj.position); P.turn(id, x, z, q, obj.quaternion); if (lean) obj.quaternion.multiply(lean); return obj; },
    look(cam, id, eye, at) { P.show(id, ...eye, cam.position); P.show(id, ...at, b); cam.up.copy(UP).applyQuaternion(P.turn(id, eye[0], eye[2], 0, q3)); cam.lookAt(b); cam.updateMatrixWorld(); return cam; },
    up(id, x, z, v = V()) { return v.copy(UP).applyQuaternion(P.turn(id, x, z, 0, q3)); },
    over(id, x, z, q = 0) { P.show(id, x, 0, z, n); let best = id, d = 1e9; for (const k in T) { const [p, , s] = P.back(k, n), l = Math.hypot(p, s) / (o.places[k].wide || 110); if (l < d - (k === id ? .06 : 0)) { d = l; best = k; } } if (best === id) return { place: id, x, z, q };
      const [p, , s] = P.back(best, n); P.show(id, x + Math.sin(q) * .5, 0, z + Math.cos(q) * .5, n); const [p2, , s2] = P.back(best, n); return { place: best, x: p, z: s, q: Math.atan2(p2 - p, s2 - s) }; },
    round(m, id) { if (m.userData.ball) return m; m.userData.ball = id; const U = { uPl: T[id].m, uBall }, fix = s => BALL + s.replace('#include <project_vertex>', 'vec4 mvPosition = vec4(transformed, 1.);\n#ifdef USE_INSTANCING\nmvPosition = instanceMatrix * mvPosition;\n#endif\nmvPosition = viewMatrix * onBall((modelMatrix * mvPosition).xyz); gl_Position = projectionMatrix * mvPosition;')
        .replace(/mvPosition = modelViewMatrix \* mvPosition;/g, 'mvPosition = viewMatrix * onBall((modelMatrix * mvPosition).xyz);').replace(/modelViewMatrix \* instanceMatrix \* vec4\((\w+), 1\.0?\)/g, 'viewMatrix * onBall((modelMatrix * instanceMatrix * vec4($1, 1.)).xyz)').replace(/modelViewMatrix \* vec4\((\w+), 1\.0?\)/g, 'viewMatrix * onBall((modelMatrix * vec4($1, 1.)).xyz)').replace('vec4 p = viewMatrix * w;', 'vec4 p = viewMatrix * onBall(w.xyz);');
      if (m.isShaderMaterial) { Object.assign(m.uniforms, U); m.vertexShader = fix(m.vertexShader); return m; }
      const own = Object.prototype.hasOwnProperty.call(m, 'onBeforeCompile') ? m.onBeforeCompile : null, key = Object.prototype.hasOwnProperty.call(m, 'customProgramCacheKey') ? m.customProgramCacheKey() : ''; m.onBeforeCompile = s => { if (own) own(s); Object.assign(s.uniforms, U); s.vertexShader = fix(s.vertexShader); }; m.customProgramCacheKey = () => 'ball' + key; return m; },
    dip(h) { return Math.sqrt(1 - ((R - 6) / (R + Math.max(h, 0))) ** 2); },          // how far the horizon lies under eye level: for the sky
    sees(cam) { cam.updateMatrixWorld(); E.fr.setFromProjectionMatrix(M.multiplyMatrices(cam.projectionMatrix, cam.matrixWorldInverse)); E.at.copy(cam.position).setY(cam.position.y + R); const h = E.at.length(); E.dir.copy(E.at).divideScalar(h); E.cap = Math.acos(Math.min(1, (R - 9) / h)); return P; },
    seen(id, box) { box.getCenter(n); const l = Math.hypot(box.max.x - box.min.x, box.max.z - box.min.z) / 2, y1 = box.max.y; P.show(id, n.x, n.y, n.z, b); E.s.center.copy(b); E.s.radius = Math.hypot(l, (box.max.y - box.min.y) / 2) * 1.04; if (!E.fr.intersectsSphere(E.s)) return false;
      /* its eight corners on the ball: all of them outside one side of the picture, and it is not in it (the ground bulges a little between them) */
      for (let i = 0; i < 8; i++) P.show(id, i & 1 ? box.max.x : box.min.x, i & 2 ? box.max.y : box.min.y, i & 4 ? box.max.z : box.min.z, E.c[i]); const bulge = l * l / 2 / R * 1.1 + .1; for (const p of E.fr.planes) if (E.c.every(v => p.distanceToPoint(v) < -bulge)) return false; b.y += R; const g = b.normalize().angleTo(E.dir) - l / R; return g < E.cap + Math.acos(Math.min(1, (R - 9) / (R + Math.max(y1, -9)))); }
  }, E = { fr: new THREE.Frustum(), at: V(), dir: V(), s: new THREE.Sphere(), c: Array.from({ length: 8 }, () => V()), cap: 0 };
  return P;
}
