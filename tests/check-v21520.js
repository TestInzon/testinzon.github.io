// check-v21520: the winner podium in 3D (v2.152.0): the same in every game,
// in step on every device, fair to teams, never in the way.
// node tests/check-v21520.js
const fs = require("fs"), path = require("path"), vm = require("vm"), read = f => fs.readFileSync(path.join(__dirname, "..", f), "utf8");
let pass = 0, fail = 0; const check = (n, ok) => { ok ? pass++ : (fail++, console.log("FAIL  " + n)); };
const P = read("podium3d.js"), S = read("podium3d-scene.js"), L = read("podium3d-places.js"), K = read("podium3d-kit.js"), all = P + S + L + K, app = read("app-common.js");
const pages = ["fast-victorious.html", "stamp.html"], html = pages.map(read);

// 1. one timing, taken from the shared clock
const c = { RRG: {} }; vm.createContext(c); vm.runInContext(app.slice(app.indexOf("RRG.recapMs = "), app.indexOf("\n};", app.indexOf("RRG.podiumAt = ")) + 3), c);
const at = c.RRG.podiumAt([1, 2, 3]), mark = (s, n) => Number((s.match(new RegExp("\\b" + n + " = (\\d+)")) || [])[1]);
check("third, then second, then first", at[3] < at[2] && at[2] < at[1]);
check("a place alone comes sooner, and two places keep the last two moments", c.RRG.podiumAt([1])[1] < at[1] && c.RRG.podiumAt([1, 2])[1] === at[1] && c.RRG.podiumAt([1, 2])[2] === at[2]);
check("the scene and the words over it share their marks", ["CROWD", "ONE", "PHOTO"].every(n => mark(P, n) > 0 && mark(P, n) === mark(S, n)));
check("the group picture is taken well before the results take over", at[1] + mark(P, "PHOTO") + 1500 <= c.RRG.recapMs);
check("both pages use this timing, none keeps its own", html.every(h => h.includes("RRG.podiumAt(") && !/\[1000, 2800, 5400\]/.test(h)));
check("nothing in the scene runs on the device's own clock or dice", !/Date\.now|performance\.now|Math\.random/.test(S + L + K));

// 2. it never holds anybody up
check("it only draws: it never writes to the room", !/\.(set|update|transaction|push)\(\s*["{]|roomRef/.test(P));
const w = P.slice(P.indexOf("var rest = "), P.indexOf("var keep = []"));
check("while somebody types only the files are fetched, nothing is made", /if \(free && !free\(\)\) return [^\n]*prefetch\(/.test(w) && /dataset\.stage === "round"/.test(w) && /requestIdleCallback/.test(w));
check("a device too slow for the 3D race gets the simple scene; the flat podium takes over without 3D, when it is late and when it is too slow", /can = [^;]*TPGL\.can\(\)/.test(P) && /!window\.Race3D\.ok\)\) return true/.test(P) && /e > S\.until/.test(P) && /avg > 170/.test(P) && (P.match(/flat\(S\)/g) || []).length >= 4);
check("it can be skipped, and goes away with the results page", /el\("p3-skip"/.test(P) && html.every(h => /onSkip: (sd|st)RecapSnap/.test(h) && h.includes("Podium3D.close()")) && /at - S\.gone > 2500\) close\(\)/.test(P));
check("less movement asked for: still pictures", /prefers-reduced-motion/.test(P) && /S\.still !== still/.test(P));

// 3. words: English and Korean alike
const tx = vm.runInNewContext("(" + P.slice(P.indexOf("{", P.indexOf("var TX = ")), P.indexOf("};", P.indexOf("var TX = ")) + 1) + ")");
check("the same words in English and Korean", Object.keys(tx.en).join() === Object.keys(tx.ko).join() && Object.keys(tx.ko).every(k => k === "and" || /[가-힣]/.test(tx.ko[k])));
check("the two word games end on the same line (Impostor says which side won: check-v2-side.js)", tx.en.one === "We are one" && tx.ko.one === "우리는 하나");

// 4. who is in it
const ten = ["finn", "wommy", "lumi", "sunny", "koda", "paddy", "kiki", "roo", "wally", "maggie"], party = S.slice(S.indexOf("PARTY = {"), S.indexOf("\n};", S.indexOf("PARTY = {")));
check("each of the ten has a celebration of its own", ten.every(n => new RegExp("\\b" + n + "\\b", "i").test(party)) && (party.match(/at\(u\)/g) || []).length === 10);
check("never the chick, the eagle, the lion, the sheep or the tiger", !/\b(chick|eagle|lion|sheep|tiger)\b/i.test(all));
check("nobody is sad on it", !/['"](sad|worried|droop|crying)['"]/.test(all));
check("the scene is never told a role", !/impostor(?!-3d)|isImp|\brole\b/i.test(S + K));

// the shared shapes have a number of their own: a changed file under an old
// number would reach some browsers in its old form
const kitV = [S, L].map(f => (f.match(/podium3d-kit\.js\?v=(\d+)'/) || [])[1]).join(), KIT = { 1: "6254d6bb6732", 2: "d08b79837fbb" }, sum = require("crypto").createHash("sha256").update(K).digest("hex").slice(0, 12);
check("podium3d-kit.js: its number was raised with its last change (now " + sum + ")", KIT[kitV.split(",")[0]] === sum && new Set(kitV.split(",")).size === 1);

// 5. teams: a whole team together; the group picture: everybody the same
(async function(){
  const src = "const [THREE,TAU,HP,P,merge,slab,box,ball,cyl,paint,glow,tex,soft,beam,rnd]=[];const clamp=(v,a,b)=>Math.min(b,Math.max(a,v)),lerp=(a,b,u)=>a+(b-a)*u,ease=u=>u,easeOut=u=>u,back=u=>u;\n" + S.replace(/^import .*$/gm, "");
  let plan = null; try { plan = (await import("data:text/javascript," + encodeURIComponent(src))).plan; } catch(e){ console.log(String(e).slice(0, 300)); }
  check("the plan of the podium can be read", typeof plan === "function");
  if (plan){
    const ids = n => Array.from({ length: n }, (_, i) => "p" + i), by = (l, a) => a.map(id => l.spots[id].y);
    for (const [a, b] of [[4, 6], [1, 9], [9, 1], [5, 5], [3, 4]]){
      const o = ids(a + b), l = plan([{ place: 1, ids: o.slice(0, a) }, { place: 2, ids: o.slice(a) }], [], true, false, o);
      const top = o.slice(0, a), low = o.slice(a), rows = n => n.length > 5 ? 2 : 1;
      check(a + " against " + b + ": the whole team stands on its own step, above the other", new Set(by(l, top)).size <= rows(top) && new Set(by(l, low)).size <= rows(low) && Math.min(...by(l, top)) > Math.max(...by(l, low)));
    }
    for (let n = 2; n <= 10; n++){
      const o = ids(n), one = g => JSON.stringify(plan(g, o.filter(id => !g.some(x => x.ids.includes(id))), false, false, o).one);
      const a = one([{ place: 1, ids: [o[0]] }, { place: 2, ids: [o[1]] }]), b = one([{ place: 1, ids: [o[1]] }, { place: 2, ids: [o[0]] }]), t = one([{ place: 1, ids: o }]);
      check(n + " people: the group picture doesn't know who won", a === b && a === t && Object.keys(JSON.parse(a)).length === n);
    }
    // nobody stands right behind somebody: with five and five the back row's faces were hidden (v2.161.0)
    const hidden = (o, at) => o.filter(p => o.some(q => { const a = at[p], b = at[q]; return b.z > a.z + 0.3 && b.z < a.z + 2.6 && Math.abs(a.x - b.x) < 0.7; })).length;
    for (const narrow of [false, true]) for (let n = 2; n <= 10; n++){
      const o = ids(n), l = plan([{ place: 1, ids: o }], [], false, narrow, o);
      check(n + " people" + (narrow ? " on a phone" : "") + ": every face is free in the group picture and on one shared step", hidden(o, l.one) === 0 && hidden(o, l.spots) === 0);
    }
  }
  console.log((fail ? "FAILED" : "OK") + " check-v21520: " + pass + " passed, " + fail + " failed"); process.exit(fail ? 1 : 0);
})();
