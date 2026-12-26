// tests/holes.mjs — nothing one can see into from outside. (The owner, 26 Dec 2026: "Goldfish in the bowl looks like
// disappearing when he gets to this point of swimming". The far half of the fish had never been made: the tool that shapes the
// furnishings leaves out whatever cannot be seen, and it had only looked at the fish standing still.)
// A surface is painted on its outside only. So a missing piece shows as the inside of the far wall, and that is what is counted
// here: everything is drawn black outside and red inside, and there may be no red. In a real browser with the network off:
//  · every furnishing, all the way round (on a wall: from all of its front); what moves by itself (the fish, the doves, the
//    star, the singing fish) through its whole way, slow and after a tap;
//  · every vehicle, every character's car, and every accessory on whoever wears it, all the way round.
//   node tests/holes.mjs [things|rides|wear]     TP_SHOW=<folder> keeps a picture of the worst view of each fault
// tests/run-all.sh runs it; without a browser it says NOT RUN (see center.mjs).
import http from "http"; import fs from "fs"; import path from "path"; import { createRequire } from "module"; import { fileURLToPath } from "url"; import { pretendFirebase } from "./pretend-room.mjs";
const root = process.env.TP_ROOT || path.join(path.dirname(fileURLToPath(import.meta.url)), ".."), ONLY = process.argv[2] || "";
let puppeteer, chromium;
for (const dir of [process.env.TP_BROWSER, root, path.join(root, ".."), "/home/claude/rig"].filter(Boolean)){
  try { const q = createRequire(path.join(dir, "x.js")); puppeteer = (await import(q.resolve("puppeteer-core"))).default; chromium = (await import(q.resolve("@sparticuz/chromium"))).default; break; } catch (e){ puppeteer = null; }
}
if (!puppeteer || !chromium){ console.log("holes: NOT RUN, no browser here. After a change to a shape, turn it all the way round and look for a side one sees through."); process.exit(0); }
const T = { ".html": "text/html", ".js": "text/javascript", ".css": "text/css", ".svg": "image/svg+xml", ".png": "image/png", ".webp": "image/webp", ".json": "application/json", ".woff2": "font/woff2", ".mp3": "audio/mpeg" };
const srv = http.createServer((q, r) => { const f = path.join(root, decodeURIComponent(q.url).split("?")[0]); if (!f.startsWith(root) || !fs.existsSync(f) || fs.statSync(f).isDirectory()){ r.writeHead(404); return r.end(); } r.writeHead(200, { "content-type": T[path.extname(f)] || "application/octet-stream" }); fs.createReadStream(f).pipe(r); });
await new Promise(f => srv.listen(0, "127.0.0.1", f)); const base = "http://127.0.0.1:" + srv.address().port, VER = /house\.js(\?v=[\d.]+)/.exec(fs.readFileSync(path.join(root, "house.html"), "utf8"))[1];
async function some(kind, list){
  const b = await puppeteer.launch({ executablePath: await chromium.executablePath(), headless: "shell", protocolTimeout: 400000, args: ["--no-sandbox", "--no-proxy-server", "--mute-audio", "--use-gl=angle", "--use-angle=swiftshader", "--enable-unsafe-swiftshader", "--host-resolver-rules=MAP * ~NOTFOUND, EXCLUDE 127.0.0.1"] }), out = [];
  const p = await b.newPage(); await p.evaluateOnNewDocument(pretendFirebase); await p.goto(base + "/house.html", { waitUntil: "domcontentloaded" }); await p.waitForFunction(() => window.TPShellsCore && window.TPGL, { timeout: 30000 });
  await p.evaluate(async Q => {
    const X = await import("/vendor/three-0.160.0.module.min.js"), N = 220, cv = document.createElement("canvas"), R = new X.WebGLRenderer({ canvas: cv, preserveDrawingBuffer: true }), S = new X.Scene(), C = new X.PerspectiveCamera(24, 1, .05, 80), px = new Uint8Array(N * N * 4), box = new X.Box3(), mid = new X.Vector3(), size = new X.Vector3(), inks = new Map(); R.setSize(N, N, false); R.setClearColor("#ffffff", 1);
    /* the same shape, black outside and red inside; what is meant to be seen from both sides, or through, isn't asked */
    const ink = m => { let q = inks.get(m); if (q) return q; q = new X.MeshBasicMaterial({ side: X.DoubleSide, map: m.alphaTest ? m.map : null, alphaTest: m.alphaTest || 0 }); const both = m.side === X.DoubleSide, back = m.side === X.BackSide; q.visible = m.visible && !back && !(m.transparent && !m.alphaTest);
      q.onBeforeCompile = s => { s.fragmentShader = s.fragmentShader.replace("#include <dithering_fragment>", both ? "gl_FragColor = vec4(0., 0., 0., 1.);" : "gl_FragColor = vec4(gl_FrontFacing ? 0. : 1., 0., 0., 1.);"); }; q.customProgramCacheKey = () => "hole" + both; inks.set(m, q); return q; };
    const W = window.HOLE = { X, S, C, R, Q };
    W.paint = o => { o.traverse(m => { if (m.isSprite || m.isPoints || m.isLine) { m.visible = false; return; } if (m.isMesh && !m.was) { m.was = m.material; m.material = Array.isArray(m.was) ? m.was.map(ink) : ink(m.was); m.frustumCulled = false; } }); };
    /* the red as somebody sees it from there: spots at least two dots wide; a line of single dots is a seam, which the edge of any two shapes has */
    W.look = (eye, at) => { C.position.copy(eye); C.lookAt(at); R.render(S, C); const g = R.getContext(); g.readPixels(0, 0, N, N, g.RGBA, g.UNSIGNED_BYTE, px); const is = i => px[i + 1] < 90 && px[i] > 120; let red = 0, on = 0; for (let i = 0; i < px.length; i += 4) if (px[i + 1] < 90) { on++; if (is(i) && is(i + 4) && is(i + N * 4) && is(i + N * 4 + 4)) red++; } return [red, on]; };
    W.fits = o => { box.makeEmpty(); o.traverseVisible(m => { if (m.isMesh && m.geometry.attributes.position) { const v = new X.Vector3(), P = m.geometry.attributes.position, k = Math.max(1, P.count / 900 | 0); for (let i = 0; i < P.count; i += k) { if (m.isSkinnedMesh) m.getVertexPosition(i, v); else v.fromBufferAttribute(P, i); box.expandByPoint(v.applyMatrix4(m.matrixWorld)); } } }); box.getCenter(mid); box.getSize(size); return [mid.clone(), size.length() / 2]; };
    W.aim = (r, d) => { C.fov = Math.min(100, Math.atan(r * 1.03 / d) * 360 / Math.PI); C.updateProjectionMatrix(); };
    /* all the way round, from below the middle to steeply above, and once close */
    W.all = (o, name) => { S.updateMatrixWorld(true); const [m, r] = W.fits(o), worst = { name, seen: 0, red: 0, on: 1, at: "", shot: "" }; W.paint(o); for (const [up, d] of [[-.08, 3.2], [.12, 3.2], [.35, 3.2], [.8, 3.2], [.2, 1.7]]) for (let i = 0; i < 16; i++){ const a = i * Math.PI / 8, e = new X.Vector3(m.x + Math.sin(a) * Math.cos(up) * d * r, m.y + Math.sin(up) * d * r, m.z + Math.cos(a) * Math.cos(up) * d * r); W.aim(r, d * r); const [red, on] = W.look(e, m); worst.seen++; if (red > worst.red) Object.assign(worst, { red, on, at: Math.round(i * 22.5) + " degrees round, " + Math.round(up * 57.3) + " up", shot: W.shot() }); } return worst; };
    W.shot = () => cv.toDataURL("image/png");
  }, VER);
  for (const a of list) try { out.push(await p.evaluate(kind === "things" ? piece : kind === "rides" ? ride : wear, a)); } catch (e){ out.push([{ name: a, seen: 0, red: 1e4, on: 1, at: String(e.message || e).slice(0, 200) }]); }
  await b.close(); return out.flat();
}
/* one furnishing: all the way round, and from low to steep, wherever it may stand one day; what hangs on a wall or over the door from all of its front.
   What moves by itself is looked at on its whole way: 24 moments, the last ones after a tap */
async function piece(name){
  const { X, S, Q, look, paint, fits, aim } = HOLE, F = await import("/furnish3d.js" + Q).then(m => m.THINGS ? m : import("/furnish3d.js")), t = F.THINGS[name], flat = t.at === "wall" || t.at === "door", f = F.furnish(S, { spots: { [t.at]: { at: [0, flat ? 2 : 0, 0], q: 0, s: 1, wide: t.w } }, pieces: {} }, { id: "koala" }); await f.set({ [t.at]: name });
  const h = f.here[t.at], worst = { name, seen: 0, red: 0, on: 1, at: "", shot: "" }, moves = !!Object.keys(h.parts).length || /doves|star|lights|flags/.test(name), eyes = []; f.update(.001, 0); S.updateMatrixWorld(true); const [m, r] = fits(h.inner), low = t.at === "rug" ? .22 : t.at === "seat" || t.at === "corner" || t.at === "table" ? .06 : -.2; paint(f.root);
  for (const up of [low, .4, .8]) for (const far of [2.2, 5]) for (let i = 0; i < (flat ? 9 : 12); i++){ const a = flat ? (i - 4) * .35 : i * Math.PI / 6; eyes.push([new X.Vector3(m.x + Math.sin(a) * Math.cos(up) * far * r, m.y + Math.sin(up) * far * r, m.z + Math.cos(a) * Math.cos(up) * far * r), Math.round(a * 57.3) + " degrees round, " + Math.round(up * 57.3) + " up", far * r]); }
  let clock = 0; for (let n = 0; n < (moves ? 24 : 1); n++){ if (moves){ if (n === 15) h.act = 3.2; for (let i = 0; i < 6; i++) f.update(.1, clock += .1); S.updateMatrixWorld(true); }
    for (const [e, w, d] of eyes){ aim(r, d); const [red, on] = look(e, m); worst.seen++; if (red > worst.red) Object.assign(worst, { red, on, at: w + (moves ? ", moment " + n : ""), shot: HOLE.shot() }); } }
  f.end(); return [worst];
}
async function ride(av){
  const { X, S, Q, all } = HOLE, H3 = await import("/house3d.js" + Q), L = [];
  const H = await H3.open(document.createElement("canvas"), { id: av, still: true, lite: true, badges: 0 }); H.size(64, 48);
  for (const k of ["car"].concat(av === "koala" ? Object.keys(H3.RIDES) : [])) { await H.show({ ride: k, paint: "", look: {}, home: {}, at: "" }); H.step(.05, .05); const g = H.stage().car.g; g.removeFromParent(); S.add(g); L.push(all(g, av + ": " + k)); g.removeFromParent(); }
  H.end(); return L;
}
async function wear(av){
  const { X, S, Q, all } = HOLE, C3 = await import("/characters3d.js" + Q), L = [], id = C3.AVATAR_TO_CHARACTER[av];
  for (const k of [""].concat(TPShellsCore.pieces(av))) { const who = await C3.loadCharacter(id, { detail: "full", shadows: false, seed: "me", calm: true, look: k ? { acc: { ["a-" + av + "-" + k]: "own" }, off: av } : {} }); who.express("smile", { instant: true }); who.update(.05, 1); S.add(who.root); L.push(all(who.root, av + ": " + (k || "as always"))); who.root.removeFromParent(); who.dispose(); }
  return L;
}

const ALL = ["dolphin", "wombat", "turtle", "cockatoo", "koala", "platypus", "kookaburra", "kangaroo", "magpie", "wallaby"], jobs = [], THINGS = [...fs.readFileSync(path.join(root, "furnish3d.js"), "utf8").match(/export const THINGS = \{([\s\S]*?)\};/)[1].matchAll(/(\w+): \{ at:/g)].map(m => m[1]);
for (const k of ["things", "rides", "wear"]) if (!ONLY || ONLY === k) for (const av of k === "things" ? THINGS : ALL) jobs.push([k, av]);
const res = []; await Promise.all([0, 1, 2].map(async n => { const mine = jobs.filter((j, i) => i % 3 === n), kinds = [...new Set(mine.map(j => j[0]))]; for (const k of kinds) res.push(...await some(k, mine.filter(j => j[0] === k).map(j => j[1]))); })); srv.close();
const bad = res.filter(r => r.red > 3), seen = res.reduce((n, r) => n + r.seen, 0); if (process.env.TP_SHOW) for (const r of bad) if (r.shot) fs.writeFileSync(path.join(process.env.TP_SHOW, r.name.replace(/\W+/g, "-") + ".png"), Buffer.from(r.shot.split(",")[1], "base64"));
if (process.env.TP_SAY) for (const r of res) if (r.red) console.log("  .", r.name, r.red, "of", r.on, r.at);
for (const r of bad) console.log(`  \u2717 one sees into ${r.name}: ${r.red} of ${r.on} dots, ${r.at}`);
console.log(bad.length ? `holes: ${res.length} things from ${seen} places, ${bad.length} open, FAILED` : `holes: ${res.length} things from ${seen} places, nothing open, passed`); process.exit(bad.length ? 1 : 0);
