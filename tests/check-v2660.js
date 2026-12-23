<<<<<<< HEAD
// check-v2660 — a signed-in player's settings follow them (v2.66.0).
// The owner, 23 Dec 2026: "the user's settings and account preferences and
// stats and all that should carry on across all devices… whether
// they're on the test client or on Live client".
// Root cause: every account preference was WRITTEN to users/<uid>/prefs
// but the database rules gave nobody (not even the owner) a .read there,
// so each page's listener was refused without a word and theme,
// language, visibility and notification choices never reached another
// device. Music and sound effects were never saved to the account at all.
// Fix: an owner-only .read on users/<uid>/prefs (deployed to the shared
// Firebase project, so Test and Live both get it); music and sound
// effects saved to prefs/music and prefs/sfx and adopted on sign-in, on
// the hub pages and in Origin; Settings says so in English and Korean.
// Prevention: every users/<uid>/<child> the code reads has an owner (or
// public) .read in database.rules.json — check-v2-consistency §7 — and
// the sound sync is pinned here.
=======
// check-v2660 — the review summary page and study goals (v2.66.0).
// The owner, 23 Dec 2026: the Today card opens a summary (past, now, next),
// and a player can set a study goal (passage, version, date, study days,
// minutes, and when the full mock tests start). The pacing is worked out
// by code, so this suite holds the date maths: learning days stop before
// the run-up, verses are shared out evenly in Bible order, missed days
// spread the rest over the days left, today's list stays put, and an
// unrealistic or too-tight plan says so. It also holds the review history
// log, the page's Now / Past / Next numbers, the wiring, and that every
// new string reads in English and Korean.
>>>>>>> f1cc613 (wip review summary)
// node tests/check-v2660.js
const fs = require("fs"), path = require("path"), vm = require("vm");
const root = path.join(__dirname, "..");
const read = f => fs.readFileSync(path.join(root, f), "utf8");
let pass = 0, fail = 0;
function check(n, ok){ if (ok) pass++; else { fail++; console.log("FAIL  " + n); } }
<<<<<<< HEAD
function fn(src, name){ const i = src.indexOf("function " + name + "("); if (i < 0) return ""; let d = 0, j = src.indexOf("{", i); for (; j < src.length; j++){ if (src[j] === "{") d++; else if (src[j] === "}" && --d === 0) break; } return src.slice(i, j + 1); }
const app = read("app-common.js"), sfx = read("sfx.js"), org = read("origin.html"), set = read("settings.html");

// ── The rule ──
const rules = JSON.parse(read("database.rules.json")).rules.users.$uid;
check("users/<uid>/prefs is readable by its owner only", rules.prefs && rules.prefs[".read"] === "auth != null && auth.uid === $uid" && Object.keys(rules.prefs).length === 1);
check("writes under users/<uid> are still the owner's only", rules[".write"] === "auth != null && auth.uid === $uid");

// ── Hub: saving and adopting ──
{
  const ls = {}, writes = [], events = [];
  const c = {
    lsGet: k => (k in ls ? ls[k] : null), lsSet: (k, v) => { ls[k] = v; },
    MUSIC_TRACKS: [{ id: "bitquest" }, { id: "pixelland" }],
    RRG: { user: { uid: "U1" }, _db: { ref: p => ({ set: v => { writes.push([p, JSON.parse(JSON.stringify(v))]); return { catch(){} }; } }) } },
    window: {}, document: { dispatchEvent: e => events.push(e) }, CustomEvent: function(t, o){ this.type = t; this.detail = o && o.detail; }
  };
  const src = [fn(app, "musicTrackById"), fn(app, "musicPrefEnabled"), fn(app, "musicPrefTrack"), fn(app, "musicPrefVolume"), fn(app, "musicPrefMuted"),
    fn(app, "musicPrefSet"), fn(app, "rrgSavePref"), fn(app, "rrgSoundAdoptAccount")].join("\n");
  vm.runInNewContext(src + ";this.set=musicPrefSet;this.adopt=rrgSoundAdoptAccount;", c);
  c.set({ track: "pixelland" });
  check("a music choice is saved to the account", writes.length === 1 && writes[0][0] === "users/U1/prefs/music" && writes[0][1].track === "pixelland" && writes[0][1].enabled === true && writes[0][1].volume === 0.5);
  writes.length = 0; c.set({ muted: true });
  check("the in-game mute stays on the device", writes.length === 0 && ls.rrgMusicMuted === "1");
  c.RRG.user = null; c.set({ volume: 0.2 });
  check("a guest's music choice stays on the device", writes.length === 0 && ls.rrgMusicVol === "0.2");
  c.adopt("music", { enabled: false, track: "gone-track", volume: 0.9 });
  check("the account's music choice is adopted on sign-in", ls.rrgMusicEnabled === "0" && ls.rrgMusicVol === "0.9");
  check("a track that no longer exists adopts as Automatic", ls.rrgMusicTrack === "");
  check("pages are told to redraw", events.length === 1 && events[0].type === "tp-sound-change");
  c.adopt("sfx", { enabled: false, volume: 0.3 });
  check("the account's sound-effect choice is adopted (no TPSfx on the page)", ls.tpSfxEnabled === "0" && ls.tpSfxVol === "0.3");
  c.adopt("music", null); c.adopt("sfx", "junk");
  check("a missing or malformed account value changes nothing", ls.rrgMusicEnabled === "0" && ls.tpSfxVol === "0.3");
}
check("hub listens to prefs/music and prefs/sfx on sign-in", /prefs\/music"\), function\(snapshot\)\{ rrgSoundAdoptAccount\("music"/.test(app) && /prefs\/sfx"\), function\(snapshot\)\{ rrgSoundAdoptAccount\("sfx"/.test(app));

// ── sfx.js: saves, but never writes back what came from the account ──
{
  const ls = {}, saved = [];
  const c = { window: {}, document: { addEventListener(){}, readyState: "complete" }, localStorage: { getItem: k => (k in ls ? ls[k] : null), setItem: (k, v) => { ls[k] = v; }, removeItem(){} },
    rrgSavePref: (k, v) => saved.push([k, v]), setTimeout, clearTimeout, console, addEventListener(){}, removeEventListener(){} };
  c.window = c; vm.runInNewContext(sfx, c);
  check("sfx.js loads and exposes TPSfx.set", !!(c.TPSfx && c.TPSfx.set));
  c.TPSfx.set({ volume: 0.4 });
  check("a sound-effect choice is saved to the account", saved.length === 1 && saved[0][0] === "sfx" && saved[0][1].volume === 0.4 && saved[0][1].enabled === true);
  c.TPSfx.set({ enabled: false }, true);
  check("a value adopted from the account isn't written back", saved.length === 1 && ls.tpSfxEnabled === "0");
}

// ── Origin's half ──
check("Origin saves through tpSavePref to users/<uid>/prefs/<key>", /window\.tpSavePref = function\(key, value\)\{\s*if \(uid && window\.firebase\) \{ try \{ tpDB\(\)\.ref\("users\/" \+ uid \+ "\/prefs\/" \+ key\)\.set\(value\)/.test(org));
check("Origin's music switch saves the music choice", /ppMusicEnabled[\s\S]{0,300}window\.tpSavePref\("music", tpMusicPrefNow\(\)\)/.test(org));
check("Origin adopts music and sound on sign-in, beside theme and language", /tpAdoptAccountLang\(\);\s*tpAdoptAccountSound\(\);/.test(org) && /prefs\/music"\)\.once\("value"\)/.test(org) && /prefs\/sfx"\)\.once\("value"\)[\s\S]{0,400}TPSfx\.set\(patch, true\)/.test(org));

// ── Settings: redraws and says so, English and Korean ──
check("Settings redraws music/sound when the account's values arrive", /addEventListener\("tp-sound-change", function\(\)\{ try \{ renderMusicSettings\(\); \} catch\(e\)\{\} \}\)/.test(set));
const S = '"((?:[^"\\\\]|\\\\.)*)"';
function entry(k){ const m = new RegExp('"' + k.replace(/\./g, "\\.") + '":\\s*\\{ en: ' + S + ', ko: ' + S).exec(app); return m ? { en: m[1], ko: m[2] } : null; }
["set.musicNote", "set.sfxNote"].forEach(k => {
  const e = entry(k);
  check(k + " says it follows a signed-in player (en)", !!e && /saved to your account and follow you/.test(e.en));
  check(k + " says it follows a signed-in player (ko)", !!e && /계정에 저장되어 따라다니고/.test(e.ko));
});
check("Appearance names Stamp the Word too (en/ko)", /Fast & Victorious, Stamp the Word and 13 Pages Origin all follow it/.test(entry("set.themeNote").en) && /빠른 승리, 말씀 도장, 13페이지 Origin/.test(entry("set.themeNote").ko));
=======
function block(src, a, b){ const i = src.indexOf(a), j = src.indexOf(b); return i >= 0 && j > i ? src.slice(i, j) : ""; }

const goalsSrc = read("goals.js"), rvSrc = read("review.js"), pageSrc = read("review-page.js");
const gx = {}; vm.createContext(gx);
vm.runInContext(block(goalsSrc, "//__GOAL_ENGINE_START__", "//__GOAL_ENGINE_END__"), gx);
const rx = {}; vm.createContext(rx);
vm.runInContext(block(rvSrc, "//__RV_ENGINE_START__", "//__RV_ENGINE_END__"), rx);
const px = {}; vm.createContext(px);
vm.runInContext(block(pageSrc, "//__PAGE_PURE_START__", "//__PAGE_PURE_END__"), px);
check("the three engines load", typeof gx.gPlan === "function" && typeof rx.rvApply === "function" && typeof px.pgCalendar === "function");

// Revelation's verse counts from the site's own NIV 2011 data.
const tr = (() => { const c = { window: {} }; vm.createContext(c); vm.runInContext(read("translations-niv2011.js"), c); return c.window.__TRANS_PARTS.niv2011; })();
const count = ch => { const c = tr.find(x => x.chapter === ch); return c.verses[c.verses.length - 1][0]; };
const vc = (a, b) => { const out = []; for (let c = a; c <= b; c++) out.push(count(c)); return out.join(","); };

// ── 1. Days and weekdays ──
const dayOf = (y, m, d) => Math.floor(Date.UTC(y, m - 1, d) / 86400000);   // the same numbering as review.js's rvDay
check("day 0 (1 Jan 1970) is a Thursday", gx.gWeekday(0) === 4);
check("23 Dec 2026 is a Wednesday", gx.gWeekday(dayOf(2026, 12, 23)) === 3);
check("31 Jan 2027 is a Sunday", gx.gWeekday(dayOf(2027, 1, 31)) === 0);
check("weekdays wrap for days before 1970 too", gx.gWeekday(-1) === 3);

// ── 2. The coordinator's example: Revelation 1–3 by 31 Jan, 1 week of mock tests ──
const today = dayOf(2026, 12, 23), end = dayOf(2027, 1, 31);
const base = { v: 1, id: "g1", c1: 1, v1: 1, c2: 3, v2: count(3), vc: vc(1, 3), tr: "niv2011", end: end, mock: 7, wd: "0123456", min: 15, made: today, at: 1 };
const keys = gx.gKeys(base);
check("Revelation 1–3 is 71 verses in the NIV 2011 data", keys.length === 71 && keys[0] === "1:1" && keys[70] === "3:22");
check("no problem with the example goal", gx.gProblem(base, today) === "");
const p0 = gx.gPlan(base, today, {});
check("mock tests start 7 days before the date", p0.mockStart === end - 7);
const learnDays = []; for (let d = today; d < end - 7; d++) learnDays.push(d);
check("every day from today to the day before the mock tests is a learning day", JSON.stringify(p0.plan.map(p => p.d)) === JSON.stringify(learnDays));
check("every verse is planned exactly once, in Bible order", JSON.stringify([].concat(...p0.plan.map(p => p.keys))) === JSON.stringify(keys));
const sizes = p0.plan.map(p => p.keys.length);
check("the days differ by at most one verse", Math.max(...sizes) - Math.min(...sizes) <= 1);
check("earlier days take the extra verses", sizes.every((n, i) => i === 0 || n <= sizes[i - 1]));
check("the per-day number is the ceiling of verses ÷ learning days", p0.perDayMax === Math.ceil(71 / learnDays.length));
check("no learning day falls in the run-up", p0.plan.every(p => p.d < p0.mockStart));
check("status is on track at 15 minutes a day", p0.status === "onTrack" && p0.minutesNeeded === p0.perDayMax * gx.G_MIN_PER_VERSE);
check("today's verses are the first day's share", JSON.stringify(p0.todayKeys) === JSON.stringify(p0.plan[0].keys));

// ── 3. The run-up is the player's choice ──
[3, 7, 14, 10].forEach(m => {
  const g = Object.assign({}, base, { mock: m }), p = gx.gPlan(g, today, {});
  check("run-up " + m + " days: mock tests start on date − " + m, p.mockStart === end - m && p.plan.every(x => x.d < end - m) && p.plan[p.plan.length - 1].d === end - m - 1);
});
check("the presets are 3 days, 1 week and 2 weeks", JSON.stringify(gx.G_RUNUPS) === "[3,7,14]");
check("a run-up that starts today leaves no days to learn", gx.gProblem(Object.assign({}, base, { mock: end - today }), today) === "runupTooLong");
check("a run-up of 0 days is refused", gx.gProblem(Object.assign({}, base, { mock: 0 }), today) === "mockMin");
check("a date today or earlier is refused", gx.gProblem(Object.assign({}, base, { end: today }), today) === "endPast");
check("no study days is refused", gx.gProblem(Object.assign({}, base, { wd: "" }), today) === "noDays");
check("a passage that ends before it starts is refused", gx.gProblem(Object.assign({}, base, { c1: 2, c2: 1 }), today) === "passage" &&
  gx.gProblem(Object.assign({}, base, { c2: 1, v1: 9, v2: 3, vc: vc(1, 1) }), today) === "passage");
{ // Study days that never fall before the run-up: only Sundays, and the run-up starts on a Friday with today a Saturday.
  const sat = dayOf(2026, 12, 26), g = Object.assign({}, base, { wd: "0", end: sat + 6 + 3, mock: 3 });   // mock from Fri 1 Jan... learning days Sat 26–Thu 31 Dec, one Sunday
  check("a Sunday-only plan learns on the one Sunday before the run-up", gx.gPlan(g, sat, {}).plan.map(p => gx.gWeekday(p.d)).join() === "0");
  const g2 = Object.assign({}, base, { wd: "0", end: sat + 4, mock: 3 });   // learning days Sat 26 only
  check("no chosen weekday before the run-up is refused", gx.gProblem(g2, sat) === "noLearnDays");
}

// ── 4. Study days only on the weekdays chosen ──
{
  const g = Object.assign({}, base, { wd: "13" }), p = gx.gPlan(g, today, {});
  check("Monday and Wednesday only", p.plan.length > 0 && p.plan.every(x => gx.gWeekday(x.d) === 1 || gx.gWeekday(x.d) === 3));
  check("fewer study days means more verses each", p.perDayMax === Math.ceil(71 / p.plan.length) && p.perDayMax > p0.perDayMax);
}

// ── 5. Missed days spread the rest over the time left ──
{
  const later = today + 5, learned = {};
  const p = gx.gPlan(base, later, learned);
  const left = []; for (let d = later; d < end - 7; d++) left.push(d);
  check("after 5 missed days the 71 verses fill the days left", p.remaining === 71 && JSON.stringify(p.plan.map(x => x.d)) === JSON.stringify(left));
  const expected = p0.plan.filter(x => x.d < later).reduce((a, x) => a + x.keys.length, 0);
  check("behind counts the first plan's verses up to yesterday", p.behind === expected && expected > 0);
  check("status says behind", p.status === "behind");
  // Learning the first plan's verses on time keeps it on track.
  const on = {}; p0.plan.filter(x => x.d < later).forEach(x => x.keys.forEach(k => on[k] = true));
  const p2 = gx.gPlan(base, later, on);
  check("on time is not behind", p2.behind === 0 && p2.status === "onTrack" && p2.remaining === 71 - expected);
  // Too close to the run-up for the minutes chosen.
  const tight = Object.assign({}, base, { min: 10 }), last = end - 7 - 3;   // three learning days left
  const p3 = gx.gPlan(tight, last, {});
  check("71 verses in 3 days at 10 minutes is too tight", p3.plan.length === 3 && p3.perDayMax === 24 && p3.status === "tight" && p3.minutesNeeded === 120);
  // No learning day left before the run-up.
  const p4 = gx.gPlan(Object.assign({}, base, { wd: "1" }), end - 7 - 1, {});   // the day before the run-up is a Saturday
  check("no study day left before the run-up is unrealistic", gx.gWeekday(end - 8) === 6 && p4.plan.length === 0 && p4.status === "unrealistic");
}

// ── 6. Today's list stays put once shown ──
{
  const keep = gx.gTodayToKeep(base, p0, today);
  check("today's list is kept once", keep && keep.d === today && keep.k === p0.todayKeys.join(","));
  const g = Object.assign({}, base, { today: keep }), learned = {}; learned[p0.todayKeys[0]] = true;
  const p = gx.gPlan(g, today, learned);
  check("learning one of today's verses keeps today's list", JSON.stringify(p.todayKeys) === JSON.stringify(p0.todayKeys));
  check("the rest of the plan leaves today's verses out", p.plan.slice(1).every(x => x.keys.every(k => p0.todayKeys.indexOf(k) < 0)));
  check("a kept list is not kept again", gx.gTodayToKeep(g, p, today) === null);
  check("yesterday's kept list doesn't hold today", JSON.stringify(gx.gPlan(Object.assign({}, base, { today: { d: today - 1, k: "3:1" } }), today, {}).todayKeys) === JSON.stringify(p0.todayKeys));
}

// ── 7. The run-up, the test and the end ──
{
  const all = {}; keys.forEach(k => all[k] = true);
  check("all learned before the run-up: tests can start", gx.gPlan(base, today, all).status === "learned" && gx.gPlan(base, today, all).testOpen);
  check("in the run-up: mock tests", gx.gPlan(base, end - 3, all).status === "mock");
  check("in the run-up with gaps: says so", gx.gPlan(base, end - 3, {}).status === "mockGaps");
  check("after the date: past", gx.gPlan(base, end + 1, all).status === "past");
  const g = Object.assign({}, base);
  gx.gAddTest(g, end - 2, 70, 71);
  check("a test with a miss doesn't finish the goal", !g.done && g.tests === (end - 2) + ":70/71");
  gx.gAddTest(g, end - 1, 71, 71);
  check("passing every verse finishes the goal", g.done === end - 1 && gx.gPlan(g, end, all).status === "done");
  check("tests read back", JSON.stringify(gx.gTests(g)) === JSON.stringify([{ d: end - 2, p: 70, t: 71 }, { d: end - 1, p: 71, t: 71 }]));
  const many = Object.assign({}, base); for (let i = 0; i < 25; i++) gx.gAddTest(many, today + i, 1, 71);
  check("the test log keeps the last 20", gx.gTests(many).length === 20 && gx.gTests(many)[0].d === today + 5);
}

// ── 8. The review history log (review.js) ──
{
  const t = today;
  const store = { v: 1, r: { "1:1": { b: 2, d: t, n: false, l: 0, t: 0 } } };
  rx.rvApply(store, "1:1", true, t, 1, "niv2011");
  check("a review adds one entry: day, pass, version", store.r["1:1"].h === t + "pa");
  rx.rvApply(store, "1:1", false, t + 3, 2, "korean");
  check("the next adds to the end", store.r["1:1"].h === t + "pa," + (t + 3) + "mk");
  check("the log reads back", JSON.stringify(rx.rvLog(store.r["1:1"])) === JSON.stringify([{ d: t, ok: true, tr: "niv2011" }, { d: t + 3, ok: false, tr: "korean" }]));
  const ms = Date.UTC(2026, 11, 20, 12) + new Date(Date.UTC(2026, 11, 20, 12)).getTimezoneOffset() * 60000;   // noon local, 20 Dec
  const old = { v: 1, r: { "2:1": { b: 3, d: t + 2, n: false, l: 1, t: ms, tr: "niv1984" } } };
  check("a record from before the log reads its last review", JSON.stringify(rx.rvLog(old.r["2:1"])) === JSON.stringify([{ d: rx.rvDay(ms), ok: true, tr: "niv1984" }]));
  rx.rvApply(old, "2:1", true, t, 3, "niv1984");
  check("its first new review keeps that last one", old.r["2:1"].h === rx.rvDay(ms) + "pb," + t + "pb");
  const s3 = { v: 1, r: {} };
  for (let i = 0; i < 50; i++) rx.rvApply(s3, "3:1", i % 2 === 0, t + i, i, "niv2011");
  check("the log keeps the last 40", s3.r["3:1"].h.split(",").length === 40 && s3.r["3:1"].h.split(",")[0] === (t + 10) + "pa");
  check("the schedule is unchanged: a pass moves up a box", (() => { const s = { v: 1, r: { k: { b: 1, d: t, n: false, l: 0, t: 0 } } }; const r = rx.rvApply(s, "k", true, t, 1, "niv2011"); return r.b === 2 && r.d === t + 3; })());
  check("a review without a known version still logs", (() => { const s = { v: 1, r: {} }; rx.rvApply(s, "1:2", true, t, 1, undefined); return s.r["1:2"].h === t + "p"; })());
}

// ── 9. Now, Past and Next on the page ──
{
  const t = today, logOf = r => rx.rvLog(r);
  const store = { v: 1, r: {
    "1:1": { b: 3, d: t + 4, n: false, l: 0, t: 1, h: (t - 10) + "pa," + (t - 3) + "pa" },
    "1:2": { b: 1, d: t, n: true, l: 1, t: 1, h: (t - 1) + "ma" },
    "1:3": { b: 2, d: t - 5, n: false, l: 1, t: 1, h: (t - 20) + "ma," + (t - 8) + "pa" },
    "1:4": { b: 1, d: t + 1, n: false, l: 0, t: 0 }
  } };
  const now = px.pgNow(store, t);
  check("Now: holding strong is every verse not needing review", JSON.stringify(now.strong) === '["1:1","1:3","1:4"]');
  check("Now: due today includes overdue", JSON.stringify(now.due) === '["1:2","1:3"]');
  check("Now: shaky is missed last time, or 3+ days late", JSON.stringify(now.shaky) === JSON.stringify([{ k: "1:2", why: "missed" }, { k: "1:3", why: "late", days: 5 }]));
  const past = px.pgPast(store, t, logOf);
  check("Past: 5 reviews, 3 passed, 60%", past.reviews === 5 && past.passes === 3 && past.rate === 60);
  check("Past: first review on record", past.first === t - 20);
  check("Past: came back = missed once, holding strong now", JSON.stringify(past.cameBack) === '["1:3"]');
  check("Past: 8 weeks from a Monday", past.weeks.length === 8 && past.weeks.every(w => gx.gWeekday(w.start) === 1) && past.weeks[7].start === px.pgMonday(t));
  check("Past: the weeks hold every review in range", past.weeks.reduce((a, w) => a + w.p + w.m, 0) === 5);
  const cal = px.pgCalendar(store, t, [1, 3, 7, 14, 30], () => "niv2011", null, null);
  check("Next: 5 weeks from this week's Monday", cal.cells.length === 35 && cal.start === px.pgMonday(t));
  const days = k => cal.cells.filter(c => c.rv.some(x => x.k === k)).map(c => c.d - t);
  check("Next: an overdue verse sits on today", days("1:3")[0] === 0);
  check("Next: box 3 due in 4 days, then 14, then 30 days on if each passes", JSON.stringify(days("1:1")) === JSON.stringify([4, 4 + 14].filter(d => cal.start + 35 > t + d)));
  check("Next: box 1 due tomorrow, then 3, 7, 14 days on", JSON.stringify(days("1:4")) === JSON.stringify([1, 4, 11, 25].filter(d => cal.start + 35 > t + d)));
  const first = cal.cells.find(c => c.rv.some(x => x.k === "1:4")).rv.find(x => x.k === "1:4");
  check("Next: the first one is real, the rest are 'if you pass'", first.proj === false && cal.cells.filter(c => c.rv.some(x => x.k === "1:4" && x.proj)).length === days("1:4").length - 1);
  const g = Object.assign({}, base, { made: t, end: t + 20, mock: 7 }), plan = gx.gPlan(g, t, {});
  const cal2 = px.pgCalendar(store, t, [1, 3, 7, 14, 30], () => "niv2011", plan, g);
  check("Next: goal verses sit on their study days", cal2.cells.filter(c => c.add.length).length === plan.plan.filter(p => p.d - cal2.start < 35).length);
  check("Next: mock days run from the run-up to the date", cal2.cells.filter(c => c.mock).map(c => c.d).join() === Array.from({ length: 8 }, (_, i) => t + 13 + i).join());
  check("Next: the date is marked", cal2.cells.filter(c => c.end).map(c => c.d).join() === String(t + 20));
}

// ── 10. Wiring ──
const html = read("review.html"), home = read("home.html"), fv = read("fast-victorious.html"), app = read("app-common.js");
const order = ["app-common.js", "review.js", "goals.js", "review-page.js"].map(f => html.indexOf('src="' + f));
check("review.html loads app-common, review, goals, then the page", order.every((x, i) => x > 0 && (i === 0 || x > order[i - 1])));
check("review.html boots the page", /TPReviewPage\.boot\(\)/.test(html));
check("Home loads goals.js after review.js", home.indexOf('src="goals.js') > home.indexOf('src="review.js'));
check("the Today card links to the summary page", /rv-more" href="review\.html"/.test(rvSrc) && /window\.location\.href = "review\.html"/.test(rvSrc));
check("the card's buttons keep their jobs (a tap on one doesn't open the page)", /t\.closest\("button, a"\)\) return;/.test(rvSrc));
check("review.js hands the page what it needs", /window\.TPReview = \{/.test(rvSrc) && /openReview:/.test(rvSrc) && /tp-review-closed/.test(rvSrc));
check("goals hand today's verses to Fast & Victorious once", /sessionStorage\.setItem\("tpStudyPassage"/.test(goalsSrc) && /getItem\("tpStudyPassage"\)[\s\S]{0,80}removeItem\("tpStudyPassage"\)/.test(fv) && /applyDrawnToPickers\(d\)/.test(fv));
check("goals are the player's own stats (no rules change)", /"users\/" \+ uid \+ "\/stats\/goals"/.test(goalsSrc) && !/ref\("(?!users\/)/.test(goalsSrc));
check("guest goals stay on the device, apart from accounts", /G_GUEST_KEY = "rrgGuestGoals"/.test(goalsSrc) && /if \(!RRG\.user\)\{\s*var g = guestAll\(\)/.test(goalsSrc));
check("the page is named for the shell", /review\\\.html\$\/\.test\(p\)\) return "review"/.test(app));
check("the achievement is listed for study goals", /id: "goal_kept",[^}]*program: "goal"/.test(app) && /\["showdown", "origin", "goal"\]/.test(app));
check("the mock test never changes review records", !/rvSave|rvApply|review\/" \+/.test(block(pageSrc, "function openTest", "// ── Boot ──")));
check("pacing uses the coded estimate, shown to the player", /G_MIN_PER_VERSE = 5/.test(goalsSrc) && /edMinNote/.test(pageSrc));

// ── 11. English and Korean together; drawn icons, no emoji labels ──
function table(src, decl){ const i = src.indexOf(decl), s = src.indexOf("{", i); let d = 0, j = s; for (; j < src.length; j++){ if (src[j] === "{") d++; else if (src[j] === "}" && --d === 0) break; } return vm.runInNewContext("(" + src.slice(s, j + 1) + ")"); }
const S = table(pageSrc, "var S = {"), RV = table(rvSrc, "var RV_STR = {");
const NEW_RV = ["more", "refRange", "chapRange", "chapOne", "gCardH", "gNewToday", "gNewDone", "gLearn", "gRestDay", "gAllLearned", "gMockDay", "gTakeTest", "gDone", "gPast", "gTight", "gUnreal"];
const ph = s => (s.match(/\{\w+\}/g) || []).sort().join();
const EMOJI = /[\u{1F300}-\u{1FAFF}\u{2600}-\u{27BF}\u{2B00}-\u{2BFF}]/u;
Object.keys(S).map(k => ["review-page.js", k, S[k]]).concat(NEW_RV.map(k => ["review.js", k, RV[k]])).forEach(([f, k, e]) => {
  check(f + " " + k + ": English and Korean", !!e && !!e.en && !!e.ko && /[가-힣]/.test(e.ko));
  check(f + " " + k + ": Korean has the same {blanks} as English", !!e && ph(e.en) === ph(e.ko) && (!e.one || ph(e.one) === ph(e.en)));
  check(f + " " + k + ": no emoji", !!e && !EMOJI.test(e.en + e.ko + (e.one || "")));
});
check("summary strings read", Object.keys(S).length > 100);
const used = k => new RegExp('T\\("' + k + '"').test(pageSrc) || new RegExp('"' + k + '"').test(pageSrc.replace(/var S = \{[\s\S]*?\n\};/, ""));
Object.keys(S).forEach(k => check("review-page.js " + k + " is shown somewhere", used(k)));
NEW_RV.forEach(k => check("review.js " + k + " is shown somewhere", new RegExp('rvT\\("' + k + '"').test(rvSrc)));
check("the page draws its icons as SVG", /function icon\(name, cls\)\{\s*return '<svg/.test(pageSrc));
>>>>>>> f1cc613 (wip review summary)

console.log("check-v2660: " + pass + "/" + (pass + fail));
process.exit(fail ? 1 : 0);
