/* tree-core.js · the village's own tree: the numbers, without a page
   ─────────────────────────────────────────────────────────────────
   The owner, 28 Dec 2026 (on a call): "there's a plant in the middle that can grow"; "if they recite a verse in front of it, any verse from Revelation
   waters it, like +1"; "it can grow from a little seed and it grows into the same tree that's on top of the mountain"; "fruits grow bit by bit as well";
   "set it so that it reaches its full potential at 12,000 verses", and then "keep it going"; "make sure the tree is on maximum growth ... to only have 12 fruits".
   And then: "the maximum amount of trees to have is 12, so that we can say that we recited 144,000 verses"; "in order to complete a tree, at least one of each verse in
   Revelation must be recited". One tree grows at a time, for everybody. FULL waterings and all 404 verses make it complete; then the next one begins, twelve at most, and
   the waterings that came while verses were still missing count for it.
     high(n)      how high it stands after n verses, in metres: the plant shoots up, from the little tree on it rises evenly all the way
                  to the full count ("scale the growth of the tree and its 12 fruits according to the 12,000 verses"), and it is higher after every single one
     fruit(i, n)  how large the i-th of its twelve fruits is, 0 (not there yet) to 1 (ripe). One of each colour: a new one is ripe after every thousand verses, the twelfth when
                  the tree is full; it is seen as a small green one for the last four hundred
     stage(n)     { id, at, next }: which part of its life, since which count, and the count of the next one (0: none)
     now(n, g, c) how it stands: n waterings since the first day, g trees complete, c different verses said for the growing one
                  { tree: 1 to 12, m: waterings of this tree, show: how large it is drawn, waits: only verses are missing, next: the next one may begin, all: all twelve stand }
                  the twelfth fruit stays small and green until the last of the 404 has been said
     no("5:9") = 91, ref(91) = "5:9"      a verse as a number from 1 to 404: that is how it goes over the wire (tree.js)
     again(t, now)   may a verse said at t water again: once in 20 hours for each person, so that one short verse alone doesn't grow it
   Checked by tests/check-v2-tree.js. */
(function(root){
"use strict";
var FULL = 12000, HIGH = 12.6, SMALL = 1.25, BEND = .85, FRUITS = 12, EACH = FULL / FRUITS, BUD = .4, PLANT = 48, AGAIN = 20 * 3600e3, REST = 8000, TREES = 12, VERSES = 404, HELD = FULL - 260;
var COUNT = [20, 29, 22, 11, 14, 17, 17, 13, 21, 11, 19, 17, 18, 20, 8, 21, 18, 24, 21, 15, 27, 21];
/* the moments everybody in the village sees: 404 is every verse of Revelation once; then every fruit */
var STAGES = [["seed", 0], ["sprout", 1], ["plant", 12], ["young", PLANT], ["bloom", 150], ["book", 404]]; for (var f = 1; f < FRUITS; f++) STAGES.push(["fruit", f * EACH]); STAGES.push(["full", FULL]);
function clamp(x, a, b){ return Math.min(b, Math.max(a, x)); }
function high(n){ n = Math.max(0, +n || 0); return n < 1 ? 0 : n <= PLANT ? SMALL * Math.pow(n / PLANT, .33) : SMALL + (HIGH - SMALL) * Math.pow(Math.min(1, (n - PLANT) / (FULL - PLANT)), BEND); }
function begins(i){ return Math.round(EACH * (i + 1 - BUD)); }
function fruit(i, n){ return clamp((n - begins(i)) / (EACH * BUD) * .8 + .2, 0, 1) * (n >= begins(i) ? 1 : 0); }
function hanging(n){ return Math.min(FRUITS, Math.floor(Math.max(0, n) / EACH)); }
function stage(n){ var k = 0; for (var i = 0; i < STAGES.length; i++) if (n >= STAGES[i][1]) k = i; var next = STAGES[k + 1]; return { id: STAGES[k][0], n: hanging(n), at: STAGES[k][1], next: next ? next[1] : 0, then: next ? next[0] : "" }; }
function now(n, g, c){ n = Math.max(0, Math.floor(+n || 0)); g = clamp(Math.floor(+g || 0), 0, TREES); c = clamp(+c || 0, 0, VERSES); if (g >= TREES) return { tree: TREES, m: FULL, show: FULL, c: VERSES, waits: false, next: false, all: true };
  var m = Math.max(0, n - g * FULL), full = c >= VERSES; return { tree: g + 1, m: m, show: Math.min(m, full ? FULL : HELD), c: c, waits: m >= FULL && !full, next: m >= FULL && full, all: false }; }
/* the stages passed on the way from a to b */
function passed(a, b){ return STAGES.filter(function(s){ return s[1] > a && s[1] <= b; }); }
function no(ref){ var m = /^(\d+):(\d+)$/.exec(ref || ""); if (!m || !COUNT[m[1] - 1] || +m[2] < 1 || +m[2] > COUNT[m[1] - 1]) return 0; var n = +m[2]; for (var i = 0; i < m[1] - 1; i++) n += COUNT[i]; return n; }
function ref(n){ n = +n; if (!(n >= 1 && n <= 404) || n % 1) return ""; for (var i = 0; i < 22; i++){ if (n <= COUNT[i]) return i + 1 + ":" + n; n -= COUNT[i]; } return ""; }
function again(t, now){ return !t || t < now - AGAIN; }
var CORE = { FULL: FULL, HIGH: HIGH, FRUITS: FRUITS, EACH: EACH, PLANT: PLANT, AGAIN: AGAIN, REST: REST, TREES: TREES, VERSES: VERSES, now: now, COUNT: COUNT, STAGES: STAGES, high: high, begins: begins, fruit: fruit, hanging: hanging, stage: stage, passed: passed, no: no, ref: ref, again: again };
root.TPTreeCore = CORE; if (typeof module !== "undefined") module.exports = CORE;
})(typeof window !== "undefined" ? window : globalThis);
