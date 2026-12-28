// check-v2-none — nothing on at all is a choice (the owner, 28 Dec 2026: "Add option to remove the default accessories").
// Every place in the wardrobe begins with None, free for everybody, guests too; it holds for the pictures and in 3D, and it travels to others as part
// of the look. Whoever never chose it keeps what their character always wears, new players start with it, and a bot never comes without.
// node tests/check-v2-none.js        What it looks like in every scene: LOOK=bare node tests/look.mjs
const fs = require("fs"), path = require("path"), root = path.join(__dirname, ".."); let pass = 0, fail = 0;
const check = (n, ok, x) => { ok ? pass++ : (fail++, console.log("FAIL  " + n + (x === undefined ? "" : "  " + JSON.stringify(x).slice(0, 300)))); }, read = f => fs.readFileSync(path.join(root, f), "utf8");
require(path.join(root, "shells.js")); const C = globalThis.TPShellsCore, IDS = Object.keys(C.COLS), ho = read("house.js"), app = read("app-common.js"), on = (id, h) => C.wearing(id, C.lookOf(h, id)).map(q => q[0]);

check("a new player wears what the character always wears", IDS.every(id => on(id, {}).join() === "own" && JSON.stringify(C.lookOf({}, id)) === "{}"));
check("taken off it is off, and others are told", IDS.every(id => { const h = { worn: { [id]: C.clearOf({}, id, C.at(id, "own")) } }; return on(id, h).length === 0 && C.lookOf(h, id).off === id; }));
check("only for the character it was taken off", IDS.every((id, i) => { const h = { worn: { [id]: { off: 1 } } }; return on(IDS[(i + 1) % 10], h).join() === "own" && C.wearing(id, { off: IDS[(i + 1) % 10] }).length === 1; }));
check("put on again it is as if nothing had been", IDS.every(id => JSON.stringify(C.dress(C.clearOf({}, id, C.at(id, "own")), id, "own", "")) === "{}"));
check("a look from before keeps the piece", IDS.every(id => [null, {}, { eye: "green" }, { ride: "v-glider" }, { col: "c-" + id + "-" + C.COLS[id][0] }].every(l => C.wearing(id, l).map(q => q[0]).join() === "own")));
// with what was bought: None clears one place and leaves the others; the last bought piece taken off doesn't bring back what was taken off before
check("None clears its own place and no other", IDS.every(id => C.pieces(id).every(p => { const spot = C.at(id, p), w = C.clearOf(C.dress({}, id, p, ""), id, spot), own = C.at(id, "own"); return !(w.acc || {})[p] && !!w.off === (own === spot) && C.pieces(id).filter(o => C.apart(id, p, o)).every(o => C.clearOf(C.dress(C.dress({}, id, o, "sky"), id, p, ""), id, spot).acc[o] === "sky"); })));
check("the last bought piece off: still nothing of its own", IDS.every(id => C.pieces(id).every(p => C.undress(C.dress({ off: 1 }, id, p, ""), id, p).off === 1)));
check("nothing asked of a house is changed on the way", IDS.every(id => { const w = { off: 0, acc: { x: "own" } }, was = JSON.stringify(w); C.clearOf(w, id, "head"); return JSON.stringify(w) === was; }));
let seed = 5; const rnd = () => (seed = (seed * 16807) % 2147483647) / 2147483647; check("a bot never comes with nothing on", IDS.every(id => Array.from({ length: 80 }, () => C.botLook({}, id, rnd)).every(l => C.wearing(id, l).length)));
check("the picture says so, so that no kept one is taken for it", IDS.every(id => C.face(id, { off: id }) && C.face(id, { off: id }) !== C.face(id, {}) && C.lookKey({ off: id }) !== C.lookKey({})));
check("the bare pictures are there, small and large", IDS.every(id => ["", "big/"].every(d => fs.existsSync(path.join(root, "avatars/wear/" + d + id + ".webp")))));
// the wardrobe: in every place, first, free, in both languages; and guests, whose look stays on the device
const w = k => (new RegExp("\\b" + k + ': \\["([^"]+)", "([^"]+)"\\]').exec(ho) || []).slice(1); check("the words, English and Korean", ["none", "noneOn", "noneF", "noneNow", "noneP"].every(k => w(k).length === 2 && !/[가-힣]/.test(w(k)[0]) && /[가-힣]/.test(w(k)[1])));
check("first in every place", /return \["no-" \+ pl, "own"\]\.concat\(C\.pieces\(who\)\)/.test(ho) && /p === "own" \|\| !!none\(p\)/.test(ho));
check("a guest's look is known too", /return window\.TPShells \? TPShells\.look\(id, eye \|\| ""\)/.test(app) && /if \(!RRG\.user && RRG\._authResolved && window\.TPShells\)/.test(app) && /return window\.TPShells \? TPShells\.look/.test(read("origin.html")));
console.log((fail ? "FAILED" : "OK") + ` check-v2-none: ${pass} passed, ${fail} failed`); process.exit(fail ? 1 : 0);
