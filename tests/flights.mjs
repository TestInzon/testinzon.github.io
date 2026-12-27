// tests/flights.mjs — every film of ours flown from end to end, sixty pictures a second, with nothing painted.
// The owner, 26 December 2026, of the flight up the Mountain: "felt very jaggy, better to be smoother". It had followed
// a river's bends, so the picture swung left and right twice in two seconds. Fails when, within one shot, the camera
//   · swings to and fro: more than one change of direction left and right, or up and down, or leaning over
//     (what a hand would do, under 1.5 degrees, doesn't count). A long flight may turn once every two seconds,
//     and a camera that rides along with a car goes where the road goes;
//   · stays with a shot for less than nine tenths of a second ("it too fast… when it changes camera angle between characters");
//   · starts, stops or changes its turning with a jerk, or its speed over the ground in the picture.
// A shake that belongs to a blow (a stamp comes down, a winner lands) is named here and left out.
//   node tests/flights.mjs [stamp] [podium] [race] [impostor]   Needs a browser, as tests/center.mjs does.
// A new film: add it to FILMS. How to fly well: flight-path.js, and 13pages/depth-check.md.
import http from "http"; import fs from "fs"; import path from "path"; import { createRequire } from "module"; import { fileURLToPath } from "url";
const root = process.env.TP_ROOT || path.join(path.dirname(fileURLToPath(import.meta.url)), ".."), only = process.argv.slice(2);
let puppeteer, chromium;
for (const dir of [process.env.TP_BROWSER, root, path.join(root, ".."), "/home/claude/rig"].filter(Boolean)){
  try { const q = createRequire(path.join(dir, "x.js")); puppeteer = (await import(q.resolve("puppeteer-core"))).default; chromium = (await import(q.resolve("@sparticuz/chromium"))).default; break; } catch (e){ puppeteer = null; }
}
if (!puppeteer || !chromium){ console.log("flights: NOT RUN, no browser here. After a change to a film's camera, film it at sixty pictures a second and watch it."); process.exit(0); }
const T = { ".html": "text/html", ".js": "text/javascript", ".webp": "image/webp", ".png": "image/png", ".json": "application/json", ".mp3": "audio/mpeg" };
const srv = http.createServer((q, r) => { const u = decodeURIComponent(q.url.split("?")[0]); if (u === "/__fly.html"){ r.writeHead(200, { "content-type": "text/html" }); return r.end("<!doctype html><meta charset=utf-8><body>"); } const f = path.join(root, u); if (!f.startsWith(root) || !fs.existsSync(f) || fs.statSync(f).isDirectory()){ r.writeHead(404); return r.end(); } r.writeHead(200, { "content-type": T[path.extname(f)] || "application/octet-stream" }); fs.createReadStream(f).pipe(r); });
await new Promise(f => srv.listen(0, "127.0.0.1", f)); const base = "http://127.0.0.1:" + srv.address().port;
const b = await puppeteer.launch({ executablePath: await chromium.executablePath(), headless: "shell", protocolTimeout: 900000, args: ["--no-sandbox", "--no-proxy-server", "--disable-gpu", "--host-resolver-rules=MAP * ~NOTFOUND, EXCLUDE 127.0.0.1"] });
const VER = (/\?v=[\d.]+/.exec(fs.readFileSync(path.join(root, "race-fly.js"), "utf8")) || [""])[0];

// what runs in the page. Each film answers { shots: [{ name, T (s), at(t in s) -> camera, skip: [[from, to], ...] }] }
const inPage = async (which, VER, tall, PL) => {
  const w = tall ? 390 : 1280, h = tall ? 760 : 692, asp = w / h;
  const any = () => new Proxy(function(){}, { get: (t, k) => k === Symbol.toPrimitive ? () => 0 : k === "then" ? undefined : k in t ? t[k] : t[k] = any(), apply: () => any(), set: (t, k, v) => { t[k] = v; return true; } });
  const paint = () => { const g = { domElement: document.createElement("canvas"), shadowMap: {}, info: { render: {} }, capabilities: { getMaxAnisotropy: () => 1 } }; return new Proxy(g, { get: (t, k) => k in t ? t[k] : t[k] = () => {}, set: (t, k, v) => { t[k] = v; return true; } }); };
  window.TPGL = { renderer: paint, free(){}, size(){}, can: () => true }; window.requestIdleCallback = f => setTimeout(f, 0);
  const K = await import("/podium3d-kit.js?v=2"), THREE = K.THREE;
  const somebody = () => ({ root: new THREE.Group(), height: 2, id: "", info: { kind: "arms" }, bones: any(), bodyTo: {}, pose(){}, express(){}, lookAt(){}, hold(){}, update(){}, dispose(){}, feel(){} });
  const shots = [];
  if (which === "stamp"){
    const M = await import("/stamp-cine3d.js"), Tm = M.T, E = M.E, F = await M.make({ people: ["dolphin", "wombat", "turtle"].map((a, i) => ({ id: "p" + i, name: "P" + i, avatarId: a, me: !i })), character: async () => somebody(), gl: paint(), lite: true, tall, font: "sans-serif" }); F.resize(w, h);
    const add = (name, a, z, end, skip) => shots.push({ name, T: (z - a) / 1000 - .001, at: t => F.pose(a + t * 1000, end), skip });
    add("up the Mountain and in at the doors", 0, Tm.hall); add("over the desks", Tm.hall, Tm.desk); add("along the front row", Tm.desk, Tm.count); add("three, two, one", Tm.count, Tm.end, false, [0, 1, 2].map(n => [n * Tm.beat / 1000, n * Tm.beat / 1000 + .5]));
    add("papers marked", 0, E.up, true); add("papers up", E.up, E.all, true); add("the seal", E.all, E.end, true, [[(E.blow - E.all) / 1000, (E.blow - E.all) / 1000 + .6]]);
  }
  if (which === "race"){
    const R = await import("/race-fly.js" + VER), S = await import("/race-shapes.js" + VER), ids = Object.keys(window.TPRace && TPRace.maps || {}).concat(["circuit", "mountain", "outback", "beach", "harvest", "city", "blossom"]);
    const F = R.makeFilm({ renderer: paint(), scene: new THREE.Scene(), MAT: any(), pMat: { uniforms: { uScale: {}, uDust: { value: new THREE.Color() } } }, calm: () => false, clock: () => 1, always: () => true, ratio: () => 1, cars: () => [], def: async id => { const m = await import("/race-tracks/" + id + ".js" + VER); return m.default || m.track || Object.values(m)[0]; }, busy: () => false, paper: () => new THREE.Texture(), take(){}, give(){}, drive(){} });
    for (const id of ids){ await F.ready(id); const W = F.worlds.get(id); if (!W) throw new Error("no world " + id); const add = (n, q) => { if (q) shots.push({ rides: !!q.car, name: id + ", " + n + " " + (q.name || ""), T: Math.min(q.T, 9), at: t => { F.still({ W, shot: q, t, w, h, box: document.body }); F.cam.updateMatrixWorld(); return F.cam; } }); };
      const trip = F.trip(W, 5200); for (let i = 0; i < 3; i++) add("before the race", trip(i)); const roll = F.roll(W); for (let i = 0; i < 12; i++) add("in the lobby", roll(i)); }
  }
  if (which === "podium"){ // the endings. Impostor's: both sides, a small and a full stage, in all seven places
    const D = await import("/podium3d-side.js"), I = await import("/podium3d-impostor.js"), { plan } = await import("/podium3d-scene.js"), cam = new THREE.PerspectiveCamera(), BAR = 5000 / 3;
    for (const id of PL){ await I.ready(id); const room = await I.room(id)({ lite: true, half: 4, front: 1.6, back: -1.6, aisle: 1.7 });
      for (const win of ["town", "wolf"]) for (const n of [2, 8]){ const f = 7200, at = k => Math.round(f + k * BAR), Q = { open: 0, walk: 2600, wait: 5200, first: f, behind: at(2), faces: at(3), bow: at(5), party: at(win === "wolf" ? 6 : 5), one: at(win === "wolf" ? 8 : 7), photo: at(win === "wolf" ? 9 : 8) };
        const who = Array.from({ length: n }, (_, i) => "p" + i), lay = plan([{ place: 1, ids: who }], [], true, tall, who, tall ? 3 : 5), st = lay.steps[0], L = { w: Math.max(st.w, 3.2) + .5, h: 1, back: -st.d / 2 - .35, front: st.d / 2 + .35, rows: st.rows, n, lose: 2, arc: 1.2, ow: lay.ow, many: lay.rows }, film = D.shots(Q, L, asp, room, win, false);
        film.forEach((s, i) => { const T = (s.d || film[i + 1].at - s.at) / 1000; shots.push({ name: `${id}, ${win} ${n}, ${s.name}`, T: T - .001, at: t => { const c = s.f(t / T); cam.position.set(...c.p); cam.fov = c.f; cam.lookAt(...c.q); cam.updateMatrixWorld(); return cam; } }); }); } }
    /* and the podium with steps: the finish line, every raced track and the stamp festival; alone, three, ties, two teams */
    const { film } = await import("/podium3d-scene.js"), { PLACES, raced } = await import("/podium3d-places.js"), at3 = { 1: 6100, 2: 3700, 3: 1900 };
    const places = { finish: PLACES.finish, festival: PLACES.festival }; for (const id of ["circuit", "mountain", "outback", "beach", "harvest", "city", "blossom"]) places["raced " + id] = await raced(id, 1, VER);
    for (const [id, make] of Object.entries(places)) for (const [n, team] of [[[1, 1, 0]], [[1, 1, 1]], [[3, 1, 2]], [[5, 5, 0], true]]){
      let k = 0; const G = n.map((c, i) => ({ place: i + 1, ids: Array.from({ length: c }, () => "p" + k++) })).filter(g => g.ids.length), rest = team ? [] : ["q1", "q2", "q3"], lay = plan(G, rest, !!team, tall), marks = G.map(g => g.place).sort((a, b) => b - a);
      const place = await make({ lite: true, calm: false, span: lay.x1 - lay.x0, half: Math.max(lay.x1, -lay.x0), front: lay.front, first: 6100, marks: at3, cars: [], sign: "" }), S = film({ lay, at: at3, marks, asp, team: !!team, others: rest.length, open: place.open, party: place.party, calm: false }); if (place.end) place.end();
      S.forEach((s, i) => { const T = (s.d || S[i + 1].at - Math.max(0, s.at)) / 1000; shots.push({ name: `${id}, ${n}${team ? " in teams" : ""}, ${s.name}`, T: T - .001, at: t => { const c = s.f(t / T); cam.position.set(...c.p); cam.fov = c.f; cam.lookAt(...c.q); cam.updateMatrixWorld(); return cam; } }); }); }
  }
  const S0 = 1 / 60, out = [];
  if (which === "impostor"){ // one whole round at the table, then the scenery shots of all seven places
    const M = await import("/impostor-3d/film.js"), cast = [2, 3, 0, 5, 1], people = await M.cast(cast, true), cam = new THREE.PerspectiveCamera(), made = {}, keep = (o, name, t, c, free) => { const m = c.matrixWorld.elements; o.p.push([t - o.t0, m[8], m[9], m[10], m[1], m[5], m[12], m[13], m[14], c.fov]); if (free) o.skip.push([t - o.t0 - S0, t - o.t0 + S0]); };
    const film = async (place, marks, who = cast, ppl = people) => { await M.ready(place); const F = M.makeFilm(document.createElement("canvas"), { cast: who, people: ppl, place, light: true, renderer: paint(), pics: { front: "", wolf: "" }, marks, seed: 3, font: "sans-serif" }); F.size(w, h, 1); return F; };
    const marks = []; let at = 0; const add = (k, d, o = {}) => { marks.push({ k, at, day: 0, dawn: .01, ...o }); at += d; };
    add("lobby", 40); add("open", 5); add("deal", 7); add("write", 25); cast.forEach((c, i) => add("clue", 3.4, { seat: i, text: "a" })); add("debate", 19); add("say", 4, { seat: 1, talk: 1.6 }); add("choose", 26); add("count", 4.5, { votes: { 0: 1, 1: 2, 2: 1, 3: 1, 4: 0 } }); const order = who => cast.map((c, i) => ({ seat: i, away: i % 2 === 0 })).filter(o => o.seat !== who);
    for (const who of [3, 1]){ add("stand", 17.5, { seat: who }); add("decide", 10, { seat: who }); add("verdict", 1 + .9 * 4 + .9 + 2.6, { seat: who, order: order(who) }); if (who === 3){ add("stays", 5, { seat: 3 }); add("choose", 3); } }
    add("leave", 2.75, { seat: 1 }); add("note", 6.5, { seat: 1, open: 2.2 }); add("reveal", 5, { seat: 1, empty: true, d: 1.6, wolf: false }); add("guess", 6, { seat: 1 });   // on the stand, away, the note, the card, and the last guess
    for (const kind of ["saved", "taken"]){ add("sleep", 3); add("dawn", 9.6, { seat: 2, kind, note: kind === "taken" }); } add("note", 6, { seat: 2, open: 2.2 }); add("write", 6);   // the two mornings
    add("accused", 3.4, { seat: 1 }); add("reveal", 7, { seat: 1, d: 2.6, wolf: true }); add("after", 24, { win: "town", wolf: [1] });
    const F = await film("village", marks); let cur = null, was = null; const lamps = []; F.scene.traverse(o => { if (o.isLight && !o.isAmbientLight) lamps.push(o); });
    // within one picture no lamp goes on, off or elsewhere at once, and nothing big comes or goes in the middle of the frame
    const calm = (o, t) => { const now = { id: o.id, on: lamps.map(l => l.intensity), at: lamps.map(l => l.position.clone()), up: F.scene.children.map(c => c.visible ? Math.min(1, c.scale.x) : 0) }; if (was && was.id === o.id) lamps.forEach((l, i) => { if (Math.abs(now.on[i] - was.on[i]) > .2 * Math.max(1, was.on[i]) || now.at[i].distanceTo(was.at[i]) > .6) (o.jumps = o.jumps || []).push(l.type + " at " + (t - o.t0).toFixed(2) + " s: " + was.on[i].toFixed(1) + " to " + now.on[i].toFixed(1)); }), now.up.forEach((v, i) => { if (Math.abs(v - was.up[i]) > .3 && F.scene.children[i].isGroup) (o.jumps = o.jumps || []).push("part " + i + (v ? " comes" : " goes") + " at " + (t - o.t0).toFixed(2) + " s"); }); was = now; };
    for (let t = 0; t < at; t += S0){ F.show(t); const L = F.last, id = L.br ? "" : L.k + " " + L.shot; if (!id){ cur = null; continue; } if (!cur || cur.id !== id){ cur = { id, t0: t, name: "at the table, " + id, skip: [], p: [] }; out.push(cur); } F.cam.updateMatrixWorld(); keep(cur, id, t, F.cam, L.whip > .01 || L.pop > .02); if (!/^(reveal|after)/.test(id) && !(L.k === "dawn" && t - L.m.at < 5.4 && t - L.m.at > 4.5)) calm(cur, t); else was = null; }   // a card that turns may flash, and while the lids are closed nobody sees
    // on the stand nothing of the place comes between the camera and who stands there: their face, their chest, both sides, their middle, their hips (the library's reading desk did, 27 December)
    { const { THREE: T3 } = await import("/impostor-3d/stage.js"), ray = new T3.Raycaster(), P = new T3.Vector3(), R = new T3.Vector3();
      for (const place of PL) for (const who of [0, 4]){ const G = await film(place, [{ k: "deal", at: 0 }, { k: "stand", at: 9, seat: who, day: 0 }, { k: "decide", at: 26.5, seat: who }, { k: "leave", at: 36.5, seat: who }, { k: "note", at: 39.25, seat: who, open: 2.2 }]), o = { t0: 0, name: place + ", on the stand, seat " + who, skip: [], p: [] }; for (let i = 0; i < 60; i++) o.p.push([i * S0, 0, 0, -1, 0, 1, 0, 0, 0, 45]);
        for (let t = 11.6; t < 38.4; t += .3){ G.show(t); if (/^dec\d|^stand\d+d/.test(G.last.shot)) continue; G.scene.updateMatrixWorld(true); G.cam.updateMatrixWorld(); const w = G.at[who]; R.setFromMatrixColumn(G.cam.matrixWorld, 0); for (const [n, up, by] of [["face", 1.05, 0], ["chest", .3, 0], ["left side", .35, -.4], ["right side", .35, .4], ...(t < 36.5 ? [["middle", -.15, 0], ["hips", -.5, 0]] : [])]){ P.set(w.x, w.y + up, w.z).addScaledVector(R, by); const V = P.clone().project(G.cam); if (Math.abs(V.x) > .95 || Math.abs(V.y) > .95) continue; const d = P.distanceTo(G.cam.position); ray.set(G.cam.position, P.sub(G.cam.position).normalize()); ray.far = d - .5; if (ray.intersectObject(G.stand, true).some(h => !h.object.isPoints && !(h.object.material || {}).transparent)) (o.hidden = o.hidden || new Set()).add(n + " (" + G.last.shot.replace(/\d+/, " ") + ")"); } }
        if (o.hidden) o.jumps = ["something of the stand hides the " + [...o.hidden].join(", the ")]; out.push(o); if (G.dispose) try { G.dispose(true); } catch (e){} } }
    // whoever is sent away walks to the end, then the picture goes to their empty seat: they never vanish in view, note or no note, with less movement too
    { const { THREE: T3 } = await import("/impostor-3d/stage.js"), P = new T3.Vector3(), all = [2, 3, 0, 5, 1, 6, 7, 4, 8, 9], ppl = await M.cast(all, true);
      for (const place of PL) { const G = await film(place, [{ k: "deal", at: 0 }], all, ppl), o = { t0: 0, name: place + ", the end of the walk", skip: [], p: [] }; for (let i = 0; i < 60; i++) o.p.push([i * S0, 0, 0, -1, 0, 1, 0, 0, 0, 45]);
        for (const still of [false, true]) for (let who = 0; who < 10; who++){ G.setMarks([{ k: "deal", at: 0 }, { k: "stand", at: 9, seat: who, day: 0 }, { k: "decide", at: 26.5, seat: who }, { k: "leave", at: 36, seat: who }]);
          for (const t of [38.7, 38.8, 40]){ G.show(t, { still }); const a = G.actors[who], there = a.root.visible && a.C.root.visible, on = /^off/.test(G.last.shot); if (t < 38.75 ? !on || !there : on || there || G.stand.visible) (o.on = o.on || new Set()).add("seat " + who + (still ? ", less movement" : "") + " at " + (t - 36).toFixed(1) + " s, " + G.last.shot); } }
        if (o.on) o.jumps = ["the walk ends badly: " + [...o.on].slice(0, 4).join("; ")]; out.push(o); if (G.dispose) try { G.dispose(true); } catch (e){} } }
    // nothing hangs or stands right before the camera while somebody is on the stand, walks off or sits down again (a strap of the night train did, 27 December): a grid of looks, none of them may end within 50 cm but at a guest
    { const { THREE: T3 } = await import("/impostor-3d/stage.js"), ray = new T3.Raycaster(), P = new T3.Vector2();
      for (const n of [4, 9]){ const C = [2, 3, 0, 5, 1, 6, 7, 4, 8, 9].slice(0, n), ppl = await M.cast(C, true); for (const place of PL){ const G = await film(place, [{ k: "deal", at: 0 }], C, ppl), o = { t0: 0, name: place + ", room for the camera, table for " + n, skip: [], p: [] }; for (let i = 0; i < 60; i++) o.p.push([i * S0, 0, 0, -1, 0, 1, 0, 0, 0, 45]);
        for (const who of [0, n >> 1, n - 1]){ G.setMarks([{ k: "deal", at: 0 }, { k: "stand", at: 9, seat: who, day: 0 }, { k: "decide", at: 26.5, seat: who }, { k: "verdict", at: 36, seat: who, order: [] }, { k: "stays", at: 39, seat: who }, { k: "stand", at: 50, seat: who }, { k: "leave", at: 67, seat: who }, { k: "note", at: 69.75, seat: who, open: 2.2 }]);
          for (const t of [9.2, 10.6, 11.6, 12, 12.4, 13, 13.8, 14.2, 16, 18, 19, 21, 24, 27, 30, 34, 37, 38.5, 40, 42, 46, 67.3, 68.4, 69.4, 71, 74]){ G.show(t); G.scene.updateMatrixWorld(true); G.cam.updateMatrixWorld(); let hit = 0; const by = {}; for (const x of [-.8, -.4, 0, .4, .8]) for (const y of [-.8, -.4, 0, .4, .8]){ ray.setFromCamera(P.set(x, y), G.cam); ray.near = .02; ray.far = .5; if (ray.intersectObjects([G.room.group, G.stand, G.table].filter(Boolean), true).some(h => { if (h.object.isPoints || (h.object.material || {}).transparent) return false; for (let q = h.object; q; q = q.parent) if (!q.visible) return false; o.what = (h.object.parent === G.table || h.object === G.table ? "table " + G.table.children.indexOf(h.object) : h.object.name || h.object.type) + " " + h.distance.toFixed(2); return true; })) hit++; } if (hit > 1) (o.near = o.near || new Set()).add(G.last.shot.replace(/\d+/, " ") + " seat " + who + " at " + t + " (" + hit + ", " + o.what + ")"); } }
        if (o.near) o.jumps = ["something stands right before the camera: " + [...o.near].slice(0, 6).join(", ")]; out.push(o); if (G.dispose) try { G.dispose(true); } catch (e){} } } }
    // nothing on the table lies over the last note, whoever's seat it is, by night and in the morning (the library's books did); while the answers turn there is always somebody in the picture, however few are left and however far apart
    { const { THREE: T3 } = await import("/impostor-3d/stage.js"), ray = new T3.Raycaster(), P = new T3.Vector3(), many = { 5: cast, 7: [2, 3, 0, 5, 1, 6, 7], 10: [2, 3, 0, 5, 1, 6, 7, 4, 8, 9] };
      for (const n of [5, 7, 10]){ const C = many[n], ppl = await M.cast(C, true); for (const place of PL){ const G = await film(place, [{ k: "deal", at: 0 }], C, ppl), o = { t0: 0, name: place + ", the last note, table for " + n, skip: [], p: [] }; for (let i = 0; i < 60; i++) o.p.push([i * S0, 0, 0, -1, 0, 1, 0, 0, 0, 45]);
        for (let who = 0; who < n; who++){ G.setMarks([{ k: "deal", at: 0 }, { k: "leave", at: 9, seat: who }, { k: "note", at: 11.75, seat: who, open: 2.2 }, { k: "sleep", at: 18 }, { k: "dawn", at: 21, seat: who, kind: "taken", note: true }, { k: "note", at: 30.6, seat: who, open: 2.2 }]);
          for (const t of [13.5, 14.5, 16, 28.5, 29.8, 32, 35]){ G.show(t); if (!G.note.visible) continue; G.scene.updateMatrixWorld(true); G.cam.updateMatrixWorld(); for (const [x, z] of [[0, 0], [-.28, .26], [.28, .26], [-.28, -.26], [.28, -.26], [0, .26]]){ P.set(x, .03, z).applyMatrix4(G.note.matrixWorld); const d = P.distanceTo(G.cam.position); ray.set(G.cam.position, P.sub(G.cam.position).normalize()); ray.far = d - .03; if (ray.intersectObject(G.table, true).some(h => { for (let q = h.object; q; q = q.parent) if (!q.visible) return false; return true; })) (o.hidden = o.hidden || new Set()).add(who); } } }
        if (o.hidden) o.jumps = ["something on the table lies over the note at seat " + [...o.hidden].join(", ")]; out.push(o); if (G.dispose) try { G.dispose(true); } catch (e){} }
        const G = await film("village", [{ k: "deal", at: 0 }], C, ppl), o = { t0: 0, name: "the answers, table for " + n, skip: [], p: [] }; for (let i = 0; i < 60; i++) o.p.push([i * S0, 0, 0, -1, 0, 1, 0, 0, 0, 45]);
        for (let who = 0; who < n; who++) for (const left of [[0, n - 1], [1, n - 1], [0, 2, n - 1], [0, n - 2, 1], Array.from({ length: n }, (_, i) => i)]){ const V = left.filter(i => i !== who); if (V.length < 2) continue; const step = V.length < 5 ? 1.4 : .9; G.setMarks([{ k: "deal", at: 0 }, { k: "stand", at: 5, seat: who }, { k: "decide", at: 22, seat: who }, { k: "verdict", at: 32, seat: who, step, order: V.map(seat => ({ seat, away: true })) }]);
          for (let t = 32.2; t < 32 + 1 + step * (V.length - 1) + .9 + 1; t += .1){ G.show(t); G.cam.updateMatrixWorld(); if (!V.some(i => { const s = G.seats[i]; P.set(s.x, 1.1, s.z).project(G.cam); return P.z < 1 && Math.abs(P.x) < 1.7 && Math.abs(P.y) < 1; })) (o.empty = o.empty || new Set()).add(V.join("+") + " for " + who + " at " + (t - 32).toFixed(1) + " " + V.map(i => { const s = G.seats[i]; P.set(s.x, 1.1, s.z).project(G.cam); return P.x.toFixed(1) + "/" + P.y.toFixed(1); }).join(" ")); } }
        if (o.empty) o.jumps = ["nobody is in the picture while the answers turn: " + [...o.empty].slice(0, 4).join("; ")]; out.push(o); if (G.dispose) try { G.dispose(true); } catch (e){} } }
    for (const place of PL){
      const B = (place === "village" ? F : await film(place, [{ k: "lobby", at: 0 }])).room.broll;
      for (const n in B){ const o = { t0: 0, name: place + ", " + n, skip: [], p: [] }; for (let t = 0; t <= B[n].d; t += S0){ const [a, q, f] = B[n].at(t / B[n].d); cam.position.set(...a); cam.up.set(0, 1, 0); cam.lookAt(...q); cam.fov = f; cam.updateMatrixWorld(); keep(o, n, t, cam); } out.push(o); }
    }
    return out.filter(o => o.p.length > 20);
  }
  for (const s of shots){ const p = []; for (let t = 0; t <= s.T; t += S0){ const c = s.at(t), m = c.matrixWorld.elements; p.push([t, m[8], m[9], m[10], m[1], m[5], m[12], m[13], m[14], c.fov]); } out.push({ name: s.name, rides: s.rides, skip: s.skip || [], p }); }
  return out;
};
const D = 180 / Math.PI, PL = eval(/const PLACES = ([^;]+);/.exec(fs.readFileSync(path.join(root, "impostor-3d/game.js"), "utf8"))[1]);
function judge(s){
  const n = s.p.length, yaw = [], pit = [], rol = []; let fov = 0;
  s.p.forEach(([, x, y, z, u1, u5, , , , f], i) => { let a = Math.atan2(-x, -z) * D; if (i) while (a - yaw[i - 1] > 180) a -= 360; if (i) while (a - yaw[i - 1] < -180) a += 360; yaw.push(a); pit.push(Math.asin(Math.max(-1, Math.min(1, -y))) * D); rol.push(Math.atan2(u1, u5) * D); fov += f / n; });
  const cy = Math.cos(pit.reduce((a, v) => a + v, 0) / n / D), size = fov / 45, free = t => s.skip.some(([a, z]) => t >= a - .02 && t <= z + .02), bad = [];
  /* changes of direction, each at least `least` degrees back */
  const turns = (v, least) => { let dir = 0, top = v[0], low = v[0], k = 0; for (let i = 1; i < n; i++){ if (free(s.p[i][0])){ top = low = v[i]; continue; } if (v[i] > top) top = v[i]; if (v[i] < low) low = v[i]; if (dir >= 0 && top - v[i] > least){ if (dir) k++; dir = -1; low = v[i]; } else if (dir <= 0 && v[i] - low > least){ if (dir) k++; dir = 1; top = v[i]; } } return k; };
  const long = s.p[n - 1][0], may = Math.max(1, Math.floor(long / 2)) + (s.rides ? 1 : 0), A = turns(yaw.map(v => v * cy), 1.5 * size), B = turns(pit, 1.5 * size), C = turns(rol, 1);
  if (A > may) bad.push(`swings left and right ${A} times`); if (B > may) bad.push(`swings up and down ${B} times`); if (C > 1) bad.push(`leans to and fro ${C} times`);
  /* a jerk: how much the turning (degrees a second) changes within two pictures */
  let most = 0, at = 0; for (let i = 3; i < n; i++){ const t = s.p[i][0]; if (free(t) || free(s.p[i - 3][0])) continue; const w = (v, i) => (v[i] - v[i - 1]) * 60, j = Math.hypot((w(yaw, i) - w(yaw, i - 2)) * cy, w(pit, i) - w(pit, i - 2), (w(rol, i) - w(rol, i - 2)) * .6) / size; if (j > most){ most = j; at = t; } }
  if (most > 12) bad.push(`its turning jumps by ${most.toFixed(0)} degrees a second at ${at.toFixed(2)} s`);
  /* and its speed: a jump against the speed it flies at */
  let mv = 0, top = 0, a2 = 0; const v = i => [6, 7, 8].map(k => (s.p[i][k] - s.p[i - 1][k]) * 60); for (let i = 1; i < n; i++) top = Math.max(top, Math.hypot(...v(i))); for (let i = 3; i < n; i++){ const t = s.p[i][0]; if (free(t) || free(s.p[i - 3][0])) continue; const q = v(i), r = v(i - 2), d = Math.hypot(q[0] - r[0], q[1] - r[1], q[2] - r[2]) / Math.max(top, 1); if (d > mv){ mv = d; a2 = t; } }
  if (mv > .25) bad.push(`its speed jumps by ${(mv * 100).toFixed(0)} % at ${a2.toFixed(2)} s`);
  if (s.jumps) bad.push(`in the middle of the picture: ${[...new Set(s.jumps)].slice(0, 4).join(", ")}`);
  if (long < .88) bad.push(`it is over after ${long.toFixed(2)} s`);
  return { bad, note: `${A}/${B}/${C} turns, jerk ${most.toFixed(1)}, speed ${(mv * 100).toFixed(0)} %` };
}
const FILMS = ["stamp", "race", "impostor", "podium"].filter(f => !only.length || only.includes(f)); let pass = 0; const wrong = [];
await Promise.all(FILMS.flatMap(f => [false, true].map(async tall => {
  const p = await (await b.createBrowserContext()).newPage(), errs = []; p.on("pageerror", e => errs.push(e.message.slice(0, 200)));
  await p.goto(base + "/__fly.html"); let l = []; try { l = await p.evaluate(inPage, f, VER, tall, PL); } catch (e){ wrong.push(`${f}${tall ? " (tall)" : ""}: can't be flown: ${String(e.message).slice(0, 300)}`); }
  if (errs.length) wrong.push(f + ": " + errs[0]);
  for (const s of l){ const j = judge(s); if (process.env.TP_SAY) console.log(f, tall ? "tall" : "wide", s.name, j.note); if (j.bad.length) wrong.push(`${f}${tall ? " (tall)" : ""}, ${s.name}: ${j.bad.join("; ")}`); else pass++; }
}))); await b.close(); srv.close();
wrong.forEach(w => console.log("FAIL  " + w)); console.log(`flights: ${pass}/${pass + wrong.length}`); process.exit(wrong.length ? 1 : 0);
