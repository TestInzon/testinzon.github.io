// check-v2661 — the READY beat opens a match only (v2.66.1).
// The owner, 23 Dec 2026, on whether "Racers, are you ready?" plays every
// round: "only before the first". Round 1 counts READY + 3-2-1 (4.8s);
// every later round counts 3-2-1 alone (2.4s) with the announcer, in
// both games and both languages. This check RUNS the code.
// Fails if: a later round gets the READY beat or its line, round 1 loses
// it, a starter's flip timer disagrees with the room's startAt, or
// Stamp's solo rounds count differently from a room's.
// node tests/check-v2661.js
const fs = require("fs"), path = require("path"), vm = require("vm");
const read = f => fs.readFileSync(path.join(__dirname, "..", f), "utf8");
let pass = 0, fail = 0;
function check(n, ok){ if (ok) pass++; else { fail++; console.log("FAIL  " + n); } }
function sliceFn(src, name){ const i = src.indexOf("function " + name + "("); if (i < 0) return ""; let depth = 0, j = src.indexOf("{", i); for (; j < src.length; j++){ if (src[j] === "{") depth++; else if (src[j] === "}" && --depth === 0) break; } return src.slice(i, j + 1); }

// Fast & Victorious' first count begins with the flight over the track (v2.290.0)
const FLY = +/var FLY = (\d+)/.exec(read("race-track.js"))[1];
for (const page of ["fast-victorious.html", "stamp.html"]){
  const s = read(page);
  const consts = s.slice(s.indexOf("const MP_COUNTDOWN_BEAT_MS"), s.indexOf("function mpOfflineStale"));
  const said = [];
  const num = { textContent: "", classList: { set: new Set(), add(c){ this.set.add(c); }, remove(c){ this.set.delete(c); } }, offsetWidth: 0 };
  const c = { said, num, now: 100000, sdCineGrid: () => ({}), FVCine: { count(){}, scene(){ return ""; } }, $: id => id === "countNum" ? num : { textContent: "" }, RRG: { refText: x => x },
    sdCloudBurst(){}, stFilm(){}, sdFlight(){}, RaceTrack: { FLY }, sfx(){}, sfxSay: l => said.push(l), sdStage: { cdShown: null }, mpState: { room: null }, stSolo: null, mpCountOverdue(){}, Math };
  c.mpServerNow = () => c.now; c.Date = { now: () => c.now };
  vm.createContext(c);
  vm.runInContext(consts + "\n" + sliceFn(s, "sdCountdownTick") + "\nthis.first = mpStartAtNow() - mpServerNow(); this.later = mpStartAtNow(true) - mpServerNow();", c);
  check(page + ": a match's first count is READY + 3-2-1 (4.5s since v2.131.0), after the flight in Fast & Victorious", c.first === 4500 + (page === "stamp.html" ? 0 : FLY));
  check(page + ": a later round's count is 3-2-1 alone (2.4s)", c.later === 2400);
  const count = (startAt) => { said.length = 0; c.sdStage.cdShown = null; c.mpState.room = { startAt, passage: { label: "Rev 1" } };
    const end = startAt; for (; c.now < end; c.now += 100){ vm.runInContext("sdCountdownTick()", c); if (c.now === startAt - 2350 && num.classList.set.has("cd-wait")) said.push("WAIT-SHOWN-IN-3"); } return said.join(); };
  c.now = 200000; const r1 = count(c.now + c.first);
  check(page + ": round 1 says READY, 3, 2, 1", r1 === "ready,3,2,1");
  c.now = 300000; const r2 = count(c.now + c.later);
  check(page + ": a later round says 3, 2, 1 with no READY", r2 === "3,2,1" && !num.classList.set.has("cd-wait"));
  // The starter's flip timer matches the startAt it wrote, at each site.
  const startFn = sliceFn(s, "mpStartMatch"), nextFn = sliceFn(s, page === "stamp.html" ? "stAdvanceWrite" : "mpNextRound");
  check(page + ": starting a match uses the first-round count", /mpStartAtNow\(\)/.test(startFn) && !/mpStartAtNow\(true\)/.test(startFn) && /\}, mpCountdownMs\(\) - MP_START_LEAD_MS\)\);/.test(startFn));
  check(page + ": the next round uses the later-round count for startAt and its flip", /startAt: mpStartAtNow\(true\)/.test(nextFn) && /\}, mpCountdownMs\(true\) - MP_START_LEAD_MS\)\);/.test(nextFn) && !/MP_COUNTDOWN_MS/.test(nextFn));
  const calls = (s.match(/mpStartAtNow\((true)?\)/g) || []).length;
  check(page + ": no other place computes a start (3 call sites)", calls === 3);
  const againFn = sliceFn(s, page === "stamp.html" ? "stAgainWrite" : "mpPlayAgain");   // v2.239.0: the match again, a first round
  check(page + ": playing again uses the first-round count", /startAt: mpStartAtNow\(\)/.test(againFn) && /\}, mpCountdownMs\(\) - MP_START_LEAD_MS\)\);/.test(againFn));
}

// Stamp solo: round 1 READY + 3-2-1, later rounds 3-2-1.
const st = read("stamp.html");
const consts = st.slice(st.indexOf("const MP_COUNTDOWN_BEAT_MS"), st.indexOf("function mpOfflineStale"));
const sc = { now: 1000, timers: [], sdStage: {}, sdApplyStage(){}, stSoloBegin(){}, clearTimeout(){}, mpServerNow: () => null };
sc.Date = { now: () => sc.now }; sc.setTimeout = (f, ms) => { sc.timers.push(ms); return 1; };
vm.createContext(sc);
vm.runInContext(consts + "\n" + sliceFn(st, "stSoloCountdown") + "\nvar stSolo = { round: 1 }; stSoloCountdown(); this.a = [stSolo.startAt - Date.now(), timers[0]]; stSolo.round = 2; stSoloCountdown(); this.b = [stSolo.startAt - Date.now(), timers[1]];", sc);
check("stamp.html: solo round 1 counts READY + 3-2-1, and begins when it ends", sc.a[0] === 4500 && sc.a[1] === 4500);
check("stamp.html: solo round 2 counts 3-2-1 alone, and begins when it ends", sc.b[0] === 2400 && sc.b[1] === 2400);
console.log("check-v2661: " + pass + "/" + (pass + fail));
process.exit(fail ? 1 : 0);
