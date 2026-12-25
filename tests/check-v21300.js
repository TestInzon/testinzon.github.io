// check-v21190 — Impostor's rounds: ready, count, co-hosts, sounds, and no
// needless name box in any game (v2.130.0).
// node tests/check-v21190.js — runs the page's own code.
const fs = require("fs"), path = require("path"), vm = require("vm");
const root = path.join(__dirname, ".."), read = f => fs.readFileSync(path.join(root, f), "utf8");
let pass = 0, fail = 0;
function check(n, ok){ if (ok) pass++; else { fail++; console.log("FAIL  " + n); } }
const html = read("impostor.html"), app = read("app-common.js"), cine = read("impostor-cine.js"), css = read("impostor-cine.css"), sfx = read("sfx.js");
const fn = (src, name) => { const i = src.search(new RegExp("(async )?function " + name + "\\(")); if (i < 0) throw new Error("no " + name); let d = 0, k = src.indexOf("{", src.indexOf(")", i)); const s = k; do { if (src[k] === "{") d++; if (src[k] === "}") d--; k++; } while (d); return src.slice(i, k); };
const grace = "const IMP_OFFLINE_GRACE_MS = 60000;";

// 1. Ready to vote: people only, present or within the grace, this round's mark
const R = vm.runInNewContext(grace + fn(html, "impVoteRequiredIds") + fn(html, "impReadyState") + "; impReadyState");
const room = (ready, more) => ({ round: 4, players: Object.assign({ h: {}, m: {}, k: {}, b: { isBot: true } }, more), imp: { ready } });
const ids = ["h", "m", "k", "b"], st = (r, more, now) => R(room(r, more), ids, now || 1e6);
check("three people and a bot: the count is out of three", st({}).need.length === 3 && !st({}).all);
check("two of three: it waits", st({ h: 4, m: 4 }).ready.length === 2 && !st({ h: 4, m: 4 }).all);
check("all three: the vote opens, whatever the bot", st({ h: 4, m: 4, k: 4 }).all);
check("a mark from an earlier round counts for nothing", !st({ h: 4, m: 4, k: 3 }).all);
check("someone dropped a moment ago is waited for, someone gone past the minute isn't",
  !st({ h: 4, m: 4 }, { k: { online: false, offlineSince: 1e6 - 5000 } }).all && st({ h: 4, m: 4 }, { k: { online: false, offlineSince: 1e6 - 61000 } }).all);
check("bots alone never open a vote", !R({ round: 1, players: { b: { isBot: true } }, imp: {} }, ["b"], 1).all);
check("one door to the vote, once a round, for the clock, the host's button and the last Ready", /const key = "tovote:" \+ impDayKey\(room\);\s*if \(!impIsHost\(\)[^\n]*hostProcessed\[key\]\) return;/.test(fn(html, "impOpenVote")) && (html.match(/impAdvanceToVote\(\)/g) || []).length === 2);
check("the marks go with the round", /IMP_DAY_FIELDS = \[[^\]]*"ready"/.test(read("impostor-rounds.js")) && (html.match(/impClears\(IMP_DAY_FIELDS\)/g) || []).length === 2);
const rules = read("database.rules.json");
check("the marks fit the rules in force: nothing in them speaks of imp/ready, imp/ask or imp/nextCat", !/"(ready|ask|nextCat)"\s*:/.test(rules));

// 2. The vote: two taps, tiles drawn once, the server first
const taps = [], T = vm.runInNewContext("let t = 0; const performance = { now: () => t }, impState = {}, impRenderVote = () => {}; const impSubmitVote = p => out.push(p);" + fn(html, "impVoteTap") + "; ({ tap: (p, at) => { t = at; impVoteTap(p); } })", { out: taps });
T.tap("a", 1000); check("one tap picks, it doesn't vote", !taps.length);
T.tap("a", 1100); check("a double tap by accident doesn't vote either", !taps.length);
T.tap("b", 2000); T.tap("a", 3000); check("another player changes the pick", !taps.length);
T.tap("a", 3600); check("the same player again votes", taps.join() === "a");
const rv = fn(html, "impRenderVote");
check("a vote coming in never redraws the tiles", !/picked|votes\[/.test(rv.slice(rv.indexOf('impPaint("impVoteList", seated'), rv.indexOf('querySelectorAll("[data-imp-vote]")'))));
check("a vote shows only once the server has it, so the last one is in everyone's count", /return target;\s*\}, undefined, false\)\)\.catch/.test(html) && (html.match(/child\("imp\/votes\/" \+ \w+\)\.transaction/g) || []).length === 1);
check("a player picked but not tapped again counts when time runs out", /impState\.votePick && [^\n]*< 2000\) impSubmitVote/.test(html));

// 3. Co-hosts: the same order and powers, and never the word
const S = vm.runInNewContext(fn(html, "impPickSuccessor") + "; impPickSuccessor");
const seats = { h: { joinedAt: 1 }, a: { joinedAt: 2 }, c: { joinedAt: 4, isCoHost: true }, d: { joinedAt: 3, isCoHost: true }, b: { joinedAt: 0, isBot: true } };
check("the co-host there longest inherits, then the player there longest", S({ players: seats }, "h") === "d" && S({ players: { h: {}, a: { joinedAt: 2 }, e: { joinedAt: 1 } } }, "h") === "e");
check("an offline co-host doesn't, while somebody is here", S({ players: { a: { joinedAt: 2 }, d: { joinedAt: 3, isCoHost: true, online: false } } }, "h") === "a");
const M = vm.runInNewContext(fn(html, "impMenuActions") + "; impMenuActions"), mr = { hostId: "h", players: seats };
check("the menu: host makes, unmakes and promotes; a co-host only manages bots", M(mr, "h", "a").join() === "viewProfile,makeCoHost,promoteHost,removePlayer" && M(mr, "h", "c").includes("removeCoHost") && M(mr, "c", "a").join() === "viewProfile" && M(mr, "c", "b").includes("removeBot") && !M(mr, "a", "b").includes("removeBot"));
const ask = { room: null, did: [], removed: 0 };
const A = vm.runInNewContext("const IMP_ASK_MS = 15000, impNowMs = () => 100000; let host = true; const impIsHost = () => host, impState = { roomRef: { child: () => ({ remove(){ o.removed++; return { catch(){} }; } }) } }, impDoAsk = (w, c) => o.did.push(w);" + fn(html, "impTakeAsk") + "; r => impTakeAsk(r)", { o: ask });
const ar = (by, at) => ({ players: seats, imp: { ask: { what: "start", by, at } } });
A(ar("c", 99000)); check("a co-host's press is carried out by the host's page, and cleared", ask.did.length === 1 && ask.removed === 1);
A(ar("c", 99000)); check("once", ask.did.length === 1);
A(ar("a", 99001)); check("a member's isn't", ask.did.length === 1);
A(ar("c", 80000)); check("an old one isn't", ask.did.length === 1);
check("only the host's page deals, so a co-host never holds the word", /if \(!room \|\| !impIsHost\(\) \|\| room\.status !== "lobby"\) return;/.test(fn(html, "impDealRound")) && !/deal/i.test(fn(html, "impAsk")));

// 4. The name box, the same in the three games
const N = (idn, cached, typed) => { const i = { value: typed || "", dataset: {} }, c = new Set(); const row = { classList: { toggle: (k, on) => on ? c.add(k) : c.delete(k) } };
  const src = app.slice(app.indexOf("RRG.nameField = "), app.indexOf("};", app.indexOf("RRG.nameField = ")) + 2);
  vm.runInNewContext("const RRG = { identity: () => idn }, rrgCachedIdentity = () => cached, tidyUsername = s => String(s || '').trim(), containsProfanity = n => /rude/.test(n);" + src + "RRG.nameField(i, row);", { idn, cached, i, row }); return { v: i.value, hidden: c.has("hidden") }; };
check("signed in, or a guest with a profile: no box, their own name used", N({ name: "Grace" }).hidden && N({ name: "Grace" }).v === "Grace" && N({ name: "은혜", guest: true }, null, "old").v === "은혜");
check("before Firebase answers, the remembered name does", N(null, { name: "Grace" }).hidden);
check("nobody yet: the box, with what they typed", !N(null, null, "Joy").hidden && N(null, null, "Joy").v === "Joy");
check("a name a room can't take brings the box back", !N({ name: "rude" }).hidden);
for (const [f, i] of [["impostor.html", "impName"], ["stamp.html", "mpName"], ["fast-victorious.html", "mpName"]]){ const h = read(f);
  check(f + ": its box goes through it", h.includes('RRG.nameField($("' + i + 'Input"), $("' + i + 'Row"))') && new RegExp('id="' + i + 'Row">\\s*<div class="field"><label for="' + i + 'Input"').test(h)); }

// 5. Phrases: keys, so each reads their own language
const q = [...html.slice(html.indexOf("const IMP_QUICK"), html.indexOf("function impRenderQuick")).matchAll(/"(imp\.\w+)"/g)].map(m => m[1]);
check("every phrase has English and Korean (" + q.length + ")", q.length >= 12 && q.every(k => new RegExp('"' + k.replace(".", "\\.") + '":\\s*\\{ en: "[^"]+", ko: "[^"]*[가-힣]').test(app)));
check("a phrase is stored as its key", /impChatPush\(impState\.roomRef, \{ from: impState\.playerId, name: [^\n]*key: key, params: who \?/.test(html));

// 6. Sounds: made here, loops that meet, the right switch for each
const clips = [...cine.slice(cine.indexOf("const CLIPS"), cine.indexOf("let loadedSounds")).matchAll(/\["(imp-[a-z-]+)"/g)].map(m => m[1]), beds = [...read("music.js").matchAll(/"(imp-bed[a-z-]*)", (\d+)/g)];
check("every sound has its file, light enough for a phone (" + clips.length + ")", clips.length >= 13 && clips.concat(beds.map(b => b[1])).every(c => { const n = fs.statSync(path.join(root, "assets/sfx", c + ".mp3")).size; return n > 2000 && n < (c === "imp-bed-lobby" ? 600000 : 200000); }));   // v2.219.0: the lobby's loop is a minute long
const maker = read("tools/impostor-sounds.py") + read("tools/impostor-lobby.py");
check("each loop is as long as the page says", beds.length === 3 && beds.every(b => maker.includes("exactly " + b[2] + " s")) && maker.includes("32*B*SR") && maker.includes("12*SR") && maker.includes("96*B*SR"));
check("the loop follows the music switch, the rest the effects", /musicPrefMuted\(\) \|\| !musicPrefEnabled\(\)/.test(cine) && /g\.connect\(effects \? (master|veiled\(\)) : c\.destination\)/.test(sfx) && /bedLoop = loop\(false\), ambLoop = loop\(true\)/.test(sfx));
check("a hidden tab is silent", /document\.hidden \|\| document\.prerendering \|\| \(effects && !enabled\(\)\) \? null : want/.test(sfx) && /visibilitychange", sync\)/.test(sfx));
check("reduced motion keeps the ticks still", /\.imp-seat\.pop, [^{]*\.cine-mood/.test(css));
console.log("check-v21190: " + pass + "/" + (pass + fail));
process.exit(fail ? 1 : 0);
