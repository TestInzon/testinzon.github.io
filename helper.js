/* helper.js — v2.713.0 · my helper: who it is, calling it and sending it off, its name and its small card (the world: square.js, square.html)
   ─────────────────────────────────────────────────────────────────
   The owner, 28 Dec 2026: "Should we allow users to add a helper bot with them?", "you can summon them and make them disappear at once as well. But it must be
   clear that they're a bot". One press calls it, one press sends it off. Its player picks it from the ten characters. It is a bot like those in the games, so it
   wears the same small robot beside its name, and is called after its player. It lives on this device: helper3d.js draws it, helper-core.js walks it.
     TPHelper.ON            the one switch: false, and there is no helper anywhere
     TPHelper.kept()        { a: one of the ten, on: with me when I come back, talk }          TPHelper.name(player)   "Grace's helper" · "Grace님의 도우미"
     TPHelper.tag(player)   that name with the robot, as HTML        TPHelper.join(H, o)   the page has a world with helpers()  { me(), told(a), paint(), line(), ic(name), doing() what I do now: "dance", "sit", "ride" … }
     TPHelper.press(what)   "go" call or send off · "pick" · "talk" · "a:koala" · "five" · "dance" · "sit" · "photo"          TPHelper.row()  its line for the bag        TPHelper.card(what)  its small window: "card", "pick"   says(player)  a friend's one, in a bubble
     TPHelper.makeRoom(owner)   somebody real wants the place beside them: it waves and is gone       TPHelper.hush(on)   it says nothing just now */
(function(root){
"use strict";
var KEY = "tp_helper", H = null, O = null, R = null, busy = false;
var W = {
  mine: ["My helper", "내 도우미"], short: ["Helper", "도우미"], of: ["{name}'s helper", "{name}님의 도우미"], plain: ["A helper", "도우미"], call: ["Call", "부르기"], off: ["Send off", "보내기"], callIt: ["Call my helper", "도우미 부르기"], offIt: ["Send my helper off", "도우미 보내기"],
  is: ["A small bot that comes along. Nobody else is playing it.", "함께 다니는 작은 봇이에요. 다른 사람이 조종하지 않아요."], theirs: ["A small bot that comes along with {name}.", "{name}님과 함께 다니는 작은 봇이에요."], pick: ["Choose another", "다른 도우미 고르기"], swap: ["Change", "바꾸기"], who: ["Who comes along?", "누구와 함께할까요?"], five: ["High five", "하이파이브"], dance: ["Dance", "함께 춤추기"], sit: ["Sit with me", "함께 앉기"], stop: ["Stop", "그만"], rise: ["Stand up", "일어나기"], photo: ["Photo", "사진 찍기"],
  talk: ["Talks now and then", "가끔 말하기"], close: ["Close", "닫기"], sorry: ["Your helper couldn't come just now. Try again.", "도우미가 지금 올 수 없었어요. 다시 불러 주세요."]
};
var TEN = ["dolphin", "wombat", "turtle", "cockatoo", "koala", "platypus", "kookaburra", "magpie", "kangaroo", "wallaby"];
function l(p){ return p[RRG.langPref() === "ko" ? 1 : 0]; }
function w(k, p){ return l(W[k]).replace(/\{(\w+)\}/g, function(m, x){ return p && p[x] != null ? p[x] : ""; }); }
function esc(x){ return escapeHTML(String(x == null ? "" : x)); }
function kept(){ var k = {}; try { k = JSON.parse(localStorage.getItem(KEY) || "{}") || {}; } catch(e){} return { a: TEN.indexOf(k.a) >= 0 ? k.a : "", on: k.on === true, talk: k.talk !== false }; }
function keep(x){ var k = Object.assign(kept(), x); try { localStorage.setItem(KEY, JSON.stringify(k)); } catch(e){} return k; }
/* the first time: somebody else than I am myself */
function first(){ var me = O && O.me() || {}, L = TEN.filter(function(a){ return a !== me.avatarId; }); return L[Math.floor(Math.random() * L.length)]; }
function name(n){ return n ? w("of", { name: n }) : w("plain"); }
function here(){ return !!(H && H.with("me")); }
function ico(n){ return O && O.ic ? O.ic(n) : RRG.ic(n); }
/* what the two of us can do together. In a vehicle or a boat it sits beside me already: a photo is left */
function deeds(){ var d = O && O.doing ? O.doing() : "", b = function(a, i, k){ return '<button type="button" data-hp="' + a + '">' + ico(i) + "<span>" + esc(w(k)) + "</span></button>"; }, L = d === "ride" ? [] : [b("five", "hand", "five"), b("dance", d === "dance" ? "stop" : "music", d === "dance" ? "stop" : "dance"), b("sit", d === "sit" ? "stand" : "seat", d === "sit" ? "rise" : "sit")]; L.push(b("photo", "picture", "photo"));
  return '<div class="vl-two hp-do' + (L.length < 2 ? " one" : "") + '">' + L.join("") + "</div>"; }
var S = root.TPHelper = { ON: true, W: W, TEN: TEN, kept: kept, name: name, here: here,
  tag: function(n){ return nameHTML({ name: name(n), isBot: true }); },
  /* vehicles and boats with a second place: { room(owner), along(owner, person) }; whenever they arrive, before or after the helper */
  rides: function(r){ R = r; if (H) H.rides(r); },
  join: function(h, o){ H = h; O = o; if (H){ H.talk(kept().talk); if (R) H.rides(R); } if (S.ON && H && kept().on && kept().a) call(true); },
  leave: function(){ H = O = null; },
  hush: function(on){ if (H) H.hush(on); },
  makeRoom: function(owner){ if (H) { if (owner === "me" || !owner){ H.send("me"); told(""); } else H.send(owner); } },
  /* its line in the bag: the face, the name, one button; the face opens the choice */
  row: function(){ if (!S.ON) return ""; var k = kept(), on = here(); return '<div class="hp-row"><button type="button" class="hp-face" data-hp="pick" aria-label="' + esc(w("pick")) + '">' + (k.a ? avatarHTML({ avatarId: k.a, look: null }) : ico("userplus")) + '</button><span class="hp-name">' + nameHTML({ name: w("mine"), isBot: true }) + '</span><button type="button" class="hp-go' + (on ? " on" : "") + '" data-hp="go" aria-pressed="' + on + '">' + esc(w(on ? "off" : "call")) + "</button></div>"; },
  button: function(){ return S.ON ? { on: here(), words: w(here() ? "off" : "short"), full: w(here() ? "offIt" : "callIt") } : null; },
  card: function(what, back){
    var x = '<button type="button" class="vl-shut" data-hp="shut" aria-label="' + esc(w("close")) + '">' + ico("x") + "</button>", k = kept();
    if (what === "pick") return '<div class="vl-card hp-pick" role="dialog" aria-label="' + esc(w("who")) + '"><div class="ws-head">' + (back ? '<button type="button" data-hp="back" aria-label="' + esc(l(["Back", "뒤로"])) + '">' + ico("left") + "</button>" : "") + "<h2>" + esc(w("who")) + '</h2><button type="button" data-hp="shut" aria-label="' + esc(w("close")) + '">' + ico("x") + '</button></div><div class="hp-ten">' + TEN.map(function(a){ return '<button type="button" data-hp="a:' + a + '" class="' + (a === k.a ? "on" : "") + '" aria-pressed="' + (a === k.a) + '">' + avatarHTML({ avatarId: a, look: null }) + "<span>" + esc(avatarName(avatarById(a))) + "</span></button>"; }).join("") + "</div></div>";
    return '<div class="vl-card" role="dialog" aria-label="' + esc(w("mine")) + '">' + x + '<div class="vl-head"><span class="vl-face">' + avatarHTML({ avatarId: k.a, look: null }) + "</span><div><h2>" + nameHTML({ name: w("mine"), isBot: true }) + "</h2><p>" + esc(w("is")) + '</p></div></div>' + deeds() + '<button type="button" class="hp-talk" data-hp="talk" role="switch" aria-checked="' + k.talk + '"><span>' + esc(w("talk")) + '</span><i aria-hidden="true"></i></button><div class="vl-two"><button type="button" data-hp="pick">' + ico("users") + "<span>" + esc(w("swap")) + '</span></button><button type="button" data-hp="go"><span>' + esc(w("off")) + "</span></button></div></div>";
  },
  /* what a friend's helper answers when it is tapped */
  says: function(player){ return w("theirs", { name: player }); },
  /* answers what the page has to show now: "" shut its card, "pick", "card", or null for nothing */
  press: function(a){
    if (!S.ON || !H) return null; if (a === "go"){ if (here() || busy) send(); else if (!kept().a) return "pick"; else call(); return ""; } if (a === "pick" || a === "card") return a; if (a === "talk"){ var k = keep({ talk: !kept().talk }); H.talk(k.talk); return "card"; }
    if (a.indexOf("a:") === 0){ var b = a.slice(2); if (TEN.indexOf(b) < 0) return null; keep({ a: b }); call(); return ""; } if (a === "shut") return ""; return null;
  }
};
function told(a){ if (O && O.told) O.told(a); if (O && O.paint) O.paint(); }
function call(quietly){ var a = kept().a || first(); keep({ a: a, on: true }); busy = true; H.call("me", a, { quiet: !!quietly }).then(function(ok){ busy = false; if (ok) told(a); else { keep({ on: false }); if (O && O.line) O.line(w("sorry")); if (O && O.paint) O.paint(); } }); if (O && O.paint) O.paint(); }
function send(){ busy = false; keep({ on: false }); H.send("me"); told(""); }
if (typeof module !== "undefined") module.exports = S;
})(typeof window !== "undefined" ? window : globalThis);
