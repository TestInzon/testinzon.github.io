// check-v2-consistency — do the parts of the site still agree with each other?
// (consistency audit, 23 Dec 2026)
// Root cause it guards: the first UX audit judged how pages look, never
// whether parts of the site still agree. So a removed button left a dead
// achievement (Watchman), review didn't know NIV 1984, and Origin sent
// Stamp invites to Fast & Victorious. The owner: "These kind of oversights is
// what I need the audit to be able to catch before I do."
// Each section below ties one thing that is offered or written to every
// place that has to understand it. KNOWN lists hold findings already
// reported to the owner and waiting on his decision, each with its reason;
// the check fails on any NEW case, and tells you to drop a KNOWN entry
// once it is fixed (a fixed KNOWN entry is reported, never a failure, so
// a fix in another thread can't break this suite).
// Test-only: it changes no page behaviour.
// node tests/check-v2-consistency.js
const fs = require("fs"), path = require("path"), vm = require("vm");
const root = path.join(__dirname, "..");
const read = f => fs.readFileSync(path.join(root, f), "utf8");
const exists = f => fs.existsSync(path.join(root, f));
let pass = 0, fail = 0;
const notes = [];
function check(n, ok){ if (ok) pass++; else { fail++; console.log("FAIL  " + n); } }
// A KNOWN entry that no longer occurs is good news, not a failure.
function knownGone(section, key){ notes.push("NOTE  " + section + ": KNOWN entry \"" + key + "\" no longer occurs — remove it from KNOWN"); }

const PAGES = fs.readdirSync(root).filter(f => /\.html$/.test(f));
const SCRIPTS = fs.readdirSync(root).filter(f => /\.js$/.test(f) && !/^translations-/.test(f));
const SRC = {}; PAGES.concat(SCRIPTS).forEach(f => SRC[f] = read(f));
const app = SRC["app-common.js"];
const lineOf = (src, idx) => src.slice(0, idx).split("\n").length;

// ── 1. Every invite names the game it was sent from ──
// Stamp's lobby "Send invites" wrote game "showdown", so the friend's
// banner said Fast & Victorious and Join opened the wrong game.
const PAGE_GAME = { "fast-victorious.html": "showdown", "stamp.html": "stamp", "impostor.html": "impostor" };
const KNOWN_INVITE = {}; // (empty) v2.62.0: Stamp's lobby invite now names "stamp"
const seenInvite = {};
Object.keys(PAGE_GAME).forEach(f => {
  const re = /writeGameInvite\([^,]+,\s*"(\w+)"/g; let m;
  while ((m = re.exec(SRC[f]))){
    const key = f + ":" + m[1];
    if (m[1] === PAGE_GAME[f]) { check(f + ":" + lineOf(SRC[f], m.index) + " invite names its own game", true); continue; }
    seenInvite[key] = true;
    check(f + ":" + lineOf(SRC[f], m.index) + " invite names \"" + m[1] + "\" but the page is " + PAGE_GAME[f] + (KNOWN_INVITE[key] ? " (KNOWN)" : ""), !!KNOWN_INVITE[key]);
  }
});
Object.keys(KNOWN_INVITE).forEach(k => { if (!seenInvite[k]) knownGone("invites", k); });

// ── 2. Every game → page/name mapping knows every game ──
// Origin's copies only knew Impostor and Fast & Victorious (fixed v2.58.1).
const GAMES = ["impostor", "stamp", "showdown"];
check("RRG.gameUrl knows every game", /RRG\.gameUrl = function[\s\S]{0,200}"impostor"[\s\S]{0,200}"stamp"/.test(app));
PAGES.concat(SCRIPTS).forEach(f => {
  SRC[f].split("\n").forEach((line, i) => {
    if (/===\s*"impostor"\s*\?/.test(line) && !/"stamp"/.test(line))
      check(f + ":" + (i + 1) + " a game ternary that knows Impostor also knows Stamp", false);
  });
});
check("game mappings scanned", true);

// ── 3. Every translation a game offers is understood everywhere ──
// The games offered NIV 1984; review only knew NIV 2011 and Korean (fixed v2.57.0).
function options(src, id){
  const i = src.indexOf('id="' + id + '"'); if (i < 0) return null;
  const end = src.indexOf("</select>", i);
  return (src.slice(i, end).match(/value="([\w-]+)"/g) || []).map(s => s.slice(7, -1)).sort();
}
function objKeys(src, decl){
  const i = src.indexOf(decl); if (i < 0) return null;
  const s = src.indexOf("{", i), e = src.indexOf("}", s);
  return vm.runInNewContext("(" + src.slice(s, e + 1) + ")");
}
const fvOpts = options(SRC["fast-victorious.html"], "versionSel");
const stOpts = options(SRC["stamp.html"], "versionSel");
const rvFiles = objKeys(SRC["review.js"], "var RV_FILES");
const fvFiles = objKeys(SRC["fast-victorious.html"], "const TRANS_DATA_FILES");
const stFiles = objKeys(SRC["stamp.html"], "const TRANS_DATA_FILES");
check("version pickers and loaders read", fvOpts && stOpts && rvFiles && fvFiles && stFiles);
check("Fast & Victorious and Stamp offer the same versions", JSON.stringify(fvOpts) === JSON.stringify(stOpts));
fvOpts.concat(stOpts).forEach(v => {
  check("review can load version " + v, !!rvFiles[v] && exists(rvFiles[v]));
  check("Fast & Victorious can load version " + v, !!fvFiles[v] && exists(fvFiles[v]));
  check("Stamp can load version " + v, !!stFiles[v] && exists(stFiles[v]));
});
// Origin's reading versions (its 🔖CE exam sets are Origin-only).
// (Origin options read from its own <option>s below)
const orgSel = (SRC["origin.html"].match(/<option value="(niv\w+|korean|ce\w+)"/g) || []).map(s => s.slice(15, -1));
check("Origin's versions read", orgSel.length >= 3);
orgSel.filter(v => !/^ce/.test(v)).forEach(v => check("Origin version " + v + " is one the games and review know", !!rvFiles[v] && fvOpts.indexOf(v) !== -1));

// ── 4. The ten characters are the same ten everywhere ──
const avatarIds = (app.match(/\{ id: "(\w+)", name: "\w+", src: "avatars\/\w+\.webp(?:\?v=\d+)?" \}/g) || []).map(s => s.match(/id: "(\w+)"/)[1]).sort();
check("AVATARS registry read (10)", avatarIds.length === 10);
avatarIds.forEach(id => check("avatar picture exists: " + id, exists("avatars/" + id + ".webp") && exists("avatars/" + id + ".png")));
["home.html", "profile.html", "friends.html", "index.html"].forEach(f => {
  const m = SRC[f].match(/var avatars = \{([^}]*)\}/);
  check(f + " pre-paint avatar list matches the registry", !!m && JSON.stringify(m[1].match(/\w+(?=:)/g).sort()) === JSON.stringify(avatarIds));
});
[["fast-victorious.html", /BOT_AVATAR_FALLBACK = \[([^\]]*)\]/], ["stamp.html", /BOT_AVATAR_FALLBACK = \[([^\]]*)\]/], ["impostor.html", /:\s*\[("dolphin"[^\]]*)\];/]].forEach(([f, re]) => {
  const m = SRC[f].match(re);
  check(f + " bot cast matches the registry", !!m && JSON.stringify(m[1].match(/\w+/g).sort()) === JSON.stringify(avatarIds));
});
const r3 = SRC["race3d.js"].match(/CHAR_BY_AVATAR = \{([^}]*)\}/);
check("race3d.js has a car for every character", !!r3 && JSON.stringify(r3[1].match(/\w+(?=:)/g).sort()) === JSON.stringify(avatarIds));

// ── 5. No dictionary key is defined twice (the second silently wins) ──
const KNOWN_DUP = { "sd.closeChat": "two identical entries — harmless, reported 23 Dec" };
["app-common.js", "origin.html", "review.js"].forEach(f => {
  const seen = {}, dups = [];
  (SRC[f].match(/^\s*"?[a-zA-Z0-9_.]+"?:\s*\{\s*en:/gm) || []).forEach(s => {
    const k = s.trim().replace(/^"|"?:[\s\S]*$/g, "");
    if (seen[k]) dups.push(k); seen[k] = true;
  });
  dups.forEach(k => check(f + " defines " + k + " twice" + (KNOWN_DUP[k] ? " (KNOWN)" : ""), !!KNOWN_DUP[k]));
  if (f === "app-common.js") Object.keys(KNOWN_DUP).forEach(k => { if (dups.indexOf(k) === -1) knownGone("duplicate keys", k); });
});
check("dictionaries scanned for duplicate keys", true);

// ── 6. A test named in the code exists (a missing one is false comfort) ──
// e.g. origin.html says check-v2900 guards the Origin achievement mirror,
// but no such suite is in the repo (check-v2580 now does that job).
const KNOWN_MISSING_TESTS = ["check-v2110", "check-v2210", "check-v2221", "check-v2223", "check-v2311", "check-v2330", "check-v2817", "check-v2900",
  "sim-v2250", "sim-v2253", "sim-v2280", "sim-v2360", "sim-v2390", "sim-v2400", "sim-v2410"]; // suites from before this repo; reported 23 Dec
const cited = {};
PAGES.concat(SCRIPTS).forEach(f => (SRC[f].match(/\b(?:check|sim)-v\d{4}\b/g) || []).forEach(t => cited[t] = true));
Object.keys(cited).forEach(t => {
  if (exists("tests/" + t + ".js")) { check(t + " exists", true); return; }
  check("code cites " + t + ", which is not in tests/" + (KNOWN_MISSING_TESTS.indexOf(t) !== -1 ? " (KNOWN)" : ""), KNOWN_MISSING_TESTS.indexOf(t) !== -1);
});
KNOWN_MISSING_TESTS.forEach(t => { if (!cited[t]) knownGone("cited tests", t); });

// ── 7. What the code reads under users/<uid>/ the rules file lets the owner read ──
// Settings promises theme, language and other choices "follow you", but
// a child the rules file gives the owner no .read for is refused silently.
// Since v2.115.0 one .read on users/$uid covers all of it.
const RULES = JSON.parse(read("database.rules.json")).rules.users.$uid;
const KNOWN_UNREADABLE = {}; // (empty) v2.65.0: users/<uid>/prefs is owner-readable (the owner, 23 Dec)
const readChildren = {};
PAGES.concat(SCRIPTS).forEach(f => {
  const re = /ref\(\s*"users\/"\s*\+\s*[\w.]+\s*\+\s*"\/(\w+)[^)]*\)\s*\)?\s*\.?(on|once|get)?\(?/g; let m;
  const src = SRC[f];
  while ((m = re.exec(src))){
    const before = src.slice(Math.max(0, m.index - 20), m.index);
    if (m[2] || /rrgListen\(\s*(db|RRG\._db|\w+)\.$/.test(before)) readChildren[m[1]] = true;
  }
});
check("reads under users/<uid>/ found", Object.keys(readChildren).length >= 5);
Object.keys(readChildren).forEach(c => {
  const node = RULES[c];
  const ok = !!(RULES[".read"] === "auth != null && auth.uid === $uid" || node && (node[".read"] || Object.keys(node).some(k => k[0] === "$" && node[k][".read"])));
  check("rules let the owner read users/<uid>/" + c + (KNOWN_UNREADABLE[c] ? " (KNOWN)" : ""), ok || !!KNOWN_UNREADABLE[c]);
  if (ok && KNOWN_UNREADABLE[c]) knownGone("rules", c);
});

// ── 8. Every #link lands somewhere ──
// A local link with a #hash must reach an element with that id, or a
// hash route the target page handles in code.
const links = {};
PAGES.concat(SCRIPTS).forEach(f => (SRC[f].match(/href="([a-z-]+\.html)#([\w-]+)"/g) || []).forEach(h => {
  const m = h.match(/href="([a-z-]+\.html)#([\w-]+)"/); links[m[1] + "#" + m[2]] = m;
}));
Object.keys(links).forEach(k => {
  const [, page, hash] = links[k];
  check(k + ": target page exists", exists(page));
  // v2.77.0: a route can live in a script the page loads (review.html#new
  // is handled in review-page.js), so read those too.
  let t = exists(page) ? read(page) : "";
  (t.match(/<script src="([\w-]+\.js)/g) || []).forEach(sv => { const f = sv.slice(13); if (exists(f)) t += read(f); });
  check(k + ": lands (an id, or a hash route in the page)", t.indexOf('id="' + hash + '"') !== -1 || t.indexOf('"#' + hash + '"') !== -1);
});
// Links to pages that are now only redirect stubs.
const STUBS = PAGES.filter(f => /http-equiv="refresh"/.test(SRC[f]));
check("redirect stub found (showdown.html)", STUBS.indexOf("showdown.html") !== -1);
PAGES.concat(SCRIPTS).forEach(f => STUBS.forEach(s => {
  if (f === s) return;
  check(f + " links to " + s + ", which only redirects", SRC[f].indexOf('href="' + s) === -1);
}));

// ── 9. Text doesn't promise a feature that is switched off ──
// Private messages were removed in v2.105.0, so nothing may promise them.
const dict = {};
const S = '"((?:[^"\\\\]|\\\\.)*)"';
const dre = new RegExp('^\\s*"?([a-zA-Z0-9_.]+)"?:\\s*\\{\\s*en:\\s*' + S + '\\s*,\\s*ko:\\s*' + S, "gm");
let dm; while ((dm = dre.exec(app))) dict[dm[1]] = { en: JSON.parse('"' + dm[2] + '"'), ko: JSON.parse('"' + dm[3] + '"') };
const used = k => PAGES.concat(SCRIPTS).some(f => SRC[f].indexOf('"' + k + '"') !== SRC[f].lastIndexOf('"' + k + '"') || (f !== "app-common.js" && SRC[f].indexOf('"' + k + '"') !== -1));
Object.keys(dict).filter(k => /sends you a message|new messages|message a friend/i.test(dict[k].en) && used(k)).forEach(k =>
  check("\"" + k + "\" promises messages, which are gone", false));
check("feature-off text scanned", Object.keys(dict).length > 900);

// ── 10. Passage names go through the dictionary (Korean mode reads 계시록) ──
// refLabel builds "Revelation 1:1–3" in code, so Korean players see English
// references in the games and in their history, while review says 계시록.
const KNOWN_REV = { "fast-victorious.html": 2, "stamp.html": 2 }; // refLabel ×2 each (stored in English, drawn via RRG.refText since v2.61.1); Stamp's verse line fixed in v2.61.1
PAGES.forEach(f => {
  const n = (SRC[f].replace(/<!--[\s\S]*?-->/g, "").split("\n").filter(l => /"Revelation "\s*\+|" · Revelation "/.test(l) && !/^\s*\/\//.test(l) && !/RRG\.refText\("Revelation "/.test(l)).length);
  const allowed = KNOWN_REV[f] || 0;
  check(f + ": " + n + " passage names built in English outside the dictionary (allowed " + allowed + ")", n <= allowed);
  if (allowed && n < allowed) knownGone("English passage names", f + " (now " + n + ")");
});

// ── 11. Korean uses one word for one thing ──
// "Host" is 호스트 in most strings but 방장 in a few.
const KNOWN_BANGJANG = 0; // v2.62.0: all 호스트
const bj = Object.keys(dict).filter(k => /방장/.test(dict[k].ko)).length;
check("Korean 'host' strings using 방장 instead of 호스트: " + bj + " (allowed " + KNOWN_BANGJANG + ")", bj <= KNOWN_BANGJANG);
if (bj < KNOWN_BANGJANG) knownGone("Korean host word", "방장 count now " + bj);


// ── 12. A game's join refuses another game's room (v2.62.0) ──
// Belt and braces for 1: an invite or code from another game opens
// that game instead of seating the player in the wrong one.
check("Fast & Victorious join sends a Stamp code to Stamp", /room\.game && room\.game !== "showdown"[\s\S]{0,120}RRG\.gameUrl\("stamp"\)/.test(SRC["fast-victorious.html"]));
check("Stamp join sends a Fast & Victorious code to Fast & Victorious", /room\.game !== "stamp"[\s\S]{0,160}RRG\.gameUrl\("showdown"\)/.test(SRC["stamp.html"]));
check("sd.codeOtherGame reads in both languages", !!dict["sd.codeOtherGame"] && /[가-힣]/.test(dict["sd.codeOtherGame"].ko));

// ── 13. The Return to Session pill checks its room (v2.62.0) ──
const pill = app.slice(app.indexOf("function rrgRenderSessionPill"), app.indexOf("\n}", app.indexOf("function rrgRenderSessionPill")));      // the whole function, however long it grows
check("the pill verifies its room before it stays", /rrgVerifySessionPill\(s\)/.test(pill));
const ver = app.slice(app.indexOf("function rrgVerifySessionPill"), app.indexOf("function rrgVerifySessionPill") + 700);
check("a missing or closed room clears the record and the pill", /if \(!TPSeat\.over\(room\)\) return;/.test(ver) && /rrgSessionClear\(\); rrgRenderSessionPill\(\)/.test(ver));

// ── 14. Settings' visibility switches wait for the account (v2.62.0) ──
["setShowVerses", "setShowWords", "setShowAchievements"].forEach(id =>
  check("settings " + id + " starts disabled until the account is known", new RegExp('id="' + id + '" disabled').test(SRC["settings.html"])));
check("renderPrivacy enables the switches only when ready", /function privacyReady\(\)[\s\S]{0,300}_authResolved/.test(SRC["settings.html"]) && /\.disabled = !ready/.test(SRC["settings.html"]));

// ── 15. Korean: "remove from this device" is not "delete" ──
["set.remove", "set.removeArm", "set.removedOk", "set.removedFail", "set.devicesNote", "acct.maxReached"].forEach(k =>
  check(k + " (remove from device) avoids 삭제, the account-deletion word", !!dict[k] && !/삭제/.test(dict[k].ko)));
check("no Korean string drops a particle after 호스트 (호스트은/호스트이)", !Object.keys(dict).some(k => /호스트은|호스트이 /.test(dict[k].ko)));


// ── 16. No dictionary string is left with nothing that shows it (v2.63.1) ──
// The v2.36.0 removals (speaking, Ready, Continue…) left 63 strings
// behind. A key counts as used if any page names it in quotes, or it
// sits under a prefix built in code (each listed with its builder).
const DYN = [
  [/^ow\./, /RRG\.t\("ow\." \+ k, p\)/],   // fv-overworld.js; tests/check-v2-race-choice.js finds one that nobody uses
  [/^imp\.cardNight(Took|Kept|Saw|Thought|None)$/, /say\("imp\.cardNight" \+ k/],     // what I picked last night
  [/^st\.b\./, /RRG\.t\("st\.b\." \+ key\)/],   // v2.304.0: Stamp's badges after a round (stamp-titles.js)
  [/^eyes\./, /rrgT\("eyes\." \+/],
  [/^set\.hs\./, /"set\.hs\." \+/],                          // On your phone: what this device can do
  [/^lv\./, /t\("lv\." \+ state/],                       // live.js: what a player is doing
  [/^ach\./, /rrgT\("ach\." \+ def\.id/],                 // achName / achHowto / achDetail
  [/^avatar\./, /rrgT\("avatar\." \+ av\.id/],              // avatarName / avatarSpecies
  [/^theme\./, /RRG\.t\("theme\." \+/],                     // settings theme status
  [/^nav\./, /rrgT\("nav\." \+ key\)/],                      // game title card
  [/^game\.\w+\.desc$/, /rrgT\("game\." \+ key \+ "\.desc"\)/],
  [/^sd\.(diff|botBadge)\./, /RRG\.t\("sd\.(diff|botBadge)\." \+/],
  [/^imp3d\.(study|village|library|train|lodge|bridge|camp)$/, /T\('imp3d\.' \+/],   // the places of Impostor's 3D film
  [/^trk\.[a-z]+$/, /t\("trk\." \+ id\)/]   // the race tracks (race-track.js)
];
const FILM = fs.readdirSync(path.join(root, "impostor-3d")).filter(f => /\.js$/.test(f)).map(f => fs.readFileSync(path.join(root, "impostor-3d", f), "utf8")).join("\n"); // Impostor's 3D film (v2.149.0)
const allCode = PAGES.concat(SCRIPTS).map(f => SRC[f]).join("\n") + "\n" + FILM;
DYN.forEach(([, builder]) => check("dynamic string builder still exists: " + builder, builder.test(allCode)));
const appKeys = Object.keys(dict);
const unusedKeys = appKeys.filter(k => {
  if (DYN.some(([pre]) => pre.test(k))) return false;
  const esc = k.replace(/\./g, "\\.");
  const def = new RegExp('^\\s*"?' + esc + '"?\\s*:\\s*\\{', "gm");
  const use = new RegExp('["\'`]' + esc + '["\'`]');
  return !PAGES.concat(SCRIPTS).some(f => use.test(SRC[f].replace(def, ""))) && !use.test(FILM);
});
// Left by the v2.64.0 lobby rebuild (another thread's work, reported to it):
const KNOWN_UNUSED_STRINGS = ["sd.lobbyH", "sd.sessionBoard", "sd.startMatch", "sd.roomPassage", "sd.matchLobby", "sd.changePassage", "sd.liveCounterSub", "st.matchBoard",
  "imp.eventBackToOne"]   // written by pages older than v2.505.0 that share a room: the chat reads it by its key;
const newUnused = unusedKeys.filter(k => KNOWN_UNUSED_STRINGS.indexOf(k) === -1);
check("every app-common string is shown somewhere (unused: " + newUnused.join(", ") + ")", newUnused.length === 0);
KNOWN_UNUSED_STRINGS.forEach(k => { if (unusedKeys.indexOf(k) === -1) knownGone("unused strings", k); });

// ── 17. No style rule is left for a class or id nothing uses (v2.63.1) ──
// Classes built in code ("lane-" + …, "sb-" + …) count as used through
// their prefix.
const CSS_FILES = fs.readdirSync(root).filter(f => /\.css$/.test(f));
const cssText = CSS_FILES.map(f => read(f)).concat(PAGES.map(f => (SRC[f].match(/<style[^>]*>[\s\S]*?<\/style>/g) || []).join("\n"))).join("\n").replace(/\/\*[\s\S]*?\*\//g, "");
const strip = t => t.replace(/<!--[\s\S]*?-->/g, "").replace(/\/\*[\s\S]*?\*\//g, "").replace(/(^|[\s;{}(,])\/\/[^\n]*/g, "$1").replace(/<style[^>]*>[\s\S]*?<\/style>/g, "");
const codeText = PAGES.concat(SCRIPTS).map(f => strip(SRC[f])).join("\n") + "\n" + FILM;
const dynPrefixes = [];
codeText.replace(/["'][^"'\n]*?([a-z][\w-]*-)["']\s*\+/g, (m0, p) => { dynPrefixes.push(p); return m0; });
// a class with a count at its end: 'ws-tiles n' + T.length
const counted = [...codeText.matchAll(/["'][^"'\n]*?[ "']([a-z]{1,3})["']\s*\+\s*[\w.]+\.length\b/g)].map(m => new RegExp("^" + m[1] + "\\d+$"));
const sels = {};
(cssText.match(/[^{}]+\{/g) || []).forEach(sel => {
  if (/^\s*@/.test(sel) || /^\s*(from|to|\d+%)/.test(sel)) return;
  (sel.match(/[.#][a-zA-Z_][\w-]*/g) || []).forEach(t => { if (/^#[0-9a-fA-F]{3,8}$/.test(t)) return; sels[t] = true; });
});
const KNOWN_UNUSED_CSS = { ".rb-veh": "race-bar v2.62.1, owned by the race thread", ".pg-setting": "left by the v2.64.0 lobby rebuild, reported to that thread" };
const unusedCss = Object.keys(sels).filter(t => {
  const name = t.slice(1);
  if (dynPrefixes.some(p => name.indexOf(p) === 0) || counted.some(r => r.test(name))) return false;
  return !new RegExp("(^|[^\\w-])" + name.replace(/-/g, "\\-") + "($|[^\\w-])").test(codeText);
});
unusedCss.forEach(t => check("style for " + t + " has a class/id in use" + (KNOWN_UNUSED_CSS[t] ? " (KNOWN)" : ""), !!KNOWN_UNUSED_CSS[t]));
Object.keys(KNOWN_UNUSED_CSS).forEach(t => { if (unusedCss.indexOf(t) === -1) knownGone("unused styles", t); });
check("styles scanned (" + Object.keys(sels).length + " classes and ids)", Object.keys(sels).length > 300);

notes.forEach(n => console.log(n));
console.log((fail ? "check-v2-consistency: " : "") + pass + "/" + (pass + fail));
process.exit(fail ? 1 : 0);
