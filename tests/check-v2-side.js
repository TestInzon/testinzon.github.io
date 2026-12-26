// check-v2-side: how a round of Impostor ends (podium3d-side.js). The owner, 26 Dec 2026: "there's none of the different
// scenes for this end screen celebration", "how come the words are still We Are One", and "there are no points between
// civilians, it's a game where either the impostors win or the civilians win". Fails when
//   · the words don't say which side won, in English or Korean, or a rank or points come back
//   · somebody of the winning side stands out: a place, a light or a longer look of their own
//   · the film is one long look from one spot again: fewer than seven shots, or a cut off the beat of its music
//   · a place's film falls back to another place without a word, or a slip of the line ends it
//   · a camera stands in a wall, or cuts off somebody of the side that won
// node tests/check-v2-side.js
const fs = require("fs"), path = require("path"), vm = require("vm"), { pathToFileURL } = require("url"), root = path.join(__dirname, ".."), read = f => fs.readFileSync(path.join(root, f), "utf8");
let pass = 0, fail = 0; const check = (n, ok, more) => { ok ? pass++ : (fail++, console.log("FAIL  " + n + (more ? ": " + more : ""))); };
const fn = (s, name) => { const i = s.indexOf("function " + name + "("); let d = 0; for (let k = s.indexOf("{", s.indexOf(")", i)); k < s.length; k++){ if (s[k] === "{") d++; if (s[k] === "}" && !--d) return s.slice(i, k + 1); } return ""; };
const P = read("podium3d.js"), S = read("podium3d-side.js"), I = read("podium3d-impostor.js"), html = read("impostor.html"), game = read("impostor-3d/game.js");
const TX = vm.runInNewContext("(" + P.slice(P.indexOf("{", P.indexOf("var TX = ")), P.indexOf("};", P.indexOf("var TX = ")) + 1) + ")");
const c = { window: {}, Podium3D: {}, out: null, open: (h, o) => (c.out = o) }; vm.createContext(c); vm.runInContext("var BAR = 5000 / 3;\n" + fn(P, "beats") + fn(P, "round") + fn(P, "lasts") + fn(html, "impWinners") + fn(html, "impEnding") + fn(html, "impPlaceOf") + "\nfunction impImpostorIds(r){ return r.impostorIds || [r.impostorId]; }", c);
const go = (n, wolves, r) => { const e = c.impEnding({ impostorIds: wolves.map(i => "p" + i), ...r }); c.out = null; c.round({}, { key: "k", place: "camp", win: e.win, how: e.how, rows: Array.from({ length: n }, (_, i) => ({ id: "p" + i, name: "N" + i, avatarId: "koala", won: e.ids.includes("p" + i) === (e.win === "wolf") })) }); return c.out && c.out.side; };

// 1. who has won, worked out as shipped
const town = go(5, [2], { caught: true }), back = go(5, [2], { caught: true, stealSuccess: true }), hid = go(8, [1, 6], { caught: false });
check("caught: the civilians have won, all of them", town.win === "town" && town.how === "caught" && town.won.join() === "p0,p1,p3,p4" && town.lost.join() === "p2");
check("caught, but the word was guessed: the impostor has won", back.win === "wolf" && back.how === "back" && back.won.join() === "p2" && back.head === "wolf");
check("never found: both impostors have won", hid.win === "wolf" && hid.how === "hidden" && hid.won.join() === "p1,p6" && hid.head === "wolves" && hid.lost.length === 6);
check("everybody is in the last picture, in the order of the seats", c.out.order.length === 8 && c.out.order[0] === "p0");
check("nobody else there: no film", go(1, [0], { caught: false }) === null);
check("no points and no ranks go to it", !/points|total/.test((fn(html, "impPodium") + fn(P, "round")).replace(/\/\/.*$/gm, "")) && !/\bpts\b|\.points/.test(S + I) && !/"p3-pts"/.test(fn(P, "sideWords")));

// 2. its words
for (const k of ["town", "wolf", "wolves", "caught", "back", "hidden", "dark"]) check("the words '" + k + "', English and Korean", TX.en[k] && /[가-힣]/.test(TX.ko[k]) && TX.en[k].length <= 40 && TX.ko[k].length <= 24);
check("they say which side won", /civilians win/i.test(TX.en.town) && /impostor wins/i.test(TX.en.wolf) && /impostors win/i.test(TX.en.wolves) && /시민/.test(TX.ko.town) && /임포스터/.test(TX.ko.wolf));
check("and never \"We are one\"", !/t\("one"\)/.test(fn(P, "sideWords")) && /if \(S\.o\.side\)\{ sideWords\(S, e\); return; \}/.test(P));
check("the names stand only in the last picture, everybody's", /tags = key === "end"/.test(fn(P, "sideWords")));

// 3. the shots, and the music they are cut to
const T = { town: c.beats("town"), wolf: c.beats("wolf") }, tune = read("tools/win-music.py");
for (const w of ["town", "wolf"]) { const t = T[w], after = t.photo - t.first; check(w + ": 12 to 15 seconds from the moment they are there to the last picture (" + after + " ms)", after >= 12000 && after <= 15100);
  check(w + ": every cut after it falls on a bar of the music", Object.keys(t).filter(k => t[k] > t.first).every(k => Math.abs(((t[k] - t.first) / (5000 / 3)) % 1 - Math.round(((t[k] - t.first) / (5000 / 3)) % 1)) < 0.01)); }
check("the music is 144 a minute, as the cuts are", (tune.match(/Song\(144,/g) || []).length === 4);
const bar = w => Math.round((T[w].photo - T[w].first) / (5000 / 3) * 4); check("its last chord falls with the last picture", new RegExp("\\(" + bar("town") + ",9,\\['E3'").test(tune) && new RegExp("\\(" + bar("wolf") + ",9,\\('A2'").test(tune));
check("its sounds are fetched with the game's own, for both sides alike", ["win-wait", "win-town", "win-wolf", "win-end"].every(n => new RegExp("CUES = \\[[^\\]]*'" + n + "'").test(game) && fs.statSync(path.join(root, "assets/sfx/i3-" + n + ".mp3")).size < 300000));
check("the wait sounds the same for both sides", /cue\("wait", T\.first - 5400, "i3-win-wait"/.test(P));
check("achievements wait for the last picture", c.lasts("town") > T.town.photo + 2000 && c.lasts("wolf") > T.wolf.photo + 2000 && /Podium3D\.lasts\(impEnding\(end\)\.win\)/.test(html));
check("it can be skipped, each for themselves, and Skip stops its music", /stopClip\(n\)/.test(fn(P, "skip")) && /"i3-win-end"/.test(fn(P, "skip")) && !/roomRef/.test(P));

(async () => {
  global.document = { createElement: () => ({ getContext: () => new Proxy({}, { get: () => () => ({ addColorStop() {} }), set: () => true }) }), createElementNS: () => ({ addEventListener() {}, removeEventListener() {}, set src(v) {} }) }; global.window = global.window || {};
  const load = f => import(pathToFileURL(path.join(root, f)).href), side = await load("podium3d-side.js"), pod = await load("podium3d-impostor.js"), { plan } = await load("podium3d-scene.js"), { PLACES } = await load("impostor-3d/places.js");
  const real = global.fetch; let deaf = 0, asked = 0; global.fetch = async u => { asked++; if (deaf-- > 0) throw new Error("no line"); const f = path.join(root, "places3d", String(u).split("places3d/")[1].split("?")[0]); return fs.existsSync(f) ? { ok: true, arrayBuffer: async () => { const b = fs.readFileSync(f); return b.buffer.slice(b.byteOffset, b.byteOffset + b.length); } } : { ok: false }; };
  // 4. the place that was voted for, or none
  const ids = eval(game.match(/const PLACES = ([^;]+);/)[1]);
  deaf = 2; check("a slip of the line: the place is asked for again, and comes", await pod.ready("lodge", 5) === true, asked + " asked");
  const quiet = console.warn; console.warn = () => {}; check("a place that never comes is said so", await pod.ready("nowhere", 1) === false); console.warn = quiet;
  check("no other place ever stands in for it", /if \(!here\)\{ S\.why = "no place"; throw/.test(P) && !/festival/.test(fn(P, "side")) && !/"village"/.test(fn(html, "impPodium")));
  check("where the film can't say the place, the votes do", c.impPlaceOf({ imp: { placeVotes: { a: "camp", b: "train", c: "train" } } }) === "train");
  check("every place that can be voted for has its views", ids.every(id => pod.VIEW[id]) && Object.keys(pod.VIEW).length === ids.length, ids.join());
  /* 5. flown in every place, wide and tall, for two to nine who won */
  const { THREE } = await load("podium3d-kit.js");
  for (const id of ids) { await pod.ready(id); const room = await pod.room(id)({ lite: true, half: 4, front: 1.6, back: -1.6, aisle: 1.7 }), seen = new Set(), bad = new Set();
    for (const win of ["town", "wolf"]) for (const asp of [1.9, 0.86]) for (const n of [1, 2, 4, 5, 6, 8, 9]) {
      const narrow = asp < 1.05, who = Array.from({ length: n }, (_, i) => "p" + i), lay = plan([{ place: 1, ids: who }], [], true, narrow, who, narrow ? 3 : 5), st = lay.steps[0];
      const L = { w: Math.max(st.w, 3.2) + .5, h: 1, back: -st.d / 2 - .35, front: st.d / 2 + .35, rows: st.rows, n, lose: Math.min(2, 10 - n), arc: 1.2, ow: lay.ow, many: lay.rows }, film = side.shots(T[win], L, asp, room, win, false);
      seen.add(win + " " + film.length); const cam = new THREE.PerspectiveCamera(40, asp, .1, 900), v = new THREE.Vector3(), half = room.inside ? 6.3 * 1.55 : 99;
      for (const s of film) for (const k of [0, .5, 1]) { const q = s.f(k); if (![...q.p, ...q.q, q.f].every(Number.isFinite)) { bad.add(s.name + " has no place"); continue; } if (s.out) continue;
        if (Math.abs(q.p[0]) > half || q.p[2] < -1.2 - half || q.p[1] < 0.2) bad.add(`${win} ${n}: "${s.name}" stands in a wall`);
        if (!s.land && !s.one) continue; cam.position.set(...q.p); cam.fov = q.f; cam.updateProjectionMatrix(); cam.lookAt(...q.q); cam.updateMatrixWorld();
        for (const p of who) { const a = s.one ? lay.one[p] : { ...lay.spots[p], y: 1 + lay.spots[p].y - st.h }; for (const up of [.2, 1.9]) { v.set(a.x, a.y + up, a.z).project(cam); if (Math.abs(v.x) > .985 || Math.abs(v.y) > .985) bad.add(`${win} ${n} ${narrow ? "tall" : "wide"}: "${s.name}" cuts somebody off`); } } } }
    check(id + ": seven shots or more for each side", [...seen].every(x => +x.split(" ")[1] >= (x.startsWith("wolf") ? 9 : 8)), [...seen].join(", ")); check(id + ": no camera in a wall, nobody of the winning side cut off", !bad.size, [...bad].slice(0, 6).join("; ")); }
  global.fetch = real; console.log((fail ? "FAILED" : "OK") + " check-v2-side: " + pass + " passed, " + fail + " failed"); process.exit(fail ? 1 : 0);
})().catch(e => { console.log("FAIL  " + (e && e.stack || e)); process.exit(1); });
