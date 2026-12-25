// check-v2660 — a signed-in player's settings follow them (v2.66.0).
// The owner, 23 Dec 2026: "the user's settings and account preferences and
// stats and all that should carry on across all devices… whether
// they're on the test client or on Live client".
// Root cause: every account preference was WRITTEN to users/<uid>/prefs
// but the database rules gave nobody (not even the owner) a .read there,
// so each page's listener was refused without a word and theme,
// language, visibility and notification choices never reached another
// device. Music and sound effects were never saved to the account at all.
// Fix: an owner-only .read on users/<uid>/prefs (deployed to the shared
// Firebase project, so Test and Live both get it); music and sound
// effects saved to prefs/music and prefs/sfx and adopted on sign-in, on
// the hub pages and in Origin; Settings says so in English and Korean.
// Prevention: every users/<uid>/<child> the code reads has an owner (or
// public) .read in database.rules.json — check-v2-consistency §7 — and
// the sound sync is pinned here.
// node tests/check-v2660.js
const fs = require("fs"), path = require("path"), vm = require("vm");
const root = path.join(__dirname, "..");
const read = f => fs.readFileSync(path.join(root, f), "utf8");
let pass = 0, fail = 0;
function check(n, ok){ if (ok) pass++; else { fail++; console.log("FAIL  " + n); } }
function fn(src, name){ const i = src.indexOf("function " + name + "("); if (i < 0) return ""; let d = 0, j = src.indexOf("{", i); for (; j < src.length; j++){ if (src[j] === "{") d++; else if (src[j] === "}" && --d === 0) break; } return src.slice(i, j + 1); }
const app = read("app-common.js"), sfx = read("sfx.js"), org = read("origin.html"), set = read("settings.html");

// ── The rule ──
const rules = JSON.parse(read("database.rules.json")).rules.users.$uid;
check("users/<uid>/prefs is readable by its owner only", rules[".read"] === "auth != null && auth.uid === $uid" && !rules.prefs);
check("writes under users/<uid> are still the owner's only", rules[".write"].indexOf("auth != null && auth.uid === $uid && ") === 0);

// ── Hub: saving and adopting ──
{
  const ls = {}, writes = [], events = [];
  const c = {
    lsGet: k => (k in ls ? ls[k] : null), lsSet: (k, v) => { ls[k] = v; },
    RRG: { user: { uid: "U1" }, _db: { ref: p => ({ set: v => { writes.push([p, JSON.parse(JSON.stringify(v))]); return { catch(){} }; } }) } },
    window: {}, document: { dispatchEvent: e => events.push(e) }, CustomEvent: function(t, o){ this.type = t; this.detail = o && o.detail; }
  };
  const src = [fn(app, "musicPrefEnabled"), fn(app, "musicPrefTrack"), fn(app, "musicPrefVolume"), fn(app, "musicPrefMuted"),
    fn(app, "musicPrefSet"), fn(app, "rrgSavePref"), fn(app, "rrgSoundAdoptAccount")].join("\n");
  vm.runInNewContext(src + ";this.set=musicPrefSet;this.adopt=rrgSoundAdoptAccount;", c);
  c.set({ track: "pixelland" });
  check("a music choice is saved to the account", writes.length === 1 && writes[0][0] === "users/U1/prefs/music" && writes[0][1].track === "pixelland" && writes[0][1].enabled === true && writes[0][1].volume === 0.5);
  writes.length = 0; c.set({ muted: true });
  check("the in-game mute stays on the device", writes.length === 0 && ls.rrgMusicMuted === "1");
  c.RRG.user = null; c.set({ volume: 0.2 });
  check("a guest's music choice stays on the device", writes.length === 0 && ls.rrgMusicVol === "0.2");
  c.adopt("music", { enabled: false, track: "gone-track", volume: 0.9 });
  check("the account's music choice is adopted on sign-in", ls.rrgMusicEnabled === "0" && ls.rrgMusicVol === "0.9");
  // v2.238.0: what is no longer in the catalogue is sorted out where the tracks are, in music.js (check-v22380)
  check("pages are told to redraw", events.length === 1 && events[0].type === "tp-sound-change");
  c.adopt("sfx", { enabled: false, volume: 0.3 });
  check("the account's sound-effect choice is adopted (no TPSfx on the page)", ls.tpSfxEnabled === "0" && ls.tpSfxVol === "0.3");
  c.adopt("music", null); c.adopt("sfx", "junk");
  check("a missing or malformed account value changes nothing", ls.rrgMusicEnabled === "0" && ls.tpSfxVol === "0.3");
}
check("hub listens to prefs/music and prefs/sfx on sign-in", /prefs\/music"\), function\(snapshot\)\{ if \(!rrgPrefOwed\("music", snapshot\.val\(\)\)\) rrgSoundAdoptAccount\("music"/.test(app) && /prefs\/sfx"\), function\(snapshot\)\{ if \(!rrgPrefOwed\("sfx", snapshot\.val\(\)\)\) rrgSoundAdoptAccount\("sfx"/.test(app));

// ── sfx.js: saves, but never writes back what came from the account ──
{
  const ls = {}, saved = [];
  const c = { window: {}, document: { addEventListener(){}, readyState: "complete" }, localStorage: { getItem: k => (k in ls ? ls[k] : null), setItem: (k, v) => { ls[k] = v; }, removeItem(){} },
    rrgSavePref: (k, v) => saved.push([k, v]), setTimeout, clearTimeout, console, addEventListener(){}, removeEventListener(){} };
  c.window = c; vm.runInNewContext(sfx, c);
  check("sfx.js loads and exposes TPSfx.set", !!(c.TPSfx && c.TPSfx.set));
  c.TPSfx.set({ volume: 0.4 });
  check("a sound-effect choice is saved to the account", saved.length === 1 && saved[0][0] === "sfx" && saved[0][1].volume === 0.4 && saved[0][1].enabled === true);
  c.TPSfx.set({ enabled: false }, true);
  check("a value adopted from the account isn't written back", saved.length === 1 && ls.tpSfxEnabled === "0");
}

// ── Origin's half ──
check("Origin saves through tpSavePref to users/<uid>/prefs/<key>", /window\.tpSavePref = function\(key, value\)\{\s*TPSeat\.owe\(key, value\);[^\n]*\n\s*if \(uid && window\.firebase\) \{ try \{ tpDB\(\)\.ref\("users\/" \+ uid \+ "\/prefs\/" \+ key\)\.set\(value\)/.test(org));
check("Origin's music switch saves the music choice", /ppMusicEnabled[\s\S]{0,300}window\.tpSavePref\("music", tpMusicPrefNow\(\)\)/.test(org));
check("Origin adopts music and sound on sign-in, beside theme and language", /tpAdoptAccountLang\(\);\s*tpAdoptAccountSound\(\);/.test(org) && /prefs\/music"\)\.once\("value"\)/.test(org) && /prefs\/sfx"\)\.once\("value"\)[\s\S]{0,400}TPSfx\.set\(patch, true\)/.test(org));

// ── Settings: redraws and says so, English and Korean ──
check("Settings redraws music/sound when the account's values arrive", /addEventListener\("tp-sound-change", function\(\)\{ try \{ renderMusicSettings\(\); \} catch\(e\)\{\} \}\)/.test(set));
const S = '"((?:[^"\\\\]|\\\\.)*)"';
function entry(k){ const m = new RegExp('"' + k.replace(/\./g, "\\.") + '":\\s*\\{ en: ' + S + ', ko: ' + S).exec(app); return m ? { en: m[1], ko: m[2] } : null; }
// v2.116.0: said once, at the top of the page, for every setting on it.
const saved = entry("set.savedNote");
check("Settings says its choices follow a signed-in player (en)", !!saved && /to your account when you're signed in, so it follows you to any device/.test(saved.en) && /data-i18n="set\.savedNote"/.test(set));
check("Settings says its choices follow a signed-in player (ko)", !!saved && /계정에 저장되어 어느 기기에서나 따라다니고/.test(saved.ko));
check("the look belongs to every page (en/ko)", /every page/.test(entry("set.themeNote").en) && /모든 페이지/.test(entry("set.themeNote").ko));

console.log("check-v2660: " + pass + "/" + (pass + fail));
process.exit(fail ? 1 : 0);
