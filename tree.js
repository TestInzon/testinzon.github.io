/* tree.js · the village's own tree: the button, the card, the verse one says, and the water
   ─────────────────────────────────────────────────────────────────
   The owner, 28 Dec 2026 (on a call): "there's a plant in the middle that can grow"; "if they recite a verse in front of it, any verse from Revelation waters it, like +1";
   "you can see a chat log of the people who watered it"; "let's do 100% recited"; "they can do the buttons, like clicking down with the buttons. Or they can type it";
   "in order to complete a tree, at least one of each verse in Revelation must be recited"; "once this tree is completed, let's start another one"; "the maximum amount of trees to have is 12".
   One tree for everybody, no ranking: the list says who watered it and with which verse, and nothing adds up who did most.
     const A = TPTree.open({ V, near, host, ver, calm, lang(), clock(), play(name, o), net(), blocked() → { NAME: true }, look(name, character) what they wear, for whoever is here, before: a promise, other files are still being fetched, stands: [[x, z]] who stands there and is nobody, draw(), open(what), walk(), busy() })
       without V the card alone, for a device that shows the village as a picture: A.flat(what) → html
     A.card(what)  the inside of the village's card: "" how it stands, "pick" the chapters, "pick:5" its verses        A.press(what, button)  a press in it
     A.heard(id, line)  somebody else waters ("water|when|verse")      A.changed()  the account, or the place in the village, has changed      A.go()  I walk to it
     A.end()
   The numbers: tree-core.js. The wire: tree-net.js. How it looks: tree3d.js, and the can: tree-can3d.js. The verse's window: world-verse.js (whole: true). */
(function(root){
"use strict";
var AT = [0, -11.4], REACH = 2.1, KINDS = ["#c5295c", "#77c1df", "#f7d147", "#20237a", "#65af48", "#da6a34", "#3b65a2", "#98c6b6", "#721d81", "#d89735", "#48a0e3", "#429457"];
var W = {
  title: ["The village tree", "마을의 나무"], titleN: ["The village tree, number {n}", "마을의 {n}번째 나무"], go: ["Water the tree", "나무에 물 주기"], close: ["Close", "닫기"],
  how: ["Recite a verse of Revelation here, and it gets water. It grows for all of us.", "여기서 계시록 한 구절을 암송하면 나무에 물을 줘요. 모두가 함께 키우는 나무예요."],
  count: ["{n} of {m} verses recited", "{m}구절 중 {n}구절 암송"], countDone: ["Fully grown. Together we recited {m} verses.", "다 자랐어요! 모두 함께 {m}구절을 암송했어요."], fruits: ["{n} of 12 fruits", "열매 12개 중 {n}개"],
  had: ["{n} of all 404 verses said at least once", "전체 404구절 중 {n}구절을 한 번 이상 암송했어요"], hadAll: ["All 404 verses of Revelation said at least once", "계시록 404구절을 모두 한 번 이상 암송했어요"], waits: ["The last fruit ripens when every verse has been said. {n} are missing.", "모든 구절이 암송되면 마지막 열매가 익어요. {n}구절이 남았어요."],
  plan: ["From your study plan", "내 학습 계획에 있는 구절"], pick: ["From the verses you chose", "내가 고른 범위의 구절"], hush: ["Your name isn't shown here, because not everyone may see you.", "모두에게 보이지 않게 해 두어서 내 이름은 여기에 나오지 않아요."], known: ["You know it, and nobody has said it here yet", "이미 외운 구절인데, 여기서는 아직 아무도 암송하지 않았어요"], gone: ["Nobody has said it here yet", "여기서 아직 아무도 암송하지 않았어요"], any: ["One you haven't said today", "오늘 아직 암송하지 않은 구절이에요"],
  sofar: ["{n} of {m} verses so far.", "{m}구절 중 {n}구절까지 왔어요."], sayPlan: ["{r} is in your study plan.", "{r} 말씀은 내 학습 계획에 있어요."], sayPick: ["{r} is one you chose.", "{r} 말씀은 내가 고른 구절이에요."], sayGone: ["Nobody has said {r} here yet.", "{r} 말씀은 아직 아무도 암송하지 않았어요."], sayKnown: ["You know {r}, and nobody has said it here yet.", "{r} 말씀은 이미 외운 구절인데, 아직 아무도 암송하지 않았어요."], sayAny: ["How about {r}?", "{r} 말씀은 어때요?"],
  recite: ["Recite it", "암송하기"], other: ["Another verse", "다른 구절"], choose: ["Choose", "고르기"], back: ["Back", "뒤로"], chapter: ["Chapter {n}", "{n}장"], pickC: ["Which chapter?", "몇 장을 암송할까요?"], pickV: ["Which verse of chapter {n}?", "{n}장 몇 절을 암송할까요?"],
  left: ["{n} missing", "{n}절 남음"], leftNone: ["all said", "모두 암송"], keyNew: ["Not said here yet", "아직 암송되지 않은 구절"], keyMine: ["You said it today", "오늘 내가 암송한 구절"], newV: ["{r}, not said here yet", "{r}, 아직 암송되지 않은 구절"], mineV: ["{r}, you said it today", "{r}, 오늘 암송한 구절"],
  logS: ["Log", "기록"], log: ["Who watered it", "물을 준 사람들"], none: ["Nobody yet. The first drop is yours!", "아직 아무도 없어요. 첫 물을 주세요!"], somebody: ["Somebody", "누군가"], you: ["You", "나"], show: ["Show my name in this list", "이 목록에 내 이름 보이기"],
  guest: ["Without an account you can recite here too, but only the verses of people with an account count for the tree, and only they see who watered it.", "계정이 없어도 여기서 암송할 수 있어요. 나무의 기록에는 계정이 있는 사람의 구절만 더해지고, 누가 물을 줬는지도 계정이 있어야 볼 수 있어요."], join: ["Create an account", "계정 만들기"],
  ask: ["Recite it, and the tree gets water.", "암송하면 나무에 물을 줘요."], done: ["Well recited!", "잘 암송했어요!"], first: ["You are the first to say this verse here! {n} of 404.", "이 구절을 여기서 처음 암송했어요! 404구절 중 {n}구절."], more: ["The tree has now had {n} verses.", "나무가 지금까지 {n}구절을 들었어요."],
  late: ["No connection just now. Your verse is kept here and counts as soon as you're back online.", "지금은 연결이 끊겼어요. 구절을 여기에 남겨 두었다가 다시 연결되면 더할게요."], twice: ["You said this verse here today already, so it waters the tree again tomorrow.", "오늘 이미 이 구절로 물을 줬어요. 내일 다시 이 구절로 물을 줄 수 있어요."], free: ["The tree got water. With an account your verses count for it too.", "나무에 물을 줬어요. 계정을 만들면 내 구절도 기록에 더해져요."],
  far: ["There's no way to it from here.", "여기서는 갈 수 없어요."], load: ["One moment…", "잠시만요…"],
  sprout: ["Look, the seed has sprouted!", "보세요, 씨앗에서 싹이 났어요!"], plant: ["The sprout has become a little plant.", "새싹이 작은 식물이 되었어요."], young: ["It has become a young tree!", "이제 어린 나무가 되었어요!"], bloom: ["The tree is in blossom!", "나무에 꽃이 피었어요!"], book: ["404 verses, as many as Revelation has!", "404구절, 계시록 전체만큼 암송했어요!"], fruit1: ["The first fruit is ripe!", "첫 열매가 익었어요!"], fruit: ["Another fruit is ripe: {n} of 12!", "열매가 또 하나 익었어요. 12개 중 {n}개!"], full: ["The tree is fully grown, with all twelve fruits. We are one!", "나무가 다 자라 열두 열매를 맺었어요. 우리는 하나!"], next: ["A new tree begins: number {n} of 12.", "새 나무가 시작돼요. 12그루 중 {n}번째!"]
};
/* a watering can */
var ICON = "<path d='M6 10.5h8.200l-.9 9H6.900z'/><path d='M6.600 10.5C6.600 5.200 13.6 5.200 13.6 10.5'/><path d='M13.900 14.8L18.600 8.700'/><path d='M16.900 7.300l3.700 2.700'/><path d='M20.800 13.200v1.200M18.800 14.200v1.200'/>";
var PICS = [0, 12, 48, 150, 1000, 4000, 8000, 12000];
function get(path){ return new Promise(function(ok, no){ var e = document.createElement("script"); e.src = path; e.onload = ok; e.onerror = no; document.head.appendChild(e); }); }
function until(f, ms){ return new Promise(function(ok, no){ var n = 0; (function look(){ if (f()) return ok(); if ((n += 60) > ms) return no(Error("not there")); setTimeout(look, 60); })(); }); }
function css(name, ver){ if (document.querySelector('link[href^="' + name + '"]')) return; var e = document.createElement("link"); e.rel = "stylesheet"; e.href = name + ver; document.head.appendChild(e); }
/* the verse's window and what it needs, also fetched for the water (square-water.js): never twice */
function need(ver, before){
  css("world-verse.css", ver); return Promise.resolve(before).catch(function(){}).then(function(){ return [["TPReview", "review.js"], ["TPWorld", "world-verse.js"], ["TPGoals", "goals.js"], ["TPVerses", "verse-source.js"]].reduce(function(p, e){ return p.then(function(){ if (root[e[0]]) return; return document.querySelector('script[src^="' + e[1] + '"]') ? until(function(){ return root[e[0]]; }, 9000) : get(e[1] + ver); }); }, Promise.resolve()); });
}
root.TPTree = { W: W, AT: AT, ICON: ICON, open: function(o){
  var K = root.TPTreeCore, V = o.V, T = null, P = null, dead = false, near = false, shown = -1, showT = 0, showAt = 0, pouring = 0, mine = null, sug = [], sugI = 0, sugFor = "", learned = {}, walking = null, asked = false, viewing = 0, BED = null, reading = false, fresh = true, back = "", A;
  function ko(){ return o.lang() === "ko"; }
  function t(k, x){ return W[k][ko() ? 1 : 0].replace(/\{(\w+)\}/g, function(m, q){ return x && x[q] !== undefined ? x[q] : m; }); }
  function esc(s){ return escapeHTML(String(s == null ? "" : s)); }
  function num(n){ return Number(n).toLocaleString(ko() ? "ko-KR" : "en-AU"); }
  function ref(v){ return RRG.refText("Revelation " + (/:/.test(v) ? v : K.ref(v))); }
  function uid(){ return RRG.user ? RRG.user.uid : ""; }
  function named(on){ try { if (on !== undefined) localStorage.setItem("tp_tree_name", on ? "1" : "0"); return localStorage.getItem("tp_tree_name") !== "0"; } catch(e){ return true; } }
  function who(){ var i = RRG.identity() || {}; return open_() ? { a: i.avatarId, n: named() ? RRG.username() : "" } : {}; }
  /* whoever hides, or is seen by friends only (square-see.js), waters all the same, but nothing of them stands in the list */
  function open_(){ return !root.TPSee || TPSee.now() === "all"; }
  function chosen(){ var s = root.TPVerses && TPVerses.now(); return s && s.m !== "all" ? s : null; }
  var N = root.TPTreeNet.open({ db: RRG._db, uid: uid, me: who, clock: o.clock, live: function(){ return !!RRG.user; }, on: { count: counted, log: function(L){ if (T) T.latest(L.map(function(e){ return e.id; })); draw(); }, had: function(){ sort(); draw(); } } });
  function state(){ return K.now(N.n, N.g, N.c); }
  /* what stands here: the first of the twelve. Once it is complete it stays as it is, and the others grow in their own places */
  function size(){ var s = state(); return s.tree > 1 || s.all ? K.FULL : s.show; }
  function draw(){ if (!dead && !again()) o.draw(); }

  /* ── it grows ── a little after the water, so that one sees why. Everybody's page sees the same */
  function counted(){ draw(); if (!V || !T) return; if (shown < 0) return grow(true); if (size() === shown) return; var wait = pouring > Date.now() ? pouring - Date.now() : guests() ? 9000 : 900; clearTimeout(showT); showT = setTimeout(grow, wait); }
  /* somebody stands at the tree: the verse has just been right, and in a moment they water. Then it grows with the water, not before */
  function guests(){ var L = Array.from(V.G.people.values()); return L.some(function(p){ return p && p !== me() && /^s\d/.test(p.id) && dist(p) < 9; }); }
  function grow(first){
    if (dead || !T || !N.known) return; var was = shown, now = size(); if (now === was) return; shown = now; T.set(now, first !== true && close(40)); if (first === true || now < was) return; if (close(26)){ if (Date.now() - drank > 1500) T.pulse(1); o.play("treeUp", { soft: !close(9) }); }
    var L = K.passed(was, now), s = L[L.length - 1]; if (!s) return; o.near.say(s[0] === "fruit" ? t(s[1] === K.EACH ? "fruit1" : "fruit", { n: s[1] / K.EACH }) : t(s[0]), { of: "tree", ms: 5200 }); if (close(30)) o.play(s[0] === "full" ? "goalDone" : "correct");
  }
  function me(){ return V && V.G.me; }
  function dist(p){ return p ? Math.hypot(p.x - AT[0], p.z - AT[1]) : 1e9; }
  function close(m){ return dist(me()) < m; }

  /* ── which verse ── what somebody chose for the village first, or their study plan; then the missing ones I know already, then the other missing ones */
  function ready(){ return need(o.ver, o.before).then(function(){ return Promise.all([N.own().catch(function(){ return null; }), N.verses(), TPReview.load().catch(function(){ return null; }), TPVerses.fresh(2500).catch(function(){ return null; })]); }).then(function(a){
    if (dead) return; mine = a[0]; learned = a[2] ? a[2].store.r : {}; sort(true); draw(); }); }
  function mix(L){ for (var i = L.length - 1; i > 0; i--){ var j = Math.floor(Math.random() * (i + 1)), x = L[i]; L[i] = L[j]; L[j] = x; } return L; }
  function sort(anew){
    var key = N.g + "|" + uid(), all = []; if (!anew && sugFor === key && sug.length){ sug = sug.filter(function(e, i){ return i <= sugI || e.why === "any" || e.why === "plan" || e.why === "pick" || !N.had[K.no(e.k)]; }); return; } sugFor = key; for (var i = 1; i <= K.VERSES; i++) if (N.may(i)) all.push(i); if (!all.length) for (i = 1; i <= K.VERSES; i++) all.push(i);
    var seen = {}, L = [], add = function(v, why){ if (!v || seen[v] || !N.may(v)) return; seen[v] = 1; L.push({ k: K.ref(v), why: why }); }, s = chosen(); /* the verses somebody has chosen for the village (verse-source.js): its own next one first, then those nobody has said here yet */
    if (s){ add(K.no(TPVerses.next([])), s.m); var S_ = s.keys.map(K.no); mix(S_.filter(function(v){ return !N.had[v]; })).forEach(function(v){ add(v, s.m); }); mix(S_).forEach(function(v){ add(v, s.m); }); } var gone = all.filter(function(v){ return !N.had[v]; }); mix(gone.filter(function(v){ return learned[K.ref(v)]; })).forEach(function(v){ add(v, "known"); }); mix(gone).forEach(function(v){ add(v, "gone"); }); mix(all).forEach(function(v){ add(v, "any"); }); sug = L; sugI = 0;
  }

  /* ── the card ── */
  function ic(n){ return RRG.ic(n); }
  function btn(a, words, cls, icon, more){ return '<button type="button" data-sq="tree" data-t="' + a + '"' + (cls ? ' class="' + cls + '"' : "") + (more || "") + ">" + (icon ? ic(icon) : "") + "<span>" + esc(words) + "</span></button>"; }
  function shut(){ return '<button type="button" data-sq="shut" class="vl-shut" aria-label="' + esc(t("close")) + '">' + ic("x") + "</button>"; }
  function bar(s){ var ripe = K.hanging(s.show); return '<div class="tr-bar" role="img" aria-label="' + esc(t("fruits", { n: ripe })) + '">' + KINDS.map(function(c, i){ var k = Math.max(0, Math.min(1, (s.show - i * K.EACH) / K.EACH)); return '<i style="--c:' + c + ";--k:" + (k * 100).toFixed(1) + '%"' + (i < ripe ? ' class="ripe"' : "") + "><b></b><u></u></i>"; }).join("") + "</div>"; }
  function face(e){ return '<span class="vl-face">' + (!e.a ? ic("user") : avatarHTML({ avatarId: e.a, look: o.look ? o.look(e.n, e.a) : null })) + "</span>"; }
  function logs(bare){
    if (!uid()) return ""; var B = o.blocked(), my = RRG.username(); if (!N.log.length) return (bare ? "" : "<h3>" + esc(t("log")) + "</h3>") + '<p class="tr-none">' + esc(t(N.live && N.known ? "none" : "load")) + "</p>";
    return (bare ? "" : "<h3>" + esc(t("log")) + "</h3>") + '<ul class="tr-log">' + N.log.map(function(e){ var n = e.n && !B[e.n] ? e.n : ""; return "<li>" + face(B[e.n] ? { a: "" } : e) + "<p><b>" + (n ? esc(n) + (n === my ? " <em>(" + esc(t("you")) + ")</em>" : "") : esc(t("somebody"))) + "</b><small>" + esc(RRG.timeAgo(e.t)) + "</small></p><span>" + esc(ref(e.v)) + "</span></li>"; }).join("") + '</ul>' + (!open_() ? '<p class="tr-none">' + esc(t("hush")) + "</p>" : '<label class="tr-name"><input type="checkbox" data-sq="tree" data-t="name"' + (named() ? " checked" : "") + "><span>" + esc(t("show")) + "</span></label>");
  }
  function main(flat){
    var s = state(), e = sug[sugI], h = flat ? "" : shut(); h += "<h2>" + esc(s.tree > 1 ? t("titleN", { n: s.tree }) : t("title")) + "</h2>";
    if (!N.known) return h + '<p class="tr-how">' + esc(t("load")) + "</p>";
    h += '<p class="tr-count">' + (s.all ? esc(t("countDone", { m: num(K.FULL * K.TREES) })) : t("count", { n: "<b>" + num(s.m) + "</b>", m: num(K.FULL) })) + "</p>" + bar(s) + '<p class="tr-had">' + esc(s.waits ? t("waits", { n: K.VERSES - s.c }) : s.c >= K.VERSES ? t("hadAll") : t("had", { n: num(s.c) })) + "</p>";
    if (s.m < 1 || fresh && !N.log.length) h += '<p class="tr-how">' + esc(t("how")) + "</p>";
    h += '<div class="tr-verse">' + (e ? "<b>" + esc(ref(e.k)) + "</b><small>" + esc(t(e.why)) + "</small>" : "<small>" + esc(t("load")) + "</small>") + '<div class="tr-more">' + btn("other", t("other"), "", "repeat", e ? "" : " disabled") + btn("pick", t("choose"), "", "search") + "</div>" + btn("recite", t("recite"), "primary wide", "", e ? "" : " disabled") + "</div>";
    if (!uid()) h += '<div class="tr-guest"><p>' + esc(t("guest")) + "</p>" + btn("join", t("join"), "wide") + "</div>"; return h + logs();
  }
  function chapters(bare){
    return (bare ? "" : shut() + '<div class="tr-top">' + btn("main", t("back"), "tr-back", "left") + "<h2>" + esc(t("pickC")) + "</h2></div>") + '<div class="tr-chs">' + K.COUNT.map(function(n, i){ var from = K.no(i + 1 + ":1"), left = 0; for (var v = from; v < from + n; v++) if (!N.had[v]) left++; if (state().all) left = 0; return '<button type="button" data-sq="tree" data-t="ch" data-g="' + (i + 1) + '" aria-label="' + esc(t("chapter", { n: i + 1 }) + ", " + (left ? t("left", { n: left }) : t("leftNone"))) + '"><b>' + (i + 1) + '</b><i style="--k:' + ((1 - left / n) * 100).toFixed(0) + '%"></i></button>'; }).join("") + "</div>";
  }
  function verses(c){
    var h = shut() + '<div class="tr-top">' + btn("pick", t("back"), "tr-back", "left") + "<h2>" + esc(t("pickV", { n: c })) + '</h2></div><div class="tr-vs">'; for (var v = 1; v <= K.COUNT[c - 1]; v++){ var k = K.no(c + ":" + v), had = N.had[k] || state().all, m = !N.may(k), r = ref(c + ":" + v); h += '<button type="button" data-sq="tree" data-t="v" data-g="' + k + '" class="' + (m ? "mine" : had ? "" : "new") + '"' + (m ? ' aria-disabled="true"' : "") + ' aria-label="' + esc(m ? t("mineV", { r: r }) : had ? r : t("newV", { r: r })) + '">' + (m ? ic("check") : "") + "<b>" + v + "</b></button>"; }
    return h + '</div><p class="tr-key"><span><i class="new"></i>' + esc(t("keyNew")) + '</span><span><i class="mine">' + ic("check") + "</i>" + esc(t("keyMine")) + "</span></p>";
  }
  function card(what){ if (what && !N.knows) N.verses(); var m = /^pick:(\d+)$/.exec(what || ""), c = m && +m[1]; return '<div class="vl-card tr-card" role="dialog" aria-label="' + esc(t("title")) + '">' + (c >= 1 && c <= 22 ? verses(c) : what === "pick" ? chapters() : main()) + "</div>"; }
  function press(a, b){
    if (a === "name"){ named(b.checked); return; } o.play("tap"); if (a === "main") return o.open("tree"); if (a === "pick") return o.open("tree:pick"); if (a === "ch") return o.open("tree:pick:" + b.getAttribute("data-g")); if (a === "join") return o.join();
    if (a === "other"){ sugI = (sugI + 1) % Math.max(1, sug.length); return draw(); } if (a === "recite" && sug[sugI]) return recite(sug[sugI].k, "tree");
    if (a === "v"){ var v = +b.getAttribute("data-g"); if (!N.may(v)) return o.near ? o.near.say(t("twice"), { of: "tree", ms: 4200 }) : 0; return recite(K.ref(v), "tree:pick:" + K.ref(v).split(":")[0]); }
  }

  /* ── it floats ── (float.js) a bubble at the tree: how far it is and one verse. Choosing another and the list of who watered it are small windows in its place; the village goes on behind them.
     A device without 3D has the card above instead */
  var F = null, leaf = "", W_ = null;
  function floats(){ return !!(root.TPFloat && V && o.host); }
  function foot(){ var m = me(), a = Math.atan2(m.x - AT[0], m.z - AT[1]), R = T ? T.R : 2.4; return [AT[0] + Math.sin(a) * R * .55, AT[1] + Math.cos(a) * R * .55]; }
  function talk(){ if (F && F.open) return; leaf = ""; var m = me(); if (V.G.doing("me") === "sit") V.G.stop("me"); V.G.to(m.x, m.z, Math.atan2(AT[0] - m.x, AT[1] - m.z));      /* whoever comes running stands still and looks at it */ var f = F = root.TPFloat({ V: V, host: o.host, at: foot(), high: Math.max(.4, Math.min(1.3, T ? T.high * .4 : .4)), tall: Math.min(3, T ? T.high : 0), clear: o.stands, calm: o.calm, play: o.play, label: t("title"), quiet: true, back: function(){ if (!leaf || reading) return false; ask(leaf.indexOf("pick:") === 0 ? "pick" : ""); return true; }, done: function(){ if (F === f){ F = null; leaf = ""; W_ = null; } } }); ask(""); }
  function words(){ var s = state(), e = sug[sugI], h = s.all ? t("countDone", { m: num(K.FULL * K.TREES) }) : t("sofar", { n: num(s.m), m: num(K.FULL) }); return !N.known || !e ? t("load") : h + " " + t("say" + e.why.charAt(0).toUpperCase() + e.why.slice(1), { r: ref(e.k) }); }
  function ask(what){
    if (!F || !F.open) return; leaf = what; var e = sug[sugI]; if (!what){ W_ = null; return F.say(said = words(), [{ word: t("recite"), main: true, go: function(){ if (sug[sugI]) recite(sug[sugI].k, ""); } }, { word: t("choose"), go: function(){ ask("pick"); } }, { word: t("logS"), go: function(){ ask("log"); } }]); }
    W_ = document.createElement("div"); W_.className = "tr-card tr-win"; W_.innerHTML = inside(what); W_.addEventListener("click", inWin); W_.addEventListener("change", inWin); F.show(W_, { label: t(what === "log" ? "log" : "pickC") });
  }
  function inside(what){ var c = /^pick:(\d+)$/.exec(what); if (!N.knows) N.verses(); return c ? verses(+c[1]).replace('<div class="tr-vs">', '<div class="tr-roll"><div class="tr-vs">') + "</div>" : what === "pick" ? few() + chapters(true) + "</div>" : whole(); }
  function inWin(ev){
    var b = ev.target.closest("[data-sq]"), a = b && (b.getAttribute("data-sq") === "shut" ? "shut" : b.getAttribute("data-t")), g = b && b.getAttribute("data-g"); if (!b || !F || (a === "name") !== (ev.type === "change")) return; ev.stopPropagation();
    if (a === "name") return named(b.checked); if (a === "shut") return F.leave(); o.play("tap"); if (a === "join") return o.join(); if (a === "main") return ask(""); if (a === "pick") return ask("pick"); if (a === "ch") return ask("pick:" + g);
    if (a === "v"){ if (!N.may(+g)) return o.near ? o.near.say(t("twice"), { of: "tree", ms: 4200 }) : 0; recite(K.ref(+g), leaf); }
  }
  var said = ""; function again(){ if (!F || !F.open) return false; if (reading) return true; if (!leaf){ if (words() !== said) ask(""); } else if (W_ && !reading){ var y = W_.querySelector(".tr-roll"), top = y ? y.scrollTop : 0, h = inside(leaf); if (h !== W_.dataset.h){ W_.innerHTML = h; W_.dataset.h = h; y = W_.querySelector(".tr-roll"); if (y) y.scrollTop = top; } } return true; }
  /* three to begin with, then every chapter */
  function few(){ return '<div class="tr-top"><h2>' + esc(t("other")) + "</h2></div>" + shut() + '<div class="tr-roll"><div class="tr-few">' + sug.slice(sugI + 1).concat(sug.slice(0, sugI)).slice(0, 3).map(function(e){ return btn("v", e.k, "", "", ' data-g="' + K.no(e.k) + '" aria-label="' + esc(ref(e.k)) + '"'); }).join("") + "</div>"; }
  function whole(){ var s = state(); return '<div class="tr-top">' + btn("main", t("back"), "tr-back", "left") + "<h2>" + esc(t("log")) + "</h2></div>" + shut() + '<div class="tr-roll"><p class="tr-count">' + t("count", { n: "<b>" + num(s.m) + "</b>", m: num(K.FULL) }) + "</p>" + bar(s) + '<p class="tr-had">' + esc(s.waits ? t("waits", { n: K.VERSES - s.c }) : s.c >= K.VERSES ? t("hadAll") : t("had", { n: num(s.c) })) + "</p>" + (uid() ? logs(true) : '<div class="tr-guest"><p>' + esc(t("guest")) + "</p>" + btn("join", t("join"), "wide") + "</div>") + "</div>"; }

  /* ── the verse ── the whole of it from memory. It counts the moment it is right; the water comes when the window has closed */
  function recite(k, from){
    if (reading) return; reading = true; var v = K.no(k), ok = false, sent = null, old = false, f = F; if (f) f.hold(true); else o.open(""); need(o.ver, o.before).then(function(){ var src = chosen();
      return TPWorld.recite({ keys: [k], whole: true, f: f || undefined, tr: src && src.goal && src.keys.indexOf(k) >= 0 ? src.goal.tr : "", title: function(at){ return t(at === "done" ? "done" : "ask"); },
        right: function(){ ok = true; document.dispatchEvent(new CustomEvent("tp-did", { detail: { what: "tree" } })); /* the noticeboard (jobs.js) */ if (V) pouring = Date.now() + 6e4; sent = uid() ? N.water(v) : Promise.resolve({ why: "guest" }); var slow = new Promise(function(y){ setTimeout(function(){ y({ why: "slow" }); }, 1600); });
          return Promise.race([sent, slow]).then(function(r){ old = r.why === "again"; var s = state(); return '<div class="wv-got"><p role="status">' + esc(r.ok ? r.first ? t("first", { n: num(Math.max(s.c, 1)) }) : t("more", { n: num(s.m) }) : r.why === "guest" ? t("free") : r.why === "again" ? t("twice") : r.why === "slow" ? t("done") : t("late")) + "</p></div>"; }); },
        done: function(){ reading = false; if (!ok) return f ? 0 : o.open(from); sugFor = ""; sort(true); if (old) pouring = 0; if (V && !old) water(v); else draw(); } });
    }).then(function(r){ if (r === false && !(root.TPWorld && TPWorld.shown())) reading = false; }, function(){ reading = false; if (f) f.leave(); else o.open(from); });
  }

  /* ── the water ── onto the ring round the bed, the can, and the tree drinks */
  function free(x, z){ if (!V.map.free(x, z) || (o.stands || []).some(function(p){ return Math.hypot(p[0] - x, p[1] - z) < 1.05; })) return false; var L = Array.from(V.G.people.values()); return L.every(function(p){ return !p || p === me() || Math.hypot(p.x - x, p.z - z) > .85; }); }
  function spot(){ var m = me(), a = Math.atan2(m.x - AT[0], m.z - AT[1]), R = P.RING; for (var i = 0; i < 26; i++){ var q = a + Math.ceil(i / 2) * (i % 2 ? 1 : -1) * .24, x = AT[0] + Math.sin(q) * R, z = AT[1] + Math.cos(q) * R; if (free(x, z)) return [x, z, q + Math.PI]; } return null; }
  function water(v){
    if (!P || dead || !me()) { pouring = 0; return counted(); } if (V.G.doing("me") === "sit") V.G.stop("me"); var e = spot(), T0 = e ? V.G.to(e[0], e[1], e[2]) : false; pouring = Date.now() + 9000; walking = { v: v, at: e, t: Date.now(), still: 0 }; if (T0 === false) pour(); }
  function pour(){ var w = walking, at; walking = null; if (!me() || dead) return; at = o.clock() + 60; var n = o.net(); if (n && n.id) n.line("d", "water|" + Math.round(at).toString(36) + "|" + w.v); V.G.do("me", "water", at); pouring = Date.now() + P.FALL + 1500; clearTimeout(showT); showT = setTimeout(grow, P.FALL + 1500); if (!(F && F.open)) view(true); }
  function heard(id, l){ var m = /^water\|([0-9a-z]+)\|(\d+)$/.exec(l || ""), at = m && parseInt(m[1], 36); if (!m || !P || !V.G.people.get(id) || o.clock() - at > 2500 || at - o.clock() > 5000) return !!m; V.G.do(id, "water", at); pouring = Math.max(pouring, Date.now() + (at - o.clock()) + P.FALL + 1500); if (N.known && size() !== shown){ clearTimeout(showT); showT = setTimeout(grow, pouring - Date.now()); } return true; }
  /* where the eye stands while I water: beside me and a little behind, low, so that whatever stands there rises over us both */
  /* the eyes stand beside whoever waters, far enough round that the can and its water don't hide behind their owner, and never with the guide in between */
  var TURN = .95;
  function between(g, x, z, X, Z){ var dx = X - x, dz = Z - z, k = Math.max(0, Math.min(1, ((g[0] - x) * dx + (g[1] - z) * dz) / (dx * dx + dz * dz || 1))); return Math.hypot(g[0] - x - dx * k, g[1] - z - dz * k) < 1.3; }
  var side = 1; function view(on){ var L = V.look; if (on){ var m = me(), a = Math.atan2(m.x - AT[0], m.z - AT[1]); side = 1; for (var s of [1, -1]){ var q = a + s * TURN, r = 7.4, ex = AT[0] + Math.sin(q) * r, ez = AT[1] + Math.cos(q) * r; if (V.tall(ex, ez) < 1 && !(o.stands || []).some(function(g){ return between(g, ex, ez, m.x, m.z) || between(g, ex, ez, AT[0], AT[1]); })){ side = s; break; } } viewing = Date.now(); L.view = seen; L.to.yaw = L.yaw; } else if (L.view === seen) L.view = null; }
  function seen(C){ var m = me(); if (dead || !m) return null; var a = Math.atan2(m.x - AT[0], m.z - AT[1]), h = T ? T.high : 0, tallWin = C.aspect < 1 ? 1 : 0, r = 6.1 + Math.min(h, 7) * .34 + tallWin * 2.3, q = a + side * TURN; return { eye: [AT[0] + Math.sin(q) * r, 1.95 + tallWin * .5 - Math.min(.5, h * .06), AT[1] + Math.cos(q) * r], at: [AT[0] + Math.sin(a) * (1.7 + tallWin * .6), .85 + Math.min(h, 9) * .30, AT[1] + Math.cos(a) * (1.7 + tallWin * .6)] }; }

  /* ── every picture ── */
  /* whoever comes past a sprout bends it (tree3d.js, brush). And when the trunk has grown to where I stand, I am set softly beside it: on foot here, a ride moves aside by itself (ride-core.js, out) */
  function touched(){
    var L = []; V.G.people.forEach(function(p){ if (!p || Math.abs(p.x - AT[0]) > 3 || Math.abs(p.z - AT[1]) > 3 || (p.y || 0) > 1.4) return; L.push([p.x - AT[0], p.z - AT[1], p.riding ? .9 + Math.min(.9, p.riding.V ? p.riding.V.long * .6 : .5) : .75]); }); T.brush(L);
    var m = me(); if (!m || m.riding || !T.trunk || dist(m) > T.trunk + .30 || (m.y || 0) > 1.2 || !(V.moves && V.moves.aside)) return; if (T.trunk !== thick){ thick = T.trunk; V.moves.aside(m, AT, T.trunk + .45); }
  }
  var drank = 0, look = 0, thick = 0; function step(dt){
    if (dead || !T) return; var g = V.ground, E = g.eye(), M = g.aim(), m = me(), D = Math.hypot(E[0] - M[0], E[1] - M[1], E[2] - M[2]), c = V.canvas; T.step(dt, { day: V.time, eye: D, open: !!m && !V.look.view && T.hides([E[0] - AT[0], E[1], E[2] - AT[1]], [m.x - AT[0], m.y + 1, m.z - AT[1]]), px: [c.width, c.height] }); P.draw(dt); touched(dt);
    if (walking && m){ var w = walking; if (!m.going) w.still += dt; else w.still = 0; if (w.at && Math.hypot(m.x - w.at[0], m.z - w.at[1]) < .3 && w.still > .12 || w.still > 1.2 || Date.now() - w.t > 9000) pour(); }
    if (V.look.view === seen && Date.now() - viewing > P.LONG + 1500 || V.look.view === seen && m && m.going && Date.now() - viewing > 400) view(false);
    if ((look -= dt) > 0) return; look = .7; var d = dist(m); if (!near && d < 17){ near = true; N.watch(true); if (!asked){ asked = true; } } else if (near && d > 24){ near = false; N.watch(false); }
  }
  function entry(){ o.near.add({ id: "tree", at: AT, far: function(){ return Math.max(0, dist(me()) - 2.8); }, r: REACH, icon: ICON, word: W.go, can: function(){ return !!T && N.known && !walking && V.G.doing("me") !== "water"; }, go: function(){ enter(); } }); }
  function enter(){ N.watch(near = true); if (floats()) talk(); else o.open("tree"); ready().catch(function(){ sort(true); draw(); }); }
  async function stand(){
    var q = o.ver || "", M = await Promise.all([import("./tree3d.js" + q), import("./tree-can3d.js" + q)]); if (dead) return; T = await M[0].villageTree({ lite: V.light, u: V.sq && V.sq.u, calm: o.calm, ball: 400, x: AT[0], z: AT[1] }); if (dead) return T.end(); 
    var R = T.R + .34; V.map.build(AT[0] - R, AT[1] - R, AT[0] + R, AT[1] + R, function(x, z){ return Math.hypot(x - AT[0], z - AT[1]) < R ? null : undefined; }); /* who walks by himself goes round it; what stands there for feet, wheels and wings: the stones, the soil, the trunk (tree3d.js, at) */ V.map.later.push(BED = { x: AT[0], z: AT[1], own: R /* within this nobody else knows what stands there */, r: 9, at: function(x, z){ return T ? T.at(x - AT[0], z - AT[1]) : [-99, -99, -99]; } }); if (V.rebuilt) V.rebuilt(); if (me()) V.G.rise();
    V.S.add(T.group); V.P.put(T.group, V.here, AT[0], 0, AT[1], 0); P = M[1].pouring({ V: V, x: AT[0], z: AT[1], lite: V.light, calm: o.calm, clock: o.clock, dots: function(){ return V.canvas.height; }, top: function(){ return Math.min(6, T.high * .7 + .3); }, fell: function(id, x, z){ T.wet(x - AT[0], z - AT[1]); setTimeout(function(){ if (dead || !T) return; drank = Date.now(); T.pulse(id === "me" ? 1 : .7); }, 1300); }, sound: function(n, id){ var p = V.G.people.get(id); if (id === "me" || p && me() && Math.hypot(p.x - me().x, p.z - me().z) < 14) o.play("treePour", { soft: id !== "me" }); } });
    if (N.known) grow(true); else T.set(0); T.group.visible = N.known; V.also.push(step); var on = setInterval(function(){ if (dead || N.known){ clearInterval(on); if (!dead) T.group.visible = true; } }, 200); entry(); }
  A = { card: card, press: press, heard: heard, icon: ICON, net: N, state: state, step: step, get T(){ return T; }, get P(){ return P; }, recite: recite,
    changed: function(){ fresh = true; N.go(); if (mine || sug.length) ready().catch(function(){}); },
    go: function(){ var m = me(); if (!m) return; if (dist(m) - 2.8 <= REACH) return enter(); var e = spot(); if (!e || V.walk(e[0], e[1], e[2]) === false) o.near.say(t("far"), { of: "tree" }); },
    flat: function(leaf){ if (leaf) return '<section class="tr-flat is-pick"><div class="tr-card">' + (/^pick:/.test(leaf) ? verses(+leaf.slice(5)) : chapters()) + "</div></section>"; var n = size(), p = PICS.filter(function(x){ return x <= n; }).pop() || 0; return '<section class="tr-flat"><img src="assets/square/tree-' + p + '.webp?v=2" alt="" width="800" height="600"><div class="tr-card">' + main(true) + "</div></section>"; }, ready: ready,
    get watering(){ return !!V && V.look.view === seen; },      // the world's buttons step aside meanwhile
    end: function(){ dead = true; clearTimeout(showT); document.removeEventListener("tp-verses-change", other); N.end(); if (V && V.look.view === seen) V.look.view = null; if (F) F.leave(); if (P) P.end(); if (T) T.end(); if (BED && V.map.later.indexOf(BED) >= 0) V.map.later.splice(V.map.later.indexOf(BED), 1); T = P = null; if (o.near) o.near.drop("tree"); } };
  function other(){ if (sugFor){ sort(true); draw(); } } document.addEventListener("tp-verses-change", other);
  N.go(); if (V) A.ready3d = stand().catch(function(e){ console.warn("tree", e); }); else { N.watch(true); ready().catch(function(){ sort(true); draw(); }); }
  return A;
} };
})(window);
