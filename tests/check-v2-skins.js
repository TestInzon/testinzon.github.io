// check-v2-skins — the skin colours (the owner, 28 Dec 2026: "can we brainstorm having selectable skin colours as well?", "ensure each one has at
// least 2 exciting colours that isn’t just a modified brightness or saturation"): six for each of the ten, free for everybody, guests too.
// The choice stands in the wardrobe (house.js, "Skin"), belongs to one character, travels to others as part of the look, and is drawn from one picture
// in 3D (characters3d/skin/) and one flat bare head (avatars/wear/<id>-s-<skin>.webp) on which everything else is laid.
// node tests/check-v2-skins.js        What it looks like: tests/look.mjs (every scene) and tests/own-colour.mjs (what they always wear, on each skin)
const fs = require("fs"), path = require("path"), root = path.join(__dirname, ".."); let pass = 0, fail = 0;
const check = (n, ok, x) => { ok ? pass++ : (fail++, console.log("FAIL  " + n + (x === undefined ? "" : "  " + JSON.stringify(x).slice(0, 300)))); }, read = f => fs.readFileSync(path.join(root, f), "utf8"), has = f => fs.existsSync(path.join(root, f)), size = f => has(f) ? fs.statSync(path.join(root, f)).size : 0;
require(path.join(root, "shells.js")); const C = globalThis.TPShellsCore, IDS = Object.keys(C.COLS), ho = read("house.js"), c3 = read("characters3d.js"), app = read("app-common.js"), ahead = read("ahead.js");
const look = (id, s) => ({ skin: "s-" + id + "-" + s }), each = f => IDS.every(id => C.SKINS[id].slice(1).every(s => f(id, s)));

check("six for each of the ten", IDS.length === 10 && Object.keys(C.SKINS).sort().join() === IDS.slice().sort().join() && IDS.every(id => C.SKINS[id].length === 6 && new Set(C.SKINS[id]).size === 6));
// whose is whose
check("a new player has the usual one, and an old look too", IDS.every(id => JSON.stringify(C.lookOf({}, id)) === "{}" && [null, {}, { eye: "green" }, { off: id }].every(l => C.skinOf(id, l) === "")));
check("chosen it is told to others, and to nobody else's character", each((id, s) => { const h = { worn: { [id]: C.recolour({}, id, s) } }; return C.lookOf(h, id).skin === "s-" + id + "-" + s && C.skinOf(id, C.lookOf(h, id)) === s && IDS.every(o => o === id || (!C.lookOf(h, o).skin && C.skinOf(o, C.lookOf(h, id)) === "")); }));
check("back to the usual one it is as if nothing had been", each((id, s) => JSON.stringify(C.recolour(C.recolour({}, id, s), id, C.SKINS[id][0])) === "{}"));
check("only what exists: no other word, no other character's, no path", IDS.every(id => ["x", "../up", C.SKINS[id][0], "", null, 7, "constructor"].every(s => C.skinOf(id, look(id, s)) === "" && !C.recolour({}, id, s).skin)));
check("whatever is worn stays on, and the skin stays when it comes off", each((id, s) => C.pieces(id).every(p => { const w = C.recolour(C.dress({}, id, p, C.COLS[id][0]), id, s), b = C.dress(C.recolour({}, id, s), id, p, C.COLS[id][0]); return w.skin === s && JSON.stringify(w.acc) === JSON.stringify(b.acc) && b.skin === s && C.undress(b, id, p).skin === s && C.clearOf(b, id, C.at(id, p)).skin === s && C.clearOf({ skin: s }, id, C.at(id, "own")).skin === s; })));
check("another skin is another look, so nobody is shown an old one", each((id, s) => C.lookKey(look(id, s)) !== C.lookKey({}) && C.lookKey(look(id, s)) !== C.lookKey({ off: id })) && IDS.every(id => new Set(C.SKINS[id].slice(1).map(s => C.lookKey(look(id, s)))).size === 5));
let seed = 5; const rnd = () => (seed = (seed * 16807) % 2147483647) / 2147483647; check("a bot keeps the usual one: another colour is a person's own choice", IDS.every(id => Array.from({ length: 60 }, () => C.botLook({}, id, rnd)).every(l => !l.skin)));
check("it costs nothing: no price, no question of owning", each((id, s) => !C.price("s-" + id + "-" + s)) && /p === "own" \|\| !!none\(p\) \|\| !!skinIn\(p\)/.test(ho));
// flat: the bare head in that skin first, then what is worn, then the eyes
const parse = /#wear=(?:([a-z]+)!)?([^~]*)(?:~([a-z]+))?$/; check("the picture begins with that skin, everything else as before", each((id, s) => ["", "green"].every(eye => { const m = parse.exec(C.face(id, { ...look(id, s), eye })) || [], u = parse.exec(C.face(id, { eye, off: id })) || []; return m[1] === s && m[2] === "own." && (m[3] || "") === eye && !u[1]; })));
check("with nothing on it is the skin alone", each((id, s) => (parse.exec(C.face(id, { ...look(id, s), off: id })) || [])[2] === ""));
const flat = IDS.flatMap(id => C.SKINS[id].slice(1).flatMap(s => ["avatars/wear/" + id + "-s-" + s + ".webp", "avatars/wear/big/" + id + "-s-" + s + ".webp"])); check("every flat picture is there, small and large, and counted among the files", flat.every(f => has(f) && C.wearFiles().includes(f)), flat.filter(f => !has(f)).slice(0, 5));
check("light enough for a weak line", flat.every(f => size(f) > 2000 && size(f) <= (/big/.test(f) ? 70000 : 26000)), flat.filter(f => size(f) > (/big/.test(f) ? 70000 : 26000)));
// 3D: the same names, the full picture and the light one
const T = Function("return " + /const SKINS = (\{[\s\S]*?\});\n/.exec(c3)[1])(), A = Function("return " + /AVATAR_TO_CHARACTER = (\{[^}]*\})/.exec(c3)[1])(); check("both sides call them the same", JSON.stringify(A) === JSON.stringify(C.BODY) && IDS.every(id => Object.keys(T[A[id]]).sort().join() === C.SKINS[id].slice(1).sort().join()));
const deep = IDS.flatMap(id => C.SKINS[id].slice(1).flatMap(s => ["", "-lite"].map(l => "characters3d/skin/" + A[id] + "-" + s + l + ".webp"))); check("every picture for 3D is there, full and light", deep.every(f => size(f) > 2000 && size(f) <= (/-lite/.test(f) ? 90000 : 240000)), deep.filter(f => !(size(f) > 2000 && size(f) <= (/-lite/.test(f) ? 90000 : 240000))));
check("nothing lies there that nobody uses", fs.readdirSync(path.join(root, "characters3d/skin")).length === deep.length);
check("on a dark face the closed eye is still seen", c3.includes("mix(uLash, uShut, shut)") && Object.values(T).flatMap(Object.values).filter(q => q.shut).length >= 10);
check("fetched before the match, under the address the figure asks for", (ahead.match(/-lite\.webp(\?v=\d+)/) || [])[1] === (c3.match(/version = '(\?v=\d+)'/) || [])[1] && /skinFile\(id, s, light\)/.test(c3), [(ahead.match(/-lite\.webp(\?v=\d+)/) || [])[1], (c3.match(/version = '(\?v=\d+)'/) || [])[1]]);
check("a skin that doesn't come leaves the usual one, nobody is missing", /s\.ready\.catch\(\(\) => null\)/.test(c3) && /skinned: tex \? s : null/.test(c3));
// the wardrobe, in both languages
const N = Function("return " + /var SKIN = (\{[\s\S]*?\] \});/.exec(ho)[1])(), all = IDS.flatMap(id => C.SKINS[id]); check("each has a name, English and Korean, no two alike in one character", all.every(s => N[s] && N[s].length === 2 && !/[가-힣]/.test(N[s][0]) && /^[가-힣 ]+$/.test(N[s][1])) && Object.keys(N).length === all.length && IDS.every(id => [0, 1].every(i => new Set(C.SKINS[id].map(s => N[s][i])).size === 6)), all.filter(s => !N[s]));
const w = k => (new RegExp("\\b" + k + ': \\["([^"]+)", "([^"]+)"\\]').exec(ho) || []).slice(1); check("the words, English and Korean", ["skin", "skinGo", "skinNow", "skinOn", "skinP"].every(k => w(k).length === 2 && !/[가-힣]/.test(w(k)[0]) && /[가-힣]/.test(w(k)[1])));
check("five places side by side stay on one line, on the smallest phone too", /\.hs-places > button\{[^}]*flex:1 1 auto;[^}]*white-space:nowrap/.test(read("house.css")));
check("six stand three by two beside the room, never four and two", /\.hs-shelf\.six\{ grid-template-columns:repeat\(3,/.test(read("house.css")) && /list\.length === 6 \? " six"/.test(ho));
check("a place of its own, before the others", /\["skin"\]\.concat\(C\.places\(who\)\)/.test(ho));
check("Impostor and the house are drawn anew when it changes", /\(x\.look \|\| \{\}\)\.skin/.test(read("impostor-3d/game.js")) && /look\.skin \|\| ''/.test(read("house3d.js")));

console.log((fail ? "FAILED" : "OK") + " check-v2-skins: " + pass + " passed, " + fail + " failed"); process.exit(fail ? 1 : 0);
