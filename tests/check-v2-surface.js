// check-v2-surface.js — what a game's panels are made of (game-surface.css), and Impostor's round said once (impostor-ui.css).
// The owner, 26 Dec 2026: "the UI for impostor too cluttered", "make the whitebackground more game like? make it also consistent".
const fs = require("fs"), path = require("path"), root = path.join(__dirname, ".."), read = f => fs.readFileSync(path.join(root, f), "utf8");
let pass = 0, fail = 0; const check = (n, ok, x) => { ok ? pass++ : fail++; console.log((ok ? "PASS  " : "FAIL  ") + n + (ok || x === undefined ? "" : " " + JSON.stringify(x))); };
const css = read("game-surface.css"), ui = read("impostor-ui.css"), html = read("impostor.html"), app = read("app-common.js");

// ── as easy to read as black on white: every ink on every colour it can stand on, in both modes, for all three games ──
const block = sel => { const i = css.indexOf("\n" + sel + "{"); return i < 0 ? {} : Object.fromEntries([...css.slice(i, css.indexOf("\n}", i)).matchAll(/(--gs-[\w-]+):\s*(#[0-9A-F]{6}|rgba\([^)]*\))/gi)].map(m => [m[1], m[2]])); };
const rgb = c => c[0] === "#" ? [1, 3, 5].map(i => parseInt(c.slice(i, i + 2), 16)).concat(1) : c.match(/[\d.]+/g).map(Number), over = (t, b) => [0, 1, 2].map(i => t[i] * t[3] + b[i] * (1 - t[3])).concat(1);
const lum = c => { const f = v => { v /= 255; return v <= .03928 ? v / 12.92 : ((v + .055) / 1.055) ** 2.4; }; return .2126 * f(c[0]) + .7152 * f(c[1]) + .0722 * f(c[2]); }, con = (a, b) => { const x = lum(a), y = lum(b); return (Math.max(x, y) + .05) / (Math.min(x, y) + .05); };
const light = block("body.gs"), dark = Object.assign({}, light, block('html[data-theme="dark"] body.gs'));
const looks = { "Impostor, light": light, "Impostor, dark": dark };
for (const [n, c] of [["Fast & Victorious", "fv-page"], ["Stamp the Word", "stamp-page"]]){ const own = block("body.gs." + c); check(n + ": its values are ready", Object.keys(own).length >= 9, own);
  looks[n + ", light"] = Object.assign({}, light, own); looks[n + ", dark"] = Object.assign({}, dark, own, block('html[data-theme="dark"] body.gs.' + c)); }
for (const [n, v] of Object.entries(looks)){ const low = [], grounds = ["top", "mid", "low"].map(k => "--gs-" + k);
  for (const ink of ["--gs-ink", "--gs-ink-2", "--gs-ink-3", "--gs-word"]) for (const g of grounds){ const bare = con(rgb(v[ink]), rgb(v[g])); if (bare < 4.5) low.push([ink, g, +bare.toFixed(2)]);
    if (ink !== "--gs-ink-3"){ const tile = con(rgb(v[ink]), over(rgb(v["--gs-tile"]), rgb(v[g]))); if (tile < 4.5) low.push([ink, g + " under a tile", +tile.toFixed(2)]); } }
  for (const ink of ["--gs-ink", "--gs-ink-2"]) for (const g of ["--gs-raise", "--gs-raise-2", "--gs-sink"]){ const c = con(rgb(v[ink]), rgb(v[g])); if (c < (g === "--gs-raise-2" ? 4 : 4.5)) low.push([ink, g, +c.toFixed(2)]); }
  if (con(rgb(v["--gs-act-ink"]), rgb(v["--gs-act"])) < 7) low.push("the gold button"); if (con(rgb(v["--gs-ink-3"]), rgb(v["--gs-sink"])) < 4.5) low.push("the hint in a box");
  check(n + ": every word at least 4.5 to 1", !low.length, low); }

// ── a missed word stands out from a right one, and from a misspelt one ──
{ const m = /#resultText\{ --red:(#\w{6}); --orange:(#\w{6}); --orange-text:\2; background:var\(--gs-sink\)/.exec(css) || [], sat = c => Math.max(...rgb(c).slice(0, 3)) - Math.min(...rgb(c).slice(0, 3)), mm = m[1] && ["Fast & Victorious, light", "Fast & Victorious, dark"].map(n => [con(rgb(m[1]), rgb(looks[n]["--gs-sink"])), con(rgb(m[2]), rgb(looks[n]["--gs-sink"]))]);
  check("missed and misspelt words are strong colours on the sunk verse, easy to read", !!mm && mm.flat().every(c => c >= 6) && sat(m[1]) > 120 && sat(m[2]) > 120 && Math.abs(rgb(m[1])[1] - rgb(m[2])[1]) > 30, mm);
  check("the dots under the verse wear the same two colours", css.includes(`.legend .tp-c-red{ background:${m[1]}`) && css.includes(`.legend .tp-c-orange{ background:${m[2]}`)); }

// ── one surface ──
check("all three games wear it, after every other sheet of their page (the owner's yes, 26 Dec 2026)", /<body class="game-page imp-page gs">/.test(html) && [["fast-victorious.html", "fv-page"], ["stamp.html", "stamp-page"]].every(([f, c]) => read(f).includes(`<body class="game-page ${c} gs">`) && /game-surface\.css\?v=[\d.]+">\s*<\/head>/.test(read(f))));
const links = [...html.matchAll(/<link rel="stylesheet" href="([\w-]+)\.css/g)].map(m => m[1]); check("it comes after every other sheet, the round's own layout last", links.slice(-2).join() === "game-surface,impostor-ui", links.slice(-3));
for (const f of ["halftone"]) check(f + ".svg is there and drawn by code", /^<svg /.test(read("assets/surface/" + f + ".svg")));
check("Settings shows the first card on the same surface", ["fv-page gs", "stamp-page gs", "imp-page gs"].every(c => read("backdrop-view.js").includes(c)) && (read("backdrop-view.js").match(/"game-surface"/g) || []).length === 3);
check("the round's layout names no colour of a panel of its own", !/background:\s*(#fff|white)/i.test(ui));

// ── said once ──
const fn = n => { const i = html.indexOf("\nfunction " + n + "("); return html.slice(i, html.indexOf("\n}", i)); };
check("one head for every moment, and no second clock beside the big one", (html.match(/id="impHead"/g) || []).length === 1 && !/id="imp(NightH|CluesH|VoteH|Clock|NightClock|ClueClock|DebateTimer|VoteClock|StealClock)"/.test(html));
for (const k of ["hRound", "hClues", "hWait", "hReveal", "hDebate", "hSteal", "hResults"]) check("imp." + k + " in English and Korean", new RegExp('"imp\\.' + k + '":\\s*\\{ en: "[^"]+", ko: "[^"]*[가-힣]').test(app));
check("lines that said it twice stay away", !/imp\.(debatePre|debatePost|debateLine|wroteCount|chatDebate|cardPrivate|phaseVote)"/.test(app + html));
// Who opened a list of the words in the debate would show that they don't know the word: it stays open for everybody.
const board = html.slice(html.indexOf('id="impBoard"'), html.indexOf('id="impRevealBox"')); check("the words never fold away behind a press", !/<details|<button/.test(board) && !/impBoard[^\n]*(open|fold|toggle\("(shut|open))/.test(html));
const hides = [...ui.matchAll(/([^{}]*)\.imp-board\{ display:none; \}/g)].map(m => m[1]).join(" "); check("the words stand there while people talk, vote and guess", hides && !/data-beat="(debate|vote|clues)"/.test(hides), hides);
check("a count that isn't drawn is still said to a screen reader", /\.imp-sr\{[^}]*clip-path/.test(ui) && /imp-sr/.test(fn("impRenderVote")));
// ── the lobby: who, where, which words; the rest behind one line that says how it stands ──
const more = html.slice(html.indexOf('<details class="imp-more"'), html.indexOf("</details>")); check("the four rarer settings stand behind one line", ["impCineToggle", "impCountRow", "impBotsImpToggle", "impSeeToggle"].every(i => more.includes('id="' + i + '"')) && !/id="lobbyScopeWrap"/.test(more) && /<summary[\s\S]*id="impMoreSay"/.test(more));
check("and that line tells mode and number, in both languages", /impMoreSay"\)\.textContent = \[RRG\.t\(cine/.test(html) && ["moreSettings", "fastMode", "impsOne", "impsTwo"].every(k => new RegExp('"imp\\.' + k + '": \\{ en: "[^"]+", ko: "[^"]*[가-힣]').test(app)));
check("nothing stands on the roofs, in the lobby neither (seen on Test)", /#stageMain > :is\(\.panel, #lobbyPanel\)\{ padding-bottom:var\(--gs-land-h\)/.test(css));
check("nobody is told on Impostor's first page who they are: their name stands at the top right (the owner, 26 Dec 2026)", !/playingAs|impIdentityLine/.test(html + app.replace(/\/\/[^\n]*/g, "")));
check("whoever has no name is asked for one, and only they: the line stands in the box's own row, and that row goes with the name", /<div class="row" id="impNameRow">(?:(?!<\/div>\s*<\/div>)[\s\S])*id="impNameInput"[\s\S]*?id="impNameNote" data-i18n="imp\.pickName"[\s\S]*?<\/div>\s*<\/div>/.test(html) && (html.match(/RRG\.nameField\(\$\("impNameInput"\), \$\("impNameRow"\)\)/g) || []).length === 2 && /row\.classList\.toggle\("hidden", known\)/.test(app));
check("the small tilted card is a layer of its own (a dot at its edge differed between two screens)", /\.imp-reveal > button::before\{[^}]*will-change:transform/.test(ui));
check("the number of unread messages stands white on a red dark enough", /:is\(\.sd-badge-count, \.sd-pill-count\)\{ background:#C9241B; color:#FFF; \}/.test(css) && con(rgb("#FFFFFF"), rgb("#C9241B")) >= 4.5);
check("whoever is picked is gold, under the mouse too (on Test the tile looked like the others)", /html body\.imp-page\.gs\.game-page #stageMain \.imp-vote-btn\.picked:hover\{ background:var\(--gs-act\)/.test(ui));
check("every place in one row", /#lobbyPanel \.i3-places\{ display:flex;/.test(ui));
console.log("check-v2-surface: " + pass + " passed, " + fail + " failed"); process.exit(fail ? 1 : 0);
