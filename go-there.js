/* go-there.js · straight to a place one has been to
   ─────────────────────────────────────────────────────────────────
   The owner, 2 Jan 2027, of the places on 13 Universe's page: "if user has been there before, allow them to teleport there".

   Found is what the page counts already ("6 of 6 found"): a place whose song one has (TPSongs.found, world-songs.js). Nothing new is kept. Two doors use this:
     universe.html      a found place is a link into the world (TPGo.link); one not found yet has "Show me the way", the same link: square.js sees which of the two it is
     the big map        "Go there" on a found place's card (world-map.js, S.goTo in square.js)
     TPGo.SPOTS         { place: [x, z, what one looks at: x, z] }   where one arrives, for its best side. Village Square has none: there S.arrive() picks one of many round the fountain
     TPGo.link(k, t)    the address that leads there; t: now. One's own spot of a later time goes first, so a refresh doesn't bring one back
     TPGo.asked(search, spot)   { k, t } or null
     TPGo.no(x)         why not just now, one of W, or null. x: { body (world-may.js), carries, company }
   To a friend as well, as far as the arrival spot of the place they are in, if one has been there; from there the way to them is shown: S.canGo, S.goTo in square.js ("allow users to go to their
   friends if they’ve already discovered that place", "but only to main areas"). Nobody is ever set down at a point of their own choice. A NEW PLACE needs a line in SPOTS and in TO (tests/check-v2-go-there.js). */
(function(root){
"use strict";
/* each in the middle of its place, on its road or beside it: no roof, no track, nothing to fetch lies within reach, and the Mountain's is the foot of its road, also for whoever has been on top ("so people can’t cheat their way into the middle of your mountain climb") */
var SPOTS = { harvest: [-179, 287, -203, 277], circuit: [179.5, 249.5, 150, 264], beach: [319.5, 50.5, 262, -18], lake: [-189, -84, -235, -118], mountain: [-146, -105, -113, -113] };
var W = { go: ["Go there", "바로 가기"], once: ["Walk there once, and from then on you can come straight here.", "한번 걸어서 가면, 다음부터는 바로 올 수 있어요."], way: ["Show me the way", "길 안내 받기"],
  carry: ["You’re carrying something for a job. Take it there on foot first.", "맡은 일로 들고 있는 것이 있어요. 먼저 걸어서 가져다주세요."], friend: ["You’re out with a friend just now. Say goodbye first, then you can go straight there.", "지금은 친구와 함께 있어요. 인사하고 헤어진 다음에 바로 갈 수 있어요."], friendOnce: ["{name} is in a place you haven’t been to yet: {at}. Walk there once, and then you can go straight to friends there.", "{name}님은 아직 가 보지 않은 곳에 있어요: {at}. 한번 걸어서 가면, 그다음부터는 거기 있는 친구에게 바로 갈 수 있어요."], gone: ["They aren’t in 13 Universe just now.", "지금은 13 유니버스에 없어요."], here: ["You’re there already.", "이미 여기 있어요."], soon: ["The land out there is still on its way. One moment.", "그곳 땅을 아직 불러오고 있어요. 잠시만요."], race: ["Finish your race first.", "먼저 경주를 마쳐 주세요."], under: ["Come up for air first.", "먼저 물 위로 올라와 주세요."] };
/* towards a friend the button names the place, "Go to the Mountain": one arrives there, not beside them */
var GO = { village: ["Go to Village Square", "마을 광장으로 가기"], lake: ["Go to the lake", "호수로 가기"], mountain: ["Go to the Mountain", "산으로 가기"], harvest: ["Go to Harvest Field", "추수 들판으로 가기"], circuit: ["Go to the circuit", "경주장으로 가기"], beach: ["Go to the beach", "해변으로 가기"] };
/* on the loading page: "Off to …" */
var TO = { village: ["Off to Village Square…", "마을 광장으로 가는 중…"], lake: ["Off to the lake…", "호수로 가는 중…"], mountain: ["Off to the Mountain…", "산으로 가는 중…"], harvest: ["Off to Harvest Field…", "추수 들판으로 가는 중…"], circuit: ["Off to the race day circuit…", "경주장으로 가는 중…"], beach: ["Off to the beach road…", "해변 도로로 가는 중…"] };
function known(k){ return k === "village" || Object.prototype.hasOwnProperty.call(SPOTS, k); }
function link(k, t){ return "square.html?go=" + k + "." + Math.floor(t).toString(36); }
function asked(search, spot){ var m = /[?&]go=([a-z]{2,12})\.([0-9a-z]{6,11})(?:&|$)/.exec(search || ""), t = m ? parseInt(m[2], 36) : 0; return m && known(m[1]) && !(spot && spot.t > t) ? { k: m[1], t: t } : null; }
function no(x){ return x.body === "race" ? W.race : x.body === "pearls" ? W.under : x.company || /^(guest|shell|two)$/.test(x.body) ? W.friend : x.carries ? W.carry : null; }
root.TPGo = { SPOTS: SPOTS, W: W, TO: TO, GO: GO, known: known, link: link, asked: asked, no: no };
if (typeof module !== "undefined") module.exports = root.TPGo;
})(typeof window !== "undefined" ? window : globalThis);
