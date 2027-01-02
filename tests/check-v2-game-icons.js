// The five game icons are one set, and every place takes them from it (the owner, 2 January 2027: "The icons of Stamp the
// Word and What's that verse again should match the same theme. ... Make it clean and understandable").
// Root cause: each icon came on its own day from somewhere else, four chrome pictures and a piece cut out of a cover, and
// nobody ever held all five side by side at the size a sign shows them.
//   node tests/check-v2-game-icons.js      no browser
// Fails if: a file isn't what tools/game-icons.js draws (so a picture from elsewhere can't slip in); one leaves the family
// (frame, line, colours, size in its frame, weight, no picture or letters inside); a game has none, or one of its own; any
// place asks for an icon outside the set, or writes its own list of some of them; a round place could cut a corner off.
const fs = require("fs"), path = require("path"), vm = require("vm"), root = process.env.TP_ROOT || path.join(__dirname, "..");
const read = f => fs.readFileSync(path.join(root, f), "utf8"), T = require(path.join(root, "tools/game-icons.js"));
let pass = 0, fail = 0; const check = (name, ok, x) => { if (ok) pass++; else { fail++; console.log("FAIL  " + name + (x === undefined ? "" : "  " + JSON.stringify(x).slice(0, 300))); } };
const KEYS = Object.keys(T.ICONS), dir = "assets/icons", app = read("app-common.js");

/* 1. the folder holds the set and nothing else */
const list = process.env.TP_LIST && fs.existsSync(process.env.TP_LIST) ? fs.readFileSync(process.env.TP_LIST, "utf8").split("\n").filter(f => f.startsWith(dir + "/")).map(f => path.basename(f)) : fs.readdirSync(path.join(root, dir));
check("the folder holds the five and nothing else", list.sort().join() === KEYS.map(k => "icon-" + k + ".svg").sort().join(), list);

/* 2. one family */
const num = /-?\d*\.?\d+/g;
KEYS.forEach(k => {
  const f = path.join(root, dir, "icon-" + k + ".svg"); if (!fs.existsSync(f)) return check(k + ": its file is there", false); const s = fs.readFileSync(f, "utf8");
  check(k + ": as tools/game-icons.js draws it (run it)", s === T.svg(T.ICONS[k]));
  check(k + ": the same frame", s.includes(`viewBox="${T.FRAME}" width="128" height="128"`));
  check(k + ": only the set's colours", (s.match(/#[0-9A-Fa-f]{3,8}\b/g) || []).every(c => T.COLOURS.includes(c)), s.match(/#[0-9A-Fa-f]{6}/g));
  check(k + ": nothing but shapes inside", !/<(image|text|style|script|filter|foreignObject)|href|gradient|url\((?!#c)/i.test(s));
  check(k + ": blue, gold, pale and red or night, as the others", [/#(2F7DEB|24345F)/, /#FFC233/, /#FFF7E3/, /#E5482F/].filter(r => r.test(s)).length >= 3);
  check(k + ": few shapes (ten at most)", T.ICONS[k].length <= 10, T.ICONS[k].length); check(k + ": light to load", s.length < 4000, s.length);
});

/* 3. every game has one, from the set */
const cards = vm.runInNewContext("(" + /const GAME_CARDS = (\{[\s\S]*?\n\});/.exec(app)[1] + ")");
check("every game has the set's icon of its name", Object.keys(cards).every(k => cards[k].icon === dir + "/icon-" + k + ".svg") && Object.keys(cards).sort().join() === KEYS.slice().sort().join(), Object.keys(cards).map(k => cards[k].icon));

/* 4. nobody asks for another one */
const files = fs.readdirSync(root).filter(f => /\.(html|js|css)$/.test(f) && f !== "files.json"), other = [];
files.forEach(f => { const s = read(f); (s.match(/icons\/icon-[a-z]+\.[a-z]+/g) || []).forEach(x => { if (!KEYS.some(k => x === "icons/icon-" + k + ".svg")) other.push(f + ": " + x); }); if (/icons\/icon-["'][^;]*\.(webp|png|jpg)/.test(s)) other.push(f + ": a made up name"); });
check("no page, script or sheet asks for an icon outside the set", !other.length, other);
const home = read("home.html"), tiles = [...home.matchAll(/class="tile-icon" src="assets\/icons\/icon-([a-z]+)\.svg"[^>]*><img class="tile-cover" data-cover="([a-z]+)"/g)];
check("Home: each tile its own, all from the set", tiles.length === KEYS.length && tiles.every(m => m[1] === m[2]), tiles.map(m => m[1] + "/" + m[2]));
const bell = /icons\/icon-' \+ \((\{[^}]*\})\[i\.game\] \|\| "(\w+)"\) \+ '\.svg"/.exec(read("bell.js"));
check("the bell: invites from the set", !!bell && Object.values(vm.runInNewContext("(" + bell[1] + ")")).concat(bell[2]).every(k => KEYS.includes(k)));
/* the small one-colour signs of the menus are another set (tools/build-icons.js): a menu shows all its games with those, never one or two of these among them */
const mixed = []; ["origin.html", "app-common.js", "friends.html", "settings.html"].forEach(f => read(f).split("\n").forEach((l, i) => { if (/tp-ic-(gamepad|stamp|mask)|ic: "(gamepad|stamp|mask)"/.test(l) && /icons\/icon-/.test(l)) mixed.push(f + ":" + (i + 1)); }));
check("no menu mixes the two kinds", !mixed.length, mixed);

/* 5. always whole, in a circle too: every point of every shape, its line and its edge lie within the round that fits the frame (one unit of the pale edge may go) */
const [fx, fy, fw, fh] = T.FRAME.split(" ").map(Number); check("the frame is a square", fw === fh);
KEYS.forEach(k => { const far = Math.max(...T.ICONS[k].filter(p => !p.plain).flatMap(p => points(p.d || p.bar).map(([x, y]) => Math.hypot(x - fx - fw / 2, y - fy - fh / 2) + (p.bar ? p.w / 2 : 2)))); check(k + ": its dark line stands clear of the circle", far < fw / 2 - 1, +far.toFixed(1)); });
function points(d){ let x = 0, y = 0, a = 0, b = 0; const P = []; for (const [, c, r] of d.matchAll(/([a-zA-Z])([^a-zA-Z]*)/g)){ const v = (r.match(/-?(?:\d+\.?\d*|\.\d+)/g) || []).map(Number), rel = c !== c.toUpperCase(), n = { m: 2, l: 2, h: 1, v: 1, c: 6, q: 4, a: 7, z: 0 }[c.toLowerCase()];
  if (!n){ x = a; y = b; continue; } for (let i = 0; i + n <= v.length; i += n){ const e = v.slice(i, i + n), C = c.toLowerCase(); let u = C === "v" ? (rel ? 0 : x) : e[C === "h" ? 0 : n - 2], w = C === "h" ? (rel ? 0 : y) : e[n - 1]; if (rel){ u += x; w += y; } x = u; y = w; if (C === "m"){ a = x; b = y; } P.push([x, y]); } } return P; }
console.log("check-v2-game-icons: " + pass + "/" + (pass + fail)); process.exit(fail ? 1 : 0);
