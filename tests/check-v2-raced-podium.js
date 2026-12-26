// check-v2-raced-podium: the podium of Fast & Victorious stands in the place that was raced, and the podium of the two word games
// is a film in several scenes (podium3d-scene.js film(), podium3d-places.js raced()). The owner, 26 Dec 2026: "a bit more
// dramatic, triumphant, and longer", "none of the different scenes", and yes to "should it stand in the place you just raced?".
// Fails when
//   · it is one long look from one spot again, or a shot is too short to be seen
//   · in a team game a shot is of one player, or passes some of them faster than others
//   · a place stops standing in its own world, holds the results up, or keeps the race's land when it goes
//   · an animal other than the white doves stands on the Mountain
// node tests/check-v2-raced-podium.js
const fs = require("fs"), path = require("path"), vm = require("vm"), root = path.join(__dirname, ".."), read = f => fs.readFileSync(path.join(root, f), "utf8");
let pass = 0, fail = 0; const check = (n, ok, more) => { ok ? pass++ : (fail++, console.log("FAIL  " + n + (more ? ": " + more : ""))); };
const P = read("podium3d.js"), S = read("podium3d-scene.js"), L = read("podium3d-places.js"), W = read("podium3d-show.js"), app = read("app-common.js"), race = read("race3d.js");
const c = { RRG: {} }; vm.createContext(c); vm.runInContext(app.slice(app.indexOf("RRG.recapMs = "), app.indexOf("\n};", app.indexOf("RRG.podiumAt = ")) + 3), c);

(async function(){
  const strip = s => s.replace(/^import .*$/gm, ""), some = s => { const i = W.indexOf("export const slow"), j = W.indexOf("/* how far away something"); return s + W.slice(i, j).replace(/export /g, ""); };
  const src = some("const [THREE,TAU,HP,P,merge,slab,box,ball,cyl,paint,glow,tex,soft,beam,rnd]=[];const clamp=(v,a,b)=>Math.min(b,Math.max(a,v)),lerp=(a,b,u)=>a+(b-a)*u,ease=u=>u,easeOut=u=>u,back=u=>u;\n") + strip(S);
  const { film, plan, ONE, PHOTO } = await import("data:text/javascript," + encodeURIComponent(src));
  const ids = (n, k) => Array.from({ length: n }, (_, i) => "p" + (k + i)), fly = { p: [[-20, 12, 40], [-8, 5, 21]], q: [[0, 3, 0], [0, 2, 0]], f: [46, 40] };
  for (const [name, n, team] of [["one winner alone", [1, 1, 0]], ["three places", [1, 1, 1]], ["ties", [3, 1, 2]], ["ten who tie", [10, 0, 0]], ["two teams", [5, 5, 0], true], ["one against nine", [1, 9, 0], true]]) for (const asp of [1.78, 0.7]){
    let k = 0; const g = n.map((q, i) => ({ place: i + 1, ids: ids(q, (k += q) - q) })).filter(x => x.ids.length), at = c.RRG.podiumAt(g.map(x => x.place)), lay = plan(g, [], !!team, asp < 1), marks = g.map(x => x.place).sort((a, b) => at[a] - at[b]);
    const F = film({ lay, at, marks, asp, team: !!team, others: 0, open: fly, party: fly, calm: false }), T = F.map((s, i) => (s.d || F[i + 1].at - Math.max(0, s.at)) / 1000), who = name + (asp < 1 ? ", on a phone" : "");
    check(who + ": at least five scenes, one after the other", F.length >= 5 && F.every((s, i) => !i || s.at > F[i - 1].at));
    check(who + ": each is there long enough to be seen", T.every(t => t >= 0.6), T.map(t => t.toFixed(1)).join());
    check(who + ": it ends on everyone together, before the results take over", F[F.length - 1].one && F[F.length - 1].at === at[1] + ONE && at[1] + PHOTO + 1500 <= c.RRG.recapMs);
    const look = F.map(s => s.f(0.5)); check(who + ": every cut is to another picture", look.every((a, i) => !i || Math.hypot(...a.p.map((v, j) => v - look[i - 1].p[j])) + Math.hypot(...a.q.map((v, j) => v - look[i - 1].q[j])) > 1.2));
    if (team){
      const near = F.filter(s => s.name === "along the faces")[0], one = lay.steps.filter(s => s.place === 1)[0], X = [0.15, 0.3, 0.45, 0.6, 0.75].map(u => near.f(u).p[0]), step = X.slice(1).map((x, i) => x - X[i]);
      check(who + ": the picture goes past everybody at one speed", Math.max(...step.map(Math.abs)) < Math.min(...step.map(Math.abs)) * 1.6);
      const w = F.filter(s => s.name === "they are there")[0].f(0), d = Math.hypot(w.p[0] - w.q[0], w.p[1] - w.q[1], w.p[2] - w.q[2]), wide = 2 * d * Math.tan(w.f * Math.PI / 360) * asp; check(who + ": the winners are shown as a whole team", wide >= one.w * 0.92, wide.toFixed(1) + " of " + one.w.toFixed(1));
    }
  }
  check("asked for less movement, the camera stays where it is", (() => { const lay = plan([{ place: 1, ids: ["a"] }, { place: 2, ids: ["b"] }], [], false, false), at = c.RRG.podiumAt([1, 2]), F = film({ lay, at, marks: [2, 1], asp: 1.6, others: 0, open: fly, party: fly, calm: true }), l = F[F.length - 1]; return l.f(0).p.join() === l.f(1).p.join(); })());

  /* the place that was raced */
  const ids7 = eval((/for \(const id of (\["circuit"[^\]]*\])/.exec(read("tests/flights.mjs")) || [])[1] || "[]"), R = L.slice(L.indexOf("export async function raced("), L.indexOf("/* ---------- Stamp the Word"));
  check("all seven tracks are there, each with its own start line", ids7.length === 7 && ids7.every(id => /\bline\(o\)/.test(read("race-tracks/" + id + ".js"))));
  check("it stands in the track's own world, in the light in which the race ended", /T\.line\(\{[^}]*from: to, to,/.test(R) && /raced\(R\.id, R\.to, V\)/.test(P) && /place: raced \|\| /.test(P));
  check("only where that race was drawn in 3D; a small device keeps the simple finish line", /R = o\.place === "finish" && !slim && !S\.calm && window\.Race3D && Race3D\.ok && o\.track && Race3D\.drawn && Race3D\.drawn\(o\.track\.id\)/.test(P) && /drawn = id => !!defs\[id\] && !defs\[id\]\.then && !heavy\.has\(id\)/.test(race));
  check("the podium never waits for it: until shortly before it has to begin", /Promise\.race\(\[Promise\.resolve\(world\), new Promise\(function\(go\)\{ setTimeout\(go, Math\.max\(400, S\.until - o\.clock\(\) - 2200\)\); \}\)\]\)/.test(P));
  check("the race's land goes back when the podium does, also when nobody waits for it any more", /dead = true; if \(place\.end\) try \{ place\.end\(\); \}/.test(S) && /if \(gone\(\)\) \{ if \(place\.end\) place\.end\(\); window\.TPGL\.free\(gl\); return null; \}/.test(S));
  check("the road under it is the raced one, painted by the race itself", /window\.Race3D\.paper = road => paintRoad\(/.test(race) && /Race3D\.paper\(T\.road\)/.test(R));
  /* v2.522.0 asked for the place while the page was already getting the next race ready, and stood there: the last race's own track counts */
  const tr = read("race-track.js"), v = { known: () => true }; vm.createContext(v); vm.runInContext(["valid", "part", "raced"].map(n => (new RegExp("function " + n + "\\([^\\n]*").exec(tr) || [""])[0]).join("\n"), v);
  const last = v.raced({ status: "finished", track: { id: "beach", from: 0.5, to: 1 }, matchRound: 2, matchRounds: 2 });
  check("it is the place that was raced, not the one that comes next", last && last.id === "beach" && last.from === 0.75 && last.to === 1 && /place: "finish", track: RaceTrack\.raced\(room\)/.test(read("fast-victorious.html")) && !/Race3D\.place\(\)/.test(P), JSON.stringify(last));
  check("the Mountain's only animals are its white doves", /wild: id === 'mountain'/.test(R) && /if \(o\.wild\) \{ people\.length = 0;/.test(L) && L.indexOf("if (o.wild)") > L.lastIndexOf("people.push", L.indexOf("crowd(o.lite ? people.filter((p, i) => i % 3")));
  check("names stand over heads, but not when the whole place is seen from far", /lastShot && lastShot\.party\) return \{ id: a\.id, on: false \}/.test(S));
  console.log((fail ? "FAILED" : "OK") + " check-v2-raced-podium: " + pass + " passed, " + fail + " failed"); process.exit(fail ? 1 : 0);
})();
