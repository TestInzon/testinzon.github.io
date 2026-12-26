// check-v2-calm: a tie builds up, it never flickers. The owner, 26 December 2026: "the tie shuffle can be very jarring maybe bc it
// too fast (when it changes camera angle between characters)". With two tied a push lasted 0.65 s, with five 0.26 s. It fails if
//   somebody's turn is under 0.9 s, or one tied player gets longer or shorter than another, or a turn has no beat to be heard;
//   the picture changes its mind more than three times in a second, or slides by more than a tenth of its height in a tenth of one;
//   there is no breath, everybody level, before one breaks through; or anything before that tells who it will be;
//   the vote on the places has a rhythm of its own, or longer than the room waits; Fast mode turns quicker instead of fewer times;
//   another camera in Impostor changes sooner than after nine tenths of a second (flights.mjs looks at the ones that fly).
//   node tests/check-v2-calm.js
const fs = require("fs"), path = require("path"), read = f => fs.readFileSync(path.join(__dirname, "..", f), "utf8"); let pass = 0, fail = 0; const check = (n, ok, x) => { if (ok) pass++; else { fail++; console.log("FAIL " + n + (x !== undefined ? ": " + x : "")); } };
const cine = read("impostor-cine.js"), game = read("impostor-3d/game.js"), film = read("impostor-3d/film.js"), css = read("impostor-cine.css");
const tiePlan = new Function(cine.slice(cine.indexOf("  function tiePlan("), cine.indexOf("  function clash(")) + "\nreturn tiePlan;")();
(async () => {
  const { tieBands } = await import("data:text/javascript," + encodeURIComponent(read("impostor-3d/ease.js") + read("impostor-3d/tie.js").replace(/^import .*$/m, "")));
  for (const quick of [false, true]) for (let n = 2; n <= 10; n++){
    const p = tiePlan(n, 1 % n, quick), N = n + " tied" + (quick ? ", quick" : ""), had = Array(n).fill(0); p.turns.forEach(q => q.who.forEach(k => { had[k] += q.len; }));
    check(N + ": nobody's turn is under nine tenths of a second", p.turns.every(q => q.len >= .9), p.turns.map(q => q.len)); check(N + ": the same time for everybody", had.every(v => Math.abs(v - had[0]) < 1e-9 && v > 0), had); check(N + ": it doesn't take for ever", p.end <= (quick ? 4.7 : 7.4), p.end);
    const dt = .02, at = t => tieBands(t, n, n - 1, p), hs = []; for (let t = 0; t < p.hit - .01; t += dt) hs.push(at(t).h);
    let quickest = 0; for (let i = 5; i < hs.length; i++) for (let k = 0; k < n; k++) quickest = Math.max(quickest, Math.abs(hs[i][k] - hs[i - 5][k])); check(N + ": the picture slides, it doesn't jump", quickest <= .11, quickest.toFixed(3));
    const turns = []; for (let k = 0; k < n; k++){ let dir = 0; for (let i = 1; i < hs.length; i++){ const d = hs[i][k] - hs[i - 1][k], s = Math.abs(d) < 1e-5 ? dir : Math.sign(d); if (dir && s && s !== dir) turns.push(i * dt); if (s) dir = s; } }
    const beats = [...new Set(turns.map(t => Math.round(t / .15)))]; let most = 0; for (const a of beats) most = Math.max(most, beats.filter(x => x >= a && x < a + 1 / .15).length); check(N + ": it changes its mind three times a second at most", most <= 3, most);
    const rest = at(p.hit - .05).h; check(N + ": a breath, everybody level, before one breaks through", p.hit - (p.turns[p.turns.length - 1].at + p.turns[p.turns.length - 1].len) >= .4 && rest.every(v => Math.abs(v - 1 / n) < .005), rest.map(v => v.toFixed(3)));
  }
  check("the flat scene, the film and the places go by the same turns", /plan\.turns\.forEach\(function\(q\)\{[^\n]*light\(q\.who\); sfx\("heart"\)/.test(cine) && /impMoment\("tie", \{ pids: order, pick: pick, plan: plan \}\)/.test(cine) && /plan: d\.plan/.test(game) && /tiePlan\(tied\.length, [^)]*, true\)/.test(game) && /tieBands\(t, n, win, plan\)/.test(film));
  check("who begins says nothing about who is drawn", !/pick/.test(/const order = tied\.slice\(\)[^\n]*/.exec(cine)[0])); check("Fast mode has fewer turns, not quicker ones", /exact: true/.test(cine) && tiePlan(2, 0, true).turns.length < tiePlan(2, 0).turns.length);
  check("on the flat scene a light takes its time to come and go", +(/\.cine-duel > span\{[^}]*transform (\.\d+)s/.exec(css) || [])[1] >= .35);
  const deal = +/IMP_DEAL_MS = (\d+) \* 1000/.exec(read("impostor.html"))[1]; check("the room waits for a tie between places as well", deal >= tiePlan(3, 0, true).end + 8, deal);
  check("one unmasked face stays before the next", +/const gap = (\d+)/.exec(game)[1] >= 1200); check("in the talk the camera stays with one before it goes to the next", +/t - last\.at < ([\d.]+)/.exec(game)[1] >= 2);
  console.log("check-v2-calm: " + pass + "/" + (pass + fail)); process.exit(fail ? 1 : 0);
})();
