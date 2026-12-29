// tests/check-v2-my-book.js · "My book" in the bag (my-book.js): it shows what the account holds and nothing else, in both languages, and stays away while there is nothing to show
const fs = require("fs"), path = require("path"), root = path.join(__dirname, ".."), bad = []; const ok = (n, x) => { if (!x) bad.push(n); };
let lang = "en", owned = {}, pages = [], day = { most: 10, fish: 0 };
globalThis.RRG = { langPref: () => lang }; globalThis.escapeHTML = x => String(x).replace(/&/g, "&amp;").replace(/</g, "&lt;"); globalThis.document = undefined;
const read = f => fs.readFileSync(path.join(root, f), "utf8"), core = /\/\/__WORLD_START__([\s\S]*?)\/\/__WORLD_END__/.exec(read("world-verse.js"))[1], KEEPS = new Function("return " + /var KEEPS = (\{[\s\S]*?\});/.exec(read("shells.js"))[1])();
globalThis.TPWorldCore = new Function(core + "; return CORE;")(); globalThis.TPShellsCore = { KEEPS }; globalThis.TPShells = { owned: i => owned[i], world: () => day }; globalThis.TPWorld = { pages: () => pages };
new Function("window", read("my-book.js"))(globalThis); const B = globalThis.TPMyBook, C = globalThis.TPWorldCore, count = (h, x) => h.split(x).length - 1;
ok("every place of the world has a name in both languages", C.PLACES.every(p => KEEPS[p] && KEEPS[p][0] && /[가-힣]/.test(KEEPS[p][1])));
ok("a fresh account has no book in the bag", !B.full() && B.tile({ tile: () => bad.push("a tile without anything in it") }) === false);
B.open = ["harvest"]; ok("the first open place on the road brings the book", B.full()); ok("thirteen places for pages, none of them filled", count(B.html(), "data-mb=") === 13 && !count(B.html(), 'class="got'));
pages = ["harvest", "lake"]; owned = { "h-keepvillage": 1 };
for (lang of ["en", "ko"]){ const h = B.html(); ok(lang + ": two pages, one keepsake", count(h, 'class="got') === 2 && count(h, "/keepvillage.webp") === 1 && count(h, "assets/merchants/") === 2); ok(lang + ": no gap left in the words", !/\{\w\}|undefined|NaN/.test(h)); ok(lang + ": its own language", /[가-힣]/.test(h.replace(/<[^>]*>/g, "")) === (lang === "ko")); }
lang = "en"; pages = C.ROAD.slice(); ok("all 13 pages: the doors are open", /doors of Stamp’s hall are open/.test(B.html())); C.BLESSINGS.forEach(b => owned["w-" + b] = 1); ok("and once the twelve are received, it says so", /twelve blessings are yours/.test(B.html()));
day.fish = 10; ok("nothing more to catch today", /all caught/.test(B.html()));
for (const p of C.PLACES) ok("the keepsake's picture of " + p, fs.existsSync(path.join(root, "assets/house/things/keep" + p + ".webp"))); for (const p of C.ROAD) ok("the merchant's picture of " + p, fs.existsSync(path.join(root, "assets/merchants/" + p + ".webp")));
ok("the village brings it", /TPMyBook: "my-book.js"/.test(read("square.js")) && /"my-book.css"/.test(read("square.js")));
console.log(bad.length ? "FAIL my book:\n  " + bad.join("\n  ") : "OK   my book"); process.exit(bad.length ? 1 : 0);
