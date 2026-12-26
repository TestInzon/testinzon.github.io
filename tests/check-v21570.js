// check-v21570: Impostor's winner podium (v2.157.0): points alone decide it, it
// waits for the film, stands in the place that was played, and writes nothing.
// node tests/check-v21570.js
const fs = require("fs"), path = require("path"), vm = require("vm"), read = f => fs.readFileSync(path.join(__dirname, "..", f), "utf8");
let pass = 0, fail = 0; const check = (n, ok) => { ok ? pass++ : (fail++, console.log("FAIL  " + n)); };
const fn = (s, name) => { const i = s.indexOf("function " + name + "("); let d = 0; for (let k = s.indexOf("{", s.indexOf(")", i)); k < s.length; k++){ if (s[k] === "{") d++; if (s[k] === "}" && !--d) return s.slice(i, k + 1); } return ""; };
const P = read("podium3d.js"), I = read("podium3d-impostor.js"), html = read("impostor.html"), game = read("impostor-3d/game.js"), wear = read("impostor-3d/wardrobe.js"), app = read("app-common.js");

// 1. who stands where, run as shipped
const c = { RRG: {}, window: {}, Podium3D: {}, out: null, open: (h, o) => (c.out = o) }; vm.createContext(c);
vm.runInContext(app.slice(app.indexOf("RRG.podiumAt = "), app.indexOf("\n};", app.indexOf("RRG.podiumAt = ")) + 3) + fn(P, "round"), c);
const go = pts => { c.out = null; c.round({}, { rows: pts.map((p, i) => ({ id: "p" + i, name: "N" + i, avatarId: "koala", points: p })), total: n => n + " pts" }); return c.out; };
const steps = o => o.groups.map(g => g.place + ":" + g.ids.join("+")).join(" ");
check("three different totals: three steps, the rest clap", steps(go([1, 3, 0, 2, 0])) === "1:p1 2:p3 3:p0" && go([1, 3, 0, 2, 0]).others.join() === "p2,p4");
check("level points share a step", steps(go([2, 0, 2, 1])) === "1:p0+p2 2:p3");
check("an impostor who got away stands there alone, two stand side by side", steps(go([0, 0, 3, 0])) === "1:p2" && steps(go([0, 2, 0, 2, 0, 0, 0])) === "1:p1+p3");
check("a fourth total isn't on a step, and doesn't fall out of the picture", go([4, 3, 2, 1]).others.join() === "p3" && go([4, 3, 2, 1]).order.length === 4);
check("no points at all, or nobody else there: no podium", go([0, 0, 0]) === null && go([2]) === null);
check("everybody is in the group picture, in the order of the seats", go([0, 1, 0, 3]).order.join() === "p0,p1,p2,p3");

// 2. it gives nothing away and holds nobody up
const pod = fn(html, "impPodium");
check("it waits until the film is over, and stays with its own round", /ImpCine\.busy\(\)\)\{ setTimeout\(go, 200\)/.test(pod) && /r\.round === key/.test(pod));
check("only for a round seen to its end here; none after a round that was called off", /impState\.podiumKey !== key\) return/.test(pod) && /if \(!side\) return/.test(pod));
check("it never writes to the room", !/roomRef|\.set\(|\.update\(/.test(pod));
check("the winning side shares one step, and the podium is never told who the impostor was", /points: side === [^;]*\? 1 : 0 \}/.test(pod) && !/impostorId|isImpostor|\brole\b/.test(I + fn(P, "round")));
check("before the results only files are fetched", /"vote"[^\n]*Podium3D\.warm\([^\n]*return false/.test(pod));
check("it goes when the next round starts, and when somebody leaves", /if \(!on\)\{\s*if \(!host\.hidden\)\{ Podium3D\.close\(\)/.test(pod) && /Podium3D\.close\(\)/.test(fn(html, "impLeaveLocal")));
check("the results and Play again stand under it", html.indexOf('id="impPodium"') < html.indexOf('id="impResultBody"') && html.indexOf('id="impPodium"') < html.indexOf('id="impAgainBtn"'));

// 3. the place and its clothes
const places = game.match(/PLACES = \[([^\]]+)\]/)[1].match(/\w+/g);
check("the place comes from the vote (" + places.join(", ") + ")", /Imp3D\.place/.test(pod) && /get place\(\)/.test(game));
check("every place has its scene and its clothes", places.every(p => fs.existsSync(path.join(__dirname, "../impostor-3d/place-" + p + ".js")) ? /export default Object\.assign\(/.test(read("impostor-3d/place-" + p + ".js")) && /\n  wear: \{/.test(read("impostor-3d/place-" + p + ".js")) && /X\.ready\(o\.set\.place\)/.test(read("podium3d.js")) : new RegExp("\\bPLACES = \\{[^}]*\\b" + p + "\\b").test(read("impostor-3d/places.js")) && new RegExp("\\n  " + p + ": \\{").test(wear)) && /export function dress\(C, place, kit\)/.test(wear) && /impostor-3d\/wardrobe\.js/.test(I));
check("nothing on it runs on the device's own dice", !/Math\.random|Date\.now/.test(I));
check("Stamp the Word: the line over the round names the room's passage", /r\.passage\.label : refLabel\(getPassage\(\)\)/.test(fn(read("stamp.html"), "stRoundText")));
console.log((fail ? "FAILED" : "OK") + " check-v21570: " + pass + " passed, " + fail + " failed"); process.exit(fail ? 1 : 0);
