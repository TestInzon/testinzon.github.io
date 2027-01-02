// tests/check-v2-lyle.js · Lyle, the lyrebird at the start line who lines up a race (lyle.js, lyle3d.js, fv-overworld.js; the owner, 2 January 2027: "let there be another character who can allow to start an actual driving racing match in the overworld's racing area").   node tests/check-v2-lyle.js
const fs = require("fs"), path = require("path"), at = f => path.join(__dirname, "..", f), read = f => fs.readFileSync(at(f), "utf8"), size = f => { try { return fs.statSync(at(f)).size; } catch (e) { return 0; } };
let bad = 0, n = 0; const check = (name, ok, x) => { n++; if (!ok) { bad++; console.log("FAIL  " + name + (x === undefined ? "" : ": " + JSON.stringify(x).slice(0, 300))); } };
const L = require("../lyle.js"), js = read("lyle.js"), d3 = read("lyle3d.js"), sq = read("square.js"), fv = read("fv-overworld.js"), ko = /[가-힣]/, lines = Object.entries(L.W), gaps = s => (s.match(/\{\w+\}/g) || []).sort().join();
check("every line stands in both languages, with the same gaps", lines.every(([, p]) => p.length === 2 && !ko.test(p[0]) && ko.test(p[1]) && gaps(p[0]) === gaps(p[1])), lines.filter(([, p]) => gaps(p[0]) !== gaps(p[1]) || ko.test(p[0]) || !ko.test(p[1])).map(l => l[0]));
check("plain words, no dashes", lines.every(([, p]) => p.every(t => !/[—–]|!!/.test(t))));
/* what he was told arrives in the lobby */
const N = L.note("1:3", { laps: 5, n: 4, l: "h" }); check("his note says verse, laps, bots and how hard", N.k === "1:3" && N.laps === 5 && N.bots === 4 && N.level === "h" && N.ts > 1.7e12, N);
check("the lobby's page reads the same note, by the same names", /tp_race/.test(js) && /tp_race/.test(fv) && ["laps", "bots", "level", "ts"].every(k => new RegExp("\\bn\\." + k + "\\b|\\." + k + "\\b").test(fv)));
check("he offers exactly the laps a race can have", JSON.stringify(L.LAPS) === JSON.stringify(require("../circuit-race-core.js").ROUNDS));
check("the lobby is the one of Fast & Victorious, for everybody or for friends, and no second kind", /TPOpen\.make\("showdown"\)/.test(js) && /rrgCreateInvite/.test(js) && !/\.ref\(|firebase\.|database/.test(js));
check("without an account, or unseen, nobody is offered a lobby for everyone", /all: function\(\)\{ return !!\(root\.TPOpen && S\.net && RRG\.user && !RRG\.user\.isAnonymous/.test(sq) && /o\.all\(\) && c\.who === "all"/.test(js));
check("a lobby that waits is joined with its own code", /\?code=" \+ a\.code/.test(js) && /o\.m === 8/.test(sq));
/* he stands there by himself, and goes with the world */
check("off in one step", /if \(S\.LYLE === false \|\| S\.lyle \|\| !S\.race\) return;/.test(sq)); check("he leaves before the races do", sq.indexOf("S.lyle.end()") > 0 && sq.indexOf("S.lyle.end()") < sq.indexOf("S.race.end()"));
check("if he can't come, the races stand all the same", /async function lyle\(land\)\{.*?try \{[\s\S]{0,1500}catch\(e\)\{ console\.warn\("lyle"/.test(sq));
check("whom one has met is kept with the account, and cleared with it", L.MET === "worldLyleMet" && /rrgPrefSet\(MET/.test(js) && read("fresh.js").includes('"worldLyleMet"'));
check("on the big map and in the one list of first hellos", /id: "lyle", kind: "merchant"/.test(sq) && /TPMet\.add\(\{ id: "lyle"/.test(js) && /TPMet\.drop\("lyle"\)/.test(js));
check("the talk has a way out at every step", /l\("back"\)/.test(js) && /data-ly="x"/.test(js) && !/firm:/.test(js));
/* he stands beside the road, not on it, and clear of the pit stop */
const [x, z] = L.AT, W = 261.4 - 5.4; check("beside the road, a step from it", z < W - .8 && z > W - 4, L.AT); check("clear of the pit stop", !(x > 154.5 && x < 162.5 && z < 253), L.AT);
/* what he is made of */
const F = ["lyrebird.glb", "lyrebird.glb.gz", "lyrebird.webp", "lyrebird-lite.glb", "lyrebird-lite.glb.gz", "lyrebird-lite.webp", "lyrebird-wear.w3d", "lyrebird-wear.w3d.gz", "lyrebird-wear-lite.w3d", "lyrebird-wear-lite.w3d.gz"].map(f => "characters3d/merchants/" + f); check("his files are there", F.concat("assets/merchants/lyle.webp").every(size), F.filter(f => !size(f)));
const sum = l => size(`characters3d/merchants/lyrebird${l}.glb.gz`) + size(`characters3d/merchants/lyrebird${l}.webp`) + size(`characters3d/merchants/lyrebird-wear${l}.w3d.gz`); check("light enough for a phone: under 420 kB, the light version under 200", sum("") < 420000 && sum("-lite") < 200000, [sum(""), sum("-lite")]);
check("he is fetched only by whoever comes near", /if \(d < 70\) real\(\)/.test(js)); check("the flag is held by the feathers, not hung beside them", /handR/.test(d3) && /flag\(/.test(d3));
console.log(bad ? "check-v2-lyle: " + bad + " of " + n + " failed" : "check-v2-lyle: OK, all " + n + " passed"); process.exit(bad ? 1 : 0);
