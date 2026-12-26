/* check-v24650-depth: the air, the shadows and the lens of the seven tracks (race-air.js, race-fly.js, race3d.js).
   The owner, 26 Dec 2026: "introduce blur, fog, and shadows to create depth. goes for all maps and scenes". */
const fs = require("fs"), path = require("path"), url = require("url"), root = path.join(__dirname, ".."), read = f => fs.readFileSync(path.join(root, f), "utf8");
let ok = 0, bad = 0; const check = (n, v, x) => { if (v) ok++; else { bad++; console.log("FAIL " + n, x === undefined ? "" : JSON.stringify(x)); } };
const fly = read("race-fly.js"), r3 = read("race3d.js"), air = read("race-air.js"), world = read("race-world.js"), road = read("race-road.js"), works = read("race-works.js");
const LIST = ["circuit", "mountain", "outback", "beach", "harvest", "city", "blossom"];
(async () => {
  global.document = { createElement: () => ({ getContext: () => null, style: {} }) }; global.window = global;
  const { AIR, airOf, airy } = await import(url.pathToFileURL(path.join(root, "race-air.js")).href), THREE = await import(url.pathToFileURL(path.join(root, "vendor/three-0.160.0.module.min.js")).href), C = THREE.ShaderChunk;
  for (const id of LIST) { const a = AIR[id]; check(id + ": has its air", a && a.thin > 0.5 && a.thin <= 2 && a.mist >= 0 && a.mist <= 0.34 && a.cloud >= 0 && a.cloud <= 0.8, a); }
  check("no clouds' shadows at night", AIR.city && AIR.city.cloud === 0);
  // the haze: nothing near, a good part far away, and it ends in the sky
  const stay = (d, from, thin) => [1.42, 1.04, 0.78].map(k => Math.exp(-Math.pow(Math.max(0, d - from) * 0.0009 / thin, 1.25) * k));
  for (const id of LIST) { const a = AIR[id]; check(id + ": near things keep their colour", stay(60, 60, a.thin).every(x => x === 1) && stay(120, 60, a.thin)[0] > 0.95); check(id + ": far things go into the haze, warm colours first", stay(1500, 60, a.thin)[0] < 0.4 && stay(1500, 60, a.thin)[0] < stay(1500, 60, a.thin)[2]); }
  check("the race keeps the road ahead clear: at 70 metres, where the picture ends, five sixths of the colour are left", stay(70, 42, 0.24)[0] > 0.83, stay(70, 42, 0.24));
  // it is in the chip's own fog, and what doesn't take part keeps the old one
  check("three's fog was found and changed", /vAir = cameraPosition/.test(C.fog_vertex) && /uAirA/.test(C.fog_pars_fragment) && /varying vec3 vAir/.test(C.fog_pars_vertex) && /exp\(-pow/.test(C.fog_fragment));
  check("a material without air has the plain fog", /if \(uAirA\.y > 0\.0\)[\s\S]*else gl_FragColor\.rgb = mix\(gl_FragColor\.rgb, fogColor, smoothstep\(fogNear, fogFar, vFogDepth\)\)/.test(C.fog_fragment));
  const s = { uniforms: {} }, m = airy(new THREE.MeshLambertMaterial()); m.onBeforeCompile(s); check("a material of the land takes part", !!s.uniforms.uAirA && !!s.uniforms.uAirB && m.customProgramCacheKey() === "air" && airy(m) === m);
  const S = new THREE.Scene(); airOf(S, { from: 50, thin: 1, cloud: 0.5 }); S.onBeforeRender(); check("a scene sets its air before its picture", s.uniforms.uAirA.value.x === 50 && s.uniforms.uAirB.value.x === 0.5); S.onAfterRender(); check("and takes it away after it, so that no other scene has it", s.uniforms.uAirA.value.y === 0 && s.uniforms.uAirB.value.x === 0);
  airOf(S, null); S.onBeforeRender(); check("a scene without a world has none", s.uniforms.uAirA.value.y === 0);
  // everything of the land is in it
  for (const k of ["soil", "water", "ford", "sea", "snowy", "nightly", "cascade"]) check("race-world.js: " + k + " takes part", new RegExp("customProgramCacheKey = \\(\\) => '" + k + "'[^;]*; return airy\\(m\\)").test(world));
  check("the wheat, the trees, the road and what stands beside it take part", /return airy\(straw\)/.test(world) && /airy\(new THREE\.MeshLambertMaterial\(\{ vertexColors: true \}\)\), stand/.test(world) && /solid = airy\(paint\(\)\)/.test(road) && /mats\[k\] = airy\(/.test(road) && /merge\(L\), airy\(paint\(\)\)/.test(works));
  check("each thing beside the road has a dark spot at its foot, on the ground and never in the way", /foot\(spots, name, q, s, lat, y, turn, size, on\)/.test(road) && /at\(s \+ a \* C \+ b \* S, lat - a \* S \+ b \* C, y \+ 0\.05, v, !on\)/.test(road) && /depthWrite: false, polygonOffset: true/.test(road));
  check("cars and names don't", !/airy\(/.test(r3));
  // the trees cast shadows; the lens is only in the film, never on small devices, and is the first thing a slow one gives up
  check("trees and houses cast shadows", /x\.isInstancedMesh && x\.name === 'things'\) x\.castShadow = true/.test(fly));
  check("no lens in the race or at the start line", !/lens/.test(r3.replace(/\/\*[\s\S]*?\*\//g, "").replace(/\/\/.*$/gm, "")));
  check("small devices do without the lens, wide views stay sharp", /if \(!plain && W\.whole && q && !lite\(\) && !q\.whole && !q\.air\)/.test(fly));
  check("a slow device gives up the lens first", /if \(glass && !plain\) plain = true; else if \(ease > 0\.7\)/.test(fly));
  check("the lens goes with the film", /if \(glass\) \{ glass\.dispose\(\); glass = null; \}/.test(fly));
  const ahead = read("ahead.js"); check("the track's own world is fetched while the lobby is quiet, not as the match begins", /add\(function\(\)\{ return ground\(track\); \}\)/.test(ahead) && /R\.want\(id, k\.from, k\.to\)/.test(ahead));
  console.log(`check-v24650-depth: ${ok} passed, ${bad} failed`); process.exit(bad ? 1 : 0);
})();
