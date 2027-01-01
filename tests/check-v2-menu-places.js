// check-v2-menu-places: every place a player can go to has its row in the menu, on every page and in Origin's own (the owner, 30 Dec 2026, about 13 Overworld:
// "I actually dont know how to get back to this page", "I know we should have a 13 Pages Overworld tab somewhere"). The world was reached only through a
// garage, or by a button in the bar for whoever had been there before; nobody asked of a new page how one finds it.
//   node tests/check-v2-menu-places.js      Fails here? A new page needs a row in both menus (renderShell in app-common.js, origin.html), or a line in NOT with how one gets there.
const fs = require("fs"), path = require("path"), root = path.join(__dirname, ".."), read = f => fs.readFileSync(path.join(root, f), "utf8");
let n = 0, bad = 0; const check = (t, ok) => { n++; if (!ok){ bad++; console.log("FAIL  " + t); } };
const NOT = {
  "square.html": "the first button of 13 Universe's own page, and the yellow one on Home", "index.html": "signing in: the bar's own button, for whoever isn't", "profile.html": "behind the photo at the top right", "account.html": "behind the photo at the top right, and in Settings",
  "review.html": "the card Today, first on Home, and Origin's", "add.html": "a friend's link opens it", "emailed.html": "an email opens it", "admin.html": "for admins, behind the photo",
  "busy.html": "only sends on to the admin area", "showdown.html": "the old address of Fast & Victorious"
};
const pages = fs.readdirSync(root).filter(f => /\.html$/.test(f)), app = read("app-common.js"), origin = read("origin.html");
const site = app.slice(app.indexOf("'<nav class=\"sb-nav\">'"), app.indexOf("'</nav>", app.indexOf("'<nav class=\"sb-nav\">'"))).replace("item(READ_URL,", 'item("origin.html",'), own = origin.slice(origin.indexOf('<nav class="sb-nav"'), origin.indexOf("</nav>", origin.indexOf('<nav class="sb-nav"')));
const A = [...site.matchAll(/item\("([a-z-]+\.html)",\s*rrgIc\("([a-z]+)"\),\s*rrgT\("([\w.]+)"\)/g)].map(m => [m[1], m[2], m[3]]), B = [...own.matchAll(/<a class="sb-item[^"]*" href="([a-z-]+\.html)"[^>]*>.*?tp-ic-([a-z]+)".*?data-i18n="([\w.]+)"/g)].map(m => [m[1], m[2], m[3]]);
check("both menus were read (" + A.length + ", " + B.length + ")", A.length > 9 && B.length > 9);
check("both have the same rows, in the same order, with the same icon and name", JSON.stringify(A) === JSON.stringify(B));
pages.forEach(f => { const has = A.some(a => a[0] === f); check(f + (NOT[f] ? ": in the menu now, take its line out of NOT" : ": a page players can go to, and no row in the menu leads there"), has !== !!NOT[f]); });
Object.keys(NOT).forEach(f => check(f + " is a page", pages.includes(f)));
check("13 Universe stands right under Home", A[0] && A[0][0] === "home.html" && A[1] && A[1][0] === "universe.html" && A[1][2] === "nav.world");
check("every row has an icon of its own beside its neighbours", A.every((a, i) => !i || a[1] !== A[i - 1][1]));
/* the row of the page that is open is marked: item()'s last word is what rrgPageName says there */
const keys = [...site.matchAll(/item\("([a-z-]+)\.html",[^\n]*?,\s*"([a-z]+)"\)/g)], names = app.slice(app.indexOf("function rrgPageName"), app.indexOf("function rrgSidebarState"));
check("every row lights up on its page", keys.length === A.length && keys.every(k => k[1] === "origin" /* its own page has its own menu */ || new RegExp("\\/" + k[1] + "\\\\\\.html\\$\\/\\.test\\(p\\)\\) return \"" + k[2] + "\"").test(names)));
["app-common.js", "origin.html"].forEach(f => check(f + ": its name in both languages", /"nav\.world":\s*\{ en: "13 Universe", ko: "13 유니버스" \}/.test(read(f))));
/* the page behind never shows through its rows (30 Dec 2026: "Encourage friends" stood between Friends and My house where nothing is blurred) */
const ground = (f, name) => { const m = read(f).match(/^\.sidebar ?\{[^}]*?background: ?var\((--[\w-]+)\)/m), all = m && [...read(f).matchAll(new RegExp("^\\s*" + m[1] + ": ?([^;]+);", "gm"))].map(x => x[1].trim()); check(name + "'s menu has a whole ground, light and dark: " + (m && m[1]) + " " + all, !!all && all.length > 1 && all.every(c => /^#[0-9A-F]{6}$/i.test(c))); };
ground("app.css", "the site"); ground("origin.html", "Origin");
fs.readdirSync(root).filter(f => /\.css$/.test(f)).forEach(f => check(f + ": gives the menu no see-through ground", ![...read(f).replace(/\/\*[\s\S]*?\*\//g, "").matchAll(/([^{}]*)\{([^{}]*)\}/g)].some(r => /\.sidebar(?![\w-])[^,]*$/.test(r[1].split(",").find(s => /\.sidebar\s*$/.test(s)) || "") && /background[^;]*(rgba|transparent|--pill-bg)/.test(r[2]))));
/* and Home shows it big */
const home = read("home.html"); check("Home has its card, above Study", home.indexOf('id="worldCard"') > home.indexOf('id="todayPanel"') && home.indexOf('id="worldCard"') < home.indexOf('id="studyPanel"') && /id="worldCardGo" href="square\.html"/.test(home) && /class="wc-all" href="universe\.html"/.test(home));
console.log("check-v2-menu-places: " + (n - bad) + "/" + n); process.exit(bad ? 1 : 0);
