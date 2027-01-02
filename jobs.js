/* jobs.js · the postie who welcomes people to the village, the noticeboard beside them, its jobs and the way there
   ─────────────────────────────────────────────────────────────────
   The owner, 29 Dec 2026: "Can another person in the village talk to the user the first time they enter into the village? He can give guidance to a noticeboard that also
   gets like an indicator on the top of it when there's a new task to be done. And the noticeboard can be interacted and it has job listings on there for shells etc (or
   like the mission to collect the 13 pages, and it gets user's objectives if they choose to accept. And a way point also appears for them on the map and on their hud",
   "They should be able to select which place to go to first", "redeem that task in a way that makes sense"; "initial village guide can give other guidance too (which the
   user can skip)". The plan with every job and every word: 13pages/friends-together/JOBS.md. What a job is stands in jobs-core.js, what it pays in shells.js (P.job); the one of the week, with friends: jobs-week.js.

     const B = TPJobs({ V, host, near, X, v, calm, riding, play, day(), places() })      square.js makes it once one stands in the village; TPJobs.CORE: jobs-core.js
        places()  { guide, trader, shops, houses: [ids], name(id), icon(id) }  whoever stands in the world by now
     B.met()  the postie has been spoken to        B.saw(what, x)  the world tells: fish, pearl, skip, ring, slide, feel, choose, verse … (document's "tp-did" does the same)
     B.draw(w, h, box, busy)   once a picture: the postie's sign and the way's       B.all()  the accepted jobs with their places, for the maps       B.lead(id)  the way to one, "": none       B.end()
   · Nothing here can be lost: putting a job back costs nothing, a missed day costs nothing, nobody is hurried. The same three jobs hang there for everybody on one day.
   · One way is shown at a time. A hidden thing gets only a wide ring on the map ("might take away the thrill of finding things new").
   · Kept with the account in house/jobs, and on the device, whichever is newer: so a job goes on without a line, and on another device.
   · Off in one step: S.JOBS = false in square.js. */
(function(root){
"use strict";
var C = root.TPJobsCore, BOARD = [-6.2, 4.2, .80], POSTIE = [-3.9, 4.8, .80], MILL = [-47, 17.6], KITES = [[22.4, 3.7], [-25.8, 5.6], [13.5, 20.7], [-26.3, -17], [-25, -1.2]] /* roofs one gets up on (tests/reach.mjs) */, REACH = 2.7, MET = "worldPostieMet";
var W = {
  hey: ["G’day!", "안녕하세요!"], hello: ["Say hello", "인사하기"], who: ["The postie", "집배원"], board: ["Noticeboard", "게시판"], look: ["See the board", "게시판 보기"], mine: ["My jobs", "내가 맡은 일"],
  first: ["G’day, and welcome! I bring the letters here. Shall I show you around?", "안녕하세요, 어서 오세요! 저는 이곳 집배원이에요. 한 바퀴 안내해 드릴까요?"], round: ["Show me around", "안내해 주세요"], alone: ["I’ll explore by myself", "혼자 둘러볼게요"],
  bag: ["Whatever you find goes into your bag.", "찾은 것은 모두 가방에 들어가요."], thanks: ["Thank you!", "고마워요!"],
  bye: ["You’ll find me by the board. There’s something new on it every day.", "저는 게시판 옆에 있을게요. 날마다 새로운 일이 붙어요."], show: ["Show me the board", "게시판 볼래요"], later: ["See you later", "나중에 봐요"],
  back: ["Good to see you! What would you like to know?", "또 만나서 반가워요! 무엇이 궁금하세요?"], more: ["More", "더 보기"], got: ["Got it", "알겠어요"],
  today: ["Today", "오늘"], road: ["The long road", "먼 여행길"], fresh: ["New", "새 글"], from: ["From yesterday", "어제부터"], done: ["Done", "완료"], take: ["I’ll do it", "할게요"], other: ["What else?", "다른 일은요?"], ask: ["I have a question", "궁금한 게 있어요"], help: ["Help out", "도와주기"], has: ["Has a job for you: {x}", "부탁할 일: {x}"], friends: ["With friends", "친구와 함께"], way: ["Show me the way", "길 안내 받기"], off: ["Stop showing the way", "길 안내 끄기"], put: ["Put it back", "돌려놓기"],
  where: ["Where first?", "어디부터 갈까요?"], of: ["{n} of {t}", "{t}개 중 {n}개"], next: ["Next: {x}", "다음: {x}"], here: ["Somewhere around here", "이 근처 어딘가"], ride: ["Hop off first", "먼저 내려 주세요"], nobody: ["No jobs under way. New ones hang on the noticeboard every day.", "지금 맡은 일이 없어요. 게시판에 날마다 새 일이 붙어요."],
  pagesN: ["{n} of 13 pages", "13장 중 {n}장"], pages1: ["One page can be found today.", "오늘은 한 장을 찾을 수 있어요."], pagesM: ["{n} pages can be found today. Where first?", "오늘은 {n}장을 찾을 수 있어요. 어디부터 갈까요?"], pages0: ["You have every page that can be found just now.", "지금 찾을 수 있는 장은 다 모았어요."], hall: ["All 13! Bring them to the doors of Stamp’s hall.", "13장을 다 모았어요! 인쳐라 전당의 문으로 가져가세요."],
  chapters: ["{n} of 22 chapters", "22장 중 {n}장"], each: ["{n} a step, {m} for all six", "하나에 {n}개, 여섯 가지를 다 하면 {m}개"], feel: ["Press the smile and pick a feeling.", "웃는 얼굴을 눌러 기분을 골라 보세요."], whole: ["That’s all six. Village Square knows you now!", "여섯 가지를 다 했어요. 이제 마을 광장 친구가 다 됐네요!"], stepOk: ["First steps: {n} of 6", "첫걸음: 6개 중 {n}개"],
  mend: ["Fill in the words the rain washed away", "비에 지워진 말씀을 채워 주세요"], mended: ["Good as new!", "새 편지 같아요!"], missed: ["Not quite. Have another look at it.", "조금 아쉬워요. 다시 한번 볼까요?"], reads: ["“{v}”", "“{v}”"], glad: ["What a lovely letter. Thank you for bringing it!", "정말 좋은 편지네요. 가져다줘서 고마워요!"], warm: ["Still warm!", "아직 따뜻해요!"],
  bread: ["Bread stall", "빵 가판대"], jetty: ["The jetty", "선착장"], stones: ["Skipping stones", "물수제비 돌"], slide: ["The slide", "미끄럼틀"], bell: ["The bell", "종"], tree: ["The big tree", "큰 나무"], hallN: ["Stamp’s hall", "인쳐라 전당"], field: ["The field of verses", "말씀 밭"], desk: ["The red board", "빨간 게시판"], sand: ["The blue board", "파란 게시판"], line: ["The chequered line", "체크무늬 선"], well: ["The well", "우물"], mill: ["The water mill", "물레방아"], kite: ["The lost kite", "잃어버린 연"], spilt: ["Whoops, a splash! There’s plenty left.", "앗, 조금 쏟아졌어요! 아직 넉넉해요."], pic: ["My picture for the board", "내가 건 사진"], far: ["{n} m", "{n} m"], fishShort: ["Three fish first, then I’ll buy them.", "물고기 세 마리가 있어야 해요."], again: ["The line is gone. Try again in a moment.", "연결이 끊겼어요. 잠시 뒤에 다시 해 주세요."]
};
/* what whoever has a job calls to who comes by; the first two in turns, the third where friends can help */
var CALLS = [["Could you give me a hand?", "잠깐 도와주실래요?"], ["I have a job for you!", "부탁할 일이 있어요!"], ["I have a job for you and your friends!", "친구들과 함께할 일이 있어요!"]], NEAR = 15, AWAY = 34, LONG = 6;
/* how high the top of each head is, metres; for the merchants with a page page-sign3d.js measured it */
var HEAD = { postie: 1.30, guide: 1.42, trader: 1.40, lake: 1.16, mountain: 1.16, harvest: 1.37, circuit: 1.29, beach: 1.30 };
/* what the postie tells whoever asks: a short answer, and one button that does it */
var TOPICS = [
  { q: ["Getting about", "움직이기"], a: ["Push the stick to its edge to run. Jump again as you land and you go higher.", "스틱을 끝까지 밀면 달려요. 땅에 닿을 때 다시 점프하면 더 높이 뛰어요."] },
  { q: ["Flying", "날기"], a: ["Birds and glider owners press Fly in any jump or fall, at any moment.", "새들과 글라이더 주인은 뛰거나 떨어지는 중에 언제든 날기를 누를 수 있어요."] },
  { q: ["Vehicles", "탈것"], a: ["The workshop past the river has them. Call yours from the bag.", "강 건너 정비소에 있어요. 내 탈것은 가방에서 불러요."], to: "ride" },
  { q: ["Special moves", "특기"], a: ["Every avatar has one. Coach Hup shows you yours, on the grass behind the square.", "아바타마다 하나씩 있어요. 광장 뒤 잔디밭의 으쌰 코치가 보여 줄 거예요."], to: "coach" },
  { q: ["Fishing", "낚시"], a: ["Stand by any water and press Fish. Each fish needs a verse.", "물가에서 낚시를 눌러 보세요. 말씀을 완성하면 물고기를 얻어요."], to: "jetty" },
  { q: ["Verses", "말씀"], a: ["My friend with the open book asks which verses you’d like.", "책을 펼친 친구에게 어떤 말씀을 외울지 말해 주세요."], to: "guide" },
  { q: ["Friends", "친구"], a: ["Add a friend with their code, then fish, ride and say verses together.", "친구 코드로 친구를 추가하고 함께 낚시하고 타고 말씀을 외워 보세요."] },
  { q: ["Shells", "조가비"], a: ["Verses, games and jobs bring them. Merchants take them.", "말씀, 게임, 게시판의 일로 모으고 상인에게서 써요."], to: "trader" } ];
var IC = { board: "<path d='M5 3.500v17M19 3.500v17M5 6h14v10H5z'/><path d='M8 9.200h4M8 12.500h7'/>", letter: "<path d='M3.500 6.500h17v11.500h-17z'/><path d='M3.800 7l8.200 6.500L20.200 7'/>", bread: "<path d='M4.500 12c-1.500-3 .5-6 3.500-6h8c3 0 5 3 3.500 6l-1 .8V18h-13v-5.200z'/><path d='M9.500 6.200v3M14.500 6.200v3'/>",
  water: "<path d='M3 9.500c2-1.600 4-1.600 6 0s4 1.600 6 0 4-1.600 6 0M3 15c2-1.600 4-1.600 6 0s4 1.600 6 0 4-1.600 6 0'/>", bell: "<path d='M6 16.500V11a6 6 0 0 1 12 0v5.500l1.500 1.500h-15z'/><path d='M10 20.500h4'/>", stones: "<ellipse cx='12' cy='15.500' rx='7' ry='3.600'/><path d='M4 8.500c1.500-2 3-2 4.500 0M10 6.500c1.200-1.700 2.500-1.700 3.800 0'/>",
  slide: "<path d='M4 4.500v15M9 4.500v6M4 8h5M9 5c0 8 4 13.500 11.500 13.500'/>", leaf: "<path d='M12 21v-9M12 12c0-4 3-6.500 7.500-6.500C19.500 10 16.500 12 12 12zM12 15.500c0-3-2.500-5-7-5 0 3.500 2.500 5 7 5z'/>", flag: "<path d='M6 21V4M6 5h12v8H6M10 5v8M14 5v8M6 9h12'/>", mill: "<circle cx='12' cy='12' r='7.500'/><circle cx='12' cy='12' r='1.800'/><path d='M12 4.500v5.700M12 13.800v5.700M4.500 12h5.700M13.800 12h5.700'/>", kite: "<path d='M13 3l6 7-9 6-3-9zM7.500 7.200L19 10M13 3l-3 13c-1 3-4 1-5 4.500'/>", tree: "<path d='M12 21v-7M12 14a5.500 5.500 0 1 1 5.500-5.500A5.500 5.500 0 0 1 12 14zM12 17l3-2.500'/>", hall: "<path d='M4 20.500h16M6 20.500V11h12v9.500M4.500 11L12 4.500 19.500 11M10 20.500V15h4v5.500'/>", feel: "<circle cx='12' cy='12' r='8.500'/><path d='M8.500 14.200c1.800 2.200 5.200 2.200 7 0M9 9.700v.1M15 9.700v.1'/>", tick: "<path d='M5 12.500l4.500 4.500L19 7.500'/>" };
function ko(){ return RRG.langPref() === "ko"; } function l(p, m){ return p[ko() ? 1 : 0].replace(/\{(\w+)\}/g, function(_, x){ return m && m[x] !== undefined ? m[x] : _; }); } function t(k, m){ return l(W[k], m); } function esc(x){ return escapeHTML(String(x)); }
function svg(d){ return "<svg viewBox='0 0 24 24' fill='none' stroke='currentColor' stroke-width='2' stroke-linecap='round' stroke-linejoin='round' aria-hidden='true'>" + d + "</svg>"; }
function met(){ return rrgPrefGet(MET, false) === true; }
var here = null; rrgWatchPref(MET, function(v){ if (rrgPrefAdopt(MET, v) && here) here.marked(); });

root.TPJobs = function(o){
  var V = o.V, near = o.near, X = o.X, dead = false, P = null, D3 = null, light = null, mark = null, held = null, holding = "", f = null, view = "", st = null, stOf = "", said = null, hold_ = 0, found = null, foundOf = "";
  function who(){ return RRG.user ? RRG.user.uid : "guest"; } function now(){ return RRG.serverNow(); }
  /* ── what is kept ── */
  function kept(v){ var k = "tp_jobs|" + who(); try { if (v === undefined) return JSON.parse(localStorage.getItem(k) || "null"); localStorage.setItem(k, JSON.stringify(v)); } catch(e){} return null; }
  function board(){ return TPShells.jobs(); }
  function mine(){
    var B = board(), h = B.house, a = kept(); if (stOf !== who() || !st || (h.at || 0) > (st.at || 0) || (a && (a.at || 0) > (st.at || 0))){ stOf = who(); var q = a && (a.at || 0) >= (h.at || 0) ? a : { on: h.on, way: h.way, seen: h.seen, firstOn: h.firstOn, at: h.at }; st = { on: Object.assign({}, q.on), way: q.way || null, seen: q.seen || 0, firstOn: !!q.firstOn, at: q.at || 0, verse: a && a.verse || {}, tr: a && a.tr || "", leg: a && a.leg || "", whole: a && a.whole || 0, called: a && a.called || "" };  }
    st.on = C.fresh(st.on, B.day); Object.keys(st.on).forEach(function(k){ var x = C.of(k); if (((h.p || {})[x.day] || {})[x.id]) delete st.on[k]; }); if (st.way && !targets(st.way.k).length) st.way = null; return st;
  }
  function change(fn){ var s = mine(); fn(s); s.at = now(); kept(s); var c = JSON.parse(JSON.stringify(s)); TPShells.wear(function(h){ var j = h.jobs = h.jobs || {}; j.on = c.on; j.seen = Math.max(c.seen, j.seen || 0); j.at = c.at; if (c.way) j.way = c.way; else delete j.way; if (c.firstOn) j.firstOn = 1; }); sync(); }
  function paid(day, id){ return !!((board().house.p || {})[day] || {})[id]; }
  function fresh(){ var B = board(); return B.known && (mine().seen < B.day || !!WK && WK.calls()); }

  /* ── where things are ── { at: [x, z], name, face or icon, who: somebody stands there } */
  function shopAt(p){ var S = o.places().shops, a = S && S.spots()[p]; return a ? [a[0], a[1]] : null; }
  function front(a, q, d){ return [a[0] + Math.sin(q) * d, a[1] + Math.cos(q) * d]; }
  function pic(n){ return "assets/merchants/" + n + ".webp?v=1"; }
  function placeName(p){ return l((TPShellsCore.KEEPS || {})[p] || [p, p]); }
  function spot(n, day){
    var S = o.places(), a, d; if (n === "postie") return { at: POSTIE, name: t("who"), face: pic("postie"), who: 1 }; if (n === "board") return { at: front(BOARD, BOARD[2], 1), name: t("board"), icon: IC.board };
    if (n === "trader") return S.trader ? { at: S.trader.at, name: S.trader.name(), face: pic("village"), who: 1 } : null; if (n === "coach") return S.coach ? { at: S.coach.at, name: S.coach.name(), face: "assets/square/coach.webp", who: 1 } : null; if (n === "guide") return S.guide ? { at: S.guide.at, name: S.guide.name(), face: "assets/square/guide.webp", who: 1 } : null;
    if (n === "stall"){ a = [-7.24, 12.91]; return { at: front(a, Math.atan2(-a[0], -a[1]), 1.75), name: t("bread"), icon: IC.bread }; }
    if (/^door:/.test(n)){ d = S.houses.length ? C.doors(day || board().day, S.houses)[+n.slice(5)] : ""; a = V.doors.filter(function(x){ return x.id === d; })[0]; return a ? { at: a.front || [a.x, a.z], name: S.name(d), face: S.icon(d) } : null; }
    if (n === "ride"){ a = V.shops.filter(function(x){ return x.id === "ride"; })[0]; return a ? { at: a.front || [a.x, a.z], name: S.name("ride"), icon: X.icons.car } : null; }
    if (n === "jetty") return { at: [24, -44.5], name: t("jetty"), icon: IC.water, r: 9 }; if (n === "tree") return root.TPTree ? { at: [TPTree.AT[0], TPTree.AT[1] + 2.4], name: t("tree"), icon: IC.tree } : null; if (n === "bell") return V.bell ? { at: V.bell.hand, name: t("bell"), icon: IC.bell } : null;
    if (n === "slide"){ if (!root.TPSlide) return null; a = TPSlide.at(0); return { at: [a.x, a.z], name: t("slide"), icon: IC.slide }; }
    if (n === "stones"){ var L = o.places().piles || [], m = V.G.me, b = null; if (!m) return null; L.forEach(function(p){ var q = Math.hypot(p.x - m.x, p.z - m.z); if (!b || q < b.q) b = { q: q, at: [p.x, p.z] }; }); return { at: b ? b.at : [-190, -104], name: t("stones"), icon: IC.stones }; }
    if (n === "field"){ a = land("harvest"); a = a && a.book && a.book.strips; return a ? { at: front([a[0][1], a[0][2]], 0, 3), name: t("field"), icon: IC.leaf, r: 20 } : null; }
    if (n === "desk" || n === "line"){ a = land("circuit"); a = a && a.park; d = a && (n === "desk" ? a.desk : a.gantry)[0]; return d ? { at: n === "desk" ? front(d, d[2], 1.6) : [d[0], d[1]], name: t(n), icon: n === "desk" ? IC.board : IC.flag } : null; }
    if (n === "sand"){ a = land("beach"); d = a && a.park && a.park.desk[0]; return d ? { at: front(d, d[2], 1.6), name: t("sand"), icon: IC.board } : null; }
    if (n === "well") return { at: [4.0, 12.5], name: t("well"), icon: IC.water }; if (n === "mill") return { at: MILL, name: t("mill"), icon: IC.mill }; if (n === "kite"){ a = (day || board().day) % KITES.length; d = KITES[a]; return { at: front(d, a * 2.3 + 1, 9) /* the ring is laid round about it, not right round it */, real: d, name: t("kite"), icon: IC.kite, up: true }; }
    if (n === "hall"){ d = V.beyond && V.beyond.door; return d ? { at: d.at, name: t("hallN"), icon: IC.hall } : null; }
    a = shopAt(n); return a ? { at: a, name: placeName(n), face: pic(n === "mountain" ? "lake" : n), who: 1 } : null;
  }
  function land(n){ var B = V.beyond, L = B && B.lands && B.lands[n]; return L && L.w; }
  function body(n){ var S = o.places(); return n === "postie" ? P : n === "trader" ? S.trader && S.trader.made() : n === "guide" ? S.guide && S.guide.made() : S.shops && S.shops.all[n] ? S.shops.all[n].made() : null; }
  /* where a job, or a thing of the long road, can take one just now: names of spots */
  function pagesLeft(){ var have = root.TPWorld ? TPWorld.pages() : []; return (root.TPMyBook && TPMyBook.open || []).filter(function(p){ return have.length < 13 && root.TPWorldCore && TPWorldCore.ROAD.indexOf(p) >= 0 && !TPWorld.has(p); }); }
  function targets(k){
    var x = C.of(k), B = board().house; if (x) return st && st.on[k] ? C.left(x.id, st.on[k]) : []; if (k === "board") return ["board"]; if (k === "week") return WK ? WK.targets() : []; if (/^go:/.test(k || "")) return [k.slice(3)];
    if (k === "pages") return (root.TPWorld ? TPWorld.pages() : []).length > 12 ? (B.done || {}).pages ? [] : ["hall"] : pagesLeft(); if (k === "first") return C.FIRST.filter(function(s){ return !(B.first || {})[s] && C.ROAD.first.parts[s][1]; }).map(function(s){ return C.ROAD.first.parts[s][1]; }); return [];
  }
  function nearest(L, day){ var m = V.G.me, b = "", d = 1e9; L.forEach(function(n){ var s = spot(n, day), q = s && m ? Math.hypot(s.at[0] - m.x, s.at[1] - m.z) : 1e8; if (q < d){ d = q; b = n; } }); return b || L[0] || ""; }
  /* where one is led: { k, n: the spot's name, s: the spot, p: the step } */
  function aim(){ var s = mine(), w = s.way; if (!w) return null; var L = targets(w.k); if (!L.length) return null; var x = C.of(w.k), n = L.indexOf(w.a) >= 0 ? w.a : nearest(L, x && x.day), q = spot(n, x && x.day); return q ? { k: w.k, n: n, s: q, p: x ? C.step(x.id, s.on[w.k]) : null } : null; }
  function lead(k, a){ line = null; change(function(s){ s.way = k ? { k: k, a: a || "" } : null; }); }

  /* ── what happens ── */
  function wordsOf(k){ var x = C.of(k), s = x && mine().on[k], p = x && C.step(x.id, s); return p ? l(p.tell) + (p.see && !p.each && (p.n || 1) > 1 ? " · " + t("of", { n: Math.min(p.n, p.see === "bag" ? TPShells.bag().n : s.n || 0), t: p.n }) : !p.one && p.at.length > 1 ? " · " + t("of", { n: p.at.length - C.left(x.id, s).length, t: p.at.length }) : "") : ""; }
  function take(k){ var x = C.of(k); change(function(s){ s.on[k] = { i: 0, g: {}, n: 0, t: now() }; if (x.job.steps[0].see === "round"){ s.on[k].r = rounds(); s.on[k].d = board().day; } s.way = { k: k, a: "" }; }); if (!bags()) near.say(t("next", { x: wordsOf(k) }), { of: "job", rank: 2, ms: 4200 }); return x; }
  /* ── whoever has a job says so where they stand ── the owner, 2 Jan 2027: "Yes, all merchants"; "make these merchants obviously have a task". The same jobs as on the board and the one of the week with friends:
     taken here or there it is one job, and pays once. offers: { who: [a day's key, or what jobs-week.js offers] }, reckoned anew with every sync */
  var offers = {}, marks = null, called = {}, spots_ = "";
  function reckoned(){ var B = board(), O = {}, w; if (B.known){ O = C.offers(B.day, mine().on, B.house.p); if (WK && (w = WK.offer())) (O[w.by] = O[w.by] || []).push(w); } return O; }
  function says(x){ return t("has", { x: typeof x === "string" ? l(C.of(x).job.name) : x.name }); }
  /* for merchant.js and guide.js: null, or { say(f, rest) } which puts the first job into the talk that is open; rest(many) → the answers that stay beside it, one where there is more than one job */
  function asked(n){ var L = offers[n]; return L && L.length && !dead ? { say: function(F, rest){ return sayJob(F, n, rest, 0); } } : null; }
  function sayJob(F, n, rest, i){
    var L = offers[n] || [], x = L[i % (L.length || 1)], day = typeof x === "string", j = day && C.of(x).job, many = L.length > 1; if (!x) return false;
    F.say(day ? l(j.why) : x.why, [{ word: t("take"), main: true, icon: day ? "" : svg(root.TPJobsWeek.IC.people), end: day || x.pay ? shell(day ? board().pays.job : x.pay) : "", go: function(){ agreed(F, n, x); } }].concat(many ? [{ word: t("other"), go: function(){ sayJob(F, n, rest, i + 1); } }] : [], rest(many)), day ? l(j.name) + ": " + l(j.what) : (x.u || x.more ? "" : t("friends") + ". ") + x.name + ": " + x.what + (x.more ? ". " + x.more : "")); return true;
  }
  /* taken on the spot. What begins right here begins at once: the letter is handed over, the card of the friends' job opens */
  function agreed(F, n, x){
    var b = body(n), day = typeof x === "string"; if (day) take(x); else near.say("", { of: "job" }); F.leave(); if (b && b.glad) b.glad(); o.play("correct");
    setTimeout(function(){ if (dead || f || busy()) return; if (!day) return WK.begin(n, x.u); var p = C.step(C.of(x).id, mine().on[x]), T = targets(x); if (p && p.go && T.length === 1 && T[0] === n) act(x, n); }, 360);
  }
  /* who calls out: whoever is near and hasn't yet, once as one comes. A merchant with a page of the 13 pages speaks of that first (page-sign.js) */
  function call(){
    var K = V.callOut, me = V.G.me, best = null; if (!K || !me) return; var now_ = K.now && K.now.by === "job" ? K.now : null; Object.keys(called).forEach(function(n){ var s = spot(n); if (!s || Math.hypot(s.at[0] - me.x, s.at[1] - me.z) > AWAY) delete called[n]; });
    Object.keys(offers).forEach(function(n){ var s = quiet(n) ? null : spot(n), d = s ? Math.hypot(s.at[0] - me.x, s.at[1] - me.z) : 99; if (d < NEAR && (!best || d < best.d)) best = { n: n, d: d, s: s }; }); var no = busy() || o.won && o.won() || off() || me.riding && Math.abs(me.riding.v || 0) > 5;
    if (now_ && (no || !best || best.n !== now_.p || K.T > now_.till)) K.hush("job"); if (no || !best || K.now || called[best.n] || paged(best.n)) return; var b = body(best.n), x = offers[best.n][0]; if (!b || !b.root || !b.root.visible || Math.abs((me.y || 0) - V.map.height(best.s.at[0], best.s.at[1])) > 6) return;
    called[best.n] = 1; var i = Object.keys(HEAD).indexOf(best.n); K.say({ by: "job", p: best.n, K: b, at: best.s.at, till: K.T + LONG, w: typeof x === "string" ? CALLS[i % 2] : x.u ? [WK.calling(x.u, 0), WK.calling(x.u, 1)] : CALLS[2] }); if (b.hello) b.hello();
  }
  function paged(n){ return !!(root.TPWorldCore && TPWorldCore.GIVES && TPWorldCore.GIVES[n] && root.TPWorld && !TPWorld.has(n)); }
  /* one after the other: in Village Square nobody calls before one has met the postie, who shows a newcomer about; the guide and the postie have a sign of their own until then */
  function quiet(n){ return /^(postie|guide|trader)$/.test(n) && !met() || n === "guide" && !(o.places().guide || {}).met; }
  function signs(){ if (marks) marks.set(Object.keys(offers).filter(function(n){ return !quiet(n); }).map(function(n){ var s = spot(n); return s && { id: n, at: s.at, head: HEAD[n] || 1.35, aside: paged(n) }; }).filter(Boolean)); }
  /* fish count as they lie in the bag: true when that was it */
  function bags(){ var s = mine(), n = TPShells.bag().n, any = false; Object.keys(s.on).forEach(function(k){ var x = C.of(k), p = C.step(x.id, s.on[k]); if (!p || p.see !== "bag" || n < p.n) return; any = true; change(function(q){ q.on[k] = { i: q.on[k].i + 1, g: {}, n: 0, t: now() }; if (q.way && q.way.k === k) q.way.a = ""; }); if (!f || view.indexOf("card:")) near.say(t("next", { x: wordsOf(k) }), { of: "job", rank: 2, ms: 4200 }); }); return any; }
  function advance(k, what, place){      // one place, or one thing seen: on to the next, or done
    var x = C.of(k), s = mine().on[k], r = x && s ? C.did(x.id, s, what, now(), place) : null; if (!r) return null; var p = C.step(x.id, s); if (r.over) return { over: true, step: p };
    change(function(q){ q.on[k] = r.s; if (r.next && q.way && q.way.k === k) q.way = { k: k, a: "" }; }); if (!f) near.say(r.next ? t("next", { x: wordsOf(k) }) : wordsOf(k), { of: "job", rank: 2, ms: 3800 }); return { over: false, next: r.next, step: p };
  }
  /* over: the asker says thanks, the card gets its stamp and the shells come. n: where that is, "" beside myself */
  function finish(k, n, words, extra){
    var x = C.of(k), pays = Object.assign({ id: x.id, k: x.day }, extra); return TPShells.job(pays).then(function(r){
      if (!r && !paid(x.day, x.id)){ near.say(t("again"), { rank: 1, ms: 4000 }); return false; } change(function(s){ delete s.on[k]; if (s.way && s.way.k === k) s.way = null; }); near.say("", { of: "job" }); /* "Next: bring it to the dove" waits while one talks, and came back after the job was done (Jan 2, 2027) */ var got = r ? r.parts.reduce(function(a, q){ return a + q.n; }, 0) : 0; stamped(n, l(x.job.name), words, got); return true; });
  }
  function talk(n, x){
    x = x || {}; var s = n ? spot(n) : null, me = function(){ var m = V.G.me; return m ? [m.x, m.z] : null; }; if (f) f.end();
    f = TPFloat({ V: V, host: o.host, at: s ? [s.at[0], s.at[1]] : me, cam: s ? undefined : false, high: x.high || (s ? /^(lake|mountain)$/.test(n) ? .62 : .92 : 1.15), tall: x.tall, clear: x.clear, near: x.near, angle: x.angle, calm: o.calm, play: o.play, label: s ? s.name : t("mine"), who: s && s.who ? s.name : "", quiet: !(s && s.who) /* the board says nothing itself */, back: function(){ return x.back ? x.back() : false; }, done: function(){ var b = body(n); turnTo(null); if (b && b.talk) b.talk(false); f = null; view = ""; clearTimeout(hold_); if (x.done) x.done(); sync(); } });
    var b = body(n); if (b){ turnTo(b); if (b.talk) b.talk(true); if (b.hello) b.hello(); } return f;
  }
  /* whoever is spoken to from behind or from the side turns round to one, and back again afterwards */
  var turns = [];
  function turnTo(b){
    turns.forEach(function(x){ x.on = false; }); if (!b || !b.root || !V.G.me) return; var x = turns.filter(function(q){ return q.b === b; })[0]; if (!x){ x = { b: b, was: b.root.quaternion.clone(), a: 0, to: 0 }; turns.push(x); } x.on = true;
  }
  /* which way I am, seen from how they stand. Once they have turned they follow me: whoever stood too near takes a step back first (float.js) */
  function toMe(x){ var r = x.b.root, m = V.G.me, now_ = r.quaternion.clone(); if (!m) return x.to; r.quaternion.copy(x.was); r.updateMatrixWorld(true); var p = r.worldToLocal(V.ground.show(m.x, m.y, m.z, r.position.clone())); r.quaternion.copy(now_); var a = Math.atan2(p.x, p.z); return Math.hypot(p.x, p.z) < .3 ? x.to : Math.abs(a) > .4 || x.to && Math.abs(a) > .15 ? a : 0; }
  function turning(dt){
    for (var i = turns.length - 1; i >= 0; i--){ var x = turns[i]; if (!x.b.root.parent){ turns.splice(i, 1); continue; } x.to = x.on ? toMe(x) : 0; var d = x.to - x.a; d = Math.atan2(Math.sin(d), Math.cos(d)); /* the short way round */
      x.a += d * (o.calm ? 1 : 1 - Math.exp(-dt * 7)); if (Math.abs(d) < .004) x.a = x.to; x.b.root.quaternion.copy(x.was).multiply(x.was.clone().setFromAxisAngle({ x: 0, y: 1, z: 0 }, x.a)); if (!x.on && !x.a) turns.splice(i, 1); }
  }
  function card(e, label){ f.show(e, { label: label }); }
  function make(h){ var d = document.createElement("div"); d.className = "jb"; d.innerHTML = h; d.addEventListener("click", pressed); return d; }
  function shell(n){ return '<span class="jb-p">' + TPShells.icon() + "<b>" + n + "</b></span>"; }
  function stamped(n, name, words, got){ document.dispatchEvent(new CustomEvent("tp-win", { detail: { much: n ? 1 : 2 } }));
    var g = body(n); if (g && g.glad) g.glad(); if (!f || !f.open) talk(n); view = "stamp"; card(make('<div class="jb-end"><p class="jb-thx">' + esc(words) + '</p><div class="jb-c done"><p>' + esc(name) + "</p>" + (got ? shell(got) : "") + '<i class="jb-stamp">' + svg(IC.tick) + "<b>" + esc(t("done")) + "</b></i></div></div>"), name); o.play("correct"); setTimeout(function(){ if (!dead) o.play("shell"); }, 420); var F = f; clearTimeout(hold_); hold_ = setTimeout(function(){ if (F === f && view === "stamp") F.leave(); }, 4600);
  }
  /* the blue button at a job's place */
  function act(k, n){
    var x = C.of(k), s = mine().on[k], p = x && C.step(x.id, s); if (!p) return; var S = spot(n, x.day), man = S && S.who ? n : "";
    if (p.act === "verse") return letter(k); if (p.act === "read") return reads(k, n);
    if (p.act === "fish"){ if (TPShells.bag().n < 3){ near.say(t("fishShort"), { rank: 2 }); return; } return finish(k, man, l(p.say), { fish: 3 }); }
    var warm = x.id === "bread" && p.carry && now() - s.t < 240000, over = C.did(x.id, s, n, now()); if (over && over.over) return finish(k, man, (warm ? t("warm") + " " : "") + l(p.less && s.g.spill ? p.less : p.say || W.thanks)); o.play("shell"); advance(k, n); if (p.say && over && over.next && (man || n === "kite")){ talk(man).say(l(p.say), [{ word: t("got"), main: true }]); }
  }
  /* the faded letter: a verse with words missing, said with the postie; the same one is read out to whoever gets it */
  function letter(k){
    var s = mine(), key = (s.verse || {})[k]; if (!key){ key = TPVerses.next([]); s.verse = {}; s.verse[k] = key; kept(s); }
    var F = talk("postie"), ok_ = false; TPWorld.recite({ keys: [key], hide: 25, f: F, title: function(at){ return t(at === "done" ? "mended" : at === "miss" ? "missed" : "mend"); }, right: function(tr){ ok_ = true; var q = mine(); q.tr = tr; kept(q); advance(k, "postie"); return ""; }, done: function(){ if (ok_ && !f) near.say(t("next", { x: wordsOf(k) }), { of: "job", rank: 2, ms: 4200 }); } });
  }
  function reads(k, n){ var key = (mine().verse || {})[k], go = function(v){ finish(k, n, (v ? (/["“”]/.test(v) ? v /* it has its own quotation marks */ : t("reads", { v: v })) + " " : "") + t("glad")); }; if (!key || !root.TPReview) return go(""); TPReview.loadText(mine().tr || (ko() ? "korean" : "niv2011")).then(function(T){ var v = TPReview.verseText(T, key); go(v && v.length < 260 ? v : ""); }, function(){ go(""); }); }

  /* what the world tells */
  function saw(what, x){
    if (dead) return; var s = mine(); Object.keys(s.on).forEach(function(k){ var q = C.of(k), p = C.step(q.id, s.on[k]); if (!p || p.see !== what) return; var place = ""; if (p.close){ place = close(p, s.on[k], q); if (!place) return; } if (what === "skip" && !(x && x.n >= 5)) return; if (what === "bag") return; if (what === "photo" && x && x.pic) hang(x.pic); var g = p.each && body(place), r = advance(k, what, place); if (g){ if (g.hello) g.hello(); if (g.glad) g.glad(); } if (r && r.over) finish(k, "", l(p.say || W.thanks)); });
    var part = { verse: "verse", feel: "wave", choose: "choose", fish: "fish", place: "place", hello: "hello" }[what]; if (part) first(part);
  }
  function close(p, s, q){ var m = V.G.me, b = "", d = p.close; if (m) p.at.forEach(function(n){ if (s.g && s.g[n]) return; var a = spot(n, q.day), e = a ? Math.hypot(a.at[0] - m.x, a.at[1] - m.z) : 99; if (e < d){ d = e; b = n; } }); return b; }
  /* the picture for one's own board: small, on this device, sent nowhere */
  function hung(v){ var k = "tp_board_pic|" + who(); try { if (v) localStorage.setItem(k, v); return localStorage.getItem(k) || ""; } catch(e){ return ""; } }
  function hang(pic){ try { var c = document.createElement("canvas"), w = 420, h = 280, k = Math.max(w / pic.width, h / pic.height); c.width = w; c.height = h; c.getContext("2d").drawImage(pic, (w - pic.width * k) / 2, (h - pic.height * k) * .46, pic.width * k, pic.height * k); hung(c.toDataURL("image/jpeg", .82)); } catch(e){ console.warn("picture", e); } }
  /* a bucket: whoever comes down hard spills a little. Two splashes at most, it never runs dry */
  function splash(){ var s = mine(); Object.keys(s.on).forEach(function(k){ var p = C.step(C.of(k).id, s.on[k]); if (!p || !p.spill || (s.on[k].g.spill || 0) > 1 || holding !== p.carry) return; change(function(q){ q.on[k].g.spill = (q.on[k].g.spill || 0) + 1; }); o.play("rideSplash"); near.say(t("spilt"), { of: "job", rank: 2, ms: 3400 }); }); }
  /* a round of a game is played on its own page: whoever comes back has more rounds in the account's day than when the job was taken */
  function rounds(){ var d = (TPShells.house() || {}).day || {}; return d.k === board().day ? (d.solo || 0) + (d.tog || 0) : 0; }
  function played(){ var s = mine(), n = rounds(), P_ = root.TPShellsCore && TPShellsCore.P || {}; Object.keys(s.on).forEach(function(k){ var x = C.of(k), p = C.step(x.id, s.on[k]); if (!p || p.see !== "round") return; var was = s.on[k].r === undefined ? n : s.on[k].d === board().day ? s.on[k].r : 0; if (n > was || n >= (P_.soloDay || 99) + (P_.togDay || 99)) saw("round"); }); }
  function first(part){ var B = board().house; if (!mine().firstOn || (B.first || {})[part] || (B.done || {}).first) return; TPShells.road({ id: "first", s: part }).then(function(r){ if (!r) return; line = null; var n = Object.keys((r.h.jobs || {}).first || {}).length; if (n > 5) setTimeout(function(){ if (!dead && !f && !busy()) stamped("", l(C.ROAD.first.name), t("whole"), r.parts.reduce(function(a, q){ return a + q.n; }, 0)); else near.say(t("whole"), { rank: 2, ms: 4200 }); }, 900); else near.say(t("stepOk", { n: n }), { of: "job", rank: 2, ms: 3400 }); sync(); }); }
  function onSaid(e){ if (WK) WK.said((e.detail || {}).keys || []); var ch = {}; ((e.detail || {}).keys || []).forEach(function(k){ ch[+String(k).split(":")[0]] = 1; }); Object.keys(ch).forEach(function(c){ if (!(Math.floor((board().house.ch || 0) / Math.pow(2, c - 1)) % 2)) TPShells.road({ id: "verses", c: +c }); }); saw("verse"); }
  function onDid(e){ var d = e.detail || {}; saw(d.what, d); }
  document.addEventListener("tp-said", onSaid); document.addEventListener("tp-did", onDid);
  function busy(){ return !!(root.TPFloat && TPFloat.now || X.card); }

  /* ── the board's window ── */
  function face(j, more){ var s = spot(j.by) || { face: j.by === "guide" ? "assets/square/guide.webp" : pic(j.by === "mountain" ? "lake" : j.by) }; return '<img src="' + s.face + '" alt="" width="50" height="50">'; }
  function rowJob(k, isNew){
    var x = C.of(k), j = x.job, s = mine().on[k], done = paid(x.day, x.id), B = board(); return '<button type="button" class="jb-c ' + ({ errand: "b", fun: "g" }[j.kind] || "") + (done ? " done" : s ? " on" : "") + '" data-jb="card" data-k="' + k + '">' + face(j) + "<p>" + esc(l(j.name)) + "<small>" + esc(done ? l(j.what) : s ? wordsOf(k) : l(j.what)) + "</small></p>" + (done ? '<i class="jb-stamp">' + svg(IC.tick) + "<b>" + esc(t("done")) + "</b></i>" : shell(B.pays.job)) + (isNew && !done && !s ? '<em class="jb-new">' + esc(t("fresh")) + "</em>" : x.day < B.day ? '<em class="jb-new old">' + esc(t("from")) + "</em>" : "") + "</button>"; }
  function bar(n, of){ return '<span class="jb-bar"><i style="width:' + (100 * n / of).toFixed(1) + '%"></i></span>'; }
  function roadRows(){
    var B = board(), h = B.house, d = h.done || {}, out = "", n; if (!d.first){ n = Object.keys(h.first || {}).length; out += row("first", l(C.ROAD.first.what), n, 6, B.pays.first); } if (!d.pages){ n = root.TPWorld ? TPWorld.pages().length : 0; out += row("pages", t("pagesN", { n: n }), n, 13, B.pays.pages); }
    if (!d.verses){ n = bits(h.ch); out += row("verses", t("chapters", { n: n }), n, 22, B.pays.verses); } return out;
    function row(id, small, a, of, pay){ return '<button type="button" class="jb-c g" data-jb="card" data-k="' + id + '">' + face(C.ROAD[id]) + "<p>" + esc(l(C.ROAD[id].name)) + "<small>" + esc(small) + "</small>" + bar(a, of) + "</p>" + shell(pay) + "</button>"; }
  }
  function bits(v){ var n = 0; for (var i = 0; i < 22; i++) n += Math.floor((v || 0) / Math.pow(2, i)) % 2; return n; }
  function head(words, back){ return '<div class="jb-top">' + (back ? '<button type="button" class="jb-i" data-jb="list" aria-label="' + esc(l(TPScreen.W.back)) + '">' + RRG.ic("left") + "</button>" : "") + "<h2>" + esc(words) + '</h2><button type="button" class="jb-i" data-jb="x" aria-label="' + esc(RRG.t("common.close")) + '">' + RRG.ic("x") + "</button></div>"; }
  function list(isNew){ var B = board(), s = mine(), old = Object.keys(s.on).filter(function(k){ return C.of(k).day < B.day; }); view = "list"; list.fresh = isNew; card(make(head(t("board")) + '<div class="jb-in"><h3>' + esc(t("today")) + "</h3>" + old.concat(C.today(B.day).map(function(id){ return C.key(B.day, id); })).map(function(k){ return rowJob(k, isNew); }).join("") + (hung() ? '<figure class="jb-pic"><img src="' + hung() + '" alt="' + esc(t("pic")) + '"></figure>' : "") + (WK ? WK.rows() : "") + (roadRows() ? "<h3>" + esc(t("road")) + "</h3>" + roadRows() : "") + "</div>"), t("board")); }
  var pick = "";
  function wayRow(n, day, on){ var s = spot(n, day), m = V.G.me; if (!s) return ""; return '<button type="button" class="jb-w" data-jb="where" data-n="' + n + '" aria-pressed="' + on + '">' + (s.face ? '<img src="' + s.face + '" alt="" width="42" height="42">' : "<i>" + svg(s.icon) + "</i>") + "<span>" + esc(s.name) + "</span><b>" + (m ? esc(metres(Math.hypot(s.at[0] - m.x, s.at[1] - m.z))) : "") + "</b></button>"; }
  function choose(L, day, one){ if (L.indexOf(pick) < 0) pick = nearest(L, day); return L.length > 1 || one ? '<div class="jb-ways">' + L.map(function(n){ return wayRow(n, day, n === pick); }).join("") + "</div>" : ""; }
  function detail(k){
    var x = C.of(k), B = board(), s = mine(), w = s.way && s.way.k === k, h = "", foot = "", big = function(a, words, main){ return '<button type="button" class="' + (main ? "primary" : "") + '" data-jb="' + a + '" data-k="' + k + '">' + words + "</button>"; }; view = "card:" + k;
    if (x){ var j = x.job, on = s.on[k], done = paid(x.day, x.id), p = on && C.step(x.id, on), L = on ? C.left(x.id, on) : [];
      h = '<div class="jb-say">' + face(j) + "<p>" + esc(l(j.why)) + "</p></div>"; if (done) h += '<div class="jb-c done"><p>' + esc(l(j.what)) + '</p><i class="jb-stamp">' + svg(IC.tick) + "<b>" + esc(t("done")) + "</b></i></div>"; else h += '<ol class="jb-steps">' + j.steps.map(function(q, i){ var a = on ? on.i : -1; return '<li class="' + (i < a ? "ok" : i === a ? "now" : "") + '">' + (i < a ? svg(IC.tick) : "") + "<span>" + esc(i === a ? wordsOf(k) : l(q.tell)) + "</span></li>"; }).join("") + "</ol>";
      if (on && L.length > 1) h += "<h3>" + esc(t("where")) + "</h3>" + choose(L, x.day); else pick = L[0] || "";
      foot = done ? "" : on ? big("put", esc(t("put"))) + (w && (s.way.a || nearest(L, x.day)) === pick || w && L.length < 2 /* led to the nearest counts too */ ? big("off", esc(t("off"))) : big("lead", esc(t("way")), true)) : big("take", "<span>" + esc(t("take")) + "</span>" + shell(B.pays.job), true); return card(make(head(l(j.name), true) + '<div class="jb-in">' + h + "</div>" + (foot ? '<div class="jb-foot">' + foot + "</div>" : "")), l(j.name)); }
    var R = C.ROAD[k], T = targets(k); h = '<div class="jb-say">' + face(R) + "<p>" + esc(l(R.why)) + "</p></div>";
    if (k === "first"){ var F = B.house.first || {}; h += '<ol class="jb-steps six">' + C.FIRST.map(function(q){ return '<li class="' + (F[q] ? "ok" : "") + '">' + (F[q] ? svg(IC.tick) : "") + "<span>" + esc(l(R.parts[q][0])) + "</span></li>"; }).join("") + '</ol><p class="jb-small">' + esc(t("each", { n: B.pays.step, m: B.pays.first })) + "</p>"; if (!s.firstOn) foot = big("begin", "<span>" + esc(t("take")) + "</span>", true); else if (T.length){ h += "<h3>" + esc(t("where")) + "</h3>" + choose(T, 0, true); foot = w && s.way.a === pick ? big("off", esc(t("off"))) : big("lead", esc(t("way")), true); } }
    else if (k === "pages"){ var n = root.TPWorld ? TPWorld.pages().length : 0; h += '<p class="jb-n">' + esc(t("pagesN", { n: n })) + "</p>" + bar(n, 13) + '<p class="jb-small">' + esc(n > 12 ? t("hall") : T.length > 1 ? t("pagesM", { n: T.length }) : t(T.length ? "pages1" : "pages0")) + "</p>"; if (T.length){ h += choose(T, 0, true); foot = w && s.way.a === pick ? big("off", esc(t("off"))) : big("lead", esc(t("way")), true); } }
    else h += '<div class="jb-22">' + Array.from({ length: 22 }, function(_, i){ var y = Math.floor((B.house.ch || 0) / Math.pow(2, i)) % 2; return '<i class="' + (y ? "ok" : "") + '">' + (i + 1) + "</i>"; }).join("") + '</div><p class="jb-small">' + esc(l(R.what)) + "</p>";
    card(make(head(l(R.name), true) + '<div class="jb-in">' + h + "</div>" + (foot ? '<div class="jb-foot">' + foot + "</div>" : "")), l(R.name));
  }
  function pressed(e){
    if (WK && e.target.closest("[data-wk]")) return WK.pressed(e); var b = e.target.closest("[data-jb]"), a = b && b.getAttribute("data-jb"), k = b && b.getAttribute("data-k"); if (!b){ if (view === "stamp" && f) f.leave(); return; } o.play("tap");
    if (a === "x") f.leave(); else if (a === "list") backs(list.fresh); else if (a === "card"){ pick = (mine().way || {}).k === k ? mine().way.a : ""; detail(k); }
    else if (a === "where"){ pick = b.getAttribute("data-n"); var y = b.closest(".jb-in").scrollTop, k_ = view.slice(5); detail(k_); var box = f && f.el.querySelector(".jb-in"); if (box) box.scrollTop = y; }
    else if (a === "take"){ take(k); var L = targets(k); if (L.length > 1){ pick = nearest(L, C.of(k).day); detail(k); } else if (L[0] === "postie" && near.now){ f.leave(); } else f.leave(); }
    else if (a === "begin"){ change(function(s){ s.firstOn = true; }); saw("hello"); pick = ""; setTimeout(function(){ if (f && view === "card:first") detail("first"); }, 350); }
    else if (a === "lead"){ lead(k, pick); f.leave(); } else if (a === "off"){ lead(""); f.leave(); } else if (a === "put"){ change(function(s){ delete s.on[k]; if (s.way && s.way.k === k) s.way = null; }); list(false); }
  }
  function look(){ var n = fresh(); talk("board", { high: 1.5, tall: 2.75, near: 6, angle: function(a){ return turned(BOARD[2] + .1 - a); } /* from before it, between the two of us */, back: function(){ return backs(list.fresh); } }); if (WK) WK.seen(); if (n || (mine().way || {}).k === "board") change(function(s){ s.seen = board().day; if (s.way && s.way.k === "board") s.way = null; }); list(n); }
  function mineToo(){ talk("", { back: function(){ return backs(false); } }); list(false); }
  function backs(fresh){ if (view === "week:who") WK.detail(); else if (!view.indexOf("card:") || /^week:(?!whole|read)/.test(view)) list(fresh); else return false; return true; }

  function turned(a){ return Math.atan2(Math.sin(a), Math.cos(a)); }
  /* ── the postie ── */
  function hello(){
    var F, new_ = !met(), page = 0; if (new_) rrgPrefSet(MET, true); marked(); F = talk("postie", { angle: function(a){ return a > POSTIE[2] + .3 ? -1.05 : 1.05; } }); saw("hello"); var w = root.TPWorldVoice && TPWorldVoice.say("postie", 1); /* out loud (world-voice.js); the welcome begins with that very word, later it is put first */ var bye = function(){ F.say(t("bye"), [{ word: t("show"), main: true, go: function(){ F.leave(); setTimeout(function(){ if (!dead && !f) toBoard(); }, 320); } }, { word: t("later") }]); };
    var bag = function(then){ o.bag(); F.say(t("bag"), [{ word: t("thanks"), main: true, go: then }]); };
    var J = !new_ && asked("postie"), ask; if (J && J.say(F, function(){ return [{ word: t("ask"), go: function(){ ask(); } }]; })) w = null;
    if (new_) return F.say(t("first"), [{ word: t("round"), main: true, go: function(){ if (P) P.glad(); change(function(s){ s.firstOn = true; }); saw("hello"); bag(bye); } }, { word: t("alone"), go: function(){ bag(bye); } }]);
    ask = function(){ var L = TOPICS.slice(page * 2, page * 2 + 2); F.say((w ? l(w.words) + " " : "") + t("back"), L.map(function(q){ return { word: l(q.q), go: function(){ F.say(l(q.a), (q.to && spot(q.to) ? [{ word: t("way"), main: true, go: function(){ lead("go:" + q.to); F.leave(); } }] : []).concat({ word: t("got"), go: ask })); } }; }).concat({ word: t("more"), go: function(){ page = (page + 1) % Math.ceil(TOPICS.length / 2); ask(); } })); w = null; }; if (!J) ask();
  }
  /* from the postie to the board it is three steps: one is walked there, and it opens */
  function toBoard(){ var a = front(BOARD, BOARD[2] - .85, 2.1) /* beside its left half, the postie at the right: the papers are free */; var put = function(){ var m = V.G.me; if (m && !m.riding && V.G.to && V.map.free(a[0], a[1])) V.G.to(a[0], a[1], BOARD[2] + Math.PI); look(); } /* the postie or a post is in the way: nobody reads the board from behind */; if (V.walk(a[0], a[1], BOARD[2] + Math.PI) === false) return put(); var n = 0; (function there(){ if (dead || f) return; var m = V.G.me; var d = m ? Math.hypot(m.x - a[0], m.z - a[1]) : 0; if (m && d < .5) return look();
    if (m && (!m.going && n > 3 || n > 16)) return put(); if (n++ < 30) setTimeout(there, 160); })(); }
  function marked(){ if (P) P.mark(!met()); TPMet.told(); if (met()){ if (sign){ var s = sign; sign = null; s.classList.remove("on"); setTimeout(function(){ s.remove(); }, 400); } if (o.met) o.met(); } }
  var py = V.map.height(POSTIE[0], POSTIE[1]);
  import("./guide3d.js" + o.v).then(function(D){ return D.guide({ who: "postie", light: V.light, calm: o.calm, shadows: !V.light, now: now() / 1000 }); }).then(function(m){ if (dead) return m.dispose(); P = m; if (root.TPWorldVoice) TPWorldVoice.ready("postie"); V.S.add(P.root); V.ground.put(P.root, POSTIE[0], py, POSTIE[1], POSTIE[2]); V.shadow(P.root, { foot: [.8, .75], high: 1.4, tap: "postie" }); V.map.block(POSTIE[0], POSTIE[1], .5); marked(); }).catch(function(e){ console.warn("postie", e); });
  import("./jobs3d.js" + o.v).then(function(D){ if (dead) return; D3 = D; light = D.light(V); return D.mark(V, BOARD, o); }).then(function(m){ if (!m) return; if (dead) return m.end(); mark = m; sync(); return D3.marks(V, o); }).then(function(m){ if (!m) return; if (dead) return m.end(); marks = m; signs(); }).catch(function(e){ console.warn("jobs3d", e); });
  /* the board itself is painted with the village (village-painted.js); here it only stands in the way, as high as its roof */
  [-1, -.5, 0, .5, 1].forEach(function(i){ V.map.block(BOARD[0] + Math.cos(BOARD[2]) * i, BOARD[1] - Math.sin(BOARD[2]) * i, .42, 2.62); });

  /* ── buttons ── what can be done here is told to near.js anew whenever something changes */
  var added = [];
  function off(){ return !!(o.riding && o.riding()); }
  function roof(a){ var h = V.map.height(a[0], a[1]), G = V.moves && V.moves.G, b = G && G.above ? G.above(a[0], a[1]) : -99; return Math.max(h, isFinite(b) ? b : h); }
  function sync(){
    if (dead || !root.TPShells) return; played(); added.forEach(function(id){ near.drop(id); }); added = []; var s = mine(); Object.keys(s.on).forEach(function(k){ var x = C.of(k), p = C.step(x.id, s.on[k]); if (!p || !p.go) return; C.left(x.id, s.on[k]).forEach(function(n){ var q = spot(n, x.day); if (!q) return; var id = "job:" + k + ":" + n; added.push(id); near.add({ id: id, at: q.real || q.at, r: q.who ? 2.9 : q.up ? 3.4 : 2.6, first: true, air: q.up, icon: { letter: IC.letter, express: IC.letter, doors: IC.letter, bread: IC.bread, bucket: IC.water, kite: IC.kite }[x.id] || "chat", word: p.go, when: p.when, can: function(){ return !off() && !f && (!q.up || V.G.me.y > roof(q.real) - 2.4); }, go: function(){ act(k, n); } }); }); });
    if (WK) WK.places().forEach(function(p){ var q = spot(p.n); if (!q) return; added.push("job:week"); near.add({ id: "job:week", at: q.at, r: q.who ? 2.9 : 2.6, first: true, icon: p.icon, word: p.word, can: function(){ return !off() && !f; }, go: function(){ WK.act(p.n); } }); });
    offers = reckoned(); signs(); if (mark) mark.show(fresh()); line = null; if (X.card === "bag") X.paint();
  }
  near.add({ id: "postie", at: [POSTIE[0], POSTIE[1]], r: REACH, icon: "chat", get word(){ return met() && asked("postie") ? W.help : W.hello; }, who: W.who, can: function(){ return !off(); }, go: hello });
  near.add({ id: "board", at: front(BOARD, BOARD[2], .5), r: 2.5, icon: IC.board, word: W.look, can: function(){ return !off() && (met() || o.alone() /* the postie first */); }, go: toBoard /* a step or two to where it is read from: from the side a bench or a stall stood in the picture */ });
  X.row({ id: "jobs", icon: IC.board, word: W.mine, at: 6, gone: function(){ return !met() && !Object.keys(mine().on).length; }, side: function(){ var n = Object.keys(mine().on).length + (WK && WK.on() ? 1 : 0); return n ? String(n) : ""; }, go: mineToo });

  /* ── the way there ── */
  var line = null, lineAt = null, N = null, NL = -1, lastT = 1, slid = null, hinted = "", pearl = "";
  function metres(d){ return t("far", { n: d < 95 ? Math.max(5, Math.round(d / 5) * 5) : Math.round(d / 10) * 10 }); }
  function roads(){ var B = V.beyond, L = B && B.lands ? Object.keys(B.lands) : [], n = B && B.ready ? L.length + 1 : 0; if (N && n === NL) return N; NL = n; var A = C.VILLAGE.slice(); if (B && B.field && B.field.w) A = A.concat([B.field.w.way, B.field.w.road].filter(Boolean)); L.forEach(function(k){ var w = B.lands[k].w || {}; A = A.concat([w.road].concat(w.ways || []).filter(function(q){ return q && q.length > 1; })); }); return N = C.net(A); }
  function reckon(){ var a = aim(), m = V.there ? V.there(V.G.me) : V.G.me; if (!a || !m){ line = null; return a; } if (!line || line.k !== a.k + a.n || !lineAt || Math.hypot(m.x - lineAt[0], m.z - lineAt[1]) > 3){ lineAt = [m.x, m.z]; var L = C.way(roads(), lineAt, a.s.at, Math.hypot(a.s.at[0], a.s.at[1]) > 150 ? 6 : 0) /* far out one keeps to the road: across lies the sea, or a slope */; line = { k: a.k + a.n, L: L, long: C.long(L), next: null }; line.next = C.ahead(L, 62); } return a; }
  function carries(){ if (WK && WK.carrying()) return "letter"; var s = mine(), k = s.way && s.on[s.way.k] ? s.way.k : Object.keys(s.on)[0]; var all = [k].concat(Object.keys(s.on)); for (var i = 0; i < all.length; i++){ var x = C.of(all[i]), p = x && s.on[all[i]] && C.step(x.id, s.on[all[i]]); if (p && p.carry) return p.carry; } return ""; }
  function step(dt){
    if (dead) return; if (turns.length) turning(dt); if (WK) WK.step(dt); if (P){ P._t = (P._t || 0) + dt; var m = V.G.me, d = m ? Math.hypot(m.x - POSTIE[0], m.z - POSTIE[1]) : 99, p = null; P.root.visible = d < (V.spying ? 240 : 80) /* farther off the round ground hides them */; if (d < 7){ p = step.p = step.p || P.root.position.clone(); V.ground.show(m.x, m.y + 1.2, m.z, p); } if (d < 45 || P._t > .1){ P.look(p); P.update(P._t); P._t = 0; } }
    if (mark) mark.step(dt, V.G.me); if (marks){ marks.step(dt, V.G.me, !!(root.TPFloat && TPFloat.now)); } lastT += dt; var me = V.G.me; if (!me) return;
    if (light) light.step(dt, me.x, me.z, V.time < .5);
    if (found) found.step(dt);
    if (held){ var free = !me.riding && !me.act && !me.wet && !me.aboard && !(me.mv && me.mv.s && !/^(ground|air|skid)$/.test(me.mv.s.mode)); held.step(free); }
    /* down the slide, from its top to its end */
    var md = me.mv && me.mv.s ? me.mv.s.mode : ""; if (md === "chute" && root.TPSlide){ var q = TPSlide.near(me.x, me.z), u = q ? q.u : 0; if (!slid) slid = { a: u, b: u }; slid.b = Math.max(slid.b, u); } else if (slid && md === "ground"){ if (slid.a < 45 && slid.b > 300) saw("slide"); slid = null; }
    if (lastT < .4) return; lastT = 0; call(); if (spots_ !== (spots_ = Object.keys(offers).filter(function(n){ return spot(n); }).join() + board().day)) sync(); /* another day, or another land has come */ var a = reckon(), w = carries(); if (light) light.to(line && a ? line.next[0] : 0, line && a ? line.next[1] : 0, !!a && !(a.p && a.p.rough && line.long < a.p.rough));
    /* the lost kite, for whoever is looking for it */ var lost = Object.keys(mine().on).filter(function(k){ var p = C.step(C.of(k).id, st.on[k]); return p && p.at[0] === "kite"; })[0] || ""; if (lost !== foundOf){ foundOf = lost; if (found){ found.end(); found = null; } if (lost && D3){ var K_ = spot("kite", C.of(lost).day).real; D3.prop(V, "kite", K_[0], roof(K_), K_[1], { calm: o.calm }).then(function(h){ if (dead || foundOf !== lost) return h.end(); found = h; }).catch(function(e){ console.warn("kite", e); }); } }
    if (w !== holding){ holding = w; if (held){ held.end(); held = null; } if (w && D3) D3.carry(w, me.w, { light: V.light, shadows: !V.light }).then(function(h){ if (dead || holding !== w) return h.end(); held = h; }).catch(function(e){ console.warn("carry", e); }); }
    if (held && held.of !== me.w){ if (held.of){ holding = ""; held = null; } else held.of = me.w; }
    /* fish in the bag; pages at the hall's doors; a place reached */
    bags(); var s = mine();
    if (s.firstOn){ if (TPShells.world().all > 0) first("fish"); if (Math.abs(me.x) + Math.abs(me.z) > 130){ var S = o.places().shops, L = S ? S.spots() : {}; for (var n in L) if (Math.hypot(L[n][0] - me.x, L[n][1] - me.z) < 34){ first("place"); break; } } }
    if ((root.TPWorld ? TPWorld.pages() : []).length > 12 && !(board().house.done || {}).pages){ var H = spot("hall"); if (H && Math.hypot(H.at[0] - me.x, H.at[1] - me.z) < 7 && !step.hall){ step.hall = 1; TPShells.road({ id: "pages" }).then(function(r){ if (r) stamped("", l(C.ROAD.pages.name), t("pagesN", { n: 13 }), r.got); }); } }
    if (s.way && /^go:/.test(s.way.k) && a && Math.hypot(a.s.at[0] - me.x, a.s.at[1] - me.z) < 4 || s.way && s.way.k === "first" && !targets("first").length) lead("");
    if (a && a.p && a.p.rough && line.long < a.p.rough && hinted !== a.k){ hinted = a.k; near.say(t("here"), { of: "job", rank: 2, ms: 3400 }); }
  }
  if (root.TPCallOut) root.TPCallOut({ V: V, host: o.host });
  V.also.push(step);
  /* what floats in the picture: the postie's sign until one has said hello, and the way's */
  var sign = null, pin = null, v = null, was = "";
  function draw(wide, high, box, busy, room){
    var me = V.G.me; if (!me) return; v = v || V.cam.position.clone();
    if (P && !met()){ if (!sign){ sign = document.createElement("div"); sign.className = "gd-sign"; sign.innerHTML = "<span></span>"; box.appendChild(sign); } var tx = t("hey"); if (sign.firstChild.textContent !== tx) sign.firstChild.textContent = tx; V.ground.show(POSTIE[0], py + 2.10, POSTIE[1], v); var far = v.distanceTo(V.cam.position); v.project(V.cam); var x = (v.x + 1) / 2 * wide, yy = (1 - v.y) / 2 * high, on = v.z < 1 && Math.abs(v.x) < .98 && yy > -80 && yy < high && far < 40 && !busy; yy = Math.max(104, yy); if (on && sign._x !== sign.firstChild.textContent + wide){ sign._x = sign.firstChild.textContent + wide; sign._w = sign.offsetWidth; sign._h = sign.offsetHeight; } var k = Math.max(.82, Math.min(1, 13 / far)), at = on && (room ? room("jobs", x, yy + 12 * k /* its tail */, sign._w * k, (sign._h + 17) * k /* and its little hop */) : [x, yy + 12 * k]); on = !!at; sign.classList.toggle("on", on); if (on) sign.style.transform = "translate(" + at[0].toFixed(1) + "px," + (at[1] - 12 * k).toFixed(1) + "px) translate(-50%,-100%) scale(" + k.toFixed(3) + ")"; }
    var a = busy || !line || V.inHall /* indoors nothing points the way */ ? null : aim(), d = a ? Math.hypot(a.s.at[0] - me.x, a.s.at[1] - me.z) : 0, show = !!a && d > 4.5 && !(a.p && a.p.rough && line.long < a.p.rough); if (!show){ if (pin && pin._on){ pin._on = false; pin.classList.remove("on"); } return; }
    if (!pin){ pin = document.createElement("div"); pin.className = "wm"; pin.setAttribute("aria-hidden", "true"); pin.innerHTML = '<span class="wm-pin"><i></i><em></em></span><b></b>'; box.appendChild(pin); }
    var at = d < 66 ? a.s.at : light && light.at || line.next, top = d < 66 ? 2.7 : 5.4, words = a.s.name + " · " + metres(line.long), k = a.n + words; if (k !== was){ was = k; pin.lastChild.textContent = words; pin.querySelector("i").innerHTML = a.s.face ? '<img src="' + a.s.face + '" alt="">' : svg(a.s.icon); pin._w = 0; }
    if (!pin._w) pin._w = pin.offsetWidth; V.ground.show(at[0], V.map.height(at[0], at[1]) + top, at[1], v); v.project(V.cam); var behind = v.z > 1, px = (v.x + 1) / 2 * wide, y_ = (1 - v.y) / 2 * high; if (behind){ px = wide - px < wide / 2 ? -wide : wide * 2; y_ = high * .42; } /* behind me: at the side one turns to, never over myself */ var mx = Math.max(40, pin._w / 2 + 10), T_ = 128, B_ = high * .60, out = behind || px < mx || px > wide - mx || y_ < T_ || y_ > B_, cx = wide / 2, cy = high * .40;
    if (out){ var dx = px - cx, dy = y_ - cy, q = Math.min(dx ? (wide / 2 - mx) / Math.abs(dx) : 9, dy ? (dy > 0 ? B_ - cy : cy - T_) / Math.abs(dy) : 9); if (!behind && y_ < T_ && px > mx && px < wide - mx){ y_ = T_; out = false; } else { px = cx + dx * q; y_ = cy + dy * q; pin.style.setProperty("--to", Math.atan2(dy, dx).toFixed(2) + "rad"); } }
    var c_ = o.corner && o.corner(); /* never over the round map */ if (c_ && px - pin._w / 2 < c_[0] && y_ - 92 < c_[1]){ if (high < 480) px = c_[0] + pin._w / 2 + 14; else y_ = c_[1] + 98; }
    pin.classList.toggle("edge", out); if (!pin._on){ pin._on = true; pin.classList.add("on"); } pin.style.transform = "translate(" + px.toFixed(1) + "px," + y_.toFixed(1) + "px) translate(-50%,-100%)";
  }
  /* for the round map and the big one (world-map.js, way-lead.js): every accepted job, and what of the long road one is led to, each with the one place it would go to just now */
  var HUES = ["#8A4FBF", "#1E8E5A", "#C4622D"];
  function all(){
    var s = mine(), L = Object.keys(s.on).sort(), w = s.way; if (w && !s.on[w.k]) L.push(w.k); return L.map(function(k, i){
      var x = C.of(k), T = targets(k); if (!T.length) return null; var n = w && w.k === k && T.indexOf(w.a) >= 0 ? w.a : nearest(T, x && x.day), q = spot(n, x && x.day), p = x ? C.step(x.id, s.on[k]) : null; if (!q) return null;
      return { id: k, at: q.at, name: x ? x.job.name : C.ROAD[k] ? C.ROAD[k].name : q.name, what: x ? wordsOf(k) : C.ROAD[k] ? q.name : "", face: q.face || "", icon: q.icon || "", color: HUES[i % 3], around: p && p.rough || 0 };
    }).filter(Boolean);
  }
  /* the job of the week, with friends (jobs-week.js) */
  var WK = root.TPJobsWeek ? root.TPJobsWeek(o, { V: V, near: near, l: l, t: t, esc: esc, svg: svg, IC: IC, card: card, make: make, head: head, bar: bar, shell: shell, face: face, spot: spot, talk: talk, stamped: stamped, lead: lead, change: change, sync: sync, busy: busy, open: function(){ return f; }, state: function(){ return st || mine(); }, leads: function(k){ return !!(mine().way && mine().way.k === k); }, view: function(v){ if (v) view = v; return view; }, light: function(){ return D3 && D3.light(V); } }) : null;
  TPShells.onChange(function(){ if (!dead) sync(); }); function again(){ if (dead) return; was = ""; sync(); if (f && view === "list") list(list.fresh); else if (f && !view.indexOf("card:")) detail(view.slice(5)); else if (f && /^week:(who|whole|read)$/.test(view)) f.leave(); else if (f && !view.indexOf("week:")) WK.detail(); else if (f && view === "stamp") f.leave(); } document.addEventListener("tp-lang-change", again);
  sync();
  var J = here = { week: WK, /* who has a job for me just now, and how it is said and taken on */ get offers(){ return offers; }, asked: asked, says: says, get marks(){ return marks; }, met: met, marked: marked, saw: saw, draw: draw, all: all, board: { at: BOARD, get name(){ return t("board"); }, get face(){ return pic("postie"); }, get fresh(){ return fresh(); } }, hello: hello, look: look, mine: mineToo, toBoard: toBoard, core: C, get state(){ return mine(); }, aim: aim, get line(){ return line; }, take: take, act: act, splash: splash, lead: lead, carries: carries, spot: spot, get open(){ return f; }, made: function(){ return P; }, get light(){ return light; }, get held(){ return held; }, get holds(){ return holding; },
    tap: function(id){ if (id !== "postie") return false; if (near.has("postie")) hello(); else { var a = front(POSTIE, POSTIE[2], 1.7); V.walk(a[0], a[1], POSTIE[2] + Math.PI); } return true; },
    end: function(){ dead = true; here = null; TPMet.drop("postie"); if (f) f.end(); clearTimeout(hold_); document.removeEventListener("tp-said", onSaid); document.removeEventListener("tp-did", onDid); document.removeEventListener("tp-lang-change", again); var i = V.also.indexOf(step); if (i >= 0) V.also.splice(i, 1); ["postie", "board"].concat(added).forEach(function(id){ near.drop(id); }); if (sign) sign.remove(); if (pin) pin.remove(); if (held) held.end(); if (found) found.end(); if (light) light.end(); if (mark) mark.end(); if (marks) marks.end(); if (V.callOut) V.callOut.end(); if (P) P.dispose(); if (WK) WK.end(); } };
  TPMet.add({ id: "postie", at: [POSTIE[0], POSTIE[1]], name: function(){ return t("who"); }, waits: function(){ return !met(); } });
  return J;
};
root.TPJobs.W = W; root.TPJobs.TOPICS = TOPICS;
})(window);
