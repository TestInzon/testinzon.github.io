// check-v21570: Impostor's ending (v2.157.0, a film of its own since v2.506.0): it waits for the
// round's film, stands in the place that was played, and writes nothing. What it shows: check-v2-side.js
// node tests/check-v21570.js
const fs = require("fs"), path = require("path"), vm = require("vm"), read = f => fs.readFileSync(path.join(__dirname, "..", f), "utf8");
let pass = 0, fail = 0; const check = (n, ok) => { ok ? pass++ : (fail++, console.log("FAIL  " + n)); };
const fn = (s, name) => { const i = s.indexOf("function " + name + "("); let d = 0; for (let k = s.indexOf("{", s.indexOf(")", i)); k < s.length; k++){ if (s[k] === "{") d++; if (s[k] === "}" && !--d) return s.slice(i, k + 1); } return ""; };
const P = read("podium3d.js"), I = read("podium3d-impostor.js"), html = read("impostor.html"), game = read("impostor-3d/game.js"), wear = read("impostor-3d/wardrobe.js");

// 2. it gives nothing away and holds nobody up
const pod = fn(html, "impPodium");
check("it waits until the film is over, and stays with its own round", /ImpCine\.playing\(\)\)\{ setTimeout\(go, 200\)/.test(pod) && /r\.round === key/.test(pod));
// the morning is a soft scene, so busy() said no while it played, and about half of the rounds end there: the ending,
// the shells and the achievements came over it and gave the winner away
check("nothing of the ending comes while any scene plays, the soft ones too", /playing: function\(\)\{ return !!now; \}/.test(read("impostor-cine.js")) && /ImpCine\.playing\(\)/.test(fn(html, "impBankRound")) && !/ImpCine\.busy\(\)/.test(fn(html, "impBankRound") + pod));
check("only for a round seen to its end here; none after a round that was called off", /impState\.podiumKey !== key\) return/.test(pod) && /if \(!impWinners\(r\)\) return/.test(pod));
check("it never writes to the room", !/roomRef|\.set\(|\.update\(/.test(pod));
check("it is told who won only once everybody can read it: inside the results, after the film", pod.indexOf("impEnding(") > pod.indexOf("ImpCine.playing()") && !/impEnding|impostorId/.test(pod.slice(0, pod.indexOf("const go = "))) && !/impostorId|isImpostor|\brole\b/.test(I + fn(P, "round")));
check("before the results only files are fetched", /"vote"[^\n]*Podium3D\.warm\([^\n]*return false/.test(pod));
check("it goes when the next round starts, and when somebody leaves", /if \(!on\)\{\s*if \(!host\.hidden\)\{ Podium3D\.close\(\)/.test(pod) && /Podium3D\.close\(\)/.test(fn(html, "impLeaveLocal")));
check("the results and Play again stand under it", html.indexOf('id="impPodium"') < html.indexOf('id="impResultBody"') && html.indexOf('id="impPodium"') < html.indexOf('id="impAgainBtn"'));

// 3. the place and its clothes
const places = game.match(/PLACES = \[([^\]]+)\]/)[1].match(/\w+/g);
check("the place comes from the vote (" + places.join(", ") + ")", /Imp3D\.place/.test(pod) && /get place\(\)/.test(game));
check("every place has its scene and its clothes", places.every(p => fs.existsSync(path.join(__dirname, "../impostor-3d/place-" + p + ".js")) ? /export default Object\.assign\(/.test(read("impostor-3d/place-" + p + ".js")) && /\n  wear: \{/.test(read("impostor-3d/place-" + p + ".js")) && /m\[1\]\.ready\(d\.place\)/.test(read("podium3d.js")) : new RegExp("\\bPLACES = \\{[^}]*\\b" + p + "\\b").test(read("impostor-3d/places.js")) && new RegExp("\\n  " + p + ": \\{").test(wear)) && /export const dress = \(C, place, kit\)/.test(wear) && /impostor-3d\/wardrobe\.js/.test(I));
check("nothing on it runs on the device's own dice", !/Math\.random|Date\.now/.test(I));
check("Stamp the Word: the line over the round names the room's passage", /r\.passage\.label : refLabel\(getPassage\(\)\)/.test(fn(read("stamp.html"), "stRoundText")));
console.log((fail ? "FAILED" : "OK") + " check-v21570: " + pass + " passed, " + fail + " failed"); process.exit(fail ? 1 : 0);
