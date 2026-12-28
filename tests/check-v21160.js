// check-v21160 — what a first-time visitor needs in order to get on (v2.116.0).
// Why it exists: a friend couldn't pick Rv 20 to 22, and every check had passed,
// because the test players set the verses by script and never looked for a button.
// Going round the site with a goal and no knowledge of the code found the faults
// below. This fails if a page brings one back. The full walk, for a person or a
// browser: "ux-check.md" in the project's own notes.
// node tests/check-v21160.js
const fs = require("fs"), path = require("path"), vm = require("vm");
const root = path.join(__dirname, ".."), read = f => fs.readFileSync(path.join(root, f), "utf8");
let pass = 0, fail = 0;
function check(n, ok){ if (ok) pass++; else { fail++; console.log("FAIL  " + n); } }
const pages = fs.readdirSync(root).filter(f => /\.html$/.test(f)), app = read("app-common.js"), css = read("app.css"), frame = read("game-frame.css");
const bare = f => read(f).replace(/<!--[\s\S]*?-->/g, "");
const scripts = ["app-common.js", "review.js", "review-page.js", "goals.js", "status.js"];
const S = '"((?:[^"\\\\]|\\\\.)*)"', table = {}, lines = [];
for (const f of scripts.concat("origin.html")) for (const m of read(f).matchAll(new RegExp('(?:"([\\w.]+)"|(\\w+)):\\s*\\{ en: ' + S + ', ko: ' + S, "g"))){
  lines.push({ f, key: m[1] || m[2], en: m[3], ko: m[4] }); if (f === "app-common.js" && m[1]) table[m[1]] = { en: m[3], ko: m[4] };
}
check("the words of the site were found", lines.length > 1200);

// ── 1 · Words that name a button name one that exists ──
// The invite said "tap Join a match", and no button was called that.
const norm = t => t.replace(/<[^>]+>|[←→✕✓▾▶…]/g, "").trim().toLowerCase();
const labels = new Set(lines.map(l => norm(l.en)));
const NAMED = /\b(?:[Tt]ap|[Pp]ress|[Hh]it|[Cc]hoose|[Tt]urn on) ([A-Z][\w'&]*(?: [\w'&]+){0,4})/g;
const orphans = [];
for (const l of lines) for (const m of l.en.replace(/<[^>]+>/g, "").matchAll(NAMED)){
  const w = m[1].split(" "); let ok = false;
  for (let n = w.length; n > 0 && !ok; n--) ok = labels.has(norm(w.slice(0, n).join(" ")));
  if (!ok) orphans.push(l.key + ": “" + m[1] + "”");
}
check("every button a sentence names exists" + (orphans.length ? " — " + orphans.join(" | ") : ""), !orphans.length);
check("nobody is told to click: a phone has no mouse", !lines.some(l => /\b[Cc]lick/.test(l.en)));

// ── 2 · An invite takes a friend into the room ──
// Stamp's said "Join my Fast & Victorious match!", and none had a link.
const src = app.slice(app.indexOf("RRG.gameName = function"), app.indexOf("RRG.beatMs = function"));
for (const lang of ["en", "ko"]) for (const [game, file, name] of [["showdown", "fast-victorious.html", "nav.showdown"], ["stamp", "stamp.html", "nav.stamp"], ["impostor", "impostor.html", "nav.impostor"]]){
  const ctx = { URL, rrgStudied: () => null, RRG: {}, window: { location: { href: "https://x.test/any.html?q=1#h" } }, sessionStorage: {}, guestComplete: () => false, guestGet: () => null, rrgGo(){},
    rrgT: (k, p) => table[k][lang].replace(/\{(\w+)\}/g, (_, x) => p[x]) };
  vm.createContext(ctx); vm.runInContext(src, ctx);
  const text = ctx.RRG.inviteText(game, "ABC234"), others = ["nav.showdown", "nav.stamp", "nav.impostor"].filter(k => k !== name);
  check(file + " " + lang + ": the invite has the room's link", text.includes("https://x.test/" + file + "?code=ABC234"));
  check(file + " " + lang + ": it names this game and no other, and the code", text.includes(table[name][lang]) && !others.some(k => text.includes(table[k][lang])) && /ABC234\D*$/.test(text));
  ctx.RRG.profile = { friendCode: "FRIEND" };
  // v2.154.0 (the owner, 25 Dec 2026): "no need to add the line where it says, afterwards, add me as a friend".
  check(file + " " + lang + ": no friend code in a game invite", ctx.RRG.inviteText(game, "ABC234") === text && !/friend|친구/i.test(text));
  check(file + ": Copy invite uses it", read(file).includes('copyText(RRG.inviteText("' + game + '", '));
}

// ── 3 · Setting up a game ──
for (const f of ["fast-victorious.html", "stamp.html"]){
  const h = bare(f), at = s => h.indexOf(s), setup = at('id="setupPanel"');
  check(f + ": a friend's code comes before the verses", at('id="mpRoomCodeInput"') > setup && at('id="mpRoomCodeInput"') < at('id="vpHost"') && at('id="mpJoinBtn"') < at('id="vpHost"'));
  check(f + ": everything for a match is in one panel", at('id="multiplayerPanel"') > setup && at('id="mpCreateBtn"') < at('id="lobbyPanel"') && !/put\("multiplayerPanel"/.test(h));
  check(f + ": how it went is said beside the button pressed", /mpJoinBtn"\)\.addEventListener\("click", function\(\)\{ mpStatusBeside\("joinStatusSlot"\)/.test(h) && /mpCreateBtn"\)\.addEventListener\("click", function\(\)\{ mpStatusBeside\("createStatusSlot"\)/.test(h));
  for (const id of ["soloBtn", "mpCreateBtn", "gsJoinBtn"]) check(f + ": " + id + " stays in sight while the page scrolls", new RegExp('<div class="btn-row[^"]*\\bsetup-go\\b[^"]*">\\s*<button[^>]*id="' + id + '"').test(h));
  check(f + ": the step back says Back", /id="changeStepBtn" data-i18n="common\.back"/.test(h));
  check(f + ": a new step opens at its top", /function sdSetChooseStep[\s\S]*?window\.scrollTo\(0, 0\)[\s\S]*?\n\}/.test(h));
  check(f + ": Back to the round is there as soon as you step out", /sdStage\.roundExited = true;\s*sdApplyStage\(\);\s*(?:\/\/[^\n]*\s*)*if \(mpState\.room\) mpRenderRoom\(mpState\.room\);/.test(h));
}
check("the button that goes on is pinned to the bottom", /\.setup-go\{ position:sticky; bottom:0/.test(frame));
check("a new visitor sees the game's name, then the form: nothing hidden keeps its height", /html\.sd-guest-setup #stageMain > :not\(#sdHero\)[^{]*\{ display:none !important; \}/.test(css) && !/html\.sd-guest-setup #stageRoot[^{]*\{ visibility:hidden/.test(css));
check("the host is told to start; the others, who they wait for", /mpState\.isHost \? "sd\.inLobbyHost" : "sd\.inLobby"/.test(read("stamp.html")) && (read("fast-victorious.html").match(/mpState\.isHost \? "sd\.shareCodeHost" : "sd\.shareCode"/g) || []).length === 3);

// ── 4 · A phone's page is never wider than the phone ──
// Stamp's title landed from 1.7 times its size: the page grew, Sign in was cut
// off, and taps landed beside the buttons until the page settled, if it did.
for (const f of fs.readdirSync(root).filter(f => /\.css$/.test(f))){
  const c = read(f).replace(/\/\*[\s\S]*?\*\//g, "");
  for (const m of c.matchAll(/@keyframes (\w+)\{((?:[^{}]*\{[^{}]*\})*)\s*\}/g)){
    const big = Math.max(0, ...[...m[2].matchAll(/scale\(([\d.]+)/g)].map(x => +x[1])); if (big < 1.5) continue;
    const users = [...c.matchAll(/([^{}]+)\{([^{}]*)\}/g)].filter(r => new RegExp("animation(?:-name)?:[^;]*\\b" + m[1] + "\\b").test(r[2]));
    for (const u of users) if (/logo-band-word|h1|h2|title/i.test(u[1])) check(f + ": " + m[1] + " (" + big + " times) can't widen the page", /#sdHero\{[^}]*overflow-x:clip/.test(c) || new RegExp("max-width:640px\\)\\{\\s*" + u[1].trim().replace(/[.\\[\]]/g, "\\$&") + "\\{ animation-name:").test(c));
  }
}

// ── 5 · Signing in works from everywhere ──
// A plain link to the sign-in page sent a guest straight back to Home. (The top
// bar's Sign in only shows to someone who isn't even a guest.)
for (const f of pages.filter(f => !/^(fast-victorious|stamp|impostor|index)\.html$/.test(f)))
  check(f + ": no plain link to the sign-in page", !/<a (?!class="tb-signin")[^>]*href=\\?"index\.html/.test(bare(f)));
check("nor in any of the site's words", !lines.some(l => /href=\\"index\.html/.test(l.en + l.ko)));
for (const [f, id] of [["account.html", "acctSignInBtn"], ["friends.html", "friendsSignInBtn"], ["profile.html", "cementBtn"]])
  check(f + ": its button is a real way in", new RegExp('\\$\\("' + id + '"\\)\\.addEventListener\\("click", function\\(\\)\\{[^}]*RRG\\.goSignIn\\(\\)').test(read(f)));

// ── 6 · The same thing looks the same ──
check("every page title has the same colour", !pages.some(f => /<h1>[\s\S]{0,160}class="gold"/.test(bare(f))));
check("a line of help never touches the control it explains", /\.note \+ \.tp-seg\{ --seg-top:12px/.test(css));
console.log("check-v21160: " + pass + "/" + (pass + fail));
process.exit(fail ? 1 : 0);
