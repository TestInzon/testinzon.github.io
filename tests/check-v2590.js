// check-v2590 — the Live score counter is a Fast & Victorious game
// setting (v2.59.0). The owner, 23 Dec 2026: "let's move this to be a game
// setting that can be enabled and disabled by hosts / cohosts? Enabled
// by default?"
// Fails if: the personal Settings switch comes back; a Korean string is
// missing; the room isn't created with the setting on; a room without the
// field reads as off; non-hosts can change it; or the in-round counter
// stops following the room / solo switch.
// node tests/check-v2590.js
const fs = require("fs"), path = require("path"), vm = require("vm");
const root = path.join(__dirname, "..");
const read = f => fs.readFileSync(path.join(root, f), "utf8");
let pass = 0, fail = 0;
function check(n, ok){ if (ok) pass++; else { fail++; console.log("FAIL  " + n); } }
const app = read("app-common.js"), fv = read("fast-victorious.html"), set = read("settings.html"), css = read("app.css");

// 1. Gone from personal Settings (and the empty Gameplay section with it).
check("settings.html has no Live score counter switch", !/LiveCounter|liveCounter/.test(set));
check("settings.html has no empty Gameplay panel", !/gameplayPanel|set\.gameplay/.test(set));
check("app-common.js no longer reads prefs/showLiveCounter", !/prefs\/showLiveCounter"\)/.test(app) && !/RRG\.liveCounterPref|RRG\.setLiveCounter/.test(app));
check("no page still calls the old personal pref", !/RRG\.liveCounterPref|RRG\.setLiveCounter/.test(fv + read("stamp.html") + read("origin.html")));
check("old set.liveCounter / set.gameplay strings removed", !/"set\.(liveCounter|gameplay)/.test(app));

// 2. English and Korean strings for the new setting.
for (const k of ["sd.liveCounterT", "sd.liveCounterSub"]){
  const m = app.match(new RegExp('"' + k.replace(".", "\\.") + '":\\s*\\{\\s*en:\\s*"([^"]+)",\\s*ko:\\s*"([^"]+)"'));
  check(k + " has English and Korean", !!m && /[\uAC00-\uD7A3]/.test(m[2]));
  // v2.62.0: the rebuilt lobby carries its own short line (sd.lv.liveSub).
  const used = k === "sd.liveCounterSub" ? "sd.lv.liveSub" : k;
  check(used + " is used in fast-victorious.html", fv.includes('data-i18n="' + used + '"'));
}

// 3. Markup: one solo switch, one lobby switch, both on by default.
check("solo switch exists, checked by default", /id="soloLiveCounter" checked/.test(fv));
check("solo switch is solo-only", /class="solo-only solo-live-row"/.test(fv));
check("lobby switch exists, checked by default", /id="lobbyLiveCounter" checked/.test(fv));
// v2.62.0: the rebuilt lobby (lobby.css) — the row is a card in the
// match-settings grid, on phone and desktop alike.
check("lobby row is a card in the lobby's settings grid", /<div class="lobby-live-row lv3-set switch-row" id="lobbyLiveRow">/.test(fv) &&
  fv.indexOf('id="lobbyLiveRow"') > fv.indexOf('class="lv3-setgrid"') && /\.lv3-setgrid\{[^}]*grid-template-columns/.test(read("lobby.css")));
// No two lobby zones share a desktop grid cell in column 2.
const cells = {}; let dup = [];
for (const m of css.matchAll(/#stageRoot\[data-stage="pregame"\] ([#.][\w-]+)\{ grid-column:2; grid-row:(\d+);/g)){
  if (cells[m[2]] && !(["#lobbyScopeWrap", "#stLobbySettings"].includes(m[1]) && ["#lobbyScopeWrap", "#stLobbySettings"].includes(cells[m[2]]))) dup.push(m[1] + "/" + cells[m[2]]);
  cells[m[2]] = m[1];
}
check("no two lobby settings share a desktop grid row" + (dup.length ? " (" + dup.join(", ") + ")" : ""), !dup.length);

// 4. Room creation writes it ON.
check("room is created with showLiveCounter: true", /showLiveCounter: true,/.test(fv));

// 5. Behaviour: run the real helpers.
const helpers = fv.match(/function sdSoloLiveCounterKey\(\)[\s\S]*?\nfunction sdLiveCounterOn\(\)\{[\s\S]*?\n\}/);
check("found the live-counter helpers", !!helpers);
if (helpers){
  const store = {};
  const ctx = { mpState: { active: false, room: null },
    localStorage: { getItem: k => (k in store ? store[k] : null), setItem: (k, v) => { store[k] = v; } } };
  vm.runInNewContext(helpers[0] + "; this.room = sdRoomLiveCounterOn; this.on = sdLiveCounterOn;", ctx);
  check("solo, nothing stored: on", ctx.on() === true);
  store.tp_fv_solo_live_counter = "off";
  check("solo, switched off: off", ctx.on() === false);
  ctx.mpState.active = true; ctx.mpState.room = {};
  check("room made before v2.59.0 (no field): on, even if solo is off", ctx.on() === true);
  ctx.mpState.room = { showLiveCounter: false };
  check("room set off: off", ctx.on() === false);
  store.tp_fv_solo_live_counter = "on";
  check("room off wins over the solo switch", ctx.on() === false);
  ctx.mpState.room = { showLiveCounter: true };
  check("room set on: on", ctx.on() === true);
}
// The solo switch is wired at load, before the helper block's line runs,
// so the helpers must not lean on a top-level const/let (that throws
// "before initialization" and silently falls back to on).
if (helpers) check("live-counter helpers use no top-level const/let", !/^(const|let) /m.test(helpers[0]));
check("sdLiveGrade hides the row when the setting is off", /if \(!sdLiveCounterOn\(\)\)\{\s*wrap\.hidden = true;\s*return;/.test(fv));

// 6. Only host / co-hosts, only in the lobby.
check("lobby switch disabled unless host/co-host in the lobby", /lc\.disabled = !\(canManage && room\.status === "lobby"\);/.test(fv));
check("lobby switch writes only for a manager in the lobby", /room\.status === "lobby" && mpCanManage\(\)\)\{\s*mpState\.roomRef\.child\("showLiveCounter"\)\.set\(on\)/.test(fv));

console.log("check-v2590: " + pass + "/" + (pass + fail));
process.exit(fail ? 1 : 0);
