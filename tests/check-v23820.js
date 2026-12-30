// check-v23820 — v2.382.0 · the furry ones among the 3D characters have a coat of short fur (characters3d-fur.js):
// only the full models, flat under whatever they wear, never over the eyes and the mouth, and it knows nothing about a game.
// node tests/check-v23820.js
const fs = require("fs"), path = require("path"), { pathToFileURL } = require("url"), root = path.join(__dirname, "..");
const read = f => fs.readFileSync(path.join(root, f), "utf8"), bare = s => s.replace(/\/\*[\s\S]*?\*\//g, "").replace(/(^|[^:"'`\\])\/\/[^\n]*/g, "$1");
let pass = 0, fail = 0; const check = (n, ok) => { ok ? pass++ : (fail++, console.log("FAIL  " + n)); };
const src = read("characters3d.js"), fur = bare(read("characters3d-fur.js"));
check("the light models go without, and a caller can leave it off", /this\.coat = o\.detail !== 'light' && o\.fur !== false && HAIR\[this\.id\] \?/.test(src));
check("only the five with fur, the quokkas of the world (merchants3d.js) and the five villagers with fur (folk3d.js): feathers and bare skin have none", (fur.match(/HAIR = \{([^}]*)\}/)[1].match(/\w+(?=:)/g) || []).sort().join() === "bilby,glider,koda,numbat,paddy,possum,quokka,quoll,roo,wally,wommy");
check("it knows no role, no room, no page, no chance", !/\bimp[A-Z_]/.test(fur) && !/impost|\brole|secret|\bspy|firebase|localStorage|\broom\b|\bwindow\b|document\.|Math\.random|Date\.now/i.test(fur));
check("whatever is put on, taken off or sewn on flattens it anew", ["  wear(obj", "  stepAside(", "  garment("].every(k => /this\.coat/.test(src.slice(src.indexOf(k), src.indexOf(k) + 1500))) && /this\.coat && this\.coat\.stale/.test(src));
check("no hair over the eyes and the mouth", /uEye\.xy\) \/ uEye\.zw/.test(fur) && /keep < \.12\) discard/.test(fur));
check("a slow device gets fewer layers, then none", /if \(gone >= 1\) return 0/.test(fur) && /Math\.max\(3, l - Math\.min\(2, e\) \* 3\)/.test(fur));
(async () => {
  const T = await import(pathToFileURL(path.join(root, "vendor/three-0.160.0.module.min.js")).href), { Coat } = await import(pathToFileURL(path.join(root, "characters3d-fur.js")).href);
  // a ball with hair all over, in stored size (1/2.2), a ring round it like a headband, a stick in the hand
  const g = new T.SphereGeometry(.5 / 2.2, 48, 32), n = g.attributes.position.count; g.setAttribute("cmask", new T.BufferAttribute(new Uint8Array(n * 4).fill(255), 4, true));
  const bone = (name, y) => { const b = new T.Bone(); b.name = name; b.position.y = y; b.userData.rest = b.position.clone(); return b; }, head = bone("head", .2), hand = bone("handL", 0); head.add(hand);
  const material = new T.MeshStandardMaterial(); material.userData.u = {};
  const C = { id: "koda", root: new T.Group(), material, mesh: new T.SkinnedMesh(g, material), skeleton: new T.Skeleton([head, hand]), acc: [], own: null }; C.root.add(head);
  const band = new T.Mesh(new T.TorusGeometry(.51, .03, 12, 60)); band.rotation.x = Math.PI / 2; band.position.y = -.2; head.add(band); C.own = band;
  const c = new Coat(C), P = g.attributes.position, at = () => { c.fit(); const h = { under: 0, away: 1 }; for (let i = 0; i < n; i++) { const y = Math.abs(P.getY(i) * 2.2), v = c.hair.getX(i); if (y < .03) h.under = Math.max(h.under, v); if (y > .2) h.away = Math.min(h.away, v); } return h; };
  let h = at(); check("flat under a band, long away from it (" + h.under + ", " + h.away + ")", h.under === 0 && h.away === 1);
  band.visible = false; h = at(); check("and back when the band makes way", h.under === 1);
  const stick = new T.Mesh(new T.SphereGeometry(.5)); hand.add(stick); stick.position.y = -.2; c.on.push(stick); h = at(); check("what a hand holds leaves it alone", h.under === 1);
  c.cloth.push(new Uint8Array(n).fill(1)); c.fit(); check("nothing under clothes", !c.mesh.visible);
  console.log((fail ? "" : "PASS  ") + "check-v23820: " + pass + " passed, " + fail + " failed"); process.exit(fail ? 1 : 0);
})();
