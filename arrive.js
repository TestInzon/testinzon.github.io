/* arrive.js · one comes to another place of 13 Overworld, and the world says where one is
   ─────────────────────────────────────────────────────────────────
   The owner, 30 Dec 2026: "when changing location biome, have an awesome popup showing where the user is now", "They collect the music when they change biome".

   The first time: a postage stamp of the place lands, what stands there rises out of it like the page of a pop-up book, a ribbon unrolls with the name, the stamp is sealed and
   brings the place's song. After that only the wooden sign under the round map swings in for a few seconds (his word of 04:03: "should appear temporarily showing the location
   but then disappear after some time"). Never both at once.
     const A = TPArrive({ host, lang(), calm, name(place), can(), over(): a talk or a card is open, song(place), found(place), take(place), play(sound), done(place), edge(): where the round map ends,
                         sign(place): show the wooden sign, free(): it can be seen now })
     A.at(place)     every quarter of a second: where one is. It decides by itself whether something is to be shown
     A.on            the big one is on the screen: hints wait (hush in near.js)       A.end()
   NEVER OVER A TALK OR A CARD: one that opens while the stamp shows sends it away at once, softly; the song is one's own by then. If it had hardly been there (SEEN) it comes once more
   when all is closed again and one is still in the place.
   IT NEVER STOPS ANYBODY: nothing in it can be pressed or takes a press away, one walks, rides and flies on. can() false (a verse, a race, a window, the first minute): it waits,
   and is left out if one has gone on by then. The sign waits only for its place in the picture (free). Back and forth over a border: a place shown less than AGAIN ago isn't shown again, and one must have been there for STAY.
   Its pictures: assets/world/arrive-<place>.webp and -sky.webp (tools/place-shots.mjs, tools/place-stamps.py). A place without them has its ribbon alone. */
(function(root){
"use strict";
var STAY = 900, AGAIN = 90000, LONG = 5600, OUT = 420, SEEN = 2600, CALM = 600, W = { new_: ["New song", "새 노래"], mark: ["13 Universe", "13 유니버스"] };
/* the ribbon's colour; words in cream on it read at 4.5 or more */
var INK = { village: "#0A5FC4", harvest: "#A84B12", circuit: "#B0262E", beach: "#0C7480", lake: "#0B6F83", mountain: "#5146B8" };
/* the site's own 13, the dove (tools/dove-solid.svg) */
var DOVE = "M460.5 1312.5V425C460.5 346.5 516.2 296.6 581.9 296.6C645 296.6 673.8 334.3 697 378.0C723.2 383 744.5 405.8 746.5 413.5C734.6 413.7 722.9 411.8 711.7 411.8C661.4 411.8 638.5 443.9 638.5 492.0V1312.5ZM683 769C673.2 619.2 752.2 442 985 442.0C1032.3 442 1072.7 448.5 1120 448.5C1204.6 448.5 1256.5 421.4 1299.5 361.0C1296.4 462 1287.4 580.8 1200 680.0C1137.3 751.3 1056.6 772.7 972 782.5C1038.1 778.5 1081.8 785.7 1145 769.0C1195.6 755.5 1235.9 728 1270.5 691.0C1270.5 754.1 1262.6 807.6 1213 863C1161.7 920.4 1108 932.9 1048 942C1080.2 945.9 1107.9 951.5 1140 951.5C1209.9 951.5 1265.3 921.8 1307 881.0C1310.7 900.1 1312 916.7 1312 936.0C1312 1025.5 1282 1097.9 1200.2 1146.3C1128.4 1188.8 1079.4 1186.3 1003 1189.0C1046 1205.1 1083.3 1214.4 1130 1214.4C1163.9 1214.4 1190.7 1210.8 1220.5 1204.5C1186.9 1242.9 1151.6 1271.5 1105 1291.9C1060.5 1311.3 1015 1318.5 965 1318.5C912.5 1318.5 869.4 1310.8 820 1295.0C770.8 1279.3 731.9 1261.4 686 1236.0C710.7 1184.2 755.3 1130 830 1130.0C887.1 1130 923.9 1156.4 974 1156.4C1034.1 1156.4 1088.4 1107.3 1088.4 1042.0C1088.4 980.5 1046.9 937.4 990 921.9C932.9 906.4 871.8 901 805.5 902.5C831.1 836.8 880.1 798 941.9 767.9C990.8 744.1 1051.5 702.7 1051.5 643.0C1051.5 601.6 1013.9 576.1 973 576.1C860.8 576.1 734.1 690 683 769.0Z";
var PICS = ["village", "harvest", "circuit", "beach", "lake", "mountain"];
/* what is to be shown now, and what not: kept apart from the page for the checks. s: { place, since, shown: { place: when }, last } */
function decide(s, place, now, can, first){
  if (place !== s.place){ s.place = place; s.since = now; } if (s.last === place) return ""; if (now - s.since < STAY || !can) return "";
  if (!first && s.shown[place] !== undefined && now - s.shown[place] < AGAIN){ s.last = place; s.shown[place] = now; return ""; }
  s.last = place; s.shown[place] = now; return first ? "big" : "small";
}
root.TPArriveCore = { decide: decide, STAY: STAY, AGAIN: AGAIN, PICS: PICS, INK: INK, W: W };
if (typeof document === "undefined"){ if (typeof module !== "undefined") module.exports = root.TPArriveCore; return; }
function esc(x){ return escapeHTML(String(x == null ? "" : x)); }
root.TPArrive = function(o){
  var s = { place: "", since: 0, shown: {}, last: "" }, busy = 0, cut = "", el = null, voice = null, T = [], watch = 0, dead = false, got = {};
  function l(p){ return p[o.lang() === "ko" ? 1 : 0]; } function later(f, ms){ T.push(setTimeout(f, ms)); }
  function pics(p){ return PICS.indexOf(p) < 0 ? [] : ["-sky", ""].map(function(x){ return "assets/world/arrive-" + p + x + ".webp"; }); }
  /* the pictures are there before the popup is: nothing pops in later. A slow line gets the ribbon alone after two seconds */
  function ready(p){ var G = got[p]; if (G) return G.ok || performance.now() - G.t > 2000; G = got[p] = { t: performance.now(), ok: !pics(p).length }; Promise.all(pics(p).map(function(u){ var i = new Image(); i.src = u; return i.decode(); })).then(function(){ G.ok = G.whole = true; }, function(){ G.ok = true; }); return G.ok; }
  function html(p, song){
    var P = pics(p), mark = '<svg class="ar-mark" viewBox="0 0 100 100" aria-hidden="true"><circle cx="50" cy="50" r="46"/><circle cx="50" cy="50" r="29"/><path id="arMark" d="M50 83.750a33.750 33.750 0 1 1 .1 0" stroke="none"/><text><textPath href="#arMark" startOffset="50%" text-anchor="middle">' + esc(l(W.mark)) + '</textPath></text><path class="n" transform="translate(50 50) scale(.035) translate(-886 -807.500)" d="' + DOVE + '"/></svg>';
    return '<div class="ar-in">' + (P.length && got[p] && got[p].whole ? '<div class="ar-stamp"><div class="ar-paper"></div><div class="ar-win"><img alt="" src="' + P[0] + '"></div><div class="ar-front"><img alt="" src="' + P[1] + '"></div>' + mark + "</div>" : "") +
      '<div class="ar-say"><div class="ar-band"><i></i><b>' + esc(o.name(p)) + "</b></div>" + (song ? '<p class="ar-song">' + TPSongs.sings() + "<i>" + esc(l(W.new_)) + "</i> " + "<b>" + esc(TPMusic.title(song)) + "</b></p>" : "") + "</div></div>";
  }
  function gone(){ T.forEach(clearTimeout); T = []; clearInterval(watch); watch = 0; if (el){ el.remove(); el = null; } }
  /* once for whoever hears the page instead of seeing it */
  function tell(words){ if (!voice){ voice = document.createElement("p"); voice.className = "ar-voice"; voice.setAttribute("role", "status"); o.host.appendChild(voice); } voice.textContent = words; }
  function show(p, again){
    gone(); cut = ""; if (o.take) o.take(p); var song = o.song(p), mine = el = document.createElement("div"); el.className = "ar big" + (o.name(p).length > 12 ? " long" : "") + (o.calm ? " calm" : ""); el.setAttribute("aria-hidden", "true"); tell(o.name(p) + (song ? ". " + l(W.new_) + ": " + TPMusic.title(song) : "")); el.style.setProperty("--ar", INK[p] || INK.village); var c = o.edge && o.edge(); if (c) el.style.setProperty("--edge", c[0] + 8 + "px"); el.innerHTML = html(p, song); o.host.appendChild(el); var q = el.querySelector(".ar-song"), I = el.firstChild; /* a line of words that comes meanwhile takes the song's place (or stands right under the ribbon), not one's own face below it */ o.host.style.setProperty("--ar-foot", el.offsetTop + I.offsetTop + I.offsetHeight + 10 - (q ? q.offsetHeight + 10 : 0) + "px"); o.host.style.setProperty("--ar-mid", el.offsetLeft + I.offsetLeft + I.offsetWidth / 2 + "px");
    if (o.play && mine.querySelector(".ar-mark")) later(function(){ o.play("stSeal"); }, o.calm ? 0 : 900);
    var t0 = performance.now(), leaving = false; function leave(){ if (leaving) return; leaving = true; clearInterval(watch); watch = 0; mine.classList.add("out"); later(function(){ if (el === mine) gone(); if (o.done) o.done(p); }, OUT); }
    later(leave, LONG); if (o.over) watch = setInterval(function(){ if (!o.over()) return; if (!again && performance.now() - t0 < SEEN) cut = p; T.forEach(clearTimeout); T = []; leave(); }, 60);
  }
  return { at: function(p){ if (dead) return; var now = performance.now(), can = o.can(); if (!can) busy = now; can = can && now - busy > CALM; if (cut && cut !== p) cut = ""; if (cut && can && !el) return show(p, true);
    var first = p !== s.last && !o.found(p); if (first) ready(p); var k = decide(s, p, now, first ? can && ready(p) : o.free(), first); if (k === "big") show(p); else if (k){ gone(); tell(o.name(p)); o.sign(p); } },
    show: show, ready: ready, get on(){ return !!el; }, end: function(){ dead = true; gone(); if (voice) voice.remove(); } };
};
})(typeof window !== "undefined" ? window : globalThis);
