/* sing-core.js · Maggie's own move: she sings, a note for each tap. The tune, whose turn it is in it, and the line the others hear it by. No page, no 3D, no sound
   ─────────────────────────────────────────────────────────────────
   The owner, 30 Dec 2026, of the glide it was before: "Idk what maggies trick did tbh". So now each tap is the next note of a short cheerful tune: tapped fast it is a melody, and after a pause it begins again.
     TPSing.TUNE            the sixteen notes: 1 to 7, sing-1 … sing-7 of tools/sing-sounds.py, C major pentatonic
     TPSing.singer()        { tap(now) → which of the sixteen, 0 to 15 }      now in ms; REST: so long a pause starts it over
     TPSing.write(L) / read(line)      L = [[when, which], …], at most EIGHT, following one another. "sing|t|i|d.d.d": the first one's moment in base 36, which it is, and how long after it the next ones came, in
                            hundredths of a second, base 36. No page trusts a line: read() gives null for anything else
     TPSing.choir(L, d)     of all who sing just now, [[id, how far], …], those one hears: the nearest FEW
   Checked by tests/check-v2-sing.js */
(function(root){
"use strict";
var TUNE = [3, 4, 5, 6, 5, 4, 3, 1, 2, 3, 4, 5, 6, 7, 6, 3], REST = 1500, EIGHT = 8, FEW = 3, FAR = 26;
function singer(){ var i = -1, last = -1e9; return { tap: function(now){ i = now - last > REST ? 0 : (i + 1) % TUNE.length; last = now; return i; }, get on(){ return i; } }; }
function write(L){ var t = Math.round(L[0][0]); return ["sing", t.toString(36), L[0][1].toString(36), L.slice(1, EIGHT).map(function(n){ return Math.max(0, Math.min(1295, Math.round((n[0] - t) / 10))).toString(36); }).join(".")].join("|"); }
function read(line){ var m = typeof line === "string" && line.length < 60 ? /^sing\|([0-9a-z]{6,9})\|([0-9a-f])\|((?:[0-9a-z]{1,2}(?:\.[0-9a-z]{1,2}){0,6})?)$/.exec(line) : null; if (!m) return null; var t = parseInt(m[1], 36), i = parseInt(m[2], 36), L = [[t, i]], was = 0, ok = true; if (m[3]) m[3].split(".").forEach(function(d, k){ var n = parseInt(d, 36) * 10; if (n < was) ok = false; was = n; L.push([t + n, (i + k + 1) % TUNE.length]); }); return ok ? L : null; }
function choir(L){ return L.filter(function(s){ return s[1] < FAR; }).sort(function(a, b){ return a[1] - b[1]; }).slice(0, FEW).map(function(s){ return s[0]; }); }
root.TPSing = { TUNE: TUNE, REST: REST, EIGHT: EIGHT, FEW: FEW, FAR: FAR, singer: singer, write: write, read: read, choir: choir };
if (typeof module === "object" && module.exports) module.exports = root.TPSing;
})(typeof window !== "undefined" ? window : globalThis);
