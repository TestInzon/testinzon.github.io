// check-v2-look — what somebody chose for their character is put together in one place only. The owner, 26 December 2026: "Also the new
// eyes are meant to be green but not showing in the homepage": the eyes live with the person, the rest in their house, and each page
// laid the two together by itself, until one forgot. Now TPShells.look gives all of it. Read as text and tried here; what arrives in
// each scene, drawn in a browser: tests/look.mjs.
// node tests/check-v2-look.js
const fs = require("fs"), path = require("path"), vm = require("vm"), root = path.join(__dirname, ".."); let pass = 0, fail = 0;
const check = (n, ok, why) => { ok ? pass++ : (fail++, console.log("FAIL  " + n + (why ? "  (" + why + ")" : ""))); }, read = f => fs.readFileSync(path.join(root, f), "utf8");

// one house with everything on, and green eyes on the person
const PARTS = ["acc", "col", "eye", "off", "paint", "ride"];
const house = { owned: { "c-magpie-sky": 1, "a-magpie-scarf": 1, "v-motorbike": 1, "p-motorbike-mint": 1 }, worn: { magpie: { col: "sky", acc: { scarf: "own" }, off: 1 } }, ride: "motorbike", paint: { motorbike: "mint" } };
function page(eye, o = {}){
  const kept = { tp_house_guest: JSON.stringify(house) }, me = { name: "Grace", avatarId: "magpie", look: eye ? { eye } : null, guest: true }, prof = { avatarId: "magpie", look: { eye } };
  const none = new Proxy(function(){}, { get: (t, k) => k === Symbol.toPrimitive ? () => "" : k === "length" ? 0 : k === "forEach" ? () => {} : none, apply: () => none, set: () => true }), document = { addEventListener(){}, dispatchEvent(){}, querySelectorAll: () => [], querySelector: () => null, getElementById: () => null, createElement: () => none, head: none, body: none, documentElement: none, readyState: "complete", hidden: false };
  const w = { console, document, setTimeout(){}, setInterval(){}, clearTimeout(){}, addEventListener(){}, Date, JSON, Math, Object, String, Promise, location: { hostname: "x.test", pathname: "/home.html" }, localStorage: { getItem: k => k in kept ? kept[k] : null, setItem: (k, v) => { kept[k] = v; }, removeItem: k => { delete kept[k]; } }, performance: { now: () => 0, getEntriesByType: () => [] },
    RRG: o.early ? { identity: () => null, _authResolved: false } : { identity: () => me, _authResolved: true }, __rrgBoot: o.early ? { account: { uid: "u", profile: prof } } : {} };
  if (o.early) kept["tp_house|u"] = JSON.stringify(house); w.window = w; w.globalThis = w; vm.runInNewContext(read("shells.js"), w); return w;
}
const w = page("green"), look = w.TPShells.look("magpie"); check("TPShells.look gives every part", Object.keys(look).sort().join() === PARTS.join(), JSON.stringify(look)); check("the eyes among them", look.eye === "green");
check("the usual eyes are no part", !("eye" in page("").TPShells.look("magpie"))); check("an eye colour nobody knows is left out", !("eye" in page("purple").TPShells.look("magpie")));
check("who tries another colour gets that one", w.TPShells.look("magpie", "blue").eye === "blue"); check("who goes back to the usual eyes doesn't keep the old ones", !("eye" in w.TPShells.look("magpie", "")));
check("before the account has answered, the eyes this device remembers", page("green", { early: true }).TPShells.look("magpie").eye === "green");
check("another part is another look", ["eye", "ride", "paint", "col", "off"].every(k => { const o = Object.assign({}, look); delete o[k]; return w.TPShellsCore.lookKey(o) !== w.TPShellsCore.lookKey(look); }));

// nobody else puts one together
const files = fs.readdirSync(root).filter(f => /\.(js|html)$/.test(f) && !/^translations|^changelog/.test(f)), all = Object.fromEntries(files.map(f => [f, read(f)]));
const byHand = files.filter(f => f !== "shells.js" && /TPShells\.look\([^)]*\)\s*,\s*[^)]*eye|look\(\)\s*,\s*\{[^}]*eye:/.test(all[f])); check("no page adds the eyes to a look by hand", !byHand.length, byHand.join());
check("TPLook hands the eyes on, the usual ones too", /TPShells\.look\(id, eye \|\| ""\)/.test(all["app-common.js"]) && /TPShells\.look\(id, eye \|\| ""\)/.test(all["origin.html"]));
check("Home takes the whole look, and looks again when the character is changed there", /scene\(\)\{ return TPGarage\.scene\(avatar\(\)\); \}/.test(all["home-room.js"]) && /look = T\.look\(who\)/.test(all["garage-room.js"]) && /addEventListener\("tp-character"/.test(all["home-room.js"]));

// every file that makes characters in 3D, and how the look comes in. A new one goes here and into tests/look.mjs
const KNOWN = { "coach3d.js": /loadCharacter\(k, \{[^}]*look: k === id \? a\.look : null \}\)/, "photo3d.js": /loadCharacter\(p\.a, \{[^}]*look: p\.l \}\)/, "avatar3d.js": /loadCharacter\(id, \{[^}]*\blook \}\)/, "house3d.js": /loadCharacter\(id, \{[^}]*\blook \}\)/, "together3d.js": /loadCharacter\(i\.avatarId, \{[^}]*\blook: i\.look \}\)/, "race3d.js": /loadCharacter\(ch\.key, \{[^}]*\blook \}\)/, "podium3d.js": /look: r\.player\.look[\s\S]*look: r\.look/, "podium3d-scene.js": /o\.character\([^\n]*look: who\.look/, "podium3d-side.js": /o\.character\([^\n]*look: who\.look/, "stamp-cine.js": /character: m\[1\]\.loadCharacter/, "stamp-cine3d.js": /o\.character\(s\.avatarId, \{[^\n]*look: s\.lo/, "blessings.js": /look: o\.look[^\n]*loadCharacter\(i, q\)/, "blessings3d.js": /o\.character\(o\.id, \{[^\n]*\blook,/, "feelings3d.js": /loadCharacter\(o\.avatarId, \{[^}]*look: o\.look \}\)/, "impostor-3d/actor.js": /loadCharacter\(CHARACTER_IDS\[ids\[n\]\], \{[^}]*look: looks\[n\]/ };
const makers = files.concat(fs.readdirSync(path.join(root, "impostor-3d")).filter(f => /\.js$/.test(f)).map(f => "impostor-3d/" + f)).filter(f => f !== "characters3d.js" && /loadCharacter\b|\bo\.character\(/.test(read(f).replace(/\/\*[\s\S]*?\*\/|\/\/.*/g, "")));
check("no new 3D scene that this check doesn't know (add it here, and to tests/look.mjs)", makers.every(f => KNOWN[f]), makers.filter(f => !KNOWN[f]).join()); for (const f of Object.keys(KNOWN)) check(f + " hands the look on", KNOWN[f].test(read(f)));

// every small picture of a person: with their look (the ten of the add page and the made-up people of the handbook are nobody's)
const bare = []; for (const f of files) all[f].split("\n").forEach((l, i) => { for (const m of l.matchAll(/vatarHTML\(\{([^}]*)\}\)/g)) if (!/look:/.test(m[1]) && !(f === "add.html" && /LOOKED/.test(l))) bare.push(f + ":" + (i + 1)); }); check("no small picture of a person without their look", !bare.length, bare.join());
check("the accounts on this device keep how each is dressed", /look: \(RRG\.profile && RRG\.profile\.look\)/.test(all["app-common.js"]) && /look: e\.look/.test(all["origin.html"]));
console.log(`check-v2-look: ${pass} passed, ${fail} failed`); process.exit(fail ? 1 : 0);
