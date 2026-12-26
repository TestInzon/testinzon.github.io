// check-v24420-furnish-flat.js: furnishings on a device without 3D, and on a computer (seen on Test, 26 December 2026).
const fs = require("fs"), path = require("path"), read = f => fs.readFileSync(path.join(__dirname, "..", f), "utf8"); let ok = 0, bad = 0;
const check = (n, c) => { c ? ok++ : (bad++, console.log("FAIL " + n)); }, H = read("house.js"), C = read("house.css"), S = read("house-show.css"), sel = read("selector.css");
check("without 3D the thing somebody taps lies on the picture of the garage", /id="hsHeld"/.test(read("house.html")) && /held\.classList\.toggle\("on", !!hold_\)/.test(H) && /\.no-3d \.hs-held\.on\{ opacity:1/.test(C) && /\.hs-held\{[^}]*opacity:0/.test(C));
check("and the page promises there only what it does: no garage to turn", /t\(flat\(\) \? "lookF" : "lookP"\)/.test(H) && /lookF: \["[^"]+", "[^"]*[가-힣][^"]*"\]/.test(H) && !/Drag/.test(/lookF: \["([^"]+)"/.exec(H)[1]));
check("when 3D fails late the words follow", /classList\.add\("no-3d"\);[^\n]* face\(scene\(\)\.look\); if \(furn\(\)\) paint\(\);/.test(H));
check("a new thing is shown whole in its purchase show without 3D", /o\.kind === "thing" \? "thing"/.test(read("house-show.js")) && /\.hs-flat-pic\.thing img\{[^}]*object-fit:contain/.test(S) && S.indexOf(".hs-flat-pic.thing img{") > S.indexOf(".hs-flat-pic img{"));
check("on a computer name, line and button stay in view together, however long the shelf", /#hsBody\{[^}]*flex:1;[^}]*flex-direction:column/.test(C) && /\.hs-roll\{[^}]*overflow-y:auto/.test(C) && /class="hs-foot"><div class="hs-info"/.test(H));   // v2.463.0: only the list scrolls, tests/whole-screen.mjs measures it
check("Vehicles | Furnishings doesn't touch the row above: its margin outweighs selector.css", !/#seg#seg#seg/.test(sel) || /:is\(#hs#hs#hs, \.hs-part\)\.hs-part\{ margin:\d+px/.test(C));
// the whole kind: a margin written for a selector with less weight than selector.css does nothing at all
const lost = fs.readdirSync(path.join(__dirname, "..")).filter(f => /\.css$/.test(f) && f !== "selector.css").flatMap(f => read(f).split("\n").filter(l => /^\s*(\.[\w-]+ )?\.hs-part[^{]*\{[^}]*margin/.test(l)).map(l => f + ": " + l.slice(0, 80)));
check("no margin of it is written too light to count: " + lost.join(), !lost.length);
// a ::before laid out absolutely needs its own element to hold on to: a static one lets it cover the page and push it wider than the screen
const statics = [...C.matchAll(/([.][\w-]+)\{[^}]*position:static/g)].map(m => m[1]).filter(c => !new RegExp("\\" + c + "::before\\{ display:none").test(C));
check("no fade without an element to hold on to, on a friend's garage: " + statics.join(), !statics.length);
console.log((bad ? "FAIL" : "PASS") + " check-v24420-furnish-flat: " + ok + " passed, " + bad + " failed"); process.exit(bad ? 1 : 0);
