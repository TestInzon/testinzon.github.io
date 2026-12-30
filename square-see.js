/* square-see.js: "Who sees me" in the world: everyone, friends only, completely hidden
   ─────────────────────────────────────────────────────────────────
   The owner, 28 Dec 2026, to the choice of everyone or friends only: "Yeah, we can do that, and even a completely hidden one as well."
   It works both ways: whom I hide from I don't see either. Remembered on the account (prefs/see), the same on every device; the bag shows which it is, and the
   sign beside the village's name too. How it is kept from strangers: square-net.js (o.see) and Firebase itself (world/own: friends alone can read it).
   A ghost admin (status.js; the owner, 30 Dec 2026: "But can still see them") is seen by nobody and sees whoever is seen by everybody: "ghost", whatever is
   chosen here, and the choice stands again once the ghost is over. The card says to everybody that an admin may look in unseen.
     TPSee.now()  "all" | "friends" | "off" | "ghost", or "" while the account hasn't said yet: until then nobody is told that I am here
     TPSee.set(k)      TPSee.on(f)  f() when it changes, here or on another device      TPSee.page()  the card's inside      TPSee.word()  [EN, KO] of the one now */
(function(root){
"use strict";
var KEY = "see", known = false, on = [], IC = { all: "users", friends: "<circle cx='8.5' cy='9' r='3.2'/><path d='M2.8 19c.5-3.300 2.700-5.200 5.700-5.200s5.200 1.900 5.700 5.200'/><path d='M17.200 13.600l-2.500-2.500a1.700 1.700 0 0 1 2.500-2.300 1.700 1.700 0 0 1 2.500 2.300z'/>", off: "eyeoff" };
var W = { title: ["Who sees me", "누가 나를 보나요"], all: ["Everyone", "모두"], friends: ["Friends only", "친구만"], off: ["Hidden", "숨기"],
  allP: ["Everybody here sees you, and you see them.", "여기 있는 모두가 나를 보고, 나도 모두를 봐요."], friendsP: ["Only your friends see you, and you see only them.", "친구만 나를 보고, 나도 친구만 봐요."], offP: ["Nobody sees you, and you see nobody.", "아무도 나를 못 보고, 나도 아무도 못 봐요."],
  admin: ["A site admin may look in unseen.", "사이트 관리자는 보이지 않게 둘러볼 수 있어요."],
  ghost: ["Ghost Admin", "유령 관리자"], isGhost: ["Nobody sees you now, and you see the others", "이제 아무도 나를 못 보고, 나는 다른 사람들을 봐요"],
  note: ["In a lobby, its players always see you. You can only share a boat when everyone sees you.", "대기실에서는 함께 있는 사람들이 언제나 나를 봐요. 배는 모두에게 보일 때만 같이 탈 수 있어요."],
  isAll: ["Everybody here sees you now", "이제 모두가 나를 봐요"], isFriends: ["Only your friends see you now", "이제 친구만 나를 봐요"], isOff: ["Nobody sees you now", "이제 아무도 나를 못 봐요"] };
function kind(v){ return v === "friends" || v === "off" ? v : "all"; }
function status(){ return root.TPStatus && TPStatus.ghost ? TPStatus : null; }
/* told only once the account has said both: how one is seen here, and which status it is (a ghost must not be shown for its first half second) */
function now(){ var S = status(); return !RRG.user ? "all" : S && S.ghost() ? "ghost" : !known || S && S.chosen() === null ? "" : kind(rrgPrefGet(KEY, "all")); }
function tell(){ on.forEach(function(f){ f(); }); }
/* the account's own word comes first: whoever hid on the phone isn't shown by the computer for its first second. rrgPrefAdopt gives an account without one what this device has */
var last = ""; function look(){ var n = now(); if (n === last) return; last = n; if (n) tell(); }
rrgWatchPref(KEY, function(v){ var was = now(); rrgPrefAdopt(KEY, v); known = true; last = now(); if (was !== last) tell(); }); if (status()){ TPStatus.onChange(look); TPStatus.onGhost(look); }
root.TPSee = { now: now, on: function(f){ on.push(f); }, W: W, icon: function(k){ return IC[k || now() || "all"]; }, word: function(){ return W[now() || "all"]; }, said: function(){ return W["is" + now().charAt(0).toUpperCase() + now().slice(1)]; },
  set: function(k){ k = kind(k); if (!known || now() === "ghost" || k === now()) return false; rrgPrefSet(KEY, k); last = k; tell(); return true; },
  page: function(X, l){ var n = now(); return '<div class="ws-list ws-see" role="radiogroup" aria-label="' + escapeHTML(l(W.title)) + '">' + ["all", "friends", "off"].map(function(k){ return '<button type="button" role="radio" data-sq="see" data-g="' + k + '" aria-checked="' + (k === n) + '">' + X.ic(IC[k]) + "<span>" + escapeHTML(l(W[k])) + "<small>" + escapeHTML(l(W[k + "P"])) + "</small></span>" + (k === n ? RRG.ic("check") : "") + "</button>"; }).join("") + "</div><p class=\"ws-note\">" + escapeHTML(l(W.admin)) + "</p><p class=\"ws-note\">" + escapeHTML(l(W.note)) + "</p>"; } };
})(window);
