// check-v2520 — spaced review (v2.52.0). node tests/check-v2520.js
// Runs review.js's real code: the schedule, what counts as a pass, the
// grader (pinned identical to Fast & Victorious's), and the Today card
// and review sheet in a small fake page.
process.env.TZ = "Australia/Sydney";
const fs = require("fs"), path = require("path"), vm = require("vm");
const root = path.join(__dirname, "..");
const read = f => fs.readFileSync(path.join(root, f), "utf8");
let pass = 0, fail = 0;
function check(n, ok){ if (ok) pass++; else { fail++; console.log("FAIL  " + n); } }
const rvSrc = read("review.js"), fv = read("fast-victorious.html"), home = read("home.html");
const block = (s, a, b) => { const i = s.indexOf(a), j = s.indexOf(b); return i < 0 || j < 0 ? null : s.slice(i, j + b.length); };

// ── 1. The grader is the game's, byte for byte ──
const fvPure = block(fv, "//__PURE_START__", "//__PURE_END__");
const rvPure = block(rvSrc, "//__PURE_START__", "//__PURE_END__");
check("review.js carries the grader block", !!rvPure);
check("the grader is identical to Fast & Victorious's", fvPure && rvPure === fvPure);

// ── 2. The engine ──
const ctx = { Date, Math, JSON, parseInt, String };
vm.createContext(ctx);
vm.runInContext(rvPure + "\n" + block(rvSrc, "//__RV_ENGINE_START__", "//__RV_ENGINE_END__"), ctx);
const R = c => vm.runInContext(c, ctx);

// Local calendar days: 23:59 and 00:01 in Sydney are different days.
const late = new Date(2026, 11, 23, 23, 59).getTime(), early = new Date(2026, 11, 24, 0, 1).getTime();
check("a day ends at local midnight", R(`rvDay(${early}) - rvDay(${late})`) === 1);
check("one local day is one day all day", R(`rvDay(${new Date(2026, 11, 24, 0, 1).getTime()}) === rvDay(${new Date(2026, 11, 24, 23, 58).getTime()})`));
check("a day number turns back into that date", R(`rvDayToDate(rvDay(${late})).getDate()`) === 23);

// The gaps: 1 → 3 → 7 → 14 → 30 → 30
const T = 20000; R(`var T = 20000; var s = rvEmpty(); rvEnrol(s, ["3:20"], T);`);
check("a new verse is due the next day", R(`s.r["3:20"].d`) === 20001 && R(`s.r["3:20"].b`) === 1);
check("not due today", R(`rvDueKeys(s, T).length`) === 0 && R(`rvDueKeys(s, T + 1).length`) === 1);
const gaps = [];
R(`var day = T + 1;`);
for (let i = 0; i < 6; i++){ gaps.push(R(`var r = rvApply(s, "3:20", true, day, 1); var g = r.d - day; day = r.d; g`)); }
check("passes space reviews 3, 7, 14, 30, 30, 30 days apart (after the first day)", JSON.stringify(gaps) === "[3,7,14,30,30,30]");
check("it stays memorised while it passes", R(`rvCounts(s, day).memorised`) === 1 && R(`rvCounts(s, day).needsReview`) === 0);

// A miss: needs review, box 1, back tomorrow, not counted
R(`var m = rvApply(s, "3:20", false, day, 2);`);
check("a miss marks it needs review", R(`m.n`) === true);
check("a miss starts it again in box 1, back tomorrow", R(`m.b`) === 1 && R(`m.d - day`) === 1);
check("a missed verse doesn't count as memorised", R(`rvCounts(s, day).memorised`) === 0 && R(`rvCounts(s, day).needsReview`) === 1);
check("misses are counted", R(`m.l`) === 1);
R(`var back = rvApply(s, "3:20", true, day + 1, 3);`);
check("its next pass makes it memorised again, with a 3-day gap", R(`back.n`) === false && R(`back.d - (day + 1)`) === 3 && R(`rvCounts(s, day + 1).memorised`) === 1);

// Being late never fades a verse
R(`var s2 = rvEmpty(); rvEnrol(s2, ["1:3"], T);`);
check("a verse 200 days overdue is still memorised", R(`rvCounts(s2, T + 200).memorised`) === 1 && R(`rvCounts(s2, T + 200).needsReview`) === 0);
check("and it is still due", R(`rvDueKeys(s2, T + 200)[0]`) === "1:3");

// Joining in one go: spread at 10 a day from tomorrow, in Bible order
const keys = []; for (let c = 1; c <= 3; c++) for (let v = 1; v <= 9; v++) keys.push(c + ":" + v);
R(`var s3 = rvEmpty(); var joined = rvEnrol(s3, ${JSON.stringify(keys.slice().reverse())}, T);`);
check("27 verses join", R(`joined`) === 27);
check("10 are due tomorrow", R(`rvDueKeys(s3, T + 1).length`) === 10);
check("20 by the day after", R(`rvDueKeys(s3, T + 2).length`) === 20);
check("all 27 by the third day", R(`rvDueKeys(s3, T + 3).length`) === 27);
check("Bible order: 1:1 first, 3:9 last", R(`s3.r["1:1"].d`) === T + 1 && R(`s3.r["3:9"].d`) === T + 3);
check("chapter 10 sorts after chapter 9", R(`rvSortKeys(["10:1","9:2","9:10"]).join()`) === "9:2,9:10,10:1");
check("every joined verse counts as memorised straight away", R(`rvCounts(s3, T).memorised`) === 27);
R(`rvApply(s3, "1:1", false, T + 1, 5);`);
check("enrolling again leaves existing records alone", R(`rvEnrol(s3, ["1:1","1:2"], T + 1)`) === 0 && R(`s3.r["1:1"].n`) === true);
check("junk keys are ignored", R(`rvEnrol(rvEmpty(), ["x", "1:2:3", "", "4:5"], T)`) === 1);
check("a broken store is replaced with an empty one", R(`JSON.stringify(rvNormalise({r:5}))`) === '{"v":1,"r":{}}');
check("due list: oldest first", R(`var s4 = rvEmpty(); s4.r["5:1"] = {b:1,d:T-1}; s4.r["1:1"] = {b:1,d:T}; s4.r["2:1"] = {b:1,d:T-1}; rvDueKeys(s4, T).join()`) === "2:1,5:1,1:1");
check("next review day after today", R(`var s5 = rvEmpty(); s5.r["1:1"]={b:1,d:T+4}; s5.r["1:2"]={b:1,d:T+2}; s5.r["1:3"]={b:1,d:T}; rvNextDay(s5, T)`) === T + 2);

// ── 3. What counts as a pass (the owner: every word, in order; misspellings OK) ──
const verse = "Here I am! I stand at the door and knock.";
function g(typed){ return R(`gradeRecitation(tokeniseWords(${JSON.stringify(verse)}), tokeniseWords(${JSON.stringify(typed)}), "type")`); }
const passes = t => R(`rvPassed(${JSON.stringify(g(t))})`);
check("exact words pass", passes("Here I am I stand at the door and knock"));
check("punctuation and capitals don't matter", passes("here i am, i stand at the door, and knock!"));
check("a small misspelling passes", passes("Here I am I stand at the dor and knock"));
check("an extra word is ignored", passes("Here I am I stand right at the door and knock"));
check("a missing word fails", !passes("Here I am I stand at the door knock"));
check("a wrong word fails", !passes("Here I am I stand at the gate and knock"));
check("words out of order fail", !passes("I am here I stand at the door and knock"));
check("nothing typed fails", !passes(""));
check("an empty verse never passes", R(`rvPassed({ total: 0, wrong: 0, missed: 0 })`) === false);

// ── 4. Home wiring ──
check("Home has the Today card above the Study shelf", home.indexOf('id="todayPanel"') > 0 && home.indexOf('id="todayPanel"') < home.indexOf('id="studyPanel"'));
check("Home loads review.js after app-common.js", home.indexOf('src="review.js?v=') > home.indexOf('src="app-common.js?v='));
check("review.js never reads RRG through window (app-common's const RRG is not a window property)", !/window\.RRG\b/.test(rvSrc.replace(/\/\/.*$/gm, "")));
check("app-common still declares RRG as a top-level const (what the check above assumes)", /^const RRG = \{/m.test(read("app-common.js")));
check("Home loads review.css", /href="review\.css\?v=[\d.]+"/.test(home));
// v2.55.0 (the owner's yes): signed-in reviews save to Firebase, adding data only.
check("signed-in saving is on", /var RV_CLOUD = true;/.test(rvSrc));
check("no set() or remove() anywhere: nothing is overwritten or deleted", !/(?<!classList|\bu|\bfoot)\.(set|remove|setWithPriority)\(/.test(rvSrc));
check("one update(), only adding verses under stats/review", (rvSrc.match(/\.update\(/g) || []).length === 1 && /base\.child\("review"\)\.update\(add\)/.test(rvSrc));
check("one transaction(), on one verse's record", (rvSrc.match(/\.transaction\(/g) || []).length === 1 && /child\("review\/" \+ key\)\.transaction\(/.test(rvSrc));
check("every database path is the player's own stats", (rvSrc.match(/\.ref\(/g) || []).length === 1 && /RRG\._db\.ref\("users\/" \+ uid \+ "\/stats"\)/.test(rvSrc));

// ── 5. The card and the sheet, in a small fake page ──
function fakePage(opts){
  const store = new Map(Object.entries(opts.local || {})), sess = new Map(Object.entries(opts.session || {}));
  const els = {};
  function El(tag){
    const e = { tagName: tag, id: "", value: "", readOnly: false, attrs: {}, onclick: null, children: [], _html: "",
      classList: { set: new Set(), add(c){ this.set.add(c); }, remove(c){ this.set.delete(c); }, contains(c){ return this.set.has(c); }, toggle(c, on){ on ? this.set.add(c) : this.set.delete(c); } },
      setAttribute(k, v){ this.attrs[k] = v; }, getAttribute(k){ return this.attrs[k] ?? null; },
      addEventListener(t, f){ (this["_" + t] = this["_" + t] || []).push(f); },
      appendChild(c){ this.children.push(c); if (c.id) els[c.id] = c; }, insertAdjacentHTML(w, h){ this._html += h; }, focus(){}, querySelectorAll(){ return (e.inner || []).filter(c => c.attrs["data-act"]); }, click(){ this.onclick && this.onclick(); } };
    Object.defineProperty(e, "className", { set(v){ v.split(/\s+/).filter(Boolean).forEach(c => e.classList.add(c)); } });
    Object.defineProperty(e, "innerHTML", { get(){ return e._html; }, set(v){
      e._html = v; e.inner = [];
      for (const m of v.matchAll(/<(\w+)[^>]*\sid="([^"]+)"[^>]*>/g)){ const c = El(m[1]); c.id = m[2]; for (const a of m[0].matchAll(/ ([\w-]+)="([^"]*)"/g)) c.attrs[a[1]] = a[2]; if (/class="[^"]*hidden/.test(m[0])) c.classList.add("hidden"); els[c.id] = c; e.inner = (e.inner || []).concat(c); }
    } });
    return e;
  }
  const panel = El("div"); panel.id = "todayPanel"; panel.classList.add("hidden"); els.todayPanel = panel;
  const docEl = El("html");
  const document = { readyState: "complete", documentElement: docEl, hidden: false, body: El("body"), head: El("head"),
    getElementById: id => els[id] || null, createElement: t => El(t), querySelector: () => ({ getAttribute: () => "review.js?v=2.139.0" }),
    addEventListener(){} };
  const window = { location: { search: "" }, localStorage: { getItem: k => store.has(k) ? store.get(k) : null, setItem: (k, v) => store.set(k, String(v)) },
    addEventListener(){}, __TRANS_PARTS: opts.trans || { niv2011: [{ chapter: 3, verses: [[20, verse]] }, { chapter: 1, verses: [[3, "Blessed is the one who reads aloud the words of this prophecy"]] }] } };
  const cbs = [];
  const tree = opts.tree || {}, writes = [];
  const getAt = pth => pth.split("/").filter(Boolean).reduce((o, k) => (o && typeof o === "object") ? o[k] : undefined, tree);
  const setAt = (pth, v) => { const ks = pth.split("/").filter(Boolean); let o = tree; ks.slice(0, -1).forEach(k => { o[k] = o[k] || {}; o = o[k]; }); o[ks[ks.length - 1]] = JSON.parse(JSON.stringify(v)); };
  function ref(pth){ return {
    child: c => ref(pth + "/" + c),
    once: () => opts.dbFail ? Promise.reject(new Error("denied")) : Promise.resolve({ val: () => { const v = getAt(pth); return v === undefined ? null : JSON.parse(JSON.stringify(v)); } }),
    update: obj => { if (opts.writeFail) return Promise.reject(new Error("denied")); writes.push(["update", pth, obj]); Object.keys(obj).forEach(k => setAt(pth + "/" + k, obj[k])); return Promise.resolve(); },
    transaction: fn => { if (opts.writeFail) return Promise.reject(new Error("denied")); const cur = getAt(pth); const nv = fn(cur === undefined ? null : JSON.parse(JSON.stringify(cur))); writes.push(["transaction", pth, nv]); setAt(pth, nv); return Promise.resolve({ committed: true }); }
  }; }
  const RRG = { ready: true, available: true, _db: { ref }, user: opts.user || null, langPref: () => opts.lang || "en", t: k => k, markedWordHTML: (raw, mk) => '<span class="w-' + mk.status + ' w-mark">' + raw + "</span>", onChange(cb){ cbs.push(cb); cb(RRG); } };
  // As in the browser: app-common's `const RRG` is a global binding, not
  // a window property, so the fake window must NOT carry RRG.
  const now = opts.now;
  const FakeDate = class extends Date { constructor(...a){ a.length ? super(...a) : super(now); } static now(){ return now; } };
  const c = { window, document, RRG, Date: FakeDate, Math, JSON, parseInt, String, Promise, Object, Array, setTimeout,
    guestVersesGet: () => JSON.parse(sess.get("rrgGuestVerses") || "{}") };
  vm.createContext(c);
  vm.runInContext(rvSrc, c);
  return { els, store, panel, cbs, docEl, tree, writes, RRG, flush: () => new Promise(r => setImmediate(r)) };
}
(async function(){
  const day0 = new Date(2026, 11, 23, 10, 0).getTime(), day1 = new Date(2026, 11, 24, 10, 0).getTime();
  // A guest with nothing memorised sees how to start.
  let p = fakePage({ now: day0 });
  await p.flush(); await p.flush();
  check("guest with no verses: the first one is offered, how it works, and a plan (v2.633.0; no card before)", !p.panel.classList.contains("hidden") && /Learn your first verse/.test(p.panel.innerHTML) && /data-act="first"/.test(p.panel.innerHTML) && /It comes back, so you don(&#39;|'|’)t forget it/.test(p.panel.innerHTML) && /data-act="newplan"/.test(p.panel.innerHTML) && !/review\.html/.test(p.panel.innerHTML));
  // Signed in: hidden until reviews save to Firebase.
  // (signed-in players: section 7)
  // The guest memorised two verses this session (today).
  p = fakePage({ now: day0, session: { rrgGuestVerses: JSON.stringify({ "3:20": true, "1:3": true }) } });
  await p.flush(); await p.flush();
  const saved = JSON.parse(p.store.get("rrgGuestReview"));
  check("this session's verses are kept on the device", Object.keys(saved.r).sort().join() === "1:3,3:20");
  check("the same day: done, they come back tomorrow", /You learned 2 new verses\. They come back tomorrow/.test(p.panel.innerHTML) && !p.els.rvStart.classList.contains("primary"));
  check("the next days hold both verses", /aria-label="Thu: 2 verses"/.test(p.panel.innerHTML) && (p.panel.innerHTML.match(/<li class="none"/g) || []).length === 5);
  check("and a way to the page", /class="rv-more td-more" href="review\.html">Your verses/.test(p.panel.innerHTML));
  // Next day, new session: sessionStorage is gone, the device store isn't.
  p = fakePage({ now: day1, local: { rrgGuestReview: JSON.stringify(saved) } });
  await p.flush(); await p.flush();
  check("next day: 2 verses due", /Type 2 verses from memory/.test(p.panel.innerHTML) && !!p.els.rvStart);
  p.els.rvStart.click();
  await p.flush();
  check("Start opens the sheet", !!p.els.rvSheet || p.docEl.classList.contains("rv-open"));
  const sheet = () => p.els.rvSheet;
  check("verse 1 of 2 is Revelation 1:3 (Bible order)", /1 of 2/.test(sheet().innerHTML) && /Revelation 1:3/.test(sheet().innerHTML));
  p.els.rvInput.value = "Blessed is the one who reads aloud the words of this prophcy";
  p.els.rvCheck.click();
  check("a misspelt word still passes, and says 3 days", /Passed\. It comes back in 3 days/.test(p.els.rvResult.innerHTML));
  check("the misspelt word is marked orange", /w-misspelt/.test(p.els.rvResult.innerHTML));
  p.els.rvNext.click();
  check("verse 2 of 2 is Revelation 3:20", /2 of 2/.test(sheet().innerHTML) && /Revelation 3:20/.test(sheet().innerHTML));
  p.els.rvDontKnow.click();
  check("I don't remember: here it is, once more at the end (v2.626.0)", /Here it is\. .*try it again at the end/.test(p.els.rvResult.innerHTML));
  check("and it shows the verse plainly, not in red (v2-realtry)", !/w-missed|rv-miss/.test(p.els.rvResult.innerHTML) && /rv-text/.test(p.els.rvResult.innerHTML));
  p.els.rvNext.click();
  check("the second round brings back only what was missed", /Once more/.test(sheet().innerHTML) && /1 of 1/.test(sheet().innerHTML) && /Revelation 3:20/.test(sheet().innerHTML));
  p.els.rvDontKnow.click(); p.els.rvNext.click();
  check("results: 1 passed, 1 needs review", /1 passed · 1 needs review/.test(sheet().innerHTML));
  const after = JSON.parse(p.store.get("rrgGuestReview"));
  check("saved: 1:3 box 2, due in 3 days", after.r["1:3"].b === 2 && after.r["1:3"].d - saved.r["1:3"].d === 3 && !after.r["1:3"].n);
  check("saved: 3:20 needs review, due tomorrow", after.r["3:20"].n === true && after.r["3:20"].d === saved.r["3:20"].d + 1);
  p.els.rvBack.click(); await p.flush();
  check("closing returns to Home and the card updates", !p.docEl.classList.contains("rv-open") && /You typed 2 verses\./.test(p.panel.innerHTML));
  check("nothing more due today: done", !/from memory/.test(p.panel.innerHTML) && /Done for today/.test(p.panel.innerHTML) && /Learn another verse/.test(p.panel.innerHTML));


  // ── 7. Signed in: reviews save to Firebase, adding data only ──
  const before = { users: { uB: { stats: { gamesPlayed: 4, wordsRevealed: 5, versesMemorised: { "3:20": true, "1:3": true }, history: [{ pct: 100 }] }, trackers: { verses: 2, words: 5 }, profile: { name: "TesterB" } } } };
  const snapshot = JSON.stringify(before);
  p = fakePage({ now: day0, user: { uid: "uB" }, tree: before });
  await p.flush(); await p.flush();
  check("signed in: the card shows", !p.panel.classList.contains("hidden"));
  check("signed in: both memorised verses join, due tomorrow", /aria-label="Thu: 2 verses"/.test(p.panel.innerHTML) && /You learned 2 new verses/.test(p.panel.innerHTML));
  check("signed in: no 'on this device' note", !/this device/.test(p.panel.innerHTML));
  check("one write: an update adding the two verses under stats/review", p.writes.length === 1 && p.writes[0][0] === "update" && p.writes[0][1] === "users/uB/stats/review" && Object.keys(p.writes[0][2]).sort().join() === "1:3,3:20");
  const after1 = JSON.parse(JSON.stringify(p.tree));
  delete after1.users.uB.stats.review;
  check("everything that was there before is unchanged", JSON.stringify(after1) === snapshot);
  // A reload the same day adds nothing more.
  const day0Tree = JSON.parse(JSON.stringify(p.tree));
  p = fakePage({ now: day0, user: { uid: "uB" }, tree: JSON.parse(JSON.stringify(day0Tree)) });
  await p.flush(); await p.flush();
  check("a second visit writes nothing", p.writes.length === 0);
  // Next day: review both, pass one and miss one.
  p = fakePage({ now: day1, user: { uid: "uB" }, tree: JSON.parse(JSON.stringify(day0Tree)) });
  await p.flush(); await p.flush();
  check("next day: 2 due for the account", /Type 2 verses from memory/.test(p.panel.innerHTML));
  p.els.rvStart.click(); await p.flush();
  p.els.rvInput.value = "Blessed is the one who reads aloud the words of this prophecy";
  p.els.rvCheck.click(); await p.flush();
  p.els.rvNext.click();
  p.els.rvDontKnow.click(); await p.flush();
  check("each review is one transaction on that verse's record", p.writes.length === 2 && p.writes.every(w => w[0] === "transaction") && p.writes.map(w => w[1]).join() === "users/uB/stats/review/1:3,users/uB/stats/review/3:20");
  const rvB = p.tree.users.uB.stats.review;
  check("saved: 1:3 passed (box 2, 3 days on)", rvB["1:3"].b === 2 && rvB["1:3"].n === false && rvB["1:3"].d === rvB["3:20"].d + 2);
  check("saved: 3:20 needs review", rvB["3:20"].n === true && rvB["3:20"].l === 1);
  check("versesMemorised is never changed", JSON.stringify(p.tree.users.uB.stats.versesMemorised) === '{"3:20":true,"1:3":true}');
  check("trackers, profile and the rest are never changed", JSON.stringify(p.tree.users.uB.trackers) === '{"verses":2,"words":5}' && p.tree.users.uB.profile.name === "TesterB" && p.tree.users.uB.stats.gamesPlayed === 4);
  check("the device's guest store is not touched by an account", !p.store.has("rrgGuestReview"));
  p.els.rvNext.click(); p.els.rvDontKnow.click(); await p.flush(); check("the second round writes nothing", p.writes.length === 2); p.els.rvNext.click(); p.els.rvBack.click(); await p.flush(); await p.flush();
  check("signed in: the card after it says how many were typed", /You typed 2 verses\./.test(p.panel.innerHTML));
  // A refused write is reported, not hidden.
  p = fakePage({ now: day1, user: { uid: "uB" }, tree: JSON.parse(JSON.stringify(day0Tree)), writeFail: true });
  await p.flush(); await p.flush();
  p.els.rvStart.click(); await p.flush();
  p.els.rvDontKnow.click(); await p.flush(); await p.flush();
  check("a refused save shows a note in the sheet", /couldn(&#39;|')t be saved/.test(p.els.rvResult.innerHTML));
  p = fakePage({ now: day0, user: { uid: "uB" }, tree: JSON.parse(snapshot), writeFail: true });
  await p.flush(); await p.flush();
  check("a refused first save still shows the card, with the note", !p.panel.classList.contains("hidden") && /couldn(&#39;|')t be saved/.test(p.panel.innerHTML));
  // A refused read never shows numbers it couldn't read.
  p = fakePage({ now: day1, user: { uid: "uB" }, tree: {}, dbFail: true });
  await p.flush(); await p.flush();
  check("a refused read says so, with Try again, and shows no numbers", !p.panel.classList.contains("hidden") && /couldn(&#39;|')t load just now/.test(p.panel.innerHTML) && !!p.els.rvRetry && !/memorised/.test(p.panel.innerHTML));
  // Guest data never shows for an account, and an account's never for a guest.
  p = fakePage({ now: day1, user: { uid: "uC" }, tree: {}, local: { rrgGuestReview: JSON.stringify(saved) } });
  await p.flush(); await p.flush();
  check("an account with nothing memorised doesn't see the guest's verses", /Learn your first verse/.test(p.panel.innerHTML) && !/coming back/.test(p.panel.innerHTML));

  // ── 8. Each verse is reviewed in the version it was learned in (the owner, 23 Dec 2026) ──
  const TR = (() => { const c8 = { window: {} }; vm.createContext(c8); ["niv2011","niv1984","korean"].forEach(f => vm.runInContext(read("translations-" + f + ".js"), c8)); return c8.window.__TRANS_PARTS; })();
  const V24_84 = TR.niv1984[1].verses[3][1], V24_11 = TR.niv2011[1].verses[3][1];
  check("NIV 1984 and 2011 differ at 2:4 (the test needs that)", V24_84 !== V24_11 && /your first love/.test(V24_84));
  // The engine: learned-in from recent games
  const hist = [
    { pct: 90, passage: { translation: "korean", chapter: 2, verses: "1-7" } },
    { pct: 100, passage: { translation: "niv1984", chapter: 2, verses: "1-7" } },
    { pct: 100, passage: { translation: "niv2011", chapter: 1, verses: "19-3", endChapter: 2 } }
  ];
  check("learned-in: newest 100% game that covers the verse", R(`rvLearnedIn(${JSON.stringify(hist)}, "2:4")`) === "niv1984");
  check("learned-in: a game under 100% doesn't count", R(`rvLearnedIn(${JSON.stringify(hist.slice(0, 1))}, "2:4")`) === null);
  check("learned-in: a passage across two chapters covers both ends", R(`rvLearnedIn(${JSON.stringify(hist)}, "1:20")`) === "niv2011" && R(`rvLearnedIn(${JSON.stringify(hist)}, "2:2")`) === "niv1984");
  check("learned-in: history saved as an object works too", R(`rvLearnedIn({ a: ${JSON.stringify(hist[1])} }, "2:7")`) === "niv1984");
  check("learned-in: unknown when no game covers it", R(`rvLearnedIn(${JSON.stringify(hist)}, "9:9")`) === null && R(`rvLearnedIn(null, "1:1")`) === null);
  check("learned-in: an unknown version name is ignored", R(`rvLearnedIn([{ pct: 100, passage: { translation: "kjv", chapter: 1, verses: "1-3" } }], "1:2")`) === null);
  R(`var s8 = rvEmpty(); rvEnrol(s8, ["2:4", "9:9"], T, function(k){ return rvLearnedIn(${JSON.stringify(hist)}, k); });`);
  check("a joining verse keeps the version it was learned in", R(`s8.r["2:4"].tr`) === "niv1984");
  check("an unknown version is left off (never undefined, which Firebase refuses)", R(`"tr" in s8.r["9:9"]`) === false);
  check("a review keeps the version unless one is given", R(`rvApply(s8, "2:4", true, T + 1, 1).tr`) === "niv1984" && R(`rvApply(s8, "2:4", true, T + 4, 2, "niv2011").tr`) === "niv2011");
  check("all three game versions are offered, and loadable", /var RV_VERSIONS = \["niv2011", "niv1984", "korean"\]/.test(rvSrc) && /niv1984: "translations-niv1984\.js"/.test(rvSrc));

  // Signed in: TesterB learned 2:4 in NIV 1984.
  const t8 = { users: { uB: { stats: { versesMemorised: { "2:4": true }, history: [hist[1]] } } } };
  p = fakePage({ now: day0, user: { uid: "uB" }, tree: t8, trans: TR });
  await p.flush(); await p.flush();
  check("the join stores the learned-in version", p.writes.length === 1 && p.writes[0][2]["2:4"].tr === "niv1984");
  const t8b = JSON.parse(JSON.stringify(p.tree));
  p = fakePage({ now: day1, user: { uid: "uB" }, tree: JSON.parse(JSON.stringify(t8b)), trans: TR });
  await p.flush(); await p.flush();
  p.els.rvStart.click(); await p.flush();
  check("the review shows its version: NIV 1984 picked", /id="rvVer_niv1984" data-tr="niv1984" aria-pressed="true">NIV 1984</.test(p.els.rvSheet.innerHTML) && (p.els.rvSheet.innerHTML.match(/aria-pressed="true"/g) || []).length === 1);
  check("all three versions can be tapped", ["niv2011","niv1984","korean"].every(t => p.els["rvVer_" + t]));
  check("the version label and hint show", /Version/.test(p.els.rvSheet.innerHTML) && /The version you learned it in/.test(p.els.rvSheet.innerHTML));
  p.els.rvInput.value = V24_84;
  p.els.rvCheck.click(); await p.flush();
  check("the NIV 1984 wording passes in NIV 1984", /Passed/.test(p.els.rvResult.innerHTML));
  check("the saved review keeps NIV 1984", p.tree.users.uB.stats.review["2:4"].tr === "niv1984");
  // Same verse, wrong version remembered: switch with one tap.
  p = fakePage({ now: day1, user: { uid: "uB" }, tree: JSON.parse(JSON.stringify(t8b)), trans: TR });
  await p.flush(); await p.flush();
  p.els.rvStart.click(); await p.flush();
  p.els.rvVer_niv2011.click(); await p.flush();
  check("one tap switches: NIV 2011 picked, NIV 1984 not", p.els.rvVer_niv2011.getAttribute("aria-pressed") === "true" && p.els.rvVer_niv1984.getAttribute("aria-pressed") === "false");
  check("it says the switch is kept for next time", /From now on this verse is reviewed in NIV 2011/.test(p.els.rvVerHint.textContent));
  p.els.rvInput.value = V24_11;
  p.els.rvCheck.click(); await p.flush();
  check("the NIV 2011 wording passes after switching", /Passed/.test(p.els.rvResult.innerHTML));
  check("the switch is saved on the verse for future reviews", p.tree.users.uB.stats.review["2:4"].tr === "niv2011");
  check("after checking, the version can't change under the result", p.els.rvVerPick.hidden === true && p.els.rvVerOpen.hidden === true);
  // v2.626.0: right in another edition is right, and the verse is reviewed in that one from then on.
  p = fakePage({ now: day1, user: { uid: "uB" }, tree: JSON.parse(JSON.stringify(t8b)), trans: TR });
  await p.flush(); await p.flush();
  p.els.rvStart.click(); await p.flush();
  p.els.rvInput.value = V24_11;
  p.els.rvCheck.click(); await p.flush();
  check("NIV 2011 wording passes without switching, and is kept (v2.626.0)", /Passed, in NIV 2011/.test(p.els.rvResult.innerHTML) && p.tree.users.uB.stats.review["2:4"].tr === "niv2011");
  // A verse with no known version: the site language's.
  p = fakePage({ now: day1, local: { rrgGuestReview: JSON.stringify(saved) }, trans: TR });
  await p.flush(); await p.flush();
  p.els.rvStart.click(); await p.flush();
  check("guest, English site: unknown version starts on NIV 2011", /id="rvVer_niv2011" data-tr="niv2011" aria-pressed="true"/.test(p.els.rvSheet.innerHTML));
  p = fakePage({ now: day1, lang: "ko", local: { rrgGuestReview: JSON.stringify(saved) }, trans: TR });
  await p.flush(); await p.flush();
  p.els.rvStart.click(); await p.flush();
  check("guest, Korean site: starts on 개역한글, labels in Korean", /id="rvVer_korean" data-tr="korean" aria-pressed="true">개역한글</.test(p.els.rvSheet.innerHTML) && /번역본/.test(p.els.rvSheet.innerHTML) && /외울 때 쓴 번역본이에요/.test(p.els.rvSheet.innerHTML) && />개역한글</.test(p.els.rvSheet.innerHTML));
  p.els.rvVer_niv1984.click();
  check("Korean switch note", /이제부터 이 구절은 NIV 1984로 복습해요/.test(p.els.rvVerHint.textContent));
  // ── 6. Korean (the owner, 23 Dec 2026: every English build gets its Korean counterpart) ──
  const strSrc = rvSrc.match(/var RV_STR = (\{[\s\S]*?\n\});/);
  const STR = strSrc ? vm.runInNewContext("(" + strSrc[1] + ")") : {};
  const keysAll = Object.keys(STR);
  check("review strings found", keysAll.length >= 20);
  const ph = t => (String(t).match(/\{\w+\}/g) || []).sort().join();
  keysAll.forEach(k => {
    check("Korean text for " + k, typeof STR[k].ko === "string" && STR[k].ko.trim().length > 0);
    check("same {placeholders} in both languages: " + k, ph(STR[k].en) === ph(STR[k].ko));
    check("Korean text has no English words left: " + k, !/[A-Za-z]{2,}/.test(STR[k].ko.replace(/\{\w+\}/g, "")));
  });
  check("every visible review string goes through the table (no English in the markup)", !/>\s*[A-Za-z][a-z]+ [a-z]+/.test(rvSrc.slice(rvSrc.indexOf("// ── The Today card on Home"))));
  check("Korean mode reviews the Korean verse text", /rvLang\(\) === "ko" \? "korean" : "niv2011"/.test(rvSrc));
  const KO320 = "볼찌어다 내가 문밖에 서서 두드리노니 누구든지 내 음성을 듣고 문을 열면 내가 그에게로 들어가 그로 더불어 먹고 그는 나로 더불어 먹으리라";
  const KO = (() => { const ctxK = { window: {} }; vm.createContext(ctxK); vm.runInContext(read("translations-korean.js"), ctxK); return ctxK.window.__TRANS_PARTS.korean; })();
  check("the Korean Bible file has 3:20 as tested", KO[2].verses[19][1] === KO320);
  p = fakePage({ now: day1, lang: "ko", trans: Object.assign({}, TR, { korean: KO }), local: { rrgGuestReview: JSON.stringify(saved) } });
  await p.flush(); await p.flush();
  check("Korean card: due count in Korean", /외운 구절 2개 기억해서 쓰기/.test(p.panel.innerHTML) && />시작</.test(p.panel.innerHTML));
  check("Korean card: no English sentence on it", !/[A-Za-z]{3,}/.test(p.panel.innerHTML.replace(/<[^>]+>/g, "")));
  p.els.rvStart.click();
  await p.flush();
  check("Korean sheet: reference reads 계시록 1:3", /계시록 1:3/.test(p.els.rvSheet.innerHTML) && /2개 중 1번째/.test(p.els.rvSheet.innerHTML));
  p.els.rvInput.value = KO[0].verses[2][1];
  p.els.rvCheck.click();
  check("Korean: the exact Korean verse passes", /통과했어요\. 3일 뒤에/.test(p.els.rvResult.innerHTML));
  p.els.rvNext.click();
  p.els.rvInput.value = "볼찌어다 내가 문밖에 서서 두드리노니";
  p.els.rvCheck.click(); await p.flush(); await p.flush();
  check("Korean: half the verse is a miss", /맞았어요\. 마지막에 한 번 더/.test(p.els.rvResult.innerHTML) && /w-missed/.test(p.els.rvResult.innerHTML));
  check("Korean: the marks show the Korean words", /먹으리라/.test(p.els.rvResult.innerHTML));
  p.els.rvNext.click(); check("Korean second round", /한 번 더/.test(p.els.rvSheet.innerHTML)); p.els.rvDontKnow.click(); p.els.rvNext.click();
  check("Korean results line", /통과 1개 · 복습 필요 1개/.test(p.els.rvSheet.innerHTML) && /홈으로/.test(p.els.rvSheet.innerHTML));
  check("Korean date on the results", /12월 \d+일 \(.\)/.test(p.els.rvSheet.innerHTML));
  console.log("check-v2520: " + pass + "/" + (pass + fail));
  process.exit(fail ? 1 : 0);
})();
