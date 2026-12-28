// tests/blur.mjs — in the 3D films things grow softer the farther away they are (the owner, 28 December 2026: "ensure the distance blurs more when
// things are far away and less when things are closer. Not just like it's blurred because it's far. And it's like one setting of blur").
//   a board, half black and half white, is put at one distance after the other and drawn through lens.js; how wide the edge between black and white
//     has become is measured in the picture: nothing in the sharp part, then more at every step, evenly, up to the far end, on large and small screens
//   a sharp thing before a soft land has no ring and no glow around it, and the land right beside it is as soft as elsewhere
//   something soft before something softer goes over into it, without an edge that stands there sharp
//   every film's own settings leave room: none has everything at one strength (that was the fault: all from a metre behind the faces was at the end)
// tests/run-all.sh runs it; it says NOT RUN without a browser. TP_ROOT=folder: the same check on another copy.
import http from "http"; import fs from "fs"; import path from "path"; import { createRequire } from "module"; import { fileURLToPath } from "url";
const root = process.env.TP_ROOT || path.join(path.dirname(fileURLToPath(import.meta.url)), "..");
let puppeteer, chromium;
for (const dir of [process.env.TP_BROWSER, root, path.join(root, ".."), "/home/claude/rig"].filter(Boolean)){
  try { const q = createRequire(path.join(dir, "x.js")); puppeteer = (await import(q.resolve("puppeteer-core"))).default; chromium = (await import(q.resolve("@sparticuz/chromium"))).default; break; } catch (e){ puppeteer = null; }
}
if (!puppeteer || !chromium){ console.log("blur: NOT RUN, no browser here. After a change to lens.js run this where there is one."); process.exit(0); }
const bad = []; let pass = 0; const check = (n, ok, x) => { if (ok) pass++; else bad.push(n + (x === undefined ? "" : ": " + JSON.stringify(x))); };
const srv = http.createServer((q, r) => { const u = decodeURIComponent(q.url.split("?")[0]); if (u === "/__blur.html"){ r.writeHead(200, { "content-type": "text/html" }); return r.end("<!doctype html><meta charset=utf-8><body>"); } const f = path.join(root, u); if (!f.startsWith(root) || !fs.existsSync(f) || fs.statSync(f).isDirectory()){ r.writeHead(404); return r.end(); } r.writeHead(200, { "content-type": path.extname(f) === ".js" ? "text/javascript" : "application/octet-stream" }); fs.createReadStream(f).pipe(r); });
await new Promise(f => srv.listen(0, "127.0.0.1", f));
const b = await puppeteer.launch({ executablePath: await chromium.executablePath(), headless: "shell", protocolTimeout: 120000, args: ["--no-sandbox", "--no-proxy-server", "--host-resolver-rules=MAP * ~NOTFOUND, EXCLUDE 127.0.0.1", "--use-gl=angle", "--use-angle=swiftshader", "--enable-unsafe-swiftshader", "--ignore-gpu-blocklist"] });
const p = await b.newPage(); p.on("pageerror", e => bad.push("fault in the page: " + e.message.slice(0, 200))); p.on("console", m => { if (/shader|GLSL/i.test(m.text()) && m.type() === "error") bad.push(m.text().slice(0, 300)); });
await p.goto("http://127.0.0.1:" + srv.address().port + "/__blur.html");
const R = await p.evaluate(async () => {
  const { THREE } = await import("/podium3d-kit.js?v=2"), { lens, softness, MOST } = await import("/lens.js"), out = { MOST, sizes: [], has: !!softness };
  const gl = new THREE.WebGLRenderer({ antialias: true, preserveDrawingBuffer: true }), g = gl.getContext(), L = lens(gl), S = new THREE.Scene(), c = new THREE.PerspectiveCamera(40, 16 / 9, .1, 4000); c.lookAt(0, 0, -1);
  const plain = (col, x, z, w, h) => { const m = new THREE.Mesh(new THREE.PlaneGeometry(w, h), new THREE.MeshBasicMaterial({ color: col, toneMapped: false })); m.position.set(x, 0, -z); S.add(m); return m; };
  const row = (w, h, y = .5) => { const a = new Uint8Array(w * 4); g.readPixels(0, Math.round(h * y), w, 1, g.RGBA, g.UNSIGNED_BYTE, a); return Array.from({ length: w }, (_, i) => a[i * 4]); }, red = r => Math.round(r);
  // how wide the step from black to white is, as a share of the height: the spread of its slope
  const wide = (a, h) => { let s = 0, m = 0, v = 0; const d = a.slice(1).map((x, i) => Math.max(0, x - a[i])); d.forEach((k, i) => { s += k; m += k * i; }); m /= s; d.forEach((k, i) => { v += k * (i - m) ** 2; }); return Math.sqrt(v / s) / h; };
  const look = { from: .2, to: 3.4, open: .15 }, AT = [2, 3.3, 3.8, 4.4, 5.2, 6.8, 10, 17, 40, 200];
  for (const [w, h] of [[1280, 720], [1920, 1080], [704, 396], [480, 270]]){ gl.setSize(w, h, false); L.resize(); const got = [];
    for (const d of AT){ const k = d * 2, l = plain("#000", -k / 2, d, k, k), r = plain("#fff", k / 2, d, k, k); L.draw(S, c, look); got.push(+wide(row(w, h), h).toFixed(5)); S.remove(l, r); }
    out.sizes.push({ h, got }); }
  out.at = AT; out.want = softness ? AT.map(d => softness(look, d)) : [];
  // a sharp red thing before a soft grey land: the land right beside it must stay as grey as without it
  { const [w, h] = [1280, 720]; gl.setSize(w, h, false); L.resize(); plain("#505050", 0, 20, 80, 60); L.draw(S, c, look); const free = row(w, h); const q = plain("#ff0000", 0, 2.6, .8, .8); L.draw(S, c, look); const a = row(w, h), sharp = (gl.render(S, c), row(w, h)); S.remove(q);
    const on = sharp.findIndex((x, i) => i > 300 && x === 255), off = sharp.lastIndexOf(255); let ring = 0; for (let k = 4; k < 60; k++) ring = Math.max(ring, Math.abs(a[on - k] - free[on - k]), Math.abs(a[off + k] - free[off + k])); out.ring = ring; out.inside = Math.max(...Array.from({ length: off - on - 7 }, (_, k) => 255 - a[on + 4 + k])); S.clear(); }
  // a lamp half way to a dark sky: no step between two dots that is steeper than its own softness makes it
  { const [w, h] = [1280, 720]; plain("#101030", 0, 60, 200, 200); const z = 7, m = new THREE.Mesh(new THREE.CircleGeometry(.12, 32), new THREE.MeshBasicMaterial({ color: "#fff", toneMapped: false })); m.position.set(0, 0, -z); S.add(m); L.draw(S, c, look); const a = row(w, h); let step = 0; for (let i = 1; i < w; i++) step = Math.max(step, Math.abs(a[i] - a[i - 1])); out.lamp = step; out.lampTop = Math.max(...a); }
  return out;
});
await b.close(); srv.close();
const T = R.at;
check("lens.js says how soft something is at a distance (softness)", R.has);
for (const { h, got } of R.sizes){ const n = h + " high", one = 1 / h, grow = got.slice(2);
  check(`${n}: what is meant to be sharp is sharp`, got[0] < one && got[1] < one, got.slice(0, 2));
  grow.forEach((x, i) => { if (i) check(`${n}: softer at ${T[i + 2]} m than at ${T[i + 1]} m`, x > grow[i - 1] * (h > 300 ? 1.03 : 1.001), [grow[i - 1], x]); });
  check(`${n}: right behind the sharp part it only begins`, grow[0] < grow[grow.length - 1] * .3, grow); check(`${n}: a metre and a half on it is far from the end`, got[T.indexOf(5.2)] < grow[grow.length - 1] * .55, got);
  if (R.has && h > 390) got.forEach((x, i) => { if (R.want[i] * h > 2.5) check(`${n}: as soft at ${T[i]} m as softness() says`, Math.abs(x / R.want[i] - 1) < .3, [x, +R.want[i].toFixed(5)]); }); }
check("no ring around a sharp thing: the soft land beside it stays what it is", R.ring <= 7, R.ring); check("and nothing of the land gets into it", R.inside <= 3, R.inside);
check("a lamp before a darker sky has no hard edge", R.lamp <= Math.max(3, R.lampTop * .1), [R.lamp, R.lampTop]);
console.log("  how wide an edge has become at " + T.join(", ") + " m, in thousandths of the height: " + R.sizes[0].got.map(x => (x * 1000).toFixed(1)).join(", "));
if (bad.length){ console.log("blur: " + bad.length + " wrong\n  " + bad.join("\n  ")); process.exit(1); }
console.log("blur: " + pass + " passed");
