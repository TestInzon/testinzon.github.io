// check-v21490 — Impostor in 3D: the vote on the place, the film, and that it
// tells nobody who the impostor is (v2.149.0).
// node tests/check-v21490.js — runs the film's own code where it needs no screen.
const fs = require("fs"), path = require("path"), root = path.join(__dirname, "..");
const read = f => fs.readFileSync(path.join(root, f), "utf8");
let pass = 0, fail = 0;
function check(n, ok){ if (ok) pass++; else { fail++; console.log("FAIL " + n); } }
const game = read("impostor-3d/game.js"), film = read("impostor-3d/film.js"), cast = read("impostor-3d/wardrobe.js"), kit = read("impostor-3d/actor.js"), places = read("impostor-3d/places.js"), folk = read("impostor-3d/folk.js"), cine = read("impostor-cine.js"), html = read("impostor.html"), app = read("app-common.js"), css = read("impostor-3d.css"), sfx = read("sfx.js");
const files = fs.readdirSync(path.join(root, "impostor-3d")).filter(f => /\.js$/.test(f));

(async function(){
  // 1. The vote: same answer on every device, whatever order the votes came in
  const cut = (a, b) => game.slice(game.indexOf(a), game.indexOf(b));
  const mod = await import("data:text/javascript," + encodeURIComponent(game.match(/const PLACES = [^;]+;/)[0] + cut("const hash =", "const inRoom")));
  const D = mod.drawPlace, P = ["a", "b", "c", "d", "e", "f", "g"], who = ["1", "2", "3", "4", "5", "6"];
  check("most votes wins", D({ 1: "b", 2: "b", 3: "c" }, who, "ABCDEF", 1, P).id === "b" && D({ 1: "b", 2: "b", 3: "c" }, who, "ABCDEF", 1, P).tied === null);
  check("only the people in the round are counted, and only real places", D({ 1: "c", 8: "b", 9: "b", 2: "nowhere" }, who, "ABCDEF", 1, P).id === "c");
  const seen = {}; let even = true, same = true;
  for (let i = 0; i < 3000; i++){ const v = i % 2 ? { 1: "b", 2: "c", 3: "e" } : { 3: "e", 2: "c", 1: "b" }, x = D(v, who, "R" + (i >> 1), 1, P); seen[x.id] = (seen[x.id] || 0) + 1; if (x.id !== D({ 2: "c", 1: "b", 3: "e" }, who.slice().reverse(), "R" + (i >> 1), 1, P).id) same = false; if (!x.tied || x.tied.join() !== "b,c,e") even = false; }
  check("a tie is drawn among the tied ones alone, the same on every device", even && same && Object.keys(seen).sort().join() === "b,c,e");
  check("and each tied place has the same chance (" + JSON.stringify(seen) + ")", Object.values(seen).every(n => n > 850 && n < 1150));
  const none = {}; for (let i = 0; i < 700; i++) none[D(null, who, "Q" + i, 1, P).id] = 1;
  check("with no votes, any place can come, and nothing clashes", Object.keys(none).length === 7 && D(null, who, "Q", 1, P).tied === null);

  // 2. The clash of a tie: every tied one looks alike until one breaks through
  const { tieBands } = await import("data:text/javascript," + encodeURIComponent(read("impostor-3d/ease.js") + read("impostor-3d/tie.js").replace(/^import .*$/m, "")));
  let ok = true, end = true; const tiePlan = new Function(cine.slice(cine.indexOf("  function tiePlan("), cine.indexOf("  function clash(")) + "\nreturn tiePlan;")();
  for (let n = 2; n <= 6; n++) for (let s = 0; s < n; s++) for (const quick of [false, true]){ const p = tiePlan(n, s, quick);
    for (let t = 0; t < p.hit; t += 0.1){ const a = JSON.stringify(tieBands(t, n, 0, p)); for (let w = 1; w < n; w++) if (JSON.stringify(tieBands(t, n, w, p)) !== a) ok = false; }
    for (let w = 0; w < n; w++){ const h = tieBands(p.end, n, w, p).h; if (h.indexOf(Math.max(...h)) !== w || h[w] < 0.98) end = false; }
  }
  check("until it breaks, a clash looks the same whoever will win it (2 to 6 tied)", ok);
  check("then the one drawn fills the picture", end);

  // 3. The film never knows the impostor before the card turns
  check("the film's files never read a card, a role or the deal", files.every(f => !/impState\.deal|impostorIds|impMyCard|isImpostor|\.role\b/.test(read("impostor-3d/" + f))));
  const learn = [...game.matchAll(/wolf: ([^,}]+)/g)].map(m => m[1].trim());
  check("only a turned card or the results say wolf (" + learn.join(", ") + ")", learn.length > 0 && /^\/\* the card turns over now/m.test(game) && (game.match(/turned\(/g) || []).length >= 4 && /plan: 1/.test(game) && /wolf: false, d: a, plan: 1/.test(game));
  check("who is awake at night isn't in the night's shot", /night\(d\) \{[^\n]*k: 'sleep'/.test(game) && !/night\(d\) \{[^\n]*(pid|seat)/.test(game));
  check("nobody's chat turns the camera unless the whole room can read it", /phase !== 'debate'\) return/.test(game) && /!x\.ghost/.test(game) && /!impIsOut\(r, x\.from\)/.test(game));

  // 4. The faces: the ten, never the five; the passers-by are neither
  const ten = ["finn", "wommy", "lumi", "koki", "koda", "paddy", "kiki", "roo", "wally", "maggie"];
  check("all ten characters, each with clothes of its own for each place", ten.every(n => new RegExp("\\b" + n + "\\b", "i").test(kit + cast + game)));
  const ids0 = eval(game.match(/const PLACES = ([^;]+);/)[1]), own = id => fs.existsSync(path.join(root, "impostor-3d/place-" + id + ".js")) ? read("impostor-3d/place-" + id + ".js") : "";
  check("ten outfits in every place", ids0.every(id => { const t = own(id) ? own(id).slice(own(id).indexOf("wear: {")) : cast.slice(cast.indexOf("  " + id + ": {"), cast.indexOf("\n  }", cast.indexOf("  " + id + ": {"))); return ten.every(n => t.includes(" " + n + "(T) {")); }));
  check("every place has its sky-high and bird's-eye shots, and a day", ids0.every(id => { const t = own(id) || places.slice(places.indexOf("const " + id.toUpperCase() + "_B")); return /\bsky: B\(/.test(t) && /\bbird: B\(/.test(t) && /\bday: \{/.test(t); }));
  check("a place of its own file is fetched only when it is looked at", ids0.every(id => !own(id) || new RegExp("\\b" + id + ": \\(\\) => import\\('\\./place-" + id + "\\.js'\\)").test(places)) && /mod\.ready\(w\.place\)/.test(game));
  check("never the chick, the eagle, the lion, the sheep or the tiger", files.every(f => !/\b(chick|eagle|lion|sheep|tiger)\b/i.test(read("impostor-3d/" + f))));
  check("the townsfolk are other animals than the ten", !/\b(koala|kangaroo|wombat|platypus|cockatoo|kookaburra|magpie|turtle|dolphin|wallaby)\b/i.test(folk));

  // 5. Files: every one is on the map with the page's version, and there
  const map = JSON.parse(html.match(/<script type="importmap">(.*?)<\/script>/)[1]).imports, v = html.match(/sfx\.js\?v=([\d.]+)/)[1];
  check("the import map names every file of the film, with this version", files.filter(f => f !== "game.js").every(f => map["./impostor-3d/" + f] === "./impostor-3d/" + f + "?v=" + v) && html.includes('src="impostor-3d/game.js?v=' + v + '"'));
  check("every file a file asks for is there", files.every(f => [...read("impostor-3d/" + f).matchAll(/(?:from|import\() ?'(\.[^']+)'/g)].every(m => fs.existsSync(path.join(root, "impostor-3d", m[1].split("?")[0])))));
  const ids = eval(game.match(/const PLACES = ([^;]+);/)[1]);
  check("each place has a name in English and Korean, a picture, a sound and small sounds", ids.length >= 2 && ids.every(id => new RegExp('"imp3d\\.' + id + '":\\s*\\{ en: "[^"]+", ko: "[^"]*[가-힣]').test(app) && fs.statSync(path.join(root, "assets/places", id + ".webp")).size < 90000 && fs.existsSync(path.join(root, "assets/sfx/i3-bed-" + id + ".mp3")) && new RegExp("LIFE = \\{[\\s\\S]*\\b" + id + ": \\[").test(game)));
  { const size = id => { const b = fs.readFileSync(path.join(root, "assets/places", id + ".webp")), k = b.toString("latin1", 12, 16); return k === "VP8 " ? [b.readUInt16LE(26) & 16383, b.readUInt16LE(28) & 16383].join("x") : k; }, sum = ids.map(id => require("crypto").createHash("md5").update(fs.readFileSync(path.join(root, "assets/places", id + ".webp"))).digest("hex"));
    check("the pictures of the vote are one size and seven different ones", ids.every(id => size(id) === "640x360") && new Set(sum).size === ids.length); }
  check("both words of the vote, EN and KO", ["ask", "voted", "votes"].every(k => new RegExp('"imp3d\\.' + k + '":\\s*\\{ en: "[^"]+", ko: "[^"]*[가-힣]').test(app)));
  const clips = [...new Set([...game.matchAll(/play\('([\w-]+)'/g)].map(m => m[1]).concat([...game.match(/const LIFE = [\s\S]*? \};/)[0].matchAll(/\['([\w-]+)'/g)].map(m => m[1])).concat([...fs.readFileSync(path.join(root, "podium3d.js"), "utf8").matchAll(/"i3-([\w-]+)"/g)].map(m => m[1])))];
  check("every sound it plays has its file (" + clips.length + ")", clips.length > 12 && clips.every(c => fs.existsSync(path.join(root, "assets/sfx/i3-" + c + ".mp3"))));
  check("no sound lies there unused", fs.readdirSync(path.join(root, "assets/sfx")).filter(f => /^i3-/.test(f) && !/^i3-bed-/.test(f)).every(f => clips.includes(f.slice(3, -4))));

  // 6. A device that can't: the game as it was
  check("no 3D, no window: the scenes and the lobby of before", /const s = now && now\.steps|return !still\(\) && window\.Imp3D && window\.Imp3D\.live\(\)/.test(cine) && /if \(level < 0\) return/.test(game) && /function stop\(\)/.test(game) && /away\(\)/.test(game));
  check("it steps down when a device draws too slowly", /fps < 17/.test(game) && /level === FULL \? LIGHT : STILLS/.test(game));
  // who sits at the table, asked of the moment that is on, before every picture (the real pictures: tests/goes.mjs)
  { const src = cut("const VOTED", "function out(t)"), who = (imp, marks, t = 10, left = []) => { const players = {}; "abcd".split("").forEach(p => { if (!left.includes(p)) players[p] = {}; }); return new Function("marks", "cast", "room", "t", src + "\nreturn absent(room, t).map(i => 'abcd'[i]).join('');")(marks, "abcd".split("").map(pid => ({ pid })), { status: "playing", players, imp }, t); };
    const o = { b: { day: 1, role: "innocent" } }, L = { accusedId: "b", day: 1 }, at = (k, x) => [{ k: "deal", at: 0 }, { k, at: 9, ...x }], next = p => ({ phase: p, day: 2, out: o, last: L });
    check("whoever is sent out keeps their seat until their own scene is over", ["choose", "count", "tie", "accused", "reveal"].every(k => ["clues", "night"].every(p => who(next(p), at(k)) === "")) && who(next("night"), at("leave", { seat: 1 })) === "");
    check("then it is empty from the first picture of whatever comes next", ["sleep", "wake", "silenced", "write", "clue", "say", "debate", "hello", "guess"].every(k => ["night", "clues", "reveal", "debate"].every(p => who(next(p), at(k)) === "b")) && ["choose", "count", "tie", "accused", "reveal"].every(k => who({ phase: "vote", day: 2, out: o, last: L }, at(k)) === "b"));
    check("a vote that ends the round: the one before stays away, the last one keeps the seat through the count", ["vote", "results"].every(p => ["choose", "count", "accused", "reveal"].every(k => who({ phase: p, day: 2, out: { ...o, c: { day: 2, role: "impostor" } }, last: L }, at(k)) === "b")));
    check("for the last scene everybody is back", ["hunt", "after"].every(k => who({ phase: "results", day: 2, out: o, last: L }, at(k)) === "") && who({ phase: "results", day: 2, out: o, last: L }, [{ k: "hunt", at: 1 }, { k: "reveal", at: 9, seat: 0 }]) === "");
    check("whoever left the game is gone at once, to the end, but for a scene about them", ["write", "debate", "choose", "hunt", "after"].every(k => who({ phase: "debate", day: 1 }, at(k), 10, ["c"]) === "c") && who({ phase: "reveal", day: 1 }, at("clue", { seat: 2 }), 10, ["c"]) === "" && who({ phase: "vote", day: 1, out: { c: { day: 1, left: true, role: "impostor" } } }, at("choose")) === "c");
    check("asked before every picture, never only when the room sends something", /empty = out\(t\);/.test(game) && (game.match(/F\.gone\.add/g) || []).length === 1 && !/F\.gone\.clear\(\)/.test(game.replace(/function out\(t\)[^\n]*/, ""))); }
  { const b = fs.readFileSync(path.join(__dirname, "..", "impostor-3d/place-bridge.js"), "utf8"), pod = fs.readFileSync(path.join(__dirname, "..", "podium3d-impostor.js"), "utf8");
    check("the bridge: nobody leaves over the edge, no open edge on the podium (the high fence: check-v24120-places.js)", /exit: 1,/.test(b) && /\bapron\(\) \{/.test(b) && /paving = p\.apron \? p\.apron\(\) : null; if \(paving\) p\.group\.add\(paving\)/.test(pod) && /room\.exit && lv/.test(film)); }
  check("the last place runs on until the next is ready, then it is thrown away (v2.639.0; tests/stops.mjs)", /const old = F; F = N; N = null;/.test(game) && /if \(old\) setTimeout\(\(\) => \{ try \{ old\.dispose\(true\); \}/.test(game) && /if \(F && strength !== level\) \{ F\.dispose\(true\); F = null;/.test(game));
  check("leaving the room frees it all", /if \(!k\) \{ roundKey = [^}]*rest\(\); \}/.test(game));
  check("less movement when asked for: no ride, no clash, still words", /tied && !still\(\)/.test(game) && /show\(t, \{ still: still\(\)/.test(game) && /prefers-reduced-motion/.test(css));
  check("the card can be opened without waiting for the opening", /run\(scene, 0\); run\(scene, 1\); schedule\(scene, wait\)/.test(cine));
  check("the place steps back while the narrator talks: softer, and no small sounds", /\* \(told\(\) \? 0\.35 : 1\)/.test(game) && /impState\.room \|\| told\(\)\) return/.test(game) && /ImpNarrator\.speaking\(\)/.test(game));
  check("the place's sound follows the effects' switch, not the music's", /ambLoop = loop\(true\)/.test(sfx) && /S\.amb\(/.test(game));
  check("only the vote is written, as this player", [...game.matchAll(/\.set\(/g)].length >= 1 && (game.match(/roomRef\.child\(/g) || []).length === 1 && /child\('imp\/placeVotes\/' \+ impState\.playerId\)/.test(game));
  console.log("check-v21490: " + pass + "/" + (pass + fail));
  process.exit(fail ? 1 : 0);
})();
