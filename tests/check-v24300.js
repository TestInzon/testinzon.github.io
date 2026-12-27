// check-v24300 — v2.430.0 · nine homes of My house are built in Blender (Wally's waits for his new character sheet) (homes3d.js, homes3d/, tools/blender/homes/): every file is
// there and whole, light enough for a phone, nothing stands where a vehicle turns or where the character stands, a car fits through
// every door, one thing in each home is alive, and all have their name in both languages.   node tests/check-v24300.js
const fs = require("fs"), path = require("path"), zlib = require("zlib"), { pathToFileURL } = require("url"), { registerHooks } = require("module"), root = path.join(__dirname, "..");
let pass = 0, fail = 0; const check = (n, ok) => { ok ? pass++ : (fail++, console.log("FAIL  " + n)); }, read = f => fs.readFileSync(path.join(root, f), "utf8"), size = f => { try { return fs.statSync(path.join(root, f)).size; } catch (e){ return 0; } };
registerHooks({ resolve: (s, c, next) => s === "three" ? { url: pathToFileURL(path.join(root, "vendor/three-0.160.0.module.min.js")).href, shortCircuit: true } : next(s, c) });
const quiet = () => new Proxy(function(){}, { get: (t, k) => k === Symbol.toPrimitive ? () => 0 : quiet(), apply: () => quiet(), set: () => true }), element = () => ({ width: 1, height: 1, style: {}, getContext: quiet, addEventListener(k, f){ if (k === "load") setTimeout(() => f.call(this)); }, removeEventListener(){} });
globalThis.document = { createElement: element, createElementNS: element }; globalThis.self = globalThis;
globalThis.fetch = async u => { const b = fs.readFileSync(new URL(String(u).split("?")[0])); return { ok: true, arrayBuffer: async () => b.buffer.slice(b.byteOffset, b.byteOffset + b.length) }; };
const IDS = ["dolphin", "wombat", "turtle", "cockatoo", "koala", "platypus", "kookaburra", "kangaroo", "magpie"];
(async () => {
  const load = f => import(pathToFileURL(path.join(root, f)).href), T = await load("vendor/three-0.160.0.module.min.js"), { home } = await load("homes3d.js"); let all = 0;
  for (const id of IDS){
    const z = size("homes3d/" + id + ".room.gz"), p = size("homes3d/" + id + ".webp"), v = ["-yard.room.gz", "-yard.webp", "-ground.webp", "-land.webp"].map(x => size("homes3d/" + id + x)); all += z + p + v.reduce((a, b) => a + b, 0);
    check(id + ": the room's two files, light (" + Math.round((z + p) / 1024) + " KB)", z && p && z + p < 640e3 && size("homes3d/" + id + ".room") > 0);
    { const n = v.reduce((a, b) => a + b, 0); check(id + ": what lies round it is there, and light too (" + Math.round(n / 1024) + " KB)", v.every(Boolean) && n < 640e3 && zlib.gunzipSync(fs.readFileSync(path.join(root, "homes3d", id + "-yard.room.gz"))).equals(fs.readFileSync(path.join(root, "homes3d", id + "-yard.room")))); }
    if (!z) continue; check(id + ": squeezed and plain are the same", zlib.gunzipSync(fs.readFileSync(path.join(root, "homes3d", id + ".room.gz"))).equals(fs.readFileSync(path.join(root, "homes3d", id + ".room"))));
    const h = await home(id, { lite: true }), a = new T.Vector3(), b = new T.Vector3(), c = new T.Vector3(), q = new T.Vector3(); let whole = true, faces = 0, out = 0, close = [], near = 0, gate = [];
    h.group.updateMatrixWorld(true);
    h.group.traverse(m => { if (!m.isMesh || !m.geometry.index || !m.name) return; const P = m.geometry.attributes.position, U = m.geometry.attributes.uv, I = m.geometry.index.array; const O = /^(yard|ground|land)$/.test(m.name); if (O) out += I.length / 3; else faces += I.length / 3;
      for (let i = 0; i < I.length; i++) if (I[i] >= P.count || !O && !(U.getX(I[i]) >= 0 && U.getX(I[i]) <= 1)) whole = false;
      if (/plate|rug|land/.test(m.name)) return;
      for (let i = 0; i < I.length; i += 3){ a.fromBufferAttribute(P, I[i]); b.fromBufferAttribute(P, I[i + 1]); c.fromBufferAttribute(P, I[i + 2]); for (const o of [a, b, c]) o.applyMatrix4(m.matrixWorld);
        for (const [x, y, w] of [[1, 0, 0], [0, 1, 0], [0, 0, 1], [1 / 3, 1 / 3, 1 / 3], [.5, .5, 0], [0, .5, .5], [.5, 0, .5]]){ q.set(0, 0, 0).addScaledVector(a, x).addScaledVector(b, y).addScaledVector(c, w);
          if (q.y > .05 && q.y < 1.35){ const r = Math.min(Math.hypot(q.x - 1.12, q.z + .35), Math.hypot(q.x - .2, q.z - .35)); if (r < 2) close.push(r.toFixed(2) + " at " + [q.x, q.y, q.z].map(n => n.toFixed(1))); if (Math.hypot(q.x + 1.5, q.z - .95) < .85) near++; }
          if (q.z < -2.7 && q.z > -3.3 && q.y > .3 && q.y < 1.2) gate.push(q.x); } } });
    check(id + ": whole, and no more than a phone draws easily (" + faces + " faces, " + out + " round it)", whole && faces < 62000 && out > 9000 && out < 41000);
    check(id + ": nothing stands where the plate turns" + (close.length ? " (" + close[0] + ")" : ""), !close.length); check(id + ": nothing stands where the character stands", !near);
    gate.push(-3.6, 3.6); gate.sort((x, y) => x - y); let wide = 0; for (let i = 1; i < gate.length; i++) if (gate[i - 1] < 1.2 && gate[i] > -1.2) wide = Math.max(wide, gate[i] - gate[i - 1]); check(id + ": a car fits through the door (" + wide.toFixed(2) + " m)", wide > (id === "turtle" ? 2.8 : 2));
    // the owner, 26 Dec 2026: "Allow only 1 major signature piece on the room for each avatar's garage": what stood there besides is sold in the shop
    check(id + ": nothing loose stands in the room any more, and one can look all the way round it", Object.keys(h.pieces).length === 0 && h.wide === true);
    const shelf = async n => { let c = 0; (await home(id, { lite: true, badges: n })).group.traverse(m => { if (/^m-\d$/.test(m.name) && m.visible) c++; }); return c; }; check(id + ": as many badges on the shelf as somebody has, five at most", await shelf(0) === 0 && await shelf(2) === 2 && await shelf(9) === 5);
    const at = [], look = () => { const o = []; h.group.traverse(m => o.push(m.position.toArray().concat(m.rotation.x, m.rotation.y, m.rotation.z))); return JSON.stringify(o); }; for (const t of [0, .4, .8, 1.3]){ h.live(t); at.push(look()); } check(id + ": one thing in the home is alive", new Set(at).size > 2);
  }
  check("all together stay under 9 MB, one of them is all anybody loads at once (" + (all / 1048576).toFixed(1) + ")", all < 9 * 1048576);
  const js = read("homes3d.js").replace(/\/\*[\s\S]*?\*\//g, ""), h3 = read("house3d.js"), ho = read("house.js"), page = read("house.html");
  check("with calm movement everything rests", /if \(!o\.calm\) room\.live\(now\)/.test(h3)); check("a home that can't be fetched leaves the picture, and no open canvas", /catch \(e\) \{ R\.dispose\(\)/.test(h3));
  { const own = Function("return " + js.match(/const OWN = (\{[\s\S]*?\});/)[1])(); check("each home has colours of its own for a show", IDS.every(a => own[a] && own[a].length === 3 && own[a].every(c => /^#[0-9a-f]{6}$/i.test(c))) && /home: \{ f: R\.floor, w: /.test(js)); }
  check("a character without a pose of its own (Wally, for now) is never asked for one", /L = POSE\[id\] \? SHARED\.concat\(id, id\) : SHARED\.slice\(\)/.test(read("house-show3d.js")));
  check("nobody hangs up pictures of themselves: Sunny's frames show the salon's tools", !/def crest/.test(read("tools/blender/homes/rooms/cockatoo.py")));
  check("it knows no role, no room of players, no chance", !/impost|\brole|firebase|Math\.random/i.test(js)); check("the page asks for this version of it", /"\.\/homes3d\.js": "\.\/homes3d\.js\?v=/.test(page) && /"\.\/garages3d\.js": "\.\/garages3d\.js\?v=/.test(page));
  check("Wally keeps his first home until his sheet is here, in the same form", /id === 'wally' \? await old\(id, o\) : await home\(/.test(h3) && /import\('\.\/garages3d\.js'\)/.test(h3) && !size("homes3d/wallaby.room")); check("and what lies round Wally's is there too", ["-yard.room", "-yard.room.gz", "-yard.webp", "-ground.webp", "-land.webp"].every(x => size("homes3d/wallaby" + x)) && ["grass", "sand", "soil", "cobble"].every(x => size("homes3d/tile-" + x + ".webp")));
  const names = Function("return " + ho.match(/var HOME = (\{[\s\S]*?\});/)[1])(); check("a name for each, in English and Korean", Object.keys(names).length === 10 && Object.keys(names).every(id => names[id] && /^[A-Z][a-z]+'s /.test(names[id][0]) && /[가-힣]/.test(names[id][1])) && new Set(Object.values(names).map(n => n[0].replace(/^\w+'s /, ""))).size === 10);
  check("Home's door drops a picture kept from the old garage", /return \["home2", p\.uid/.test(read("shells.js")));
  check("no name of a home that is gone", !/lighthouse|hangar|art studio|river shed|등대|격납고|화실/i.test(JSON.stringify(names)) && !/hangar|art studio|river shed|격납고|화실/.test(ho));   // a lighthouse may be bought for the corner (v2.538.0), it is nobody's home any more
  console.log((fail ? "FAILED" : "OK") + " check-v24300: " + pass + " passed, " + fail + " failed"); process.exit(fail ? 1 : 0);
})().catch(e => { console.log("FAIL  " + (e && e.stack || e)); process.exit(1); });
