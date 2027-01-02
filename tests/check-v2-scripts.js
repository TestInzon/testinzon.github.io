// check-v2-scripts — every shared script every page loads runs without an error.
// (Adds to check-v2642, which runs app-common.js and lobby.js: this one runs
// all of them, review.js and race-bar.js included, and fails when a page
// loads a script it does not run.)
// Root cause: v2.63.0 put `RRG.holdingStrongCount = …` above
// `const RRG = {…}` in app-common.js. That is a temporal-dead-zone
// error: the file parses (node --check passed) but throws on its first
// run, so the whole shared script stopped and every page sat on
// "Loading…" until v2.64.2. The other suites read files as text or run
// slices of them, so none ever RAN app-common.js top to bottom.
// Prevention: run each shared script, in the order pages load them,
// in a stand-in browser (no Firebase, no real DOM), and fail on any
// error thrown while it loads.
// node tests/check-v2-scripts.js
const path = require("path");
process.chdir(path.join(__dirname, ".."));
let pass = 0, fail = 0;
function check(n, ok){ if (ok) pass++; else { fail++; console.log("FAIL  " + n); } }
const fs = require("fs"), vm = require("vm");
function el(){ const e={style:{},dataset:{},classList:{add(){},remove(){},toggle(){},contains(){return false}},children:[],
  setAttribute(){},getAttribute(){return null},removeAttribute(){},appendChild(c){return c},insertAdjacentHTML(){},insertAdjacentElement(){},addEventListener(){},removeEventListener(){},
  querySelector(){return null},querySelectorAll(){return []},closest(){return null},focus(){},remove(){},getBoundingClientRect(){return{width:0,height:0,top:0,left:0}}};
  e.innerHTML='';e.textContent='';return e;}
const store=()=>{const m={};return{getItem:k=>k in m?m[k]:null,setItem:(k,v)=>{m[k]=String(v)},removeItem:k=>{delete m[k]},key:()=>null,length:0};};
const doc={readyState:'loading',documentElement:el(),body:el(),head:el(),getElementById(){return null},querySelector(){return null},querySelectorAll(){return []},createElement(){return el()},addEventListener(){},removeEventListener(){},dispatchEvent(){},prerendering:false,visibilityState:'visible',hidden:false,cookie:''};
const win={document:doc,location:{pathname:'/home.html',search:'',hash:'',href:'https://x/home.html',replace(){},assign(){}},localStorage:store(),sessionStorage:store(),navigator:{userAgent:'node',language:'en'},
  addEventListener(){},removeEventListener(){},dispatchEvent(){},matchMedia(){return{matches:false,addEventListener(){},addListener(){}}},setTimeout,clearTimeout,setInterval(){return 0},clearInterval(){},requestAnimationFrame(){return 0},
  getComputedStyle(){return{getPropertyValue(){return''}}},Image:function(){},CustomEvent:function(){},Event:function(){},console,history:{replaceState(){},pushState(){}},screen:{width:500},innerWidth:500,innerHeight:900,performance:{now:()=>0},URLSearchParams,Intl,Date,Math,JSON};
win.window=win;win.self=win;win.globalThis=win;

const ctx = vm.createContext(win);
// The pages' order: config, connection, shared helpers, then the rest.
const FILES = ["go-there.js", "fv-overworld.js", "over-race.js", "square-open.js", "cheer.js", "one-app.js", "keyboard.js", "press.js", "rest.js", "icons.js", "ach-toast.js", "firebase-config.js", "safe.js", "plain.js", "conn.js", "tally.js", "leave-seat.js", "one-lobby.js", "fresh.js", "backdrop.js", "backdrop-view.js", "shells.js", "character.js", "bell.js", "homescreen.js", "device.js", "friend-link.js", "house-show.js", "ahead.js", "visits.js", "here.js", "status.js", "app-common.js", "glide.js", "own-lists.js", "own-lists-ui.js", "row.js", "soft.js", "impostor-count.js", "sfx.js", "music.js", "nav-groups.js", "grand.js", "liquid-glass.js", "race-motion.js", "race-bar.js", "ghost.js", "way-back.js", "race-track.js", "live.js", "hint.js", "sound.js", "ready.js", "alone.js", "late.js", "round-badges.js", "stamp-titles.js", "fair.js", "typed.js", "podium3d.js", "teams.js", "race-places.js", "fv-cine.js", "lobby.js", "host-menu.js", "still-here.js", "review.js", "goals.js", "verse-source.js", "plan-words.js", "stamp-words.js", "stamp-film.js", "stamp-cine.js", "where-places.js", "review-page.js", "study-room.js", "where-bots.js", "where-points.js", "where-score.js", "where.js", "where-together.js", "house.js", "garage-visit.js", "square-net.js", "square-see.js", "square.js", "impostor-bank.js", "impostor-rounds.js", "impostor-ears.js", "impostor-talk.js", "impostor-cine.js", "impostor-scenes.js", "impostor-narrator.js", "translations-niv2011.js", "translations-niv1984.js", "translations-korean.js"];
FILES.splice(FILES.indexOf("race-bar.js") + 1, 0, "race-watch.js");
FILES.splice(FILES.indexOf("teams.js"), 0, "open-lobby.js", "world-may.js", "near.js", "say-tail.js", "float.js", "cosy.js", "sprint.js", "world-screen.js", "world-settings.js", "hint-by.js", "way-lead.js", "world-map.js", "pals.js", "world-songs.js", "arrive.js", "feelings.js", "rest-core.js", "fount-core.js", "energy.js", "world-day.js");
FILES.splice(FILES.indexOf("character.js") + 1, 0, "handbook.js", "handbook-numbers.js", "handbook-try.js", "tips.js");
FILES.splice(FILES.indexOf("bell.js"), 0, "desk.js"); FILES.splice(FILES.indexOf("review-page.js") + 1, 0, "report.js", "download.js", "smooth.js", "capacity.js", "admin.js");
FILES.splice(FILES.indexOf("teams.js"), 0, "big-room.js");  FILES.splice(FILES.indexOf("square.js"), 0, "helper.js");
FILES.splice(FILES.indexOf("shells.js") + 1, 0, "garage-room.js", "things.js", "quiet.js", "aim.js", "look-around.js", "way-out.js", "stickers.js", "sticker-give.js", "home-room.js", "arrange.js", "goods.js", "world-names.js");
FILES.splice(FILES.indexOf("soft.js") + 1, 0, "timer.js", "turn.js");
FILES.splice(FILES.indexOf("one-lobby.js") + 1, 0, "session-menu.js"); FILES.splice(FILES.indexOf("bell.js") + 1, 0, "door.js"); FILES.push("together-core.js", "together.js", "visit-live.js", "photo-core.js", "photo-store.js", "photo-cam.js", "photos.js", "ride-core.js", "ride-ui.js", "move-core.js", "free-net.js", "own-moves.js", "world-voice.js", "move-ground.js", "mountain-slide.js");
FILES.push("world-verse.js", "my-book.js", "jobs-core.js", "universe.js");      // 13 Universe's own page
FILES.forEach(f => {
  if (!fs.existsSync(f)) { check(f + " exists", false); return; }
  let err = null;
  try { vm.runInContext(fs.readFileSync(f, "utf8"), ctx, { filename: f }); } catch(e){ err = e; }
  check(f + " loads without an error" + (err ? " (" + err.message + ")" : ""), !err);
});
let exportsOk = false;
try { exportsOk = vm.runInContext("typeof RRG === 'object' && typeof RRG.t === 'function' && typeof RRG.holdingStrongCount === 'function' && typeof RRG.syncTrackers === 'function'", ctx); } catch(e){}
check("app-common.js defined RRG and its exports", exportsOk);
// Every page that loads a shared script loads one listed here.
fs.readdirSync(".").filter(f => /\.html$/.test(f)).forEach(p => {
  const srcs = (fs.readFileSync(p, "utf8").match(/<script[^>]+src="([\w.-]+\.js)/g) || []).map(s => s.match(/src="([\w.-]+\.js)/)[1]);
  srcs.filter(s => s !== "race3d.js").forEach(s => check(p + " loads " + s + ", which this check runs", FILES.indexOf(s) !== -1));
});
// And the 3D's own files, which pages fetch later by themselves: a line of code swallowed by a comment made
// impostor-3d/game.js unreadable once, and nothing would have said so: without its 3D the game goes on in its flat form.
{ const os = require("os"), cp = require("child_process"), dir = fs.mkdtempSync(path.join(os.tmpdir(), "tp-")), all = fs.readdirSync(".").filter(f => /\.js$/.test(f)).concat(fs.readdirSync("impostor-3d").filter(f => /\.js$/.test(f)).map(f => "impostor-3d/" + f)), mods = all.filter(f => /^(import|export) /m.test(fs.readFileSync(f, "utf8")));
  check("the 3D's files are found (" + mods.length + ")", mods.length > 20);
  for (const f of mods){ const t = path.join(dir, "x.mjs"); fs.copyFileSync(f, t); const r = cp.spawnSync(process.execPath, ["--check", t], { encoding: "utf8" }); check(f + " can be read by a browser: " + (r.stderr || "").split("\n").slice(0, 5).join(" ").slice(0, 200), r.status === 0); } fs.rmSync(dir, { recursive: true }); }
// Two changes put together by hand can leave git's own marks behind: the village page stood still over that once, and the version history had them in v2.741.0
{ const cp = require("child_process"), left = cp.execFileSync("git", ["ls-files"], { cwd: require("path").join(__dirname, ".."), encoding: "utf8" }).split("\n").filter(f => /\.(html|js|mjs|css|json|md|py|sh|txt|svg)$/.test(f) && !f.startsWith("vendor/")).filter(f => { try { return /^(<{7} |>{7} )/m.test(require("fs").readFileSync(require("path").join(__dirname, "..", f), "utf8")); } catch(e){ return false; } });
  check("no file still has the marks of an unfinished merge" + (left.length ? ": " + left.join(", ") : ""), !left.length); }
// A line put behind "// words" on the same line is silent: nothing fails, it just never runs. In chats one stood past the picture's edge for it (the owner's picture, 30 Dec 2026), a race film and a show had one each since 26 Dec
{ const cp = require("child_process"), eaten = []; cp.execFileSync("git", ["ls-files", "*.js", "*.mjs"], { cwd: require("path").join(__dirname, ".."), encoding: "utf8" }).split("\n").filter(f => f && !/^vendor\/|\.min\./.test(f)).forEach(f => { let t; try { t = require("fs").readFileSync(require("path").join(__dirname, "..", f), "utf8"); } catch(e){ return; }
    t.split("\n").forEach((l, i) => { const m = /\S.*?[;{})\s]\/\/ (.*)$/.exec(l); if (m && /(\belse (if \(|\{)|\b(let|const|var) \w+ = |\b(if|for) \([^)]*\) ?\{).*[;}]\s*$/.test(m[1])) eaten.push(f + ":" + (i + 1) + " " + m[1].slice(0, 90)); }); });
  check("no line of code stands behind a comment's words, where it never runs" + (eaten.length ? ": " + eaten.join(" | ") : ""), !eaten.length); }
/* two functions of one name in one place: the later one quietly takes the other's calls (2 January 2027: a new "under" would have taken the finger's steering away in every race, and no check had noticed) */
{ const cp = require("child_process"), twice = []; cp.execFileSync("git", ["ls-files", "*.js", "*.mjs"], { cwd: require("path").join(__dirname, ".."), encoding: "utf8" }).split("\n").filter(f => f && !/^vendor\/|\.min\./.test(f)).forEach(f => { let t; try { t = require("fs").readFileSync(require("path").join(__dirname, "..", f), "utf8"); } catch(e){ return; } const at = []; /* names seen at each depth; a line that stands further left closes what is deeper */
    t.split("\n").forEach((l, i) => { if (!l.trim()) return; const n = /^ */.exec(l)[0].length; for (const k of Object.keys(at)) if (+k > n) delete at[k]; const m = /^ *(?:async )?function (\w+)\(/.exec(l); if (m){ const L = at[n] = at[n] || {}; if (Object.hasOwn(L, m[1])) twice.push(f + ":" + (i + 1) + " " + m[1]); L[m[1]] = 1; } }); });
  check("no function of the same name stands twice in one place" + (twice.length ? ": " + twice.slice(0, 8).join(" | ") : ""), !twice.length); }
/* a release's number is written as a placeholder until it is known: one left in an address is never raised again, and an old copy of that file stays on the device (v2.1130.0) */
{ const cp = require("child_process"), left = cp.execFileSync("git", ["ls-files", "*.js", "*.mjs", "*.html", "*.css"], { cwd: require("path").join(__dirname, ".."), encoding: "utf8" }).split("\n").filter(f => { try { return f && new RegExp("[v=] ?" + "@" + "V\\b").test(require("fs").readFileSync(require("path").join(__dirname, "..", f), "utf8")); } catch(e){ return false; } }); check("no placeholder is left where the release's number belongs" + (left.length ? ": " + left.join(", ") : ""), !left.length); }
console.log("check-v2-scripts: " + pass + "/" + (pass + fail));
process.exit(fail ? 1 : 0);
