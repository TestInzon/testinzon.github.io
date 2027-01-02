/* world-may.js · what one can do in which state: one table for all of 13 Universe
   ─────────────────────────────────────────────────────────────────
   The owner, 2 Jan 2027, of somebody who fished inside a house: "shouldn't be able to fish while indoors (best to find and fix logic bugs like this during the next stress test ok)".
   Every button used to decide for itself where it has no place, and each forgot another one. Now each has one row here, with an answer for every state; near.js, the buttons at the foot and the bag ask it.
     TPMay.BODIES   what somebody is doing: exactly one of them at a time (square.js, am())          TPMay.PLACES   where: out of doors, in a house one can walk into, in Stamp's hall
     TPMay.ROWS     { action: "+++-…" }   one sign for each of BODIES, a space, one for each of PLACES          + yes    < yes, and what one was doing ends first    - no
     TPMay.BAG      { tile or row of the bag: its action, "" for none }
     TPMay.kind(id)        the action behind a thing of near.js, "" for one that has no row yet
     TPMay.ok(action, { body, place })          may it be done. An action without a row: only on one's feet out of doors, so that a forgotten row takes a button away and never lets one do something odd
   A new action needs a row, a new state a sign in every row: tests/check-v2-may.js fails until both are there, and tests/states.mjs tries the whole table in the real world. */
(function(root){
"use strict";
var BODIES = ["foot", "seat", "air", "climb", "slide", "swim", "dive", "pearls", "wheels", "flying", "guest", "boat", "rod", "shell", "two", "race"], PLACES = ["out", "room", "hall"];
/* foot: standing, walking, also on a roof     seat: a bench, a chair, the grass     air: a fall or a high jump     climb: a wall, a ledge, a tree     slide: the long slide     swim, dive: in open water     pearls: down at the reef
   wheels: driving     flying: wings or the hang glider, off the ground     guest: along on a friend's ride     boat: aboard     rod: fishing     shell: up on Lumi     two: working at something with a friend     race: lined up or racing */
var ROWS = {
  /*          fsacsSdpwFgbrLt*  orh */
  door:      "++------+-+----- +--",
  hallDoor:  "+--------------- +--",
  hallOut:   "+--------------- --+",
  gold:      "+--------------- --+",
  indoors:   "+--------------- -+-",
  knock:     "+--------------- +--",
  bell:      "+--------------- +--",
  seat:      "+--------------- ++-",
  rise:      "-+-------------- ++-",
  rest:      "+--------------- +--",
  talk:      "+--------------- ++-",
  board:     "+--------------- +--",
  job:       "+-++------------ ++-",
  tree:      "+--------------- +--",
  verse:     "+--------------- +--",
  race:      "++------+------- +--",
  cheer:     "++-------------- +++",
  fish:      "+-------+--+---- +--",
  skip:      "+--------------- +--",
  drink:     "+--------------- +--",
  reef:      "+--------------- +--",
  under:     "-----+---------- +--",
  bottle:    "+----+--+--+---- +--",
  boat:      "+----+-----+---- +--",
  ride:      "+-++-+--+++----- +--",
  shellOn:   "+----+---------- +++",
  shellOff:  "+----++------+-- +++",
  two:       "+-------------+- +--",
  wave:      "+--------------- +++",
  bread:     "++---------+---- +++",
  breadRead: "++--------++-+-- +++",
  thanks:    "+++++++-+++++++- +++",
  /* the two buttons above Jump and the one for speed, two of the faces, three things in the bag, and the map's way home */
  fly:       "+<+++++-++---<-- +--",        /* wheels too: a hang glider that stands open on the ground is one of them, and this button is what it takes off with. Cars and boards have no Fly anyway (ride-ui.js). From v2.1080.0 to v2.1146.0 it said no here, and a pilot
                                                with a friend under the wing had no button left at all (2 Jan 2027: "when two people are on hang glider wasn't letting us fly") */
  own:       "+<+++++--+---<-- +++",
  boost:     "--------++-----+ +--",
  joy:       "+--------------- +++",
  dance:     "+<-------------- +++",
  sit:       "+<-------------- +++",
  camera:    "+<+++++-+++--+-- +++",
  scope:     "++------+-++-+-- +++",
  call:      "+<-------------- ++-",
  square:    "+++++++-+++++++- +++",
  /* straight to a place one has been to (go-there.js): not out of a friend's arms, and not in the middle of a race */
  goto:      "+++++++-++-++--- +++"
};
/* what stands in the bag: its row above, or "" where it can be opened in any state because it changes nothing in the world (a page to read, a setting); of the vehicles' page each one asks "call" when it is picked. Settings (world-settings.js) hold nothing that is done in the world */
var BAG = { moves: "", says: "", camera: "camera", tele: "scope", rides: "", book: "", songs: "", bread: "", helper: "", jobs: "", fish: "", pals: "", pal: "" };
/* the things of near.js by their names there. A name fits one line only ("seatshot", the photo on a bench, once counted as a seat, and the button was gone) */
var IDS = [
  [/^door:(recite|hall)$|^hall-in$/, "hallDoor"], [/^hall-out$/, "hallOut"], [/^gold(-read)?:/, "gold"], [/^(door:(?!recite$|hall$)|shop:)/, "door"], [/^room\d+(read|look|play)$/, "indoors"], [/^(bench|seat(?!shot)|room\d+s\d)/, "seat"], [/^(rise|seatshot)$/, "rise"], [/^rest:/, "rest"],
  [/^(guide|coach|postie|lyle|m-.+|folk-.+)$/, "talk"], [/^board$/, "board"], [/^job:/, "job"], [/^knock$/, "knock"], [/^bell$/, "bell"], [/^tree$/, "tree"], [/^(field(way)?|sand)$/, "verse"], [/^(race|racego|racejoin|lyleJoin)$/, "race"], [/^(raceflag$|win:)/, "cheer"],
  [/^fish$/, "fish"], [/^skip:now$/, "skip"], [/^skip:/, "skip"], [/^spring$/, "drink"], [/^dive(pier)?$/, "reef"], [/^under$/, "under"], [/^bottle:/, "bottle"], [/^boat(jump)?$/, "boat"], [/^ride2?$/, "ride"], [/^shell:on$/, "shellOn"], [/^shell:(off|down)$/, "shellOff"],
  [/^two$/, "two"], [/^met$/, "wave"], [/^energy:thanks$/, "thanks"], [/^bread$/, "bread"], [/^bread:read$/, "breadRead"]
];
function kind(id){ for (var i = 0; i < IDS.length; i++) if (IDS[i][0].test(id)) return IDS[i][1]; return ""; }
function sign(a, x){ var r = ROWS[a] || ROWS.knock, b = BODIES.indexOf(x.body), p = PLACES.indexOf(x.place || "out"); return b < 0 || p < 0 || r.charAt(BODIES.length + 1 + p) === "-" ? "-" : r.charAt(b); }
function ok(a, x){ return sign(a, x) !== "-"; }
/* what is said where something can't be done just now */
var W = { ground: ["Once you’re back on the ground", "땅에 내려오면 할 수 있어요"], call: ["It can’t get to you here. Call it once you stand on the ground.", "여기로는 올 수 없어요. 땅에 서서 불러 주세요."] };
root.TPMay = { BODIES: BODIES, PLACES: PLACES, ROWS: ROWS, BAG: BAG, IDS: IDS, W: W, kind: kind, sign: sign, ok: ok };
if (typeof module !== "undefined") module.exports = root.TPMay;
})(typeof window !== "undefined" ? window : globalThis);
