// check-v2960 — Impostor is back in the menus (the owner, 24 Dec 2026).
// node tests/check-v2960.js
// Every place that lists one game lists all three, in the same order, on the
// hub and on Origin's own copy, in both languages, and the original five
// characters' art is not what stands in for the cover.
const fs = require("fs"), path = require("path"), vm = require("vm");
const root = path.join(__dirname, "..");
const read = f => fs.readFileSync(path.join(root, f), "utf8");
let pass = 0, fail = 0;
function check(name, ok){ if (ok) pass++; else { fail++; console.log("FAIL  " + name); } }
const app = read("app-common.js"), home = read("home.html"), fr = read("friends.html"), org = read("origin.html"), css = read("app.css"), icons = read("icons.css");
const GAMES = ["fast-victorious.html", "stamp.html", "impostor.html"], KEYS = ["showdown", "stamp", "impostor"];
const all = (s, re) => [...s.matchAll(re)].map(m => m[1]);
// 1. Lists: same three, same order
const homeGames = home.slice(home.indexOf('id="gamesPanel"'));
check("Home's shelf", all(homeGames, /<a class="game-tile" href="([^"]+)"/g).join() === GAMES.join());
const hubGroup = app.slice(app.indexOf('group("games"'), app.indexOf('sb-divider', app.indexOf('group("games"')));
check("the hub's menu", all(hubGroup, /item\("([^"]+)"/g).join() === GAMES.join());
const orgGroup = org.slice(org.indexOf('id="sbGrp-games"'), org.indexOf('sb-divider', org.indexOf('id="sbGrp-games"')));
check("Origin's menu", all(orgGroup, /class="sb-item" href="([^"]+)"/g).join() === GAMES.join());
check("Origin's menu: every game has a drawn icon", all(orgGroup, /<span class="sb-icon">(<span class="tp-ic tp-ic-[a-z]+")/g).length === 3 && !/<span class="sb-icon"><\/span>/.test(org));
check("those icons exist", ["gamepad", "stamp", "mask"].every(k => icons.includes("--tp-i-" + k + ":") && icons.includes(".tp-ic-" + k + "{")));
check("Friends invite chooser", all(fr, /data-invite-pick="([^"]+)"/g).join() === KEYS.join());
check("profile card invite chooser", all(app, /data-fp-invite-pick="([^"]+)"/g).join() === KEYS.join());
// 2. Behaviour: run the real functions
function fn(src, name){ const i = src.indexOf("function " + name + "("); let d = 0, j = src.indexOf("{", src.indexOf(")", i)); for (let k = j; k < src.length; k++){ if (src[k] === "{") d++; if (src[k] === "}" && --d === 0) return src.slice(i, k + 1); } }
const ctx = { window: { location: { pathname: "/impostor.html" } }, lang: "en", RRG: {} };
ctx.langPref = () => ctx.lang;
vm.createContext(ctx);
const cards = app.slice(app.indexOf("const GAME_CARDS = {"), app.indexOf("RRG.GAME_CARDS = GAME_CARDS;"));
vm.runInContext(cards.replace("const GAME_CARDS", "var GAME_CARDS") + fn(app, "rrgPageName") + "\n" + fn(app, "rrgGameKeyForLink") + "\n" + fn(app, "rrgGameCover"), ctx);
check("the page lights its own menu item", ctx.rrgPageName() === "impostor");
check("a game link opens that game's card", GAMES.every((g, i) => ctx.rrgGameKeyForLink({ tagName: "A", getAttribute: a => a === "href" ? g : null }) === KEYS[i]));
check("every card opens its page", KEYS.every((k, i) => ctx.GAME_CARDS[k] && ctx.GAME_CARDS[k].url === GAMES[i]));
["en", "ko"].forEach(l => { ctx.lang = l; KEYS.concat("origin").forEach(k => {
  const c = ctx.rrgGameCover(ctx.GAME_CARDS[k]);
  check(k + "'s picture exists (" + l + ")", !!c && fs.existsSync(path.join(root, c)));
}); });
// 3. Art: never the old cover, which shows two of the original five
check("nothing points at the old Impostor cover", !fs.readdirSync(root).filter(f => /\.(html|js|css)$/.test(f)).some(f => read(f).includes("cover-impostor-jojo")));
if (ctx.GAME_CARDS.impostor.coverIsIcon) check("an icon standing in for a cover is shown whole", /\.tc-cover\.cover-icon img[^{]*\{ object-fit:contain/.test(css) && /tile-visual cover-icon"><img class="tile-icon" src="assets\/icons\/icon-impostor\.webp"/.test(home));
else check("a real cover fills its box", !/cover-icon/.test(home));
// 4. Words: both languages
["nav.impostor", "home.pickImpostor", "home.tileImpostorSub", "game.impostor.desc"].forEach(k => {
  const m = app.match(new RegExp('"' + k.replace(/\./g, "\\.") + '":\\s*\\{ en: "([^"]+)", ko: "([^"]+)" \\}'));
  check(k + " in English and Korean", !!m && /[A-Za-z]/.test(m[1]) && /[가-힣]/.test(m[2]) && !/Impostor/.test(m[2]));
});
console.log("check-v2960: " + pass + "/" + (pass + fail));
process.exit(fail ? 1 : 0);
