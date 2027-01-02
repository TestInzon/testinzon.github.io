/* pals.js · my friends, without leaving 13 Universe: the round button under the map, and the list it opens beside the game
   ─────────────────────────────────────────────────────────────────
   The owner, 2 Jan 2027: "also a good way to look at my friends list in the UI to invite people to join or to me etc, either semi hidden in the ui? or always showing"; and to a small button by the round
   map with how many are on, and a list beside the game: "yes innovating features like this one". The plan of the screen: 13pages/friends-together/SCREEN.md.

     const P = TPPals({ V, X, host, lang, play, folk, place, lead, see, may, high, race, goTo, near })      square.js makes it once the map stands; S.PALS = false there and there is none of it
        folk()      whoever the village hears (square.js, folk): a friend who hides, blocks or is blocked never comes this far, so nothing here says more than the map does
        place(x, z) what the land there is called      high(p) far up the Mountain
        leadTo(name)  the way to that friend      lobby(name)  the open lobby they wait in, { g, code }, or null
            see() "all" | "friends" | "off" | "ghost": how I am seen here      race(uid) asks that friend to a race at the circuit, or null while there is none
     P.step(dt)   P.open(uid)   P.end()

   Three groups: in 13 Universe now (the nearest first), online elsewhere, and a line with how many are not. What one can do:
     Find, Show me the way      the way there, along the roads (way-lead.js). Nobody is ever moved to anybody; the owner, 2 Jan 2027: "ensure Join is not teleporting them to you (unless it's to an activity like the race one) but just leading to there"
     Join            only where a friend waits in a lobby for everyone, a race too: one comes into that lobby
     Ask over        a card on their screen, wherever on the site they are (door.js, TPDoor.over): it goes with this page, and nobody is called out of a round or while Busy
     Invite to …     the lobby of an activity with the invite already sent, as from the Friends page (RRG.startGameInvite)
   Nothing is saved, and nothing new goes over the wire but that one note when somebody is asked over. Checked by tests/check-v2-pals.js and tests/pals.mjs. */
(function(root){
"use strict";
var ICON = "<circle cx='8.5' cy='9' r='3.2'/><path d='M2.8 19c.5-3.300 2.700-5.200 5.700-5.200s5.200 1.900 5.700 5.200'/><path d='M17.200 13.600l-2.500-2.500a1.700 1.700 0 0 1 2.500-2.300 1.700 1.700 0 0 1 2.500 2.300z'/>", GO = "<path d='M4.500 12h14M13 6.500l5.500 5.500-5.500 5.500'/>", FLAG = "<path d='M5.500 21V3.500M5.500 4.500h13v8.500h-13M10 4.500V13M14.300 4.500V13M5.500 8.800h13'/>";
var W = {
  title: ["Friends", "친구"], open: ["Friends, {n} online", "친구, {n}명 접속 중"], here: ["In 13 Universe", "13 유니버스에 있어요"], else_: ["Online", "접속 중"],
  at: ["{place} · {n} m", "{place} · {n} m"], by: ["Right beside you", "바로 옆에 있어요"], inside: ["Somewhere in 13 Universe", "13 유니버스 어딘가에 있어요"], top: ["High up on the Mountain", "산 높은 곳에 있어요"],
  join: ["Join", "함께하기"], find: ["Find", "찾아가기"], on: ["On the way", "가는 중"], ask: ["Ask over", "부르기"], asked: ["Asked", "불렀어요"], wayH: ["Show the way", "길 안내 받기"], once: ["Walk there once. Next time, go straight there.", "한번 걸어서 가면 다음부터는 바로 갈 수 있어요."], stop: ["Stop showing the way", "길 안내 끄기"], stopH: ["Stop leading", "안내 끄기"], waits: ["Waiting in {game}", "{game}에서 기다리는 중"],
  joinL: ["Join {name}", "{name}님과 함께하기"], findL: ["Show me the way to {name}", "{name}님에게 길 안내 받기"], askL: ["Ask {name} over", "{name}님 부르기"], askedL: ["Asked. They’ll see it now.", "불렀어요. 바로 볼 수 있어요."],
  inv: ["Invite to", "초대하기"], invite: ["Invite", "초대하기"], inviteL: ["Invite {name}", "{name}님 초대하기"], race: ["Race day", "경주"], round: ["In a round just now. An invite waits until it’s over.", "지금 게임 중이에요. 초대는 끝나면 볼 수 있어요."], busy: ["Busy just now. An invite waits for them.", "지금은 바빠요. 초대는 나중에 볼 수 있어요."],
  one: ["1 friend isn’t online", "친구 1명은 접속하지 않았어요"], many: ["{n} friends aren’t online", "친구 {n}명은 접속하지 않았어요"], all: ["All friends", "친구 모두 보기"],
  quiet: ["No friend is online just now", "지금 접속한 친구가 없어요"], none: ["Add a friend, and you can find each other here.", "친구를 추가하면 여기서 서로 찾을 수 있어요."], add: ["Add a friend", "친구 추가하기"],
  off: ["You’re hidden, so friends can’t find you here, and you can’t find them.", "지금은 숨어 있어서 친구와 서로 찾을 수 없어요."], ghost: ["Nobody sees you now, so you can’t ask anybody over.", "지금은 아무도 나를 볼 수 없어서 친구를 부를 수 없어요."], see: ["Who sees me", "누가 나를 보나요"],
  came: ["{name} is here!", "{name}님이 왔어요!"], lost: ["{name} isn’t around any more.", "{name}님이 지금은 여기 없어요."], hint: ["Your friends are in here", "친구들은 여기 있어요"]
};
var CALLED = 60000 /* so long a friend isn't asked again */, NEXT = 7 /* metres: beside each other */;
/* who stands in which group, and in which order. F: [{ uid, name, st, doing, p: how the village hears them, far }], was: the uids as they stood, so that no row slips away under a finger */
function groups(F, was, steady){
  var by = function(a, b){ return a.name.localeCompare(b.name) || (a.uid < b.uid ? -1 : 1); }, near = [], on = [], off = 0;
  F.forEach(function(f){ if (f.p || f.doing === "world") near.push({ id: f.uid, far: f.p ? f.far : 1e6, f: f }); else if (f.st !== "offline") on.push(f); else off++; });
  near.sort(function(a, b){ return a.far - b.far || by(a.f, b.f); }); return { here: steady(near, was).map(function(x){ return x.f; }), on: on.sort(function(a, b){ return (a.st === "available" ? 0 : a.st === "busy" ? 2 : 1) - (b.st === "available" ? 0 : b.st === "busy" ? 2 : 1) || by(a, b); }), off: off };
}
/* what can be done with this friend: join: into the lobby they wait in; way: "go" | "on" (on the way to them already) | ""; ask: "yes" | "asked" | "round" | "busy" | "" (see: how I am seen; can: what TPDoor says of them; on: whom the way leads to just now) */
function acts(f, see, can, asked, on){
  var beside = !!f.p && f.far < NEXT; return { join: !!f.lobby, way: !f.p || beside ? "" : on === f.name ? "on" : "go", ask: see === "off" || see === "ghost" || !see || beside ? "" : asked ? "asked" : f.p && f.st === "offline" ? "" /* seen here, and offline to the rest of the site: their own choice */ : f.st === "busy" ? "busy" : can === "knock" ? "yes" : can === "playing" ? "round" : "" };
}
root.TPPalsCore = { groups: groups, acts: acts, W: W, CALLED: CALLED, NEXT: NEXT };
if (typeof document === "undefined"){ if (typeof module !== "undefined") module.exports = root.TPPalsCore; return; }

root.TPPals = function(o){
  var X = o.X, V = o.V, el = o.host, dead = false, order = [], uid = "", box = null, T = 0, calls = {} /* uid: { at, stop, far } */, told = false;
  function l(p){ return typeof p === "string" ? p : p[o.lang() === "ko" ? 1 : 0]; } function t(k, m){ return l(W[k]).replace(/\{(\w+)\}/g, function(_, x){ return m[x]; }); } function esc(x){ return escapeHTML(String(x == null ? "" : x)); }
  function F0(u){ return (RRG.friendInfo || {})[u] || {}; } function name(u){ return F0(u).name || ((RRG.friends || {})[u] || {}).name || ""; }
  var last = null, lastAt = 0; /* worked out twice a second here; whoever else asks (do-together.js) gets that one */ function lately(){ return last && performance.now() - lastAt < 480 ? last : friends(); }
  function friends(){
    var m = V.there ? V.there(V.G.me) : V.G.me, on = {}, b = RRG.blocked || {}; o.folk().forEach(function(p){ if (p.friend && !p.door) on[p.name] = p; });
    lastAt = performance.now(); return last = Object.keys(RRG.friends || {}).filter(function(u){ return !b[u] && name(u); }).map(function(u){ var i = F0(u), p = on[name(u)] || null; return { uid: u, name: name(u), info: i, st: RRG.statusOf(i), doing: RRG.doingOf(i), p: p, far: p && m ? Math.hypot(p.x - m.x, p.z - m.z) : 1e6, high: !!p && o.high(p), lobby: o.lobby(name(u)) }; });
  }
  function can(f){ return root.TPDoor ? f.p && f.st !== "busy" && f.st !== "offline" ? "knock" : TPDoor.can(f.uid) : "away"; }
  function does(f){ return acts(f, o.see(), can(f), !!calls[f.uid] && Date.now() - calls[f.uid].at < CALLED, (o.lead.now || {}).kind === "friend" ? o.lead.now.id : ""); }
  function where(f){ return f.lobby ? t("waits", { game: RRG.gameName(f.lobby.g) }) : f.p ? f.far < NEXT ? t("by") : f.high ? t("top") : t("at", { place: o.place(f.p.x, f.p.z), n: o.lead.round(f.far) }) : f.doing === "world" ? t("inside") : RRG.statusWords(f.info); }
  function face(f){ return avatarPresenceHTML(f.info, f.p && f.st === "offline" ? null : f.st, f.uid, f.doing); }

  /* ── the button ── */
  var b = document.createElement("button"); b.type = "button"; b.className = "ws-b ws-pals"; b.setAttribute("data-pals", "open"); b.setAttribute("data-fades", ""); b.setAttribute("aria-haspopup", "dialog"); el.insertBefore(b, el.querySelector(".ws-row"));
  function button(L){
    var n = L.filter(function(f){ return f.p || f.st !== "offline"; }).length, h = X.ic(ICON) + "<span>" + esc(t("title")) + "</span><kbd aria-hidden='true'>P</kbd>" + (n ? "<i>" + (n > 99 ? "99" : n) + "</i>" : ""); if (b._h !== h){ b._h = h; b.innerHTML = h; b.setAttribute("aria-label", n ? t("open", { n: n }) : t("title")); } b.setAttribute("aria-expanded", shown()); b.hidden = !RRG.user;
    if (n && !told && X.stage() > 1 && !shown()){ told = true; o.near.say(W.hint, { hint: "pals", by: "pals", ms: 4500 }); }
  }
  function shown(){ return X.card === "pals" || X.card === "pal"; }

  /* ── the list ── */
  function main(f, a){      // one button at the end of every row: what is nearest at hand
    return a.join ? pill("join", f, "primary") : a.way === "go" ? pill("find", f, "primary") : a.way === "on" ? did("on") : a.ask === "yes" ? pill("ask", f, "") : a.ask === "asked" ? did("asked") : o.see() === "ghost" ? "" /* nobody hears of somebody they can't see: no button that leads nowhere */ : pill("invite", f, "");
  }
  function did(k){ return '<b class="pl-did">' + RRG.ic("check") + esc(t(k)) + "</b>"; }
  function pill(k, f, cl){ return '<button type="button" class="pl-do ' + cl + '" data-pals="' + k + '" data-u="' + esc(f.uid) + '" aria-label="' + esc(t(k + "L", { name: f.name })) + '">' + esc(t(k)) + "</button>"; }
  function row(f){ return '<div class="pl-row"><button type="button" class="pl-who" data-pals="one" data-u="' + esc(f.uid) + '">' + face(f) + "<span><b>" + esc(f.name) + "</b><small>" + esc(where(f)) + "</small></span></button>" + main(f, does(f)) + "</div>"; }
  function part(k, L){ return L.length ? '<section class="pl-part"><h3>' + esc(t(k)) + "<i>" + L.length + "</i></h3>" + L.map(row).join("") + "</section>" : ""; }
  function notice(){ var s = o.see(); return s === "off" ? '<div class="pl-note"><p>' + esc(t("off")) + '</p><button type="button" data-pals="see">' + esc(t("see")) + "</button></div>" : s === "ghost" ? '<div class="pl-note"><p>' + esc(t("ghost")) + "</p></div>" : ""; }
  function list(L){
    var G = groups(L, order, root.TPWorldMapCore.steady); order = G.here.map(function(f){ return f.uid; });
    return notice() + part("here", G.here) + (o.together ? o.together() : "") /* what one can do with them just now (do-together.js) */ + part("else_", G.on) + (!L.length ? '<div class="pl-none">' + X.ic(ICON) + "<p>" + esc(t("none")) + '</p><button type="button" class="primary" data-pals="all">' + esc(t("add")) + "</button></div>" :
      '<button type="button" class="pl-all" data-pals="all"><span>' + esc(G.off ? t(G.here.length + G.on.length ? G.off === 1 ? "one" : "many" : "quiet", { n: G.off }) : t("all")) + (G.off ? "<small>" + esc(t("all")) + "</small>" : "") + "</span>" + RRG.ic("right") + "</button>");
  }
  /* ── one friend ── */
  function one(f){
    var a = does(f), b = function(k, words, icon, cl){ return '<button type="button" class="pl-big ' + (cl || "") + '" data-pals="' + k + '" data-u="' + esc(f.uid) + '">' + icon + "<span>" + esc(words) + "</span></button>"; }, G = RRG.GAME_CARDS, busy = f.st === "offline" && !f.p, g = f.p && a.way && o.toward ? o.toward({ name: f.name }) : null /* straight to the main spot of the place they are in, once I have found it myself (S.goTo): "allow users to go to their friends if they've already discovered that place", "but only to main areas" (the owner, 2 Jan 2027). From there the way leads to them */, still = g && !g.go && (g.once ? t("once") : g.no);
    return '<div class="pl-one' + (g && g.go ? " says" : "") + '">' + face(f) + "<p>" + esc(where(f)) + (still ? '<small class="pl-once">' + esc(still) + "</small>" : "") + "</p></div>" + (f.p || o.see() === "ghost" ? notice() : "") + '<div class="pl-acts">' + (a.join ? b("join", t("joinL", { name: f.name }), RRG.ic("users"), "primary") : "") + (g && g.go ? b("go", g.word, X.ic(GO), a.join ? "" : "primary") : "") +
      (a.way ? b(a.way === "on" ? "stop" : "find", t(a.way === "on" ? a.ask === "yes" || a.ask === "asked" ? "stopH" : "stop" : a.join || a.ask === "yes" || a.ask === "asked" ? "wayH" : "findL", { name: f.name }), X.ic("<path d='M12 20.500s6-5.600 6-10.500a6 6 0 0 0-12 0c0 4.900 6 10.500 6 10.500z'/><circle cx='12' cy='10' r='2.200'/>"), (a.join || a.way === "on" || g && g.go ? "" : "primary") + (a.ask === "yes" || a.ask === "asked" ? " half" : "")) : "") +
      (a.ask === "yes" ? b("ask", t(a.way ? "ask" : "askL", { name: f.name }), RRG.ic("hand"), a.way ? "half" : a.join ? "" : "primary") : a.ask === "asked" ? '<p class="pl-said' + (a.way ? " half" : "") + '" role="status">' + RRG.ic("check") + esc(t(a.way ? "asked" : "askedL")) + "</p>" : a.ask === "round" || a.ask === "busy" ? '<p class="pl-said">' + esc(t(a.ask)) + "</p>" : "") + "</div>" +
      (busy || o.see() === "ghost" ? "" : '<h3 class="pl-h">' + esc(t("inv")) + '</h3><div class="pl-games">' + ["showdown", "stamp", "impostor"].map(function(g){ return '<button type="button" data-pals="game" data-g="' + g + '" data-u="' + esc(f.uid) + '"><img src="' + G[g].icon + '" alt="" width="44" height="44"><span>' + esc(RRG.gameName(g)) + "</span></button>"; }).join("") + (o.race() ? '<button type="button" data-pals="race" data-u="' + esc(f.uid) + '"><i>' + X.ic(FLAG) + "</i><span>" + esc(t("race")) + "</span></button>" : "") + "</div>");
  }
  function fill(L){ if (!box || !box.isConnected || !shown()) return; L = L || friends(); if (X.card === "pals") return RRG.draw(box, list(L)); var f = L.filter(function(x){ return x.uid === uid; })[0]; if (!f) return X.back(); RRG.draw(box, one(f)); }
  function stands(card){ box = card.querySelector(".pl"); fill(); }
  var page = function(){ return '<div class="pl"></div>'; };
  X.tile({ id: "pals", in: "pals", first: true, icon: ICON, word: W.title, page: page, stands: stands }); X.tile({ id: "pal", in: "pals", icon: ICON, get word(){ var n = name(uid); return [n, n]; }, page: page, stands: stands });

  /* ── what a press does ── */
  function open(u){ if (u) uid = u; order = []; X.open(u ? "pal" : "pals", u ? "pals" : ""); }
  function find(u){ var n = name(u); if (o.play) o.play("tap"); X.shut(function(){ o.leadTo(n); }, true); }
  function join(u){ var at = o.lobby(name(u)); if (!at) return fill(); if (o.play) o.play("start"); o.go(RRG.GAME_CARDS[at.g].url + "?code=" + at.code); }
  function both(k, n){ return W[k].map(function(s){ return s.replace("{name}", n); }); }
  function ask(u){ if (calls[u]) calls[u].stop(); calls[u] = { at: Date.now(), stop: TPDoor.over(u) }; if (o.play) o.play("bell"); fill(); }
  function pressed(e){
    var k = e.target.closest && e.target.closest("[data-pals]"); if (!k || !el.contains(k)) return; var a = k.getAttribute("data-pals"), u = k.getAttribute("data-u"); e.stopPropagation(); if (e.detail > 0) k.blur();
    if (a === "open"){ if (e.detail === 0){ order = []; X.toggle("pals"); } return; /* a finger or the mouse: at the press already, as the bag */ }
    if (a === "one" || a === "invite"){ if (o.play) o.play("tap"); uid = u; return X.open("pal", "pals"); } if (a === "join") return join(u); if (a === "ask") return ask(u);
    if (a === "do"){ var g = k.getAttribute("data-g"); return X.shut(function(){ o.start(g, u); }, true); } if (a === "go"){ var to = o.toward && o.toward({ name: name(u) }); return to && to.go ? to.go() : fill(); } if (a === "find") return find(u); if (a === "stop"){ o.lead.stop(); return fill(); }
    if (a === "see") return X.open("see", X.card); if (a === "all") return o.go("friends.html");
    if (a === "game") return o.leave(function(){ RRG.startGameInvite(u, k.getAttribute("data-g")); }); if (a === "race"){ var r = o.race(); if (r) r(u); }
  }
  function key(e){ if (e.code !== "KeyP" || e.repeat || e.ctrlKey || e.metaKey || e.altKey || b.hidden || !X.spot("pals") && !shown() || /^(INPUT|TEXTAREA|SELECT)$/.test((e.target || {}).tagName) || document.querySelector("[aria-modal='true']")) return; e.preventDefault(); if (shown()) X.shut(); else if (X.card) X.shut(function(){ open(); }, true); else open(); }
  b.addEventListener("pointerdown", function(){ order = []; }); X.atPress(b, "pals"); el.addEventListener("click", pressed, true); root.addEventListener("keydown", key);

  /* whoever was asked and comes: said once, and a wave is at hand */
  function came(L){ L.forEach(function(f){ var c = calls[f.uid]; if (!c) return; if (c.was === undefined) c.was = f.far; if (!c.came && f.far < 14 && c.was > 16){ c.came = true; c.stop(); delete calls[f.uid]; o.near.say(both("came", f.name), { rank: 2, ms: 3600, of: "pals" }); if (o.came) o.came(f.name); } else if (Date.now() - c.at > 15 * 60000) delete calls[f.uid]; }); }
  function step(dt){ if (dead || (T += dt) < .5) return; T = 0; if (!RRG.user){ b.hidden = true; return; } var L = friends(); button(L); came(L); fill(L); }
  button(RRG.user ? friends() : []);
  return { step: step, open: open, friends: lately, button: b, get uid(){ return uid; }, end: function(){ dead = true; Object.keys(calls).forEach(function(u){ calls[u].stop(); }); el.removeEventListener("click", pressed, true); root.removeEventListener("keydown", key); X.drop("pals"); X.drop("pal"); b.remove(); } };
};
})(typeof window !== "undefined" ? window : globalThis);
