"use strict";
/* 13 Pages Project — shared code for the multi-page site (v2.0.0).
   (The game was renamed 13 Pages Showdown and the reading site
   13 Pages Origin in v2.2.0, the owner, 16 Dec 2026.)
   Loaded by index.html (sign-in), home.html (hub), showdown.html (the game) and
   settings.html. Holds the helpers every page needs: the profanity filter
   and name/description validation, the five character avatars, guest
   profiles, music preferences, the 3D character carousel, and the RRG
   account core (Firebase email-link auth, profiles, presence, friends,
   stats) that used to live inside the single game page. */

// ── Tiny helpers ──
const $ = function(id){ return document.getElementById(id); };
function escapeHTML(s){
  return String(s == null ? "" : s).replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;");
}
function lsGet(key){ try { return window.localStorage ? window.localStorage.getItem(key) : null; } catch(e){ return null; } }
function lsSet(key, value){
  try {
    if (!window.localStorage) return;
    if (value) window.localStorage.setItem(key, value); else window.localStorage.removeItem(key);
  } catch(e){}
}
function ssGet(key){ try { return window.sessionStorage ? window.sessionStorage.getItem(key) : null; } catch(e){ return null; } }
function ssSet(key, value){
  try {
    if (!window.sessionStorage) return;
    if (value) window.sessionStorage.setItem(key, value); else window.sessionStorage.removeItem(key);
  } catch(e){}
}
function rrgGo(url){
  // Page navigation in one place (the test harness hooks window.__rrgTestGo).
  if (typeof window.__rrgTestGo === "function"){ window.__rrgTestGo(url); return; }
  window.location.replace(url);
}
function rrgReload(){
  // A forced reload of THIS page (account switch, active-slot
  // removal). Navigating to the current URL with rrgGo is NOT a
  // reload: when the URL carries a fragment — settings.html#account,
  // home.html#friends, the normal places to switch from —
  // location.replace to the identical URL is a same-document
  // navigation and the page never re-runs (v2.13.1 — the owner's live
  // report: Switch appeared to do nothing until a manual refresh).
  // The test harness hooks window.__rrgTestGo with the
  // distinguishable marker "reload".
  if (typeof window.__rrgTestGo === "function"){ window.__rrgTestGo("reload"); return; }
  window.location.reload();
}
function copyText(text){
  function fallback(){
    if (typeof window.prompt === "function"){ window.prompt("Copy this:", text); return true; }
    return false;
  }
  if (typeof navigator !== "undefined" && navigator.clipboard && navigator.clipboard.writeText){
    return navigator.clipboard.writeText(text).then(function(){ return true; }).catch(fallback);
  }
  return Promise.resolve(fallback());
}

// ── Profanity filter & validation ──
// A player's username is checked before it is saved anywhere: length and
// character rules, plus the profanity filter below. The same filter guards
// descriptions, guest names and lobby chat (the owner's rule, 15 Dec 2026).
//
// HONEST LIMITATION: the filter runs in the browser only. It is a basic
// guard against casual misuse, not bulletproof — a determined person can
// bypass client-side checks, and substring matching can occasionally catch
// an innocent name (see the note under the blocklist). The owner can extend the
// list by adding words to PROFANITY_BLOCKLIST.
//
// HOW MATCHING WORKS (false-positive fix approved by the owner, 16 Dec 2026):
// the plain check flags a name when its leet-normalised form contains a
// blocked term, exactly as before. The collapsed check — repeated letters
// squeezed out, there to catch stretched spellings like "fuuuck" — is now
// GUARDED: a collapsed match only counts when the span of the original
// name it covers actually contains a repeated letter, i.e. the writer
// really stretched the word. Innocent names whose letters merely collapse
// onto a blocked term — "Second", "Conrad", "Deacon" (→ "con"), "Niger",
// "Nigeria" (→ "niger"), "Bobs" (→ "bobs") — have no repeated letter in
// the covered span, so they pass.
const PROFANITY_BLOCKLIST = [
  "fuck", "shit", "bitch", "bastard", "whore", "slut", "dick", "cock",
  "pussy", "cunt", "asshole", "arsehole", "wanker", "bollocks", "twat",
  "prick", "tits", "boobs", "penis", "vagina", "jizz", "dildo", "boner",
  "blowjob", "handjob", "masturbate", "porn",
  "nigger", "nigga", "faggot", "chink", "spic", "kike", "coon", "wetback",
  "tranny", "retard",
  "nazi", "hitler", "pedo", "paedo", "rapist",
  // ── v2.2.0 (the owner, 16 Dec 2026): "there can be no slander allowed in the
  // description or names (unless it's against satan)". The list grows
  // with more slurs, insults and defamatory labels, plus a few targeted-
  // insult PHRASES (entries with spaces are normalised the same way as
  // the checked text, so "son of a bitch" matches as one run). This is
  // still a keyword filter, not understanding: it cannot judge whether
  // a statement is really slander — it blocks the vocabulary of it.
  "cocksucker", "motherfucker", "dickhead", "shithead", "fuckface",
  "fuckwit", "dumbass", "jackass", "skank", "scumbag", "tosser",
  "gook", "beaner", "raghead", "spastic",
  "molester", "pervert", "nonce",
  "son of a bitch", "piece of shit", "full of shit", "go to hell",
  "is a liar", "is a thief", "is a cheat", "is a criminal"
  // Deliberately NOT listed: very short or ambiguous words whose innocent
  // uses are common in real names — "ass" (Cassandra), "hell" (Michelle),
  // "cum" (Cummings), "sex" (Essex), "tit" (Titus), "fag" (Fagin), "abo"
  // (a genuine Finnish/Nigerian given name, and the Arabic name element
  // "Abou"). Substring matching still has known false positives — e.g.
  // "Dickson" contains "dick" — the accepted trade-off of a simple filter.
  // Also deliberately NOT listed, by the owner's exception: "satan", "devil",
  // "demon" and friends — speaking against Satan is allowed here, so
  // none of them may ever be blocked. ("groomer" was considered and left
  // off: it is also an ordinary job — a dog groomer is not slandering
  // anyone. "dyke" was left off too: it is a genuine surname, e.g. Van
  // Dyke. "paki" was left off: it sits inside "Pakistani", a nationality.)
];
function normaliseNameForFilter(name){
  const leet = { "0": "o", "1": "i", "3": "e", "4": "a", "5": "s", "7": "t", "@": "a", "$": "s" };
  let out = "";
  const lower = String(name || "").toLowerCase();
  for (let i = 0; i < lower.length; i++){
    const mapped = leet[lower[i]] || lower[i];
    if (/[a-z0-9]/.test(mapped)) out += mapped;
  }
  return out;
}
function collapseRepeatedLetters(s){ return s.replace(/(.)\1+/g, "$1"); }
// Collapses s the same way, but also builds an index map: for each collapsed
// character, the index in s where its run starts and how long that run is.
// containsProfanity uses the map to tell a genuinely stretched spelling
// ("cooon") from an innocent word that merely collapses onto a blocked term.
function collapseWithMap(s){
  const chars = [], starts = [], runs = [];
  for (let i = 0; i < s.length; i++){
    if (i > 0 && s[i] === s[i - 1]) runs[runs.length - 1]++;
    else { chars.push(s[i]); starts.push(i); runs.push(1); }
  }
  return { text: chars.join(""), starts: starts, runs: runs };
}
const PROFANITY_TERMS = PROFANITY_BLOCKLIST.map(function(term){
  // Terms are normalised exactly like the text being checked, so phrase
  // entries ("son of a bitch") match as one unspaced run ("sonofabitch").
  const flat = normaliseNameForFilter(term);
  return { flat: flat, collapsed: collapseRepeatedLetters(flat), phrase: term.indexOf(" ") !== -1 };
});
// The owner's exception (v2.2.0): speech against Satan is allowed. The
// targeted-insult PHRASES ("is a liar", "is a thief"…) are therefore
// skipped when the text is about Satan / the devil — "the devil is a
// liar" is a Bible-community sentence, not slander. Profanity and
// slurs themselves stay blocked either way: the exception covers
// what's said ABOUT Satan, not a licence for foul language.
const SATAN_CONTEXT = /satan|devil|demon|lucifer/;
function containsProfanity(name){
  const flat = normaliseNameForFilter(name);
  if (!flat) return false;
  const satanContext = SATAN_CONTEXT.test(flat);
  // Plain check: the normalised name contains the term itself.
  // (Targeted-insult phrases are skipped in a Satan context — see
  // SATAN_CONTEXT above.)
  for (let t = 0; t < PROFANITY_TERMS.length; t++){
    if (PROFANITY_TERMS[t].phrase && satanContext) continue;
    if (flat.indexOf(PROFANITY_TERMS[t].flat) !== -1) return true;
  }
  // Collapsed check (guarded): a match counts only when the flat span it
  // covers contains a genuinely repeated letter — equivalently, when the
  // flat span is longer than the collapsed term. All-runs-of-1 spans are
  // innocent words ("Second", "Nigeria", "Bobs") and pass.
  const col = collapseWithMap(flat);
  return PROFANITY_TERMS.some(function(term){
    if (term.phrase && satanContext) return false;
    let from = 0, idx = -1;
    while ((idx = col.text.indexOf(term.collapsed, from)) !== -1){
      for (let k = idx; k < idx + term.collapsed.length; k++){
        if (col.runs[k] >= 2) return true;
      }
      from = idx + 1;
    }
    return false;
  });
}
function validateUsername(raw){
  const name = String(raw || "").trim().replace(/\s+/g, " ");
  if (!name) return { ok: false, error: "Please choose a username." };
  if (name.length < 2) return { ok: false, error: "Your username needs at least 2 characters." };
  if (name.length > 20) return { ok: false, error: "Your username can be at most 20 characters." };
  if (!/^[A-Za-z0-9 _-]+$/.test(name)) return { ok: false, error: "Usernames can use letters, numbers, spaces, _ and - only." };
  if (containsProfanity(name)) return { ok: false, error: "That name isn’t allowed — please choose another." };
  return { ok: true, name: name };
}
// Descriptions: the short line under a player's name (friends lists, lobby,
// leaderboard). Capped at 100 characters per the friends-list research —
// Discord's status line allows 128 but lists truncate around 40, so 100 is
// generous while still forcing a one-liner. Empty is fine.
const DESCRIPTION_MAX = 100;
function validateDescription(raw){
  const description = String(raw || "").trim().replace(/\s+/g, " ");
  if (description.length > DESCRIPTION_MAX){
    return { ok: false, error: "Your description can be at most " + DESCRIPTION_MAX + " characters.", description: description };
  }
  if (description && containsProfanity(description)){
    return { ok: false, error: "That description isn’t allowed — please reword it.", description: description };
  }
  return { ok: true, description: description };
}

// ── Character avatars ──
// Five characters from a picture the owner supplied (15 Dec 2026), kept as
// avatars/*.png next to these pages. There are no emoji avatars: a player
// who hasn't chosen one yet — and every new guest — starts on the default
// character, the Blue Lion (DEFAULT_AVATAR_ID). Paths are relative so they
// work under the GitHub Pages subpath.
const DEFAULT_AVATAR_ID = "lion";
const AVATARS = [
  { id: "eagle", name: "Eagle", src: "avatars/eagle.png" },
  { id: "tiger", name: "Pink Tiger", src: "avatars/tiger.png" },
  { id: "lion", name: "Blue Lion", src: "avatars/lion.png" },
  { id: "chick", name: "Chick", src: "avatars/chick.png" },
  { id: "sheep", name: "Sheep", src: "avatars/sheep.png" }
];
function avatarById(id){
  for (let i = 0; i < AVATARS.length; i++) if (AVATARS[i].id === id) return AVATARS[i];
  return null;
}
function avatarHTML(record){
  const av = avatarById(record && record.avatarId) || avatarById(DEFAULT_AVATAR_ID);
  return '<img class="avatar-img" src="' + av.src + '" alt="' + av.name + '">';
}
function avatarPresenceHTML(record, online){
  return '<span class="avatar-wrap">' + avatarHTML(record) +
    '<span class="pdot' + (online ? " on" : "") + '"></span></span>';
}

// ── Firebase config check & analytics ──
function isFirebaseConfigured(cfg){
  if (!cfg) return false;
  const required = ["apiKey", "authDomain", "databaseURL", "projectId", "appId"];
  return required.every(function(key){
    const value = cfg[key];
    return typeof value === "string" && value.trim().length > 0 &&
      value.indexOf("YOUR_") === -1 && value.indexOf("example") === -1;
  }) && /^https:\/\//.test(cfg.databaseURL);
}
function initAnalytics(){
  const code = typeof window.GOATCOUNTER_CODE === "string" ? window.GOATCOUNTER_CODE.trim() : "";
  if (!/^[a-z0-9](?:[a-z0-9-]*[a-z0-9])?$/i.test(code)) return;
  const script = document.createElement("script");
  script.async = true;
  script.src = "https://gc.zgo.at/count.js";
  script.setAttribute("data-goatcounter", "https://" + code + ".goatcounter.com/count");
  document.head.appendChild(script);
}
const CODE_CHARS = "ABCDEFGHJKMNPQRSTUVWXYZ23456789";
function makeCode(){
  let code = "";
  const values = new Uint32Array(6);
  if (window.crypto && window.crypto.getRandomValues) window.crypto.getRandomValues(values);
  for (let i = 0; i < 6; i++){
    const n = window.crypto && window.crypto.getRandomValues ? values[i] : Math.floor(Math.random() * 4294967296);
    code += CODE_CHARS[n % CODE_CHARS.length];
  }
  return code;
}
function validCodeFormat(code){
  return /^[A-Z2-9]{6}$/.test(code) && code.split("").every(function(ch){ return CODE_CHARS.indexOf(ch) !== -1; });
}

// ── Guest profiles ──
// Guests never touch the database: their name, character, description and
// counter-privacy choice live in localStorage on this device only.
const GUEST_KEY = "rrgGuestProfile";
function guestGet(){
  try {
    const raw = lsGet(GUEST_KEY);
    const g = raw ? JSON.parse(raw) : null;
    return g && typeof g === "object" ? g : null;
  } catch(e){ return null; }
}
function guestSet(g){
  try { lsSet(GUEST_KEY, JSON.stringify(g || {})); } catch(e){}
}
function guestClear(){ lsSet(GUEST_KEY, ""); }
function guestComplete(){
  const g = guestGet();
  if (!g) return false;
  if (!g.avatarId || !avatarById(g.avatarId)) return false;
  return validateUsername(g.name || "").ok;
}
// Guest "verses memorised" is a session-only count (the owner addendum, 16 Dec
// 2026): kept in sessionStorage, gone when the tab closes, and labelled as
// session-only wherever it is shown. Same rule as signed-in players:
// 100% only (the owner's ruling, 19 Dec 2026 — was ≥90% before v2.16.0).
const GUEST_VERSES_KEY = "rrgGuestVerses";
function guestVersesGet(){
  try {
    const raw = ssGet(GUEST_VERSES_KEY);
    const o = raw ? JSON.parse(raw) : {};
    return o && typeof o === "object" ? o : {};
  } catch(e){ return {}; }
}
function guestVerseAdd(verseKeys, pct){
  // verseKeys are "chapter:verse" strings (v2.2.0: a passage can span
  // chapters, so callers pass the full key of every verse, not one
  // chapter + verse numbers).
  if (pct < 100 || !verseKeys || !verseKeys.length) return;
  const o = guestVersesGet();
  verseKeys.forEach(function(k){ o[k] = true; });
  try { ssSet(GUEST_VERSES_KEY, JSON.stringify(o)); } catch(e){}
}
function guestVersesCount(){ return Object.keys(guestVersesGet()).length; }

// ── Counters (verses memorised · words revealed) ──
// versesMemorised lives in the signed-in user's stats as an object keyed
// "chapter:verse" (written by RRG.recordGame at 100% only — the owner's ruling,
// 19 Dec 2026; ≥90% before v2.16.0). wordsRevealed is a
// plain number in the same stats node, written by the 13 Pages site build
// (blackout-mode words uncovered there) — this side only reads it.
function versesMemorisedCount(stats){
  if (!stats || !stats.versesMemorised || typeof stats.versesMemorised !== "object") return 0;
  return Object.keys(stats.versesMemorised).length;
}
function wordsRevealedCount(stats){ return (stats && stats.wordsRevealed) || 0; }
function countersText(stats){
  return "📖 " + versesMemorisedCount(stats) + " verses memorised · 🔎 " + wordsRevealedCount(stats) + " words revealed";
}
// ── Per-tracker privacy (v2.2.0 — the owner: "allow hiding specific account
// trackers, not just all or nothing", and "game stats… I think better
// no") ──
// Each personal tracker (verses memorised / words revealed) has its own
// profile switch (showVerses / showWords, default ON). The older
// showCounters switch survives as a legacy MASTER: an explicit false
// there still hides both, so profiles saved by earlier builds keep
// behaving the way their owner chose. A tracker shows to friends only
// when the master and its own switch both allow it. Match stats and
// history are NOT trackers: they are owner-only and never rendered on a
// friend-facing surface at all (the friend data feed no longer even
// carries them — see rrgSyncFriendListeners and the database rules).
function trackerVisibleFor(profileLike, which){
  if (!profileLike) return true;
  if (profileLike.showCounters === false) return false;
  if (which === "verses") return profileLike.showVerses !== false;
  if (which === "words") return profileLike.showWords !== false;
  return true;
}
function countersVisibleFor(profileLike){
  return trackerVisibleFor(profileLike, "verses") || trackerVisibleFor(profileLike, "words");
}
// Friend-facing tracker line built from bare NUMBERS (the public
// trackers node) — never from another player's stats object.
function trackersText(trackers, profileLike){
  if (!trackers) return "";
  const parts = [];
  if (trackerVisibleFor(profileLike, "verses")) parts.push("📖 " + (trackers.verses || 0) + " verses memorised");
  if (trackerVisibleFor(profileLike, "words")) parts.push("🔎 " + (trackers.words || 0) + " words revealed");
  return parts.join(" · ");
}
function profilePreviewHTML(identity, opts){
  // The friend-facing profile card: avatar + presence, name, description,
  // and the tracker numbers ONLY where the owner lets others see each
  // one (opts.trackers supplies the public numbers). Used for the live
  // preview in profile creation and for viewing a friend's profile on
  // the homepage. Game stats and match history never appear here.
  opts = opts || {};
  let html = '<div class="preview-card">' + avatarPresenceHTML(identity, opts.online !== false) +
    '<div class="preview-main"><b>' + escapeHTML(identity.name || "Your name") + "</b>" +
    '<span class="desc-line">' + escapeHTML(identity.description || "No description yet") + "</span>";
  if (opts.trackers){
    const line = trackersText(opts.trackers, identity);
    if (line) html += '<div class="counters-line">' + line + "</div>";
  }
  html += "</div></div>";
  return html;
}

// ── Background music: tracks & per-player preferences ──
// Six licence-clean instrumental tracks (see research-v2.md §3 and the
// credits line in game.html). Preferences are per player, in localStorage,
// and are shared by the game page and the Settings page.
// v2.0.3 (16 Dec 2026): the set is now all 8-bit / chiptune — the owner found
// the original five too serious and asked for whimsical, cute, retro-game
// music. All are Kevin MacLeod (incompetech), CC BY 4.0, and each has a
// pixel-art thumbnail (art) shown beside its name in both pickers. A
// stored preference or room pick naming a track that no longer exists
// falls back gracefully: musicPrefTrack validates against the catalogue,
// and the game page validates room picks the same way.
// v2.0.4: "Fluffing a Duck" joins as the sixth track (the owner asked for it
// by name; it is only ~1:07, and the game page's crossfade loop keeps it
// seamless). Display order below is the catalogue order both pickers use.
const MUSIC_TRACKS = [
  { id: "pixelland", title: "Pixelland", by: "Kevin MacLeod", mood: "Whimsical · retro-game chiptune", src: "music/pixelland.mp3", art: "music/art/pixelland.png" },
  { id: "bitquest", title: "Bit Quest", by: "Kevin MacLeod", mood: "Bouncy · 8-bit adventure", src: "music/bit-quest.mp3", art: "music/art/bit-quest.png" },
  { id: "fluffingduck", title: "Fluffing a Duck", by: "Kevin MacLeod", mood: "Silly · the famous duck strut", src: "music/fluffing-a-duck.mp3", art: "music/art/fluffing-a-duck.png" },
  { id: "bitshift", title: "Bit Shift", by: "Kevin MacLeod", mood: "Happy · swingin' 8-bit bleeps", src: "music/bit-shift.mp3", art: "music/art/bit-shift.png" },
  { id: "kawaikitsune", title: "Kawai Kitsune", by: "Kevin MacLeod", mood: "Cute · gentle bleeps and bloops", src: "music/kawai-kitsune.mp3", art: "music/art/kawai-kitsune.png" },
  { id: "blipstream", title: "Blip Stream", by: "Kevin MacLeod", mood: "Playful · a stream of 8-bit blips", src: "music/blip-stream.mp3", art: "music/art/blip-stream.png" }
];
// Both music pickers (Settings + game lobby) show only the first
// MUSIC_PICKER_FIRST tracks until the player expands the list (the owner,
// v2.0.4) — unless their own pick sits further down, so it stays visible.
const MUSIC_PICKER_FIRST = 3;
function musicPickerInitialExpanded(pickId){
  if (!pickId) return false;
  for (let i = 0; i < MUSIC_TRACKS.length; i++){
    if (MUSIC_TRACKS[i].id === pickId) return i >= MUSIC_PICKER_FIRST;
  }
  return false;
}
function musicPickerVisibleCount(expanded){
  return expanded ? MUSIC_TRACKS.length : Math.min(MUSIC_PICKER_FIRST, MUSIC_TRACKS.length);
}
// The track a player hears when they have never chosen one (their
// Settings pick is "Automatic"). v2.2.5: Bit Quest (the owner) — before
// that, Pixelland. A stored pick always wins over this default.
const MUSIC_DEFAULT_TRACK = "bitquest";
function musicTrackById(id){
  for (let i = 0; i < MUSIC_TRACKS.length; i++) if (MUSIC_TRACKS[i].id === id) return MUSIC_TRACKS[i];
  return null;
}
// v2.13.2 (the owner): music defaults to OFF — only an explicit "1" (the
// player turned it on in Settings) enables it. Before, unset meant on.
function musicPrefEnabled(){ return lsGet("rrgMusicEnabled") === "1"; }
function musicPrefTrack(){
  const id = lsGet("rrgMusicTrack") || "";
  // A preference saved against an older catalogue (e.g. a v2.0.0 track
  // removed in v2.0.3) counts as "Automatic", never a dead pick.
  return musicTrackById(id) ? id : "";
}
function musicPrefVolume(){
  const v = parseFloat(lsGet("rrgMusicVol"));
  // v2.13.2 (the owner): the unset fallback is 5% (was 70%). A stored
  // volume always wins, exactly as the player set it.
  return isNaN(v) ? 0.05 : Math.min(1, Math.max(0, v));
}
function musicPrefMuted(){ return lsGet("rrgMusicMuted") === "1"; }
function musicPrefDucking(){ return lsGet("rrgDucking") !== "0"; }
function musicPrefSet(patch){
  if (patch.enabled !== undefined) lsSet("rrgMusicEnabled", patch.enabled ? "1" : "0");
  if (patch.track !== undefined) lsSet("rrgMusicTrack", patch.track || "");
  if (patch.volume !== undefined) lsSet("rrgMusicVol", String(Math.min(1, Math.max(0, patch.volume))));
  if (patch.muted !== undefined) lsSet("rrgMusicMuted", patch.muted ? "1" : "");
  if (patch.ducking !== undefined) lsSet("rrgDucking", patch.ducking ? "1" : "0");
}

// ── 3D character carousel ──
// The owner's addendum (16 Dec 2026): the "Choose your character" screen is a 3D
// carousel — the chosen character sits front and centre, larger; the others
// fan out to the sides, smaller and angled (CSS 3D transforms). Tapping a
// side card rotates the carousel to bring that character to the front;
// arrows and swipe work too. Used in profile creation AND Edit profile.
function createCarousel(container, options){
  options = options || {};
  function indexOf(id){
    for (let i = 0; i < AVATARS.length; i++) if (AVATARS[i].id === id) return i;
    return 2; // Blue Lion
  }
  let selIdx = indexOf(options.selectedId || DEFAULT_AVATAR_ID);
  container.innerHTML = "";
  container.classList.add("car-wrap");
  const stage = document.createElement("div");
  stage.className = "car-stage";
  const cards = AVATARS.map(function(av){
    const b = document.createElement("button");
    b.type = "button";
    b.className = "car-card";
    b.setAttribute("data-avatar", av.id);
    b.setAttribute("aria-label", "Choose " + av.name);
    b.innerHTML = '<img src="' + av.src + '" alt="' + av.name + '"><span class="avatar-name">' + av.name + "</span>";
    b.addEventListener("click", function(){ select(av.id, true); });
    stage.appendChild(b);
    return b;
  });
  container.appendChild(stage);
  const nav = document.createElement("div");
  nav.className = "car-nav";
  nav.innerHTML = '<button type="button" class="car-arrow" data-car-prev aria-label="Previous character">‹</button>' +
    '<span class="car-front-name"></span>' +
    '<button type="button" class="car-arrow" data-car-next aria-label="Next character">›</button>';
  container.appendChild(nav);
  const nameEl = nav.querySelector(".car-front-name");
  function offsetFor(i){
    const n = AVATARS.length;
    let off = i - selIdx;
    while (off > n / 2) off -= n;
    while (off < -n / 2) off += n;
    return off;
  }
  // Fan geometry per |offset| (v2.0.7). The old linear fan (58% / −42° /
  // −110px / −0.16 per step) threw the ±2 cards clean off the stage: the
  // translateZ sits inside the rotateY, so at |offset| 2 the −220px depth
  // orbited the card a further ~219px sideways on top of its ±116% slide,
  // landing it entirely outside the stage (clipped by overflow:hidden) —
  // The owner: "the other two characters are way far off to the side". The fan
  // is now tuned per offset and verified by projection: front card
  // unchanged, ±1 much as before (a touch closer, 40° instead of 42°),
  // ±2 tucked in behind the ±1 cards at a gentler 44° total, projecting
  // ~58% of the front card's width with a ~30px tappable sliver showing,
  // inside the stage at both desktop (460px) and mobile (340px) widths.
  const FAN = [
    { tx: 0,  rot: 0,  tz: 0,  sc: 1    },
    { tx: 48, rot: 40, tz: 78, sc: 0.85 },
    { tx: 73, rot: 44, tz: 81, sc: 0.74 }
  ];
  function render(){
    cards.forEach(function(card, i){
      const off = offsetFor(i);
      const a = Math.abs(off);
      const f = FAN[a];
      const sgn = off === 0 ? 0 : (off < 0 ? -1 : 1);
      card.style.transform = "translateX(" + (sgn * f.tx) + "%) rotateY(" + (-sgn * f.rot) + "deg) translateZ(" + (-f.tz) + "px) scale(" + f.sc + ")";
      card.style.zIndex = String(10 - a);
      card.style.opacity = String(1 - a * 0.18);
      card.classList.toggle("front", off === 0);
    });
    nameEl.textContent = AVATARS[selIdx].name;
  }
  function select(id, fire){
    const idx = indexOf(id);
    if (idx !== selIdx){
      selIdx = idx;
      render();
      if (fire && typeof options.onSelect === "function") options.onSelect(id);
    } else {
      render();
    }
  }
  nav.querySelector("[data-car-prev]").addEventListener("click", function(){
    select(AVATARS[(selIdx + AVATARS.length - 1) % AVATARS.length].id, true);
  });
  nav.querySelector("[data-car-next]").addEventListener("click", function(){
    select(AVATARS[(selIdx + 1) % AVATARS.length].id, true);
  });
  let startX = null;
  stage.addEventListener("pointerdown", function(ev){ startX = ev.clientX; });
  stage.addEventListener("pointerup", function(ev){
    if (startX === null) return;
    const dx = ev.clientX - startX;
    startX = null;
    if (dx <= -40) select(AVATARS[(selIdx + 1) % AVATARS.length].id, true);
    else if (dx >= 40) select(AVATARS[(selIdx + AVATARS.length - 1) % AVATARS.length].id, true);
  });
  render();
  return {
    getSelected: function(){ return AVATARS[selIdx].id; },
    setSelected: function(id){ select(id, false); },
    refresh: render
  };
}

// ── RRG account core ──
// Email-link sign-in, saved stats and friends (Firebase Auth + RTDB).
// Guests can do everything without an account; sign-in only adds saved
// stats, a friends list and the counters. Emails are NEVER written to the
// database or shown to other players. If Firebase is unconfigured or fails
// to load, RRG.available stays false and every page degrades gracefully.
const RRG = {
  available: false, ready: false, user: null, profile: null, stats: null,
  achievements: null, _achPending: {}, _toastTimer: null,
  saveError: "",
  friends: {}, friendInfo: {}, invites: {},
  // v2.14.0: friend requests (see the friend-request block below).
  // { in: {uid: {name, code, ts}}, out: {uid: {name, code, ts}} } —
  // a request exists = pending; there is no status field.
  friendRequests: { in: {}, out: {} }, friendReqInfo: {},
  dmUnreadTotal: 0,
  _auth: null, _db: null, _started: false,
  _cbs: [], _listeners: [], _friendRefs: {}, _reqRefs: {}, _presenceRef: null,
  _dmRefs: {}, _dmMetas: {}
};
function rrgEmit(){
  rrgCacheAccount();
  RRG._cbs.slice().forEach(function(cb){ try { cb(RRG); } catch(e){} });
}
// ── Local account cache (smooth loading, the owner's standing rule, v2.0.4) ──
// The signed-in profile, stats and friends are mirrored into localStorage
// on every state change, so the next page can paint them instantly in
// their final layout and then refresh silently from Firebase — no
// "loading" swap, no layout shift. The cache is cleared on sign-out.
// The <head> bootstraps on index.html / home.html read the same keys
// directly (they run before this file loads).
const ACCOUNT_CACHE_KEY = "rrgAccountCache";
// v2.13.0: the cache is per slot, so switching accounts never
// paints the previous account's profile for a frame. Slot 0 keeps
// the legacy key byte-for-byte; named slots suffix it.
function rrgAccountCacheKey(){
  const slot = (typeof RRG._slot === "number") ? RRG._slot : rrgBootSlot();
  return slot === 0 ? ACCOUNT_CACHE_KEY : ACCOUNT_CACHE_KEY + "_acct" + slot;
}
function rrgCacheAccount(){
  try {
    if (RRG.user && RRG.profile && RRG.username()){
      lsSet(rrgAccountCacheKey(), JSON.stringify({
        profile: RRG.profile, stats: RRG.stats,
        friends: RRG.friends, friendInfo: RRG.friendInfo,
        savedAt: Date.now()
      }));
    } else if (!RRG.user && RRG.ready){
      lsSet(rrgAccountCacheKey(), "");
    }
  } catch(e){}
}
function rrgCachedAccount(){
  try {
    const raw = lsGet(rrgAccountCacheKey());
    const c = raw ? JSON.parse(raw) : null;
    return c && c.profile ? c : null;
  } catch(e){ return null; }
}
function rrgCachedIdentity(){
  const c = rrgCachedAccount();
  if (!c) return null;
  const p = c.profile;
  return {
    name: p.username || p.displayName || "", avatarId: p.avatarId || "",
    description: p.description || "", showCounters: p.showCounters,
    showVerses: p.showVerses, showWords: p.showWords,
    friendCode: p.friendCode || "", guest: false
  };
}
RRG.onChange = function(cb){
  RRG._cbs.push(cb);
  if (RRG.ready){ try { cb(RRG); } catch(e){} }
};
RRG.db = function(){ return RRG._db; };
RRG.auth = function(){ return RRG._auth; };
function rrgIsSigninPage(){
  const p = window.location.pathname || "";
  return /(^|\/)index\.html$/.test(p) || /(^|\/)$/.test(p);
}
async function rrgClaimFriendCode(uid){
  const db = RRG._db;
  for (let i = 0; i < 10; i++){
    const code = makeCode();
    try {
      const result = await db.ref("friendCodes/" + code).transaction(function(current){
        return current === null ? uid : undefined;
      });
      if (result && result.committed) return code;
    } catch(e){}
  }
  return "";
}
function rrgSetPresence(){
  if (!RRG.user || !RRG._db) return;
  try {
    const ref = RRG._db.ref("presence/" + RRG.user.uid);
    RRG._presenceRef = ref;
    ref.set({ online: true, lastSeen: firebase.database.ServerValue.TIMESTAMP });
    try { ref.onDisconnect().cancel(); } catch(e){}
    ref.onDisconnect().update({ online: false, lastSeen: firebase.database.ServerValue.TIMESTAMP });
  } catch(e){}
}
function rrgListen(ref, callback){
  const wrapped = function(snapshot){ callback(snapshot); };
  RRG._listeners.push({ ref: ref, callback: wrapped });
  ref.on("value", wrapped, function(){});
}
function rrgDetachUserListeners(){
  // v2.20.0: the notification ledger dies with the session, so
  // the next sign-in baselines afresh.
  rrgNotifyReset();
  RRG._listeners.forEach(function(entry){
    try { entry.ref.off("value", entry.callback); } catch(e){}
  });
  RRG._listeners = [];
  Object.keys(RRG._friendRefs).forEach(function(fuid){
    const refs = RRG._friendRefs[fuid];
    try { refs.profileRef.off("value", refs.profileCb); } catch(e){}
    try { refs.presenceRef.off("value", refs.presenceCb); } catch(e){}
    try { refs.trackersRef.off("value", refs.trackersCb); } catch(e){}
    try { refs.achievementsRef.off("value", refs.achievementsCb); } catch(e){}
  });
  RRG._friendRefs = {};
  // v2.14.0: the request-counterparty hydration listeners go too.
  Object.keys(RRG._reqRefs).forEach(function(ruid){
    const refs = RRG._reqRefs[ruid];
    try { refs.profileRef.off("value", refs.profileCb); } catch(e){}
    try { refs.presenceRef.off("value", refs.presenceCb); } catch(e){}
  });
  RRG._reqRefs = {};
  rrgDmDetach();
}
function rrgSyncFriendListeners(){
  const db = RRG._db;
  Object.keys(RRG._friendRefs).forEach(function(fuid){
    if (!RRG.friends[fuid]){
      const refs = RRG._friendRefs[fuid];
      try { refs.profileRef.off("value", refs.profileCb); } catch(e){}
      try { refs.presenceRef.off("value", refs.presenceCb); } catch(e){}
      try { refs.trackersRef.off("value", refs.trackersCb); } catch(e){}
      try { refs.achievementsRef.off("value", refs.achievementsCb); } catch(e){}
      delete RRG._friendRefs[fuid];
      delete RRG.friendInfo[fuid];
    }
  });
  Object.keys(RRG.friends).forEach(function(fuid){
    if (RRG._friendRefs[fuid]) return;
    RRG.friendInfo[fuid] = RRG.friendInfo[fuid] || {};
    const profileRef = db.ref("users/" + fuid + "/profile");
    const presenceRef = db.ref("presence/" + fuid);
    // v2.2.0 (item 2): friends' game STATS and match history are no
    // longer fetched at all — they are the owner's business only. The
    // only numbers that cross to friends are the two personal-tracker
    // counts on the small public "trackers" node, and each renders
    // only when its owner allows it (trackerVisibleFor).
    const trackersRef = db.ref("users/" + fuid + "/trackers");
    // v2.9.0: a friend's achievements (public node) feed the
    // achievements section on their profile card; the visibility
    // switch itself rides on the profile (showAchievements).
    const achievementsRef = db.ref("users/" + fuid + "/achievements");
    const profileCb = function(snapshot){
      const value = snapshot.val() || {};
      const info = RRG.friendInfo[fuid] || (RRG.friendInfo[fuid] = {});
      info.name = value.username || value.displayName || info.name || "Player";
      if (value.avatarId) info.avatarId = value.avatarId;
      info.description = value.description || "";
      info.showCounters = value.showCounters;
      info.showVerses = value.showVerses;
      info.showWords = value.showWords;
      info.showAchievements = value.showAchievements;
      rrgEmit();
    };
    const presenceCb = function(snapshot){
      const info = RRG.friendInfo[fuid] || (RRG.friendInfo[fuid] = {});
      info.presence = snapshot.val();
      rrgEmit();
    };
    const trackersCb = function(snapshot){
      const info = RRG.friendInfo[fuid] || (RRG.friendInfo[fuid] = {});
      const value = snapshot.val() || {};
      info.trackers = { verses: value.verses || 0, words: value.words || 0 };
      rrgEmit();
    };
    const achievementsCb = function(snapshot){
      const info = RRG.friendInfo[fuid] || (RRG.friendInfo[fuid] = {});
      info.achievements = snapshot.val() || {};
      rrgEmit();
    };
    RRG._friendRefs[fuid] = { profileRef: profileRef, profileCb: profileCb, presenceRef: presenceRef, presenceCb: presenceCb, trackersRef: trackersRef, trackersCb: trackersCb, achievementsRef: achievementsRef, achievementsCb: achievementsCb };
    profileRef.on("value", profileCb, function(){});
    presenceRef.on("value", presenceCb, function(){});
    trackersRef.on("value", trackersCb, function(){});
    achievementsRef.on("value", achievementsCb, function(){});
  });
}
// v2.14.0: the same hydration for friend-request counterparties, so
// request rows render with live names / avatars / presence exactly
// like friend rows (the {name, code, ts} snapshot on the entry is the
// fallback). Profile + presence only — a pending request unlocks
// nothing else (no trackers, no achievements, no DMs).
function rrgSyncRequestListeners(){
  const db = RRG._db;
  if (!db) return;
  const wanted = {};
  Object.keys((RRG.friendRequests && RRG.friendRequests.in) || {}).forEach(function(ruid){ wanted[ruid] = true; });
  Object.keys((RRG.friendRequests && RRG.friendRequests.out) || {}).forEach(function(ruid){ wanted[ruid] = true; });
  Object.keys(RRG._reqRefs).forEach(function(ruid){
    if (!wanted[ruid]){
      const refs = RRG._reqRefs[ruid];
      try { refs.profileRef.off("value", refs.profileCb); } catch(e){}
      try { refs.presenceRef.off("value", refs.presenceCb); } catch(e){}
      delete RRG._reqRefs[ruid];
      delete RRG.friendReqInfo[ruid];
    }
  });
  Object.keys(wanted).forEach(function(ruid){
    if (RRG._reqRefs[ruid]) return;
    RRG.friendReqInfo[ruid] = RRG.friendReqInfo[ruid] || {};
    const profileRef = db.ref("users/" + ruid + "/profile");
    const presenceRef = db.ref("presence/" + ruid);
    const profileCb = function(snapshot){
      const value = snapshot.val() || {};
      const info = RRG.friendReqInfo[ruid] || (RRG.friendReqInfo[ruid] = {});
      info.name = value.username || value.displayName || info.name || "Player";
      if (value.avatarId) info.avatarId = value.avatarId;
      rrgEmit();
    };
    const presenceCb = function(snapshot){
      const info = RRG.friendReqInfo[ruid] || (RRG.friendReqInfo[ruid] = {});
      info.presence = snapshot.val();
      rrgEmit();
    };
    RRG._reqRefs[ruid] = { profileRef: profileRef, profileCb: profileCb, presenceRef: presenceRef, presenceCb: presenceCb };
    profileRef.on("value", profileCb, function(){});
    presenceRef.on("value", presenceCb, function(){});
  });
}
function rrgAttachUserListeners(){
  // v2.20.0: a fresh sign-in starts a fresh notification ledger
  // (baselines land with each listener's first sync below).
  rrgNotifyReset();
  const db = RRG._db, uid = RRG.user.uid;
  rrgListen(db.ref("users/" + uid + "/profile"), function(snapshot){
    const value = snapshot.val();
    if (value){ RRG.profile = value; rrgEmit(); }
  });
  rrgListen(db.ref("users/" + uid + "/stats"), function(snapshot){
    RRG.stats = snapshot.val();
    rrgEmit();
  });
  rrgListen(db.ref("users/" + uid + "/friends"), function(snapshot){
    RRG.friends = snapshot.val() || {};
    rrgSyncFriendListeners();
    rrgEmit();
  });
  // Showdown invites (v2.2.0, item 7): friends write invitations into
  // users/<uid>/invites/<roomCode>; the homepage shows them as cards.
  rrgListen(db.ref("users/" + uid + "/invites"), function(snapshot){
    RRG.invites = snapshot.val() || {};
    // v2.19.0: pending game invites are a door-badge component,
    // so the badge re-renders from inside this listener too —
    // the same piggyback pattern as the two sidebar badges.
    rrgRenderDoorBadge();
    // v2.20.0: a genuinely new invite may also pop a device
    // notification (the engine baselines the first sync).
    rrgNotifyObserveInvites();
    rrgEmit();
  });
  // Friend requests (v2.14.0): users/<uid>/friendRequests/{in,out},
  // mirrored entries written by both sides (see the friend-request
  // block near RRG.sendFriendRequest). The listener keeps the local
  // state, hydrates the counterparties, runs the cross-request
  // self-heal and refreshes the sidebar Friends badge.
  rrgListen(db.ref("users/" + uid + "/friendRequests"), function(snapshot){
    const value = snapshot.val() || {};
    RRG.friendRequests = { in: value.in || {}, out: value.out || {} };
    rrgSyncRequestListeners();
    rrgHealFriendRequests();
    rrgRenderFriendBadge();
    // v2.20.0: a genuinely new incoming request may also pop a
    // device notification (the engine baselines the first sync).
    rrgNotifyObserveFriendRequests();
    rrgEmit();
  });
  // Theme sync (v2.3.0): the account's stored theme wins on sign-in
  // (see rrgThemeAdoptAccount). No rules change was needed for the
  // prefs node — users/<uid> is already owner-write in
  // database.rules.json, and prefs is never read by other players.
  rrgListen(db.ref("users/" + uid + "/prefs/theme"), function(snapshot){
    rrgThemeAdoptAccount(snapshot.val());
  });
  // Messages badge preference (v2.5.7): same prefs node, same
  // pattern — the account's stored value wins on sign-in and is
  // mirrored into localStorage (see rrgMsgBadgeAdoptAccount).
  rrgListen(db.ref("users/" + uid + "/prefs/showMsgBadge"), function(snapshot){
    rrgMsgBadgeAdoptAccount(snapshot.val());
  });
  // v2.9.0: my achievements (for the profile section + the
  // idempotent unlock check) and the achievements-visibility pref.
  rrgListen(db.ref("users/" + uid + "/achievements"), function(snapshot){
    RRG.achievements = snapshot.val() || {};
    rrgEmit();
  });
  rrgListen(db.ref("users/" + uid + "/prefs/showAchievements"), function(snapshot){
    rrgAchievementsAdoptAccount(snapshot.val());
  });
  // Device notifications preference (v2.20.0): same prefs node,
  // same pattern — the account's stored value wins on sign-in
  // and is mirrored into localStorage (see rrgNotifyAdoptAccount).
  rrgListen(db.ref("users/" + uid + "/prefs/deviceNotifications"), function(snapshot){
    rrgNotifyAdoptAccount(snapshot.val());
  });
  // Direct messages (v2.4.0): the dmIndex listener drives the
  // per-conversation meta listeners behind the sidebar unread badge.
  rrgDmAttachIndex();
}
// ── Messages badge preference (v2.5.7 — the owner, 16 Dec 2026: the
// unread badge is wanted, "but can be disabled in the big settings") ──
// showMsgBadge, default ON. One preference, two stores, exactly like
// the theme pref above: the device mirror is localStorage
// tp_msg_badge ("on" | "off"; unset = on), and signed-in players
// sync through Firebase users/<uid>/prefs/showMsgBadge (a boolean) —
// the account value wins on sign-in and is mirrored locally, and
// changing the setting writes both. The toggle itself lives ONLY in
// the big Settings page (the owner's words), never in the profile panel.
// OFF hides the badge — on this sidebar and, through the shared
// pref, in Origin's drawer — while the unread counting underneath
// never stops, so switching it back on shows the true total at once.
const MSG_BADGE_KEY = "tp_msg_badge";
function msgBadgePref(){ return lsGet(MSG_BADGE_KEY) !== "off"; }
RRG.msgBadgePref = msgBadgePref;
RRG.setMsgBadge = function(on){
  lsSet(MSG_BADGE_KEY, on ? "on" : "off");
  rrgRenderDmBadge();
  if (RRG.user && RRG._db){
    try { RRG._db.ref("users/" + RRG.user.uid + "/prefs/showMsgBadge").set(!!on); } catch(e){}
  }
  return true;
};
// The account's stored value wins on sign-in (the prefs listener in
// rrgAttachUserListeners feeds values through here). A non-boolean
// (nothing stored yet) leaves the device preference untouched.
function rrgMsgBadgeAdoptAccount(value){
  if (typeof value !== "boolean") return;
  lsSet(MSG_BADGE_KEY, value ? "on" : "off");
  rrgRenderDmBadge();
}
// ── Achievements (v2.9.0 — the owner, 18 Dec 2026, ~2:55 AM AEDT:
// "add Achievements in the public profile list (with a way to see
// when they achieved it and in which program which for now is
// probably Showdown, and a subtle achievement unlocked feature
// that entices them to collect it). Like those little titles we
// had before if they received it it will show on their public
// profile. Also let this be something they can also hide from
// public view") ──
// The Showdown session titles become collectable, and Origin
// gains a set of its own (the owner's names, 18 Dec 2026 ~3:00 AM:
// "12 blessings!", "Rv 22:18-19!", 또 다른 방언!, 🍇 Firstfruits!).
// Earning one banks it at users/<uid>/achievements/<id> =
// { ts, program } — publicly readable like the profile and the
// trackers, writable only by the owner (database.rules.json).
// The registry below is the ONE source; Origin carries a mirror
// of its own subset (it is a standalone page) and the test suite
// holds the two identical.
const ACHIEVEMENT_DEFS = [
  // 🎮 Showdown — the 14 session titles, verbatim (v2.8.0).
  // v2.17.0: every entry also carries a "howto" — one short,
  // plain sentence for the tile popover, drafted from the real
  // trigger in the awarding code (the owner can reword any of them).
  { id: "showdown_perfect",       emoji: "💎", name: "Perfect scroll!",            program: "showdown", howto: "Score 100% in a Showdown game." },
  { id: "showdown_noAddSubtract", emoji: "🎯", name: "Does not add or subtract!",  program: "showdown", howto: "Finish a Showdown game with the round's best score, 95% or more." },
  { id: "showdown_haste",         emoji: "⚡", name: "Eats in haste!",             program: "showdown", howto: "Be the fastest finisher in a typing game, scoring 90% or more." },
  { id: "showdown_tongue",        emoji: "🔥", name: "Tongue of fire!",            program: "showdown", howto: "Be the fastest finisher in a speaking game, scoring 85% or more." },
  { id: "showdown_star",          emoji: "🌟", name: "Shining like a star!",       program: "showdown", howto: "Be leading the session board after a Showdown game." },
  { id: "showdown_growing",       emoji: "🌱", name: "Growing in the Word!",       program: "showdown", howto: "Make the biggest score jump from your previous game in a Showdown session." },
  { id: "showdown_fruit",         emoji: "🍇", name: "Bearing fruit!",             program: "showdown", howto: "Score 80% or more in two games in one Showdown session." },
  { id: "showdown_race",          emoji: "🏁", name: "Finished the race!",         program: "showdown", howto: "Finish a Showdown game on a passage of 100 words or more." },
  { id: "showdown_diligent",      emoji: "🐜", name: "Diligent as the ant!",       program: "showdown", howto: "Finish three games in one Showdown session." },
  { id: "showdown_rooted",        emoji: "🌻", name: "Rooted and built up!",       program: "showdown", howto: "Stay for three rounds in one Showdown session." },
  { id: "showdown_watchman",      emoji: "🌅", name: "Watchman on the wall!",      program: "showdown", howto: "Be the first to press Continue after a Showdown game." },
  { id: "showdown_sowed",         emoji: "🌾", name: "Sowed in tears!",            program: "showdown", howto: "Finish a Showdown game under 70% — every attempt counts." },
  { id: "showdown_seed",          emoji: "🌰", name: "Planted a seed!",            program: "showdown", howto: "Finish your first game of a Showdown session." },
  { id: "showdown_pressed",       emoji: "💪", name: "Pressed on!",                program: "showdown", howto: "Finish any Showdown game." },
  // 📖 Origin — the owner's set (18 Dec 2026, ~2:55–3:03 AM AEDT).
  { id: "origin_first_light",        emoji: "✨", name: "First light!",        program: "origin", howto: "Reveal your first word in Origin." },
  { id: "origin_words_100",          emoji: "🔢", name: "Every word counts!",  program: "origin", detail: "100 words revealed",   milestone: 100,   howto: "Reveal 100 words in Origin." },
  { id: "origin_words_500",          emoji: "🔢", name: "Every word counts!",  program: "origin", detail: "500 words revealed",   milestone: 500,   howto: "Reveal 500 words in Origin." },
  { id: "origin_words_1000",         emoji: "🔢", name: "Every word counts!",  program: "origin", detail: "1,000 words revealed", milestone: 1000,  howto: "Reveal 1,000 words in Origin." },
  { id: "origin_words_5000",         emoji: "🔢", name: "Every word counts!",  program: "origin", detail: "5,000 words revealed", milestone: 5000,  howto: "Reveal 5,000 words in Origin." },
  { id: "origin_first_chapter",      emoji: "🍇", name: "Firstfruits!",        program: "origin", howto: "Finish a whole chapter in Origin — reveal every hidden word in it." },
  { id: "origin_letters",            emoji: "🎁", name: "12 blessings!",       program: "origin", howto: "Finish chapters 2 and 3 in one translation in Origin — the seven letters." },
  { id: "origin_blackout",           emoji: "🙈", name: "Hidden in my heart!", program: "origin", howto: "Finish a chapter in Origin with every word hidden." },
  { id: "origin_all_chapters",       emoji: "📜", name: "Rv 22:18-19!",        program: "origin", howto: "Finish all 22 chapters in one translation in Origin." },
  { id: "origin_second_translation", emoji: "🌏", name: "또 다른 방언!",        program: "origin", howto: "Finish a chapter in a second translation in Origin." }
];
const ACHIEVEMENT_BY_ID = {};
ACHIEVEMENT_DEFS.forEach(function(def){ ACHIEVEMENT_BY_ID[def.id] = def; });
function achievementDef(id){ return ACHIEVEMENT_BY_ID[id] || null; }
RRG.achievementDef = achievementDef;
RRG.ACHIEVEMENT_DEFS = ACHIEVEMENT_DEFS;
// Can this profile's achievements be seen by OTHER players?
// The switch lives on the profile (showAchievements, default ON),
// readable by friends exactly like showVerses / showWords.
function achievementsVisibleFor(profileLike){
  if (!profileLike) return true;
  return profileLike.showAchievements !== false;
}
RRG.achievementsVisibleFor = achievementsVisibleFor;
// The achievements section for a profile: the whole registry,
// grouped by program. Earned entries carry the date and the
// program tag; unearned sit greyed with "Not yet" — the quiet
// pull to collect them all. Callers decide visibility (the owner
// always sees their own; friends see it only when the owner
// allows — achievementsVisibleFor).
// v2.12.0 (the owner, reviewing on his phone, 18 Dec 2026): the
// entries are TILES in a responsive grid now (more than one per
// row, uniform height), and each program group collapses to
// exactly TWO rows behind a "Show more" button — the button is
// revealed by RRG.enhanceAchievements only when the group
// actually overflows two rows at the current width.
// v2.18.1 (the owner, 19 Dec 2026): most recent at the top — within
// each program group, EARNED tiles come first, newest unlock
// first; the ones still to earn keep their registry order
// underneath. Ties (and dateless records) fall back to
// registry order, so the layout is stable.
function achievementsHTML(earned){
  const got = earned || {};
  let html = '<div class="ach-section"><div class="ach-title">🏅 Achievements</div>';
  ["showdown", "origin"].forEach(function(program){
    const defs = ACHIEVEMENT_DEFS.filter(function(d){ return d.program === program; });
    const ordered = defs.map(function(def, i){ return { def: def, i: i }; }).sort(function(a, b){
      const ra = got[a.def.id], rb = got[b.def.id];
      if (!!ra !== !!rb) return ra ? -1 : 1;
      if (ra && rb){
        const ta = typeof ra.ts === "number" && ra.ts > 0 ? ra.ts : 0;
        const tb = typeof rb.ts === "number" && rb.ts > 0 ? rb.ts : 0;
        if (ta !== tb) return tb - ta;
      }
      return a.i - b.i;
    }).map(function(x){ return x.def; });
    const programLabel = program === "showdown" ? "🎮 Showdown" : "📖 Origin";
    html += '<div class="ach-group">' + programLabel + "</div>";
    html += '<div class="ach-collapsible"><div class="ach-clip"><div class="ach-grid">';
    ordered.forEach(function(def){
      const rec = got[def.id];
      const label = escapeHTML(def.name) + (def.detail ? ' <span class="ach-detail">' + escapeHTML(def.detail) + "</span>" : "");
      if (rec){
        const when = typeof rec.ts === "number" && rec.ts > 0
          ? new Date(rec.ts).toLocaleDateString("en-AU", { day: "numeric", month: "short", year: "numeric" }) : "";
        // v2.17.0: the data-ach* attributes are the detail
        // popover's whole contract (which achievement, earned?,
        // when?) — the popover reads nothing else off the tile.
        html += '<div class="ach-tile" data-ach="' + def.id + '" data-ach-earned="1"' + (when ? ' data-ach-when="' + when + '"' : "") + '><span class="ach-emoji">' + def.emoji + '</span><span class="ach-name">' + label + "</span>" +
          '<span class="ach-meta">' + (when ? when + " · " : "") + programLabel + "</span></div>";
      } else {
        html += '<div class="ach-tile locked" data-ach="' + def.id + '"><span class="ach-emoji">' + def.emoji + '</span><span class="ach-name">' + label + "</span>" +
          '<span class="ach-meta">Not yet</span></div>';
      }
    });
    html += "</div></div>" +
      '<button type="button" class="ach-more" aria-expanded="false">Show more</button></div>';
  });
  return html + "</div>";
}
RRG.achievementsHTML = achievementsHTML;
// v2.12.0: measure each rendered achievements group once it is
// on screen. A group whose grid fits inside two rows loses the
// cap and never shows its button (the .ach-fits / .ach-ready
// classes in app.css carry the visuals); a taller group keeps
// the cap and gains the button. Measurement waits a frame so a
// section rendered during boot is measured once revealed, and a
// group that cannot be measured yet (still hidden) is simply
// left for the next pass — resize re-runs the whole document.
// A group the player has already expanded is left alone.
RRG.enhanceAchievements = function(scope){
  const root = scope || document;
  const run = function(){
    if (!root.querySelectorAll) return;
    root.querySelectorAll(".ach-collapsible").forEach(function(col){
      if (col.classList.contains("ach-open")) return;
      const grid = col.querySelector(".ach-grid");
      const tile = grid ? grid.querySelector(".ach-tile") : null;
      if (!grid || !tile || !grid.offsetHeight || !tile.offsetHeight) return;
      const gap = parseFloat(window.getComputedStyle(grid).rowGap) || 8;
      const twoRows = tile.offsetHeight * 2 + gap;
      const fits = grid.offsetHeight <= twoRows + 1;
      col.classList.toggle("ach-fits", fits);
      col.classList.toggle("ach-ready", !fits);
    });
  };
  if (window.requestAnimationFrame) window.requestAnimationFrame(run);
  else run();
};
// The Show more / Show less toggle + a resize re-measure, wired
// once however often sections re-render (delegated, like the
// game-card wiring below).
let rrgAchWired = false;
function rrgWireAchievements(){
  if (rrgAchWired) return;
  rrgAchWired = true;
  document.addEventListener("click", function(ev){
    const t = ev.target;
    const btn = t && t.closest ? t.closest(".ach-more") : null;
    if (!btn) return;
    const col = btn.closest(".ach-collapsible");
    if (!col) return;
    const open = col.classList.toggle("ach-open");
    btn.textContent = open ? "Show less" : "Show more";
    btn.setAttribute("aria-expanded", open ? "true" : "false");
  });
  let achResizeTimer = null;
  window.addEventListener("resize", function(){
    if (achResizeTimer) clearTimeout(achResizeTimer);
    achResizeTimer = setTimeout(function(){ achResizeTimer = null; RRG.enhanceAchievements(document); }, 150);
  });
}
rrgWireAchievements();
// ── Achievement detail popover (v2.17.0) ──
// The owner (19 Dec 2026): the grid "would be good to hover over and
// see how to achieve it. And for mobile if I click and hold.
// Then for the modal to go away using the best UX for both."
// So: ONE shared popover element, reused for every tile. Hover
// opens it on a fine pointer (leaving the tile closes it after a
// short grace, so moving tile → popover doesn't flicker it); a
// ~450 ms press-and-hold opens it PINNED on touch — a finger
// that moves is scrolling and cancels, a finger lifted early is
// a tap and cancels. Dismissal is the standard set on both
// platforms: the ✕, a press anywhere outside it, or Esc. It is
// fixed-positioned and measured BEFORE it fades in, so it can
// never shift the page (no snapping), and its placement clamps
// and flips to stay inside the viewport at phone widths.
// Locked tiles open it too — reading how to earn a greyed tile
// is the whole point. Visibility follows the tiles exactly:
// this only ever decorates tiles achievementsHTML rendered.
const ACH_POP_HOLD_MS = 450, ACH_POP_GRACE_MS = 250;
let achPopEl = null, achPopTile = null, achPopPinned = false;
let achPopCloseTimer = null, achPopPress = null, achPopHoldAt = 0;
function achPopProgramLabel(program){ return program === "showdown" ? "🎮 Showdown" : "📖 Origin"; }
// The popover's words for one achievement, as data (stub-tested).
function achPopContent(def, earned, when){
  return {
    emoji: def.emoji,
    name: def.name + (def.detail ? " (" + def.detail + ")" : ""),
    how: def.howto || "",
    meta: earned ? "🏅 Earned" + (when ? " " + when : "") + " · " + achPopProgramLabel(def.program) : "Not yet earned"
  };
}
// Where the popover goes for a tile rect, as data (stub-tested):
// centred on the tile, above it when there is room, below when
// there isn't, clamped inside the viewport with an 8px margin.
function achPopCoords(r, w, h, vw, vh){
  let left = r.left + r.width / 2 - w / 2;
  left = Math.max(8, Math.min(left, vw - w - 8));
  let top = r.top - h - 8;
  if (top < 8) top = r.bottom + 8;
  if (top + h > vh - 8) top = Math.max(8, vh - h - 8);
  return { left: Math.round(left), top: Math.round(top) };
}
function achPopEnsure(){
  if (achPopEl) return achPopEl;
  const el = document.createElement("div");
  el.className = "ach-pop";
  el.id = "achPop";
  el.setAttribute("role", "dialog");
  el.setAttribute("aria-label", "Achievement details");
  el.innerHTML =
    '<button type="button" class="ach-pop-x" aria-label="Close">✕</button>' +
    '<div class="ach-pop-head"><span class="ach-pop-emoji"></span><span class="ach-pop-name"></span></div>' +
    '<div class="ach-pop-how"></div>' +
    '<div class="ach-pop-meta"></div>';
  document.body.appendChild(el);
  el.querySelector(".ach-pop-x").addEventListener("click", function(){ achPopClose(); });
  el.addEventListener("mouseenter", achPopCancelClose);
  el.addEventListener("mouseleave", function(){ if (!achPopPinned) achPopScheduleClose(); });
  achPopEl = el;
  return el;
}
function achPopCancelClose(){ if (achPopCloseTimer){ clearTimeout(achPopCloseTimer); achPopCloseTimer = null; } }
function achPopScheduleClose(){
  achPopCancelClose();
  achPopCloseTimer = setTimeout(achPopClose, ACH_POP_GRACE_MS);
}
function achPopOpen(tile, pinned){
  const def = tile ? ACHIEVEMENT_BY_ID[tile.getAttribute("data-ach")] : null;
  if (!def) return;
  const el = achPopEnsure();
  const c = achPopContent(def, tile.hasAttribute("data-ach-earned"), tile.getAttribute("data-ach-when") || "");
  el.querySelector(".ach-pop-emoji").textContent = c.emoji;
  el.querySelector(".ach-pop-name").textContent = c.name;
  el.querySelector(".ach-pop-how").textContent = c.how;
  el.querySelector(".ach-pop-meta").textContent = c.meta;
  achPopTile = tile;
  achPopPinned = !!pinned;
  achPopCancelClose();
  achPopPlace();
  el.classList.add("show");
}
function achPopPlace(){
  if (!achPopEl || !achPopTile) return;
  if (!document.contains(achPopTile)){ achPopClose(); return; }
  const r = achPopTile.getBoundingClientRect();
  const pos = achPopCoords(r, achPopEl.offsetWidth, achPopEl.offsetHeight, window.innerWidth, window.innerHeight);
  achPopEl.style.left = pos.left + "px";
  achPopEl.style.top = pos.top + "px";
}
function achPopClose(){
  achPopCancelClose();
  achPopTile = null;
  achPopPinned = false;
  if (achPopEl) achPopEl.classList.remove("show");
}
function achPopPressCancel(){
  if (achPopPress){ clearTimeout(achPopPress.timer); achPopPress = null; }
}
let rrgAchPopWired = false;
function rrgWireAchPop(){
  if (rrgAchPopWired) return;
  rrgAchPopWired = true;
  const fineHover = function(){
    return !!(window.matchMedia && window.matchMedia("(hover: hover) and (pointer: fine)").matches);
  };
  // Desktop: hovering a tile opens its popover; leaving the
  // tile starts the grace timer (entering the popover, or
  // another tile, cancels it — the new open replaces the old).
  document.addEventListener("mouseover", function(ev){
    if (!fineHover()) return;
    const tile = ev.target && ev.target.closest ? ev.target.closest(".ach-tile") : null;
    if (!tile) return;
    if (tile === achPopTile && achPopEl && achPopEl.classList.contains("show")){ achPopCancelClose(); return; }
    achPopOpen(tile, false);
  });
  document.addEventListener("mouseout", function(ev){
    if (!achPopTile || achPopPinned) return;
    const from = ev.target && ev.target.closest ? ev.target.closest(".ach-tile") : null;
    if (!from || from !== achPopTile) return;
    const to = ev.relatedTarget;
    if (to && to.closest && (to.closest(".ach-tile") === achPopTile || to.closest(".ach-pop") === achPopEl)) return;
    achPopScheduleClose();
  });
  // Touch: press-and-hold. The press that opens a pinned
  // popover starts ON the tile, so the outside-press dismissal
  // below can never kill the popover it just opened; the click
  // that follows a hold is swallowed once instead of acting.
  document.addEventListener("pointerdown", function(ev){
    if (ev.pointerType !== "touch" && ev.pointerType !== "pen") return;
    const tile = ev.target && ev.target.closest ? ev.target.closest(".ach-tile") : null;
    achPopPressCancel();
    if (!tile) return;
    const press = { tile: tile, x: ev.clientX, y: ev.clientY, timer: null };
    press.timer = setTimeout(function(){
      if (achPopPress !== press) return;
      achPopPress = null;
      achPopHoldAt = Date.now();
      achPopOpen(press.tile, true);
    }, ACH_POP_HOLD_MS);
    achPopPress = press;
  });
  document.addEventListener("pointermove", function(ev){
    if (!achPopPress) return;
    if (Math.abs(ev.clientX - achPopPress.x) > 10 || Math.abs(ev.clientY - achPopPress.y) > 10) achPopPressCancel();
  });
  document.addEventListener("pointerup", achPopPressCancel);
  document.addEventListener("pointercancel", achPopPressCancel);
  // A hold must not summon the long-press context menu or the
  // iOS callout (the callout is also off in CSS).
  document.addEventListener("contextmenu", function(ev){
    if (ev.target && ev.target.closest && ev.target.closest(".ach-tile")) ev.preventDefault();
  });
  // Dismissal: a press anywhere outside the popover and its own
  // tile closes it (capture, so it lands before page handlers).
  document.addEventListener("pointerdown", function(ev){
    if (!achPopTile) return;
    const t = ev.target;
    if (t && t.closest && (t.closest(".ach-pop") || t.closest(".ach-tile") === achPopTile)) return;
    achPopClose();
  }, true);
  document.addEventListener("click", function(ev){
    if (!achPopHoldAt || Date.now() - achPopHoldAt >= 600) return;
    achPopHoldAt = 0;
    if (ev.target && ev.target.closest && ev.target.closest(".ach-tile")){
      ev.preventDefault();
      ev.stopPropagation();
    }
  }, true);
  document.addEventListener("keydown", function(ev){
    if ((ev.key === "Escape" || ev.key === "Esc") && achPopTile) achPopClose();
  });
  // Scrolling keeps the popover glued to its tile (it also
  // self-closes if a re-render took the tile away); a resize
  // closes it rather than leaving it over a reflowed grid.
  let achPopScrollRaf = 0;
  window.addEventListener("scroll", function(){
    if (!achPopTile || achPopScrollRaf) return;
    achPopScrollRaf = requestAnimationFrame(function(){ achPopScrollRaf = 0; achPopPlace(); });
  }, { capture: true, passive: true });
  window.addEventListener("resize", function(){ if (achPopTile) achPopClose(); });
}
rrgWireAchPop();
// Bank an achievement: the first earning writes
// { ts: server time, program } and shows the unlock toast; a
// repeat earning writes nothing and shows nothing. Signed-in
// players only — guests and bots never bank (their callers check
// too; this is the backstop).
RRG.unlockAchievement = function(id){
  const def = achievementDef(id);
  if (!def || !RRG.user || !RRG._db) return false;
  if (RRG.achievements && RRG.achievements[id]) return false;
  if (RRG._achPending[id]) return false;
  RRG._achPending[id] = true;
  try {
    RRG._db.ref("users/" + RRG.user.uid + "/achievements/" + id)
      .set({ ts: firebase.database.ServerValue.TIMESTAMP, program: def.program })
      .then(function(){
        RRG.toast("🏅 Achievement unlocked — " + def.emoji + " " + def.name + (def.detail ? " (" + def.detail + ")" : ""));
      })
      .catch(function(){ delete RRG._achPending[id]; });
  } catch(e){ delete RRG._achPending[id]; return false; }
  return true;
};
// ── Toast (v2.9.0) ──
// One small shared toast: a Muse-blue pill that fades in at the
// bottom centre of the screen and dismisses itself. Fixed
// position, so it can never move the page (no snapping); a second
// call replaces the message and restarts the timer.
RRG.toast = function(msg){
  try {
    let el = document.getElementById("rrgToast");
    if (!el){
      el = document.createElement("div");
      el.id = "rrgToast";
      el.className = "rrg-toast";
      el.setAttribute("role", "status");
      document.body.appendChild(el);
    }
    el.textContent = msg;
    void el.offsetWidth; // restart the fade if it was mid-dismiss
    el.classList.add("show");
    if (RRG._toastTimer) clearTimeout(RRG._toastTimer);
    RRG._toastTimer = setTimeout(function(){ el.classList.remove("show"); }, 3600);
  } catch(e){}
};
// ── Achievements visibility preference (v2.9.0) ──
// showAchievements, default ON — the msgBadge pattern (device
// mirror in localStorage tp_show_achievements; the account value
// at users/<uid>/prefs/showAchievements wins on sign-in), PLUS
// the public mirror on the profile (showAchievements, like
// showVerses/showWords) so friends' clients can honour it: prefs
// are owner-only reading, a profile field is not. The toggle
// lives in the big Settings page, beside the tracker switches.
const ACH_VIS_KEY = "tp_show_achievements";
function achievementsPref(){ return lsGet(ACH_VIS_KEY) !== "off"; }
RRG.achievementsPref = achievementsPref;
RRG.setAchievementsVisible = function(on){
  lsSet(ACH_VIS_KEY, on ? "on" : "off");
  if (RRG.user && RRG._db){
    try { RRG._db.ref("users/" + RRG.user.uid + "/prefs/showAchievements").set(!!on); } catch(e){}
    try { RRG._db.ref("users/" + RRG.user.uid + "/profile/showAchievements").set(!!on); } catch(e){}
  }
  rrgEmit();
  return true;
};
function rrgAchievementsAdoptAccount(value){
  if (typeof value !== "boolean") return;
  lsSet(ACH_VIS_KEY, value ? "on" : "off");
  // Keep the public mirror in step with the account value.
  if (RRG.user && RRG._db && (!RRG.profile || RRG.profile.showAchievements !== value)){
    try { RRG._db.ref("users/" + RRG.user.uid + "/profile/showAchievements").set(value); } catch(e){}
  }
  rrgEmit();
}
// ── Direct messages (v2.4.0 — the owner, 16 Dec 2026: "definitely only
// between friends", and the messages live in "a Messages TAB within
// the navigation bar kind of like how they do it in discord"; brought
// forward the same evening: "That's also work on the direct
// messaging system for friends") ──
// This reverses the v2.0.0 "lobby chat only — no private DMs" line,
// on the owner's word, with his two settled design points: friends ONLY,
// and a Messages tab in the sidebar, Discord-style (conversation
// list + open thread). Data model (RTDB, project
// thirteen-pages-project):
//   dms/<convKey>/meta      { participants: {uidA: true, uidB: true},
//                             lastText, lastTs,
//                             unread: {uidA: n, uidB: n} }
//   dms/<convKey>/messages/<pushId>  { from, text, ts }
// convKey = the two uids sorted and joined with "__" — one
// conversation per pair, derivable by either side with no lookup.
// A per-user index (users/<uid>/dmIndex/<convKey> = true) says
// which conversations are mine; this module listens to the index
// and to every conversation's meta, so the sidebar unread badge
// and the Messages page stay live on every page. Sending is gated
// three ways here (and again by the database rules): signed in, a
// confirmed friend (users/<uid>/friends), and the shared
// profanity/slander filter — the same guard as names, descriptions
// and lobby chat. If a friendship ends, the thread stays readable
// but the composer closes (the Messages page shows the note);
// history is never deleted. In-app only: no push notifications.
const DM_MAX_LEN = 1000;
function dmConvKey(uidA, uidB){
  return [String(uidA), String(uidB)].sort().join("__");
}
function dmOtherUid(convKey, myUid){
  const parts = String(convKey || "").split("__");
  if (parts.length !== 2) return "";
  if (parts[0] === myUid) return parts[1];
  if (parts[1] === myUid) return parts[0];
  return "";
}
function dmIsFriend(friendUid){
  return !!(RRG.user && friendUid && RRG.friends && RRG.friends[friendUid]);
}
function rrgDmRecount(){
  let total = 0;
  if (RRG.user){
    const uid = RRG.user.uid;
    Object.keys(RRG._dmMetas).forEach(function(key){
      const meta = RRG._dmMetas[key];
      if (meta && meta.unread && typeof meta.unread[uid] === "number") total += meta.unread[uid];
    });
  }
  RRG.dmUnreadTotal = total;
  return total;
}
function rrgRenderDmBadge(){
  const badge = $("sbMsgBadge");
  if (!badge) return;
  const total = RRG.dmUnreadTotal || 0;
  badge.textContent = total > 99 ? "99+" : String(total);
  // v2.5.7: the badge also hides while the owner's showMsgBadge setting
  // is off — the count itself keeps updating underneath either way.
  badge.hidden = !msgBadgePref() || total <= 0;
  rrgRenderDoorBadge();
}
// v2.14.0: the Friends item's incoming-request badge — the same
// pill, the same in-place update pattern as the Messages badge
// above, driven by the friendRequests listener. Incoming count
// only (outgoing requests are not actionable, so they never
// badge); no visibility setting in v1.
function rrgFriendRequestCount(){
  return Object.keys((RRG.friendRequests && RRG.friendRequests.in) || {}).length;
}
function rrgRenderFriendBadge(){
  const badge = $("sbFriendBadge");
  if (!badge) return;
  const total = rrgFriendRequestCount();
  badge.textContent = total > 99 ? "99+" : String(total);
  badge.hidden = total <= 0;
  rrgRenderDoorBadge();
}
RRG.friendRequestCount = rrgFriendRequestCount;
// v2.18.3: the DOOR badge (the owner, 19 Dec 2026: a waiting count
// must show on the persistent UI, "not just when unfolding the
// hamburger menu" — and for a friend request too, "not just
// message"). span.tb-badge#sbDoorBadge rides the menu button
// itself — the one shell control visible on every page without
// opening anything — and shows the COMBINED count: unread DMs +
// incoming friend requests. It is a MIRROR, never a second
// counter: the sum is computed here from the same state the two
// sidebar badges render from (RRG.dmUnreadTotal, fed by the
// dmIndex/meta listeners; rrgFriendRequestCount(), fed by the
// friendRequests listener), and it re-renders from inside those
// badges' own renderers above, so it can never drift from them.
// Guests have no account, no DMs and no requests: always zero,
// never a badge. The Messages component obeys showMsgBadge
// exactly as the sidebar Messages badge does — a player who
// turned message badges off wants no message count anywhere —
// while friend requests have no pref, so they always count.
// (The sidebar badges' own behaviour is untouched.) The badge
// itself is aria-hidden duplication; the count reaches assistive
// tech through the button's label instead (rrgDoorBadgeLabel).
function rrgDoorBadgeCount(){
  if (!RRG.user) return 0;
  // v2.19.0: pending game invites join the combined count. The
  // invites state is the same RRG.invites the listener above
  // maintains for the homepage cards — still one mirror, never
  // a second counter — and, like friend requests, invites have
  // no visibility pref, so they always count.
  return (msgBadgePref() ? (RRG.dmUnreadTotal || 0) : 0) + rrgFriendRequestCount() +
    Object.keys(RRG.invites || {}).length;
}
function rrgDoorBadgeLabel(total){
  return "Show or hide the sidebar" + (total > 0 ? " — " + total + " waiting" : "");
}
function rrgRenderDoorBadge(){
  const total = rrgDoorBadgeCount();
  const badge = $("sbDoorBadge");
  if (badge){
    badge.textContent = total > 99 ? "99+" : String(total);
    badge.hidden = total <= 0;
  }
  const btn = $("sbToggleBtn");
  if (btn) btn.setAttribute("aria-label", rrgDoorBadgeLabel(total));
}
RRG.doorBadgeCount = rrgDoorBadgeCount;
// ── Device notifications (v2.20.0 — the owner, 19 Dec 2026: "allow
// users to receive notifications on their desktop / phone device
// when receiving message or friend request?"; Muse laid out
// two tiers and the owner chose: "free is best") ──
// The FREE tier only: the standard Notification API, fired from
// this open page. No service worker, no web push, no backend —
// so a pop-up can only appear while the site is open in a tab
// on the device (a background tab counts; a fully closed
// browser hears nothing until the site is next opened). The
// Blaze / true-push tier stays parked by the owner's decision.
// The preference follows the msgBadge pattern with the default
// FLIPPED — notifications are opt-in, default OFF: the device
// mirror is localStorage tp_device_notifications ("on" | "off";
// unset = off) and signed-in players sync through Firebase
// users/<uid>/prefs/deviceNotifications (the account value wins
// on sign-in; changing the setting writes both). The toggle
// lives in the big Settings page; turning it on asks the
// browser for permission inside that same tap
// (RRG.enableDeviceNotifications), and a refusal turns the
// pref back off with the switch, plus a note under it.
// The engine is fed by the SAME listeners that feed the badges
// — the dmIndex/meta listeners (DMs), the friendRequests
// listener, the invites listener — and keeps a per-session
// "seen" ledger per kind, baselined on each listener's first
// sync after sign-in: pre-existing items NEVER pop, a reconnect
// re-sync cannot re-pop (the ledger only ever advances), and
// the ledger advances whether or not a pop-up fires, so turning
// the pref on mid-session never replays the backlog. One
// pop-up per arrival; repeats from the same conversation /
// person / room share a Notification tag, so the system
// replaces rather than stacks them.
const NOTIFY_KEY = "tp_device_notifications";
const NOTIFY_LEASE_KEY = "tp_notify_lease";
function notifyPref(){ return lsGet(NOTIFY_KEY) === "on"; }
RRG.notifyPref = notifyPref;
RRG.setDeviceNotifications = function(on){
  lsSet(NOTIFY_KEY, on ? "on" : "off");
  if (RRG.user && RRG._db){
    try { RRG._db.ref("users/" + RRG.user.uid + "/prefs/deviceNotifications").set(!!on); } catch(e){}
  }
  return true;
};
// The account's stored value wins on sign-in (the prefs listener
// in rrgAttachUserListeners feeds values through here). A
// non-boolean (nothing stored yet) leaves the device preference
// untouched — unlike the badges, unset means OFF here.
function rrgNotifyAdoptAccount(value){
  if (typeof value !== "boolean") return;
  lsSet(NOTIFY_KEY, value ? "on" : "off");
}
function notifySupported(){
  try { return typeof window !== "undefined" && "Notification" in window; } catch(e){ return false; }
}
function notifyPermission(){
  if (!notifySupported()) return "unsupported";
  try { return window.Notification.permission || "default"; } catch(e){ return "unsupported"; }
}
RRG.notifyPermission = notifyPermission;
// Turn the preference on, asking the browser first — call this
// from the Settings toggle's change handler, so the permission
// ask rides the player's own tap. Resolves "on" | "denied" |
// "unsupported" | "default" (the browser gave no answer). Any
// outcome other than granted leaves the preference OFF.
RRG.enableDeviceNotifications = function(){
  if (!notifySupported()){ RRG.setDeviceNotifications(false); return Promise.resolve("unsupported"); }
  const ask = function(){
    return new Promise(function(resolve){
      let settled = false;
      const done = function(p){ if (!settled){ settled = true; resolve(p); } };
      try {
        const r = window.Notification.requestPermission(function(p){ done(p); });
        if (r && typeof r.then === "function") r.then(function(p){ done(p); }, function(){ done("default"); });
      } catch(e){ done("default"); }
    });
  };
  const current = notifyPermission();
  const asked = current === "default" ? ask() : Promise.resolve(current);
  return asked.then(function(perm){
    if (perm === "granted"){ RRG.setDeviceNotifications(true); return "on"; }
    RRG.setDeviceNotifications(false);
    return perm === "denied" ? "denied" : "default";
  });
};
// ── The arrival ledger + the one-tab lease ──
// notifySeen is rebuilt on every sign-in (rrgNotifyReset, from
// rrgAttachUserListeners) and dropped on sign-out (from
// rrgDetachUserListeners); an account switch mid-session is
// caught by the uid check in every observe function.
const notifyTabId = "tab-" + Math.random().toString(36).slice(2, 10) + Date.now().toString(36);
const notifySeen = {
  uid: null,
  dmBase: null, dmTs: {},
  frBase: false, frTs: {},
  invBase: false, invTs: {}
};
let notifyLeaseTimer = null, notifyLeaseHeld = false, notifyInitDone = false;
function rrgNotifyReset(){
  notifySeen.uid = RRG.user ? RRG.user.uid : null;
  notifySeen.dmBase = null;
  notifySeen.dmTs = {};
  notifySeen.frBase = false; notifySeen.frTs = {};
  notifySeen.invBase = false; notifySeen.invTs = {};
}
RRG.notifyReset = rrgNotifyReset;
function rrgNotifyInit(){
  if (notifyInitDone) return;
  notifyInitDone = true;
  try {
    window.addEventListener("beforeunload", function(){
      // A closing leader hands the lease over at once, instead
      // of leaving the other tabs mute until it goes stale.
      try {
        const lease = JSON.parse(lsGet(NOTIFY_LEASE_KEY) || "null");
        if (lease && lease.tab === notifyTabId) lsSet(NOTIFY_LEASE_KEY, "");
      } catch(e){}
    });
  } catch(e){}
}
// The lease: localStorage tp_notify_lease = { tab, ts }, beaten
// every 5 s by its holder. A tab may pop only while it holds
// the lease, so two open tabs never double-pop for one arrival;
// a lease untouched for 12 s is stale and the next tab to look
// takes it over. (If localStorage itself is unavailable the
// lease cannot be shared and every tab believes it leads —
// the one residual double-pop case, accepted and recorded in
// the changelog.)
function rrgNotifyBeat(){
  rrgNotifyInit();
  let held = false;
  try {
    const raw = lsGet(NOTIFY_LEASE_KEY);
    const lease = raw ? JSON.parse(raw) : null;
    if (!lease || lease.tab === notifyTabId || (Date.now() - (lease.ts || 0)) > 12000){
      lsSet(NOTIFY_LEASE_KEY, JSON.stringify({ tab: notifyTabId, ts: Date.now() }));
      held = true;
    } else held = lease.tab === notifyTabId;
  } catch(e){ held = true; }
  notifyLeaseHeld = held;
  if (!notifyLeaseTimer){
    try { notifyLeaseTimer = setInterval(rrgNotifyBeat, 5000); } catch(e){}
  }
}
function rrgNotifyIsLeader(){ rrgNotifyBeat(); return notifyLeaseHeld; }
// ── Already-looking-at-it checks ──
// A pop-up is for what the player is NOT already seeing:
//   DM — suppressed only when this tab is visible AND the
//     Messages page has THIS conversation open (the deep-link
//     hash, or the page's open-thread hook — messages.html sets
//     window.__rrgOpenDmUid in openThread, which also covers a
//     thread opened from the list, where the hash never moves).
//     Other conversations still pop; a hidden tab always pops.
//   Friend request — suppressed when this tab is visible AND
//     the homepage's friends view is the one addressed
//     (home.html#friends).
//   Game invite — suppressed when this tab is visible AND the
//     homepage is on screen (the invites panel lives there).
function rrgNotifyPageIs(re){
  try { return re.test(window.location.pathname || ""); } catch(e){ return false; }
}
function rrgNotifyViewingDm(otherUid){
  try {
    if (typeof document === "undefined" || document.visibilityState !== "visible") return false;
    if (!rrgNotifyPageIs(/(^|\/)messages\.html$/)) return false;
    if (window.__rrgOpenDmUid) return window.__rrgOpenDmUid === otherUid;
    return (window.location.hash || "").replace(/^#/, "") === otherUid;
  } catch(e){ return false; }
}
function rrgNotifyViewingRequests(){
  try {
    if (typeof document === "undefined" || document.visibilityState !== "visible") return false;
    if (!rrgNotifyPageIs(/(^|\/)home\.html$/)) return false;
    return (window.location.hash || "") === "#friends";
  } catch(e){ return false; }
}
function rrgNotifyViewingInvites(){
  try {
    if (typeof document === "undefined" || document.visibilityState !== "visible") return false;
    return rrgNotifyPageIs(/(^|\/)home\.html$/);
  } catch(e){ return false; }
}
// The one gate every pop-up passes through, in order: signed
// in (guests never), the opt-in pref on, the browser's
// permission granted, this tab holding the lease, and the
// player not already looking at the very thing that arrived.
function rrgNotifyDecide(evt){
  if (!RRG.user) return false;
  if (!notifyPref()) return false;
  if (notifyPermission() !== "granted") return false;
  if (!rrgNotifyIsLeader()) return false;
  if (evt && evt.viewing) return false;
  return true;
}
RRG.notifyDecide = rrgNotifyDecide;
function rrgNotifyFire(evt){
  if (!rrgNotifyDecide(evt)) return false;
  try {
    const n = new window.Notification(evt.title, { body: evt.body, tag: evt.tag, icon: "assets/logo-icon.png" });
    n.onclick = function(){
      try { window.focus(); } catch(e){}
      rrgGo(evt.url);
      try { n.close(); } catch(e){}
    };
    return true;
  } catch(e){ return false; }
}
RRG.notifyFire = rrgNotifyFire;
function rrgNotifySnippet(text){
  const t = String(text == null ? "" : text).replace(/\s+/g, " ").trim();
  return t.length > 90 ? t.slice(0, 90) + "…" : t;
}
// The dmIndex baseline: the FIRST index snapshot after sign-in
// records which conversations already exist; their first meta
// snapshots baseline too (below), so nothing that predates
// this session ever pops.
function rrgNotifyObserveDmIndex(index){
  if (!RRG.user) return;
  if (notifySeen.uid !== RRG.user.uid) rrgNotifyReset();
  if (notifySeen.dmBase) return;
  const base = {};
  Object.keys(index || {}).forEach(function(key){ base[key] = true; });
  notifySeen.dmBase = base;
}
function rrgNotifyObserveDm(convKey, meta){
  if (!RRG.user || !convKey || !meta) return;
  if (notifySeen.uid !== RRG.user.uid) rrgNotifyReset();
  rrgNotifyBeat();
  const me = RRG.user.uid;
  const lastTs = typeof meta.lastTs === "number" ? meta.lastTs : 0;
  const seen = notifySeen.dmTs[convKey];
  if (seen === undefined){
    // First snapshot for this conversation in this session.
    // A baseline conversation (or any conversation seen before
    // the baseline landed) is recorded, never popped; a
    // conversation that appeared AFTER the baseline is itself
    // the arrival — fall through to the pop-up check.
    if (!notifySeen.dmBase || notifySeen.dmBase[convKey]){
      notifySeen.dmTs[convKey] = lastTs;
      return;
    }
  }
  const myUnread = meta.unread && typeof meta.unread[me] === "number" ? meta.unread[me] : 0;
  if (lastTs > (seen || 0)){
    // The ledger advances whether or not a pop-up fires (pref
    // off, permission missing, already looking) — an arrival
    // is considered exactly once.
    notifySeen.dmTs[convKey] = lastTs;
    if (myUnread > 0){
      const otherUid = dmOtherUid(convKey, me);
      const info = (RRG.friendInfo && RRG.friendInfo[otherUid]) || {};
      rrgNotifyFire({
        kind: "dm", tag: "dm:" + convKey,
        title: info.name || "A friend",
        body: rrgNotifySnippet(meta.lastText),
        url: "messages.html#" + otherUid,
        viewing: rrgNotifyViewingDm(otherUid)
      });
    }
  }
}
RRG.notifyObserveDm = rrgNotifyObserveDm;
function rrgNotifyObserveFriendRequests(){
  if (!RRG.user) return;
  if (notifySeen.uid !== RRG.user.uid) rrgNotifyReset();
  rrgNotifyBeat();
  const inMap = (RRG.friendRequests && RRG.friendRequests.in) || {};
  if (!notifySeen.frBase){
    notifySeen.frBase = true;
    Object.keys(inMap).forEach(function(uid){ notifySeen.frTs[uid] = (inMap[uid] && inMap[uid].ts) || 0; });
    return;
  }
  Object.keys(inMap).forEach(function(uid){
    if (uid in notifySeen.frTs) return;
    notifySeen.frTs[uid] = (inMap[uid] && inMap[uid].ts) || 0;
    const entry = inMap[uid] || {};
    const info = (RRG.friendReqInfo && RRG.friendReqInfo[uid]) || {};
    const name = info.name || entry.name || "Someone";
    rrgNotifyFire({
      kind: "fr", tag: "fr:" + uid,
      title: name,
      body: "Sent you a friend request",
      url: "home.html#friends",
      viewing: rrgNotifyViewingRequests()
    });
  });
  // A request that leaves (accepted, declined, withdrawn) is
  // forgotten, so a later re-send counts as a new arrival.
  Object.keys(notifySeen.frTs).forEach(function(uid){
    if (!(uid in inMap)) delete notifySeen.frTs[uid];
  });
}
function rrgNotifyObserveInvites(){
  if (!RRG.user) return;
  if (notifySeen.uid !== RRG.user.uid) rrgNotifyReset();
  rrgNotifyBeat();
  const map = RRG.invites || {};
  if (!notifySeen.invBase){
    notifySeen.invBase = true;
    Object.keys(map).forEach(function(code){ notifySeen.invTs[code] = (map[code] && map[code].ts) || 0; });
    return;
  }
  Object.keys(map).forEach(function(code){
    if (code in notifySeen.invTs) return;
    notifySeen.invTs[code] = (map[code] && map[code].ts) || 0;
    const entry = map[code] || {};
    const name = entry.from || "A friend";
    const game = entry.game === "impostor" ? "Impostor" : "Showdown";
    rrgNotifyFire({
      kind: "inv", tag: "inv:" + code,
      title: name,
      body: "Invited you to a game of " + game,
      url: "home.html#invitesPanel",
      viewing: rrgNotifyViewingInvites()
    });
  });
  // An invite that leaves (joined, room closed) is forgotten,
  // so a fresh invite to a new room always counts as new.
  Object.keys(notifySeen.invTs).forEach(function(code){
    if (!(code in map)) delete notifySeen.invTs[code];
  });
}
// ── Game invites (v2.19.0 — the owner, 19 Dec 2026: "Invite friend
// to a game… a lobby is automatically created with that
// friend") ──
// The invite record keeps the v2.2.0 shape — {from, fromUid,
// code, ts} under users/<friendUid>/invites/<roomCode> — plus
// one field, game ("showdown" | "impostor"; a record without
// it is a Showdown invite, as every pre-v2.19.0 record is).
// The database rules place no field validation on the invites
// node, so the extension needs no rules change. Every invite
// written anywhere (the friends-list flow, Showdown's in-lobby
// panel) goes through RRG.writeGameInvite, which also keeps
// the one-live-invite-per-(friend, game) promise: an inviter
// cannot READ a friend's invites node (owner-read), so the
// inviter's own device keeps a small ledger — localStorage
// rrgSentInvites, "<friendUid>|<game>" → roomCode — of the
// invites it has live. Re-inviting removes the previous
// record for that pair before writing the new one; when a
// room the ledger points at closes, RRG.clearGameInvitesForRoom
// removes its records, so an invite lives and dies with its
// lobby. (A room closed by someone else's client, or after
// the inviter's device is gone, can leave a record behind;
// the receiving side covers that — the homepage card's Join
// removes the record first, and the game page says plainly
// when the room is gone or closed.)
const RRG_SENT_INVITES_KEY = "rrgSentInvites";
function rrgSentInvitesRead(){
  try {
    const v = JSON.parse(window.localStorage.getItem(RRG_SENT_INVITES_KEY) || "{}");
    return (v && typeof v === "object") ? v : {};
  } catch(e){ return {}; }
}
function rrgSentInvitesWrite(map){
  try { window.localStorage.setItem(RRG_SENT_INVITES_KEY, JSON.stringify(map)); } catch(e){}
}
RRG.writeGameInvite = async function(friendUid, game, code){
  if (!RRG.user || !RRG._db || !friendUid || !code) return false;
  const me = RRG.identity();
  const myName = (me && me.name) || "A friend";
  const key = friendUid + "|" + game;
  const ledger = rrgSentInvitesRead();
  const prev = ledger[key];
  if (prev && prev !== code){
    try { await RRG._db.ref("users/" + friendUid + "/invites/" + prev).remove(); } catch(e){}
  }
  try {
    await RRG._db.ref("users/" + friendUid + "/invites/" + code).set({
      from: myName, fromUid: RRG.user.uid, game: game, code: code, ts: Date.now()
    });
  } catch(e){ return false; }
  ledger[key] = code;
  rrgSentInvitesWrite(ledger);
  return true;
};
RRG.clearGameInvitesForRoom = function(code){
  if (!RRG.user || !RRG._db || !code) return;
  const ledger = rrgSentInvitesRead();
  let changed = false;
  Object.keys(ledger).forEach(function(key){
    if (ledger[key] !== code) return;
    const friendUid = key.split("|")[0];
    try {
      const p = RRG._db.ref("users/" + friendUid + "/invites/" + code).remove();
      if (p && p.catch) p.catch(function(){});
    } catch(e){}
    delete ledger[key];
    changed = true;
  });
  if (changed) rrgSentInvitesWrite(ledger);
};
function rrgDmSyncMetaListeners(index){
  const db = RRG._db;
  if (!db || !RRG.user) return;
  const wanted = index || {};
  Object.keys(RRG._dmRefs).forEach(function(key){
    if (!wanted[key]){
      try { RRG._dmRefs[key].ref.off("value", RRG._dmRefs[key].cb); } catch(e){}
      delete RRG._dmRefs[key];
      delete RRG._dmMetas[key];
    }
  });
  Object.keys(wanted).forEach(function(key){
    if (RRG._dmRefs[key]) return;
    const ref = db.ref("dms/" + key + "/meta");
    const cb = function(snapshot){
      RRG._dmMetas[key] = snapshot.val() || null;
      rrgDmRecount();
      rrgRenderDmBadge();
      // v2.20.0: a genuinely new incoming message in this
      // conversation may pop a device notification.
      rrgNotifyObserveDm(key, RRG._dmMetas[key]);
      rrgEmit();
    };
    RRG._dmRefs[key] = { ref: ref, cb: cb };
    ref.on("value", cb, function(){});
  });
  rrgDmRecount();
  rrgRenderDmBadge();
}
function rrgDmAttachIndex(){
  if (!RRG.user || !RRG._db) return;
  rrgListen(RRG._db.ref("users/" + RRG.user.uid + "/dmIndex"), function(snapshot){
    // v2.20.0: the first index snapshot after sign-in is the
    // notification baseline — record it BEFORE the meta
    // listeners attach, so pre-existing conversations baseline.
    rrgNotifyObserveDmIndex(snapshot.val() || {});
    rrgDmSyncMetaListeners(snapshot.val() || {});
  });
}
function rrgDmDetach(){
  Object.keys(RRG._dmRefs).forEach(function(key){
    try { RRG._dmRefs[key].ref.off("value", RRG._dmRefs[key].cb); } catch(e){}
  });
  RRG._dmRefs = {};
  RRG._dmMetas = {};
  RRG.dmUnreadTotal = 0;
  rrgRenderDmBadge();
}
// Send one direct message. Returns { ok, msg?, key? } and never
// throws. The whole send is ONE root update — meta (preview +
// unread maths), the message itself, and both sides' dmIndex
// entries land together or not at all. The sender's own unread
// for the conversation zeroes: replying means you've seen it.
RRG.dmSend = async function(friendUid, rawText){
  if (!RRG.user || !RRG._db) return { ok: false, msg: "Sign in first, then you can message friends." };
  if (!dmIsFriend(friendUid)) return { ok: false, msg: "You can only message people on your friends list." };
  const text = String(rawText || "").trim().replace(/\s+/g, " ").slice(0, DM_MAX_LEN);
  if (!text) return { ok: false, msg: "Write a message first." };
  if (containsProfanity(text)) return { ok: false, msg: "That message isn't allowed — please reword it." };
  const me = RRG.user.uid;
  const key = dmConvKey(me, friendUid);
  const db = RRG._db;
  const now = firebase.database.ServerValue.TIMESTAMP;
  const meta = RRG._dmMetas[key] || null;
  const theirUnread = (meta && meta.unread && typeof meta.unread[friendUid] === "number") ? meta.unread[friendUid] : 0;
  const participants = {};
  participants[me] = true;
  participants[friendUid] = true;
  const unread = {};
  unread[me] = 0;
  unread[friendUid] = theirUnread + 1;
  const msgRef = db.ref("dms/" + key + "/messages").push();
  const updates = {};
  updates["dms/" + key + "/meta"] = { participants: participants, lastText: text, lastTs: now, unread: unread };
  updates["dms/" + key + "/messages/" + msgRef.key] = { from: me, text: text, ts: now };
  updates["users/" + me + "/dmIndex/" + key] = true;
  updates["users/" + friendUid + "/dmIndex/" + key] = true;
  try {
    await db.ref().update(updates);
    return { ok: true, key: key };
  } catch(e){
    return { ok: false, msg: "That message couldn't be sent just then. Please check your connection and try again." };
  }
};
// Zero my unread count for one conversation (opening the thread,
// and again whenever a message lands while it's open). A no-op
// when it's already zero, so it never writes pointlessly.
RRG.dmMarkRead = function(convKey){
  if (!RRG.user || !RRG._db || !convKey) return;
  const me = RRG.user.uid;
  const meta = RRG._dmMetas[convKey];
  if (!meta || !meta.unread || !meta.unread[me]) return;
  try {
    const p = RRG._db.ref("dms/" + convKey + "/meta/unread/" + me).set(0);
    if (p && p.catch) p.catch(function(){});
  } catch(e){}
};
// Exposed for the Messages page (and the test harness).
RRG.dmConvKey = dmConvKey;
RRG.dmOtherUid = dmOtherUid;
RRG.dmIsFriend = dmIsFriend;

// ── Project theme (v2.3.0 — the owner: "make the dark mode part of the
// settings and mini settings", "and take it away from the 13 pages
// origin toolbar") ──
// ONE theme preference for the whole 13 Pages Project, shared with
// Origin by contract: localStorage "tp_theme" holds
// "light" | "dark" | "auto" (auto = follow the device's
// prefers-color-scheme; unset reads as auto). Both sites live on the
// same origin (testinzon.github.io), so the key is shared. The
// resolved theme is applied as data-theme="dark" on <html> (light =
// attribute absent); every page's <head> carries the identical
// pre-paint snippet that applies the cached value before first
// paint, and this engine keeps it live afterwards: device changes
// while on auto, the Settings page control, the profile panel's
// mini-settings control, and — for signed-in players — sync with
// users/<uid>/prefs/theme (the stored account value wins on sign-in
// and is mirrored into localStorage; changing the setting writes
// both stores).
const THEME_KEY = "tp_theme";
const THEME_VALUES = ["light", "dark", "auto"];
function themePref(){
  const v = lsGet(THEME_KEY);
  return THEME_VALUES.indexOf(v) >= 0 ? v : "auto";
}
function themeResolved(pref){
  pref = pref || themePref();
  if (pref === "dark") return "dark";
  if (pref === "light") return "light";
  return (window.matchMedia && window.matchMedia("(prefers-color-scheme: dark)").matches) ? "dark" : "light";
}
function themeApply(){
  const resolved = themeResolved();
  if (resolved === "dark") document.documentElement.setAttribute("data-theme", "dark");
  else document.documentElement.removeAttribute("data-theme");
  themeSyncControls();
  return resolved;
}
function themeSyncControls(){
  const pref = themePref();
  const btns = document.querySelectorAll("[data-theme-value]");
  for (let i = 0; i < btns.length; i++){
    const on = btns[i].getAttribute("data-theme-value") === pref;
    btns[i].classList.toggle("on", on);
    btns[i].setAttribute("aria-pressed", on ? "true" : "false");
  }
}
// The one segmented control's markup — built here once and used by
// the profile panel; settings.html carries the identical static
// markup. One click handler (delegated, below) serves both.
function themeSegHTML(){
  return '<div class="theme-seg" role="group" aria-label="Theme">' +
    '<button type="button" class="theme-seg-btn" data-theme-value="light">\u2600\uFE0F Light</button>' +
    '<button type="button" class="theme-seg-btn" data-theme-value="dark">\uD83C\uDF19 Dark</button>' +
    '<button type="button" class="theme-seg-btn" data-theme-value="auto">Auto</button>' +
    "</div>";
}
let themeWired = false;
function themeInit(){
  themeApply();
  if (themeWired) return;
  themeWired = true;
  if (window.matchMedia){
    const mq = window.matchMedia("(prefers-color-scheme: dark)");
    const onChange = function(){ if (themePref() === "auto") themeApply(); };
    if (mq.addEventListener) mq.addEventListener("change", onChange);
    else if (mq.addListener) mq.addListener(onChange);
  }
  document.addEventListener("click", function(ev){
    const t = ev.target;
    if (!t || !t.closest) return;
    const btn = t.closest("[data-theme-value]");
    if (btn) RRG.setTheme(btn.getAttribute("data-theme-value"));
  });
}
RRG.themePref = themePref;
RRG.themeResolved = function(){ return themeResolved(); };
RRG.setTheme = function(value){
  if (THEME_VALUES.indexOf(value) < 0) return false;
  lsSet(THEME_KEY, value);
  themeApply();
  if (RRG.user && RRG._db){
    try { RRG._db.ref("users/" + RRG.user.uid + "/prefs/theme").set(value); } catch(e){}
  }
  return true;
};
// The account's stored theme wins on sign-in: the prefs listener in
// rrgAttachUserListeners feeds every value through here. A stored
// value is mirrored into localStorage, so the pre-paint snippet
// agrees on the next load — on this site and on Origin. No stored
// value (or an invalid one) leaves the device preference untouched.
function rrgThemeAdoptAccount(value){
  if (THEME_VALUES.indexOf(value) < 0) return;
  if (value !== themePref()) lsSet(THEME_KEY, value);
  themeApply();
}
async function rrgLoadAccount(user){
  RRG.user = user;
  const db = RRG._db, uid = user.uid;
  try {
    const profileRef = db.ref("users/" + uid + "/profile");
    const snapshot = await profileRef.once("value");
    const profile = snapshot.val() || {};
    // Migration: the earlier build stored the player's name as displayName.
    if (!profile.username && profile.displayName){
      profile.username = profile.displayName;
      try { await profileRef.child("username").set(profile.username); } catch(e){}
    }
    if (!profile.friendCode){
      profile.friendCode = await rrgClaimFriendCode(uid);
      if (profile.friendCode) await profileRef.child("friendCode").set(profile.friendCode);
    }
    RRG.profile = profile;
    // Username index backfill: a profile created before the index
    // existed claims its current name on load (fire and forget — if
    // another account somehow holds it, nothing changes here; the
    // player is only asked to pick a new name when they next save).
    if (profile.username) RRG.claimUsername(profile.username);
    // Public trackers backfill (v2.2.0): the small numbers node friends
    // are allowed to see is synced from the private stats on load, so
    // pre-v2.2.0 accounts show correct counts to friends straight away.
    try {
      const statsSnap = await db.ref("users/" + uid + "/stats").once("value");
      const st = statsSnap.val() || {};
      await db.ref("users/" + uid + "/trackers").set({
        verses: versesMemorisedCount(st), words: wordsRevealedCount(st)
      });
    } catch(e){}
  } catch(e){
    if (!RRG.profile) RRG.profile = {};
  }
  rrgSetPresence();
  rrgAttachUserListeners();
}
// ── Account slots & the device registry (v2.13.0 — the owner, 19 Dec 2026:
// "make it into a proper add account feature rather than just
// switching… it seems to only allow 1 account at once") ──
// Firebase Auth holds ONE current user per app instance, so each
// account on this device gets its own app instance — a "slot".
// Slot 0 is the default app, exactly as before this version; slots
// 1–4 are named instances ("acct1"…"acct4"), each with its own Auth
// persistence namespace, so their sessions survive side by side and
// switching is a reload, never a fresh sign-in. The registry below
// is a UI mirror only (which accounts exist here, for the switcher
// lists); each slot's Auth state is the truth, and RRG.init
// reconciles the mirror at every boot. The full design note is
// ACCOUNT-SLOTS-DESIGN.md in this repo.
const ACCOUNTS_KEY = "tp_accounts";
const ACTIVE_SLOT_KEY = "tp_active_slot";
const ADD_SLOT_KEY = "tp_add_slot";
const MAX_ACCOUNTS = 5;
function rrgNormalizeSlot(value){
  const n = parseInt(value, 10);
  return (isFinite(n) && n >= 0 && n < MAX_ACCOUNTS) ? n : 0;
}
function rrgActiveSlot(){ return rrgNormalizeSlot(lsGet(ACTIVE_SLOT_KEY)); }
function rrgBootSlot(){
  // The boot slot is the active slot everywhere — EXCEPT on the
  // sign-in page while an Add account is in flight: there the page
  // must talk to the ADD slot's Auth, so the new account signs in
  // alongside the active one instead of replacing it.
  if (rrgIsSigninPage()){
    const add = lsGet(ADD_SLOT_KEY);
    if (add !== null && add !== "") return rrgNormalizeSlot(add);
  }
  return rrgActiveSlot();
}
function rrgSetActiveSlot(slot){
  slot = rrgNormalizeSlot(slot);
  lsSet(ACTIVE_SLOT_KEY, slot === 0 ? "" : String(slot));
}
function rrgSlotApp(slot){
  // The app instance for a slot, initialised on first use. Slot 0
  // resolves to the default app — the very object the pre-v2.13.0
  // init initialised — so slot 0's behaviour is unchanged.
  const cfg = window.FIREBASE_CONFIG;
  const apps = firebase.apps || [];
  slot = rrgNormalizeSlot(slot);
  if (slot === 0){
    for (let i = 0; i < apps.length; i++) if (apps[i] && apps[i].name === "[DEFAULT]") return apps[i];
    return firebase.initializeApp(cfg);
  }
  const name = "acct" + slot;
  for (let i = 0; i < apps.length; i++) if (apps[i] && apps[i].name === name) return apps[i];
  return firebase.initializeApp(cfg, name);
}
function rrgAccountsRead(){
  try {
    const raw = lsGet(ACCOUNTS_KEY);
    const list = raw ? JSON.parse(raw) : [];
    if (!Array.isArray(list)) return [];
    const seen = {};
    return list.filter(function(e){ return e && typeof e === "object"; })
      .map(function(e){
        return { slot: rrgNormalizeSlot(e.slot), email: String(e.email || ""), uid: String(e.uid || ""),
          username: String(e.username || ""), avatarId: String(e.avatarId || "") };
      })
      .filter(function(e){ if (seen[e.slot]) return false; seen[e.slot] = true; return true; })
      .sort(function(a, b){ return a.slot - b.slot; });
  } catch(e){ return []; }
}
function rrgAccountsWrite(list){
  try { lsSet(ACCOUNTS_KEY, list.length ? JSON.stringify(list) : ""); } catch(e){}
}
RRG.accountsList = function(){ return rrgAccountsRead(); };
function rrgAccountsUpsert(entry){
  // An account lives in exactly one slot: an entry holding the same
  // uid in another slot is displaced, and that slot is signed out so
  // the mirror never promises a session that has moved.
  const displaced = rrgAccountsRead().filter(function(e){
    return e.slot !== entry.slot && entry.uid && e.uid === entry.uid;
  });
  const list = rrgAccountsRead().filter(function(e){
    return e.slot !== entry.slot && (!entry.uid || e.uid !== entry.uid);
  });
  list.push(entry);
  list.sort(function(a, b){ return a.slot - b.slot; });
  rrgAccountsWrite(list);
  displaced.forEach(function(e){
    try {
      if (typeof firebase !== "undefined" && firebase.auth) firebase.auth(rrgSlotApp(e.slot)).signOut();
    } catch(err){}
  });
}
function rrgAccountsDrop(slot){
  rrgAccountsWrite(rrgAccountsRead().filter(function(e){ return e.slot !== slot; }));
}
// Refresh the boot slot's registry entry from the live user +
// profile (called once the account has loaded, and by Settings
// before it renders the switcher list).
RRG.refreshActiveAccountEntry = function(){
  if (!RRG.user) return;
  rrgAccountsUpsert({
    slot: (typeof RRG._slot === "number" ? RRG._slot : rrgBootSlot()),
    email: RRG.user.email || "", uid: RRG.user.uid,
    username: RRG.username() || "", avatarId: (RRG.profile && RRG.profile.avatarId) || ""
  });
};
// The slot an in-flight Add account is signing into, or null.
RRG.addSlot = function(){
  const add = lsGet(ADD_SLOT_KEY);
  return (add === null || add === "") ? null : rrgNormalizeSlot(add);
};
// Add account: claim the next free slot and hand over to the
// sign-in page, which boots that slot (see rrgBootSlot).
RRG.beginAddAccount = function(){
  const list = rrgAccountsRead();
  const used = {};
  list.forEach(function(e){ used[e.slot] = true; });
  used[rrgActiveSlot()] = true;
  let slot = -1;
  for (let i = 1; i < MAX_ACCOUNTS; i++) if (!used[i]){ slot = i; break; }
  if (list.length >= MAX_ACCOUNTS || slot === -1){
    return { ok: false, msg: "This device already has " + MAX_ACCOUNTS + " accounts — remove one before adding another." };
  }
  lsSet(ADD_SLOT_KEY, String(slot));
  rrgGo("index.html");
  return { ok: true, slot: slot };
};
// Add-mode completion (called by the sign-in page): the add slot
// becomes the active slot and the flag clears.
RRG.finishAdd = function(){
  const add = RRG.addSlot();
  if (add === null) return false;
  lsSet(ADD_SLOT_KEY, "");
  rrgSetActiveSlot(add);
  return true;
};
RRG.cancelAdd = function(){ lsSet(ADD_SLOT_KEY, ""); };
// Switch the active account. Nothing is signed out: the chosen
// slot's persisted session signs in on its own after the reload —
// no fresh link, no Google prompt. The old account's presence ref
// carries an onDisconnect (rrgSetPresence), so it is marked
// offline as this page's connection closes.
RRG.switchAccount = function(slot){
  slot = rrgNormalizeSlot(slot);
  const hadAdd = RRG.addSlot() !== null;
  lsSet(ADD_SLOT_KEY, ""); // switching abandons any in-flight add
  if (!hadAdd && slot === rrgActiveSlot()) return;
  rrgSetActiveSlot(slot);
  // v2.13.1: a genuine reload, on the spot — rrgGo(current URL) was a
  // same-document no-op whenever the URL carried a fragment.
  rrgReload();
};
// Remove an account from this device: sign that slot's Auth out
// and drop its registry entry. Slot 0 is never removed here — it
// leaves through the ordinary Sign out, exactly as before.
// v2.13.1 (the owner's live report: Remove "didn't work" — the account
// stayed listed and switchable): the sign-out is now VERIFIED. A
// freshly initialised named instance restores its persisted user
// asynchronously, so an immediate signOut() can resolve before the
// session has even loaded — a no-op that leaves the account signed
// in. This waits for the slot Auth's first auth-state fire, signs
// out, then checks currentUser really is null; the registry entry
// is dropped only on that proof. Any failure keeps the entry and
// returns false, so the caller can say so instead of claiming a
// removal that never happened.
RRG.removeAccount = async function(slot){
  slot = rrgNormalizeSlot(slot);
  if (slot === 0) return false;
  if (typeof firebase !== "undefined" && firebase.auth && isFirebaseConfigured(window.FIREBASE_CONFIG)){
    try {
      const auth = firebase.auth(rrgSlotApp(slot));
      // Wait for the instance's initial auth state — the moment its
      // persisted session (if any) has actually loaded.
      await new Promise(function(resolve){
        let unsub = null, done = false;
        const finish = function(){ if (done) return; done = true; try { if (unsub) unsub(); } catch(e){} resolve(); };
        unsub = auth.onAuthStateChanged(finish, finish);
      });
      await auth.signOut();
      if (auth.currentUser) return false; // still signed in — not removed
    } catch(e){ return false; }
  }
  rrgAccountsDrop(slot);
  if (slot === rrgActiveSlot()){
    rrgSetActiveSlot(0);
    rrgReload(); // v2.13.1: same forced reload as switch (was a same-URL no-op)
  }
  return true;
};
// One switcher row, shared by the profile panel here and (mirrored)
// by Origin's panel, so the two can never drift in shape.
function rrgAccountRowHTML(entry){
  return '<button type="button" class="pp-action pp-acct" data-switch-slot="' + entry.slot + '">' +
    avatarHTML({ avatarId: entry.avatarId || "" }) +
    '<span class="pp-acct-name">' + escapeHTML(entry.username || entry.email || "Account") + '</span></button>';
}
RRG.init = function(){
  if (RRG._started) return;
  // v2.5.4 (preloading): a page the browser is PRERENDERING in the
  // background must not boot Firebase yet. Everything the boot sets
  // in motion on sign-in is a side effect — the presence set + its
  // onDisconnect registration, the trackers backfill write, the
  // username-claim transaction, the user listeners — and a prerender
  // that is never activated is discarded, which fires its
  // onDisconnect: the player would be marked offline while they are
  // active on the page they are actually looking at, and the
  // backfill writes would land twice. The pages paint instantly
  // from the local cache either way (no-snapping rule), so deferring
  // the boot until activation costs nothing visible — on
  // prerenderingchange the real boot runs exactly as before.
  if (document.prerendering){
    if (!RRG._prerenderWait){
      RRG._prerenderWait = true;
      document.addEventListener("prerenderingchange", function(){ RRG.init(); }, { once: true });
    }
    return;
  }
  RRG._started = true;
  RRG._slot = rrgBootSlot();
  const cfg = window.FIREBASE_CONFIG;
  if (!isFirebaseConfigured(cfg) || typeof firebase === "undefined" || !firebase.auth || !firebase.database){
    RRG.available = false;
    RRG.ready = true;
    rrgEmit();
    return;
  }
  try {
    // v2.13.0: bind the BOOT slot's app instance. For slot 0 that is
    // the default app — the identical database/auth objects the
    // pre-slot init produced.
    RRG._app = rrgSlotApp(RRG._slot);
    RRG._db = firebase.database(RRG._app);
    RRG._auth = firebase.auth(RRG._app);
    RRG.available = true;
  } catch(e){
    RRG.available = false;
    RRG.ready = true;
    rrgEmit();
    return;
  }
  // An email sign-in link that lands on any page other than the sign-in
  // page is handed to index.html to complete (same origin, so the query
  // string carries everything Firebase needs).
  try {
    if (RRG._auth.isSignInWithEmailLink(window.location.href) && !rrgIsSigninPage()){
      rrgGo("index.html" + window.location.search);
      return;
    }
  } catch(e){}
  RRG._auth.onAuthStateChanged(function(user){
    if (user){
      rrgLoadAccount(user).then(function(){
        // v2.13.0: reconcile the device registry with this slot's
        // live account (the mirror the switcher lists render from).
        RRG.refreshActiveAccountEntry();
        RRG.ready = true;
        rrgEmit();
      });
    } else {
      // v2.13.0: this slot's Auth says nobody is signed in, so any
      // registry entry for it is stale — drop it.
      rrgAccountsDrop(RRG._slot);
      rrgDetachUserListeners();
      RRG.user = null; RRG.profile = null; RRG.stats = null;
      RRG.friends = {}; RRG.friendInfo = {}; RRG.invites = {}; RRG._presenceRef = null;
      RRG.friendRequests = { in: {}, out: {} }; RRG.friendReqInfo = {};
      RRG.ready = true;
      rrgEmit();
    }
  });
};
RRG.username = function(){
  if (!RRG.profile) return "";
  return RRG.profile.username || RRG.profile.displayName || "";
};
RRG.profileComplete = function(){
  if (!RRG.user) return false;
  const name = RRG.username();
  return !!name && validateUsername(name).ok;
};
RRG.identity = function(){
  if (RRG.user && RRG.profile){
    return {
      name: RRG.username(), avatarId: RRG.profile.avatarId || "",
      description: RRG.profile.description || "",
      showCounters: RRG.profile.showCounters,
      showVerses: RRG.profile.showVerses, showWords: RRG.profile.showWords,
      friendCode: RRG.profile.friendCode || "", guest: false
    };
  }
  const g = guestGet();
  if (g){
    return {
      name: g.name || "", avatarId: g.avatarId || "",
      description: g.description || "", showCounters: g.showCounters,
      showVerses: g.showVerses, showWords: g.showWords,
      friendCode: "", guest: true
    };
  }
  return null;
};
// ── Unique usernames (v2.0.4 — the owner: "it goes without saying") ──
// A signed-in player's username is claimed in a database index at
// usernames/<key> (key = the name trimmed, spaces collapsed, lowercased;
// value = the owner's uid), so no two accounts can hold the same name.
// The claim is a transaction: it lands only when the slot is empty or
// already mine. Guests never claim — but a guest name is still checked
// against the index, and an account-owned name is refused. The live
// "is it taken?" check is advisory only (it stays silent when offline);
// the save-time claim is what enforces the rule.
function usernameKey(name){
  return String(name || "").trim().replace(/\s+/g, " ").toLowerCase();
}
// The pure claim decision, shared by the live transactions below (and the
// test harness): given the slot's current value and my uid, what should
// the slot become? Returns the uid to claim, or undefined to abort.
function usernameClaimDecision(current, uid){
  return (current === null || current === undefined || current === uid) ? uid : undefined;
}
function usernameReleaseDecision(current, uid){
  return current === uid ? null : undefined;
}
RRG.claimUsername = async function(name){
  if (!RRG.user || !RRG._db) return { ok: true, taken: false };
  const uid = RRG.user.uid;
  try {
    const result = await RRG._db.ref("usernames/" + usernameKey(name)).transaction(function(current){
      return usernameClaimDecision(current, uid);
    });
    const ok = !!(result && result.committed);
    return { ok: ok, taken: !ok };
  } catch(e){
    // A failed claim (e.g. offline) must not lock the player out of
    // saving; the rules still guard the index itself.
    return { ok: true, taken: false };
  }
};
RRG.releaseUsername = async function(name){
  if (!RRG.user || !RRG._db || !name) return;
  const uid = RRG.user.uid;
  try {
    await RRG._db.ref("usernames/" + usernameKey(name)).transaction(function(current){
      return usernameReleaseDecision(current, uid);
    });
  } catch(e){}
};
// Advisory live check: true = another account owns the name, false =
// free (or my own), null = couldn't check (offline / accounts off).
RRG.usernameTakenByOther = async function(name){
  if (!RRG._db) return null;
  try {
    const snapshot = await RRG._db.ref("usernames/" + usernameKey(name)).once("value");
    const value = snapshot.val();
    if (value === null || value === undefined) return false;
    if (RRG.user && value === RRG.user.uid) return false;
    return true;
  } catch(e){ return null; }
};
// Debounced availability checker for the name fields (onboarding +
// Edit profile). onResult receives { state: "invalid" | "own" |
// "available" | "taken" | "unknown", name }. currentName is the name the
// player already owns ("" for a brand-new or guest name) — their own
// name always reads as fine.
function createUsernameAvailabilityChecker(onResult){
  let timer = null, seq = 0;
  return {
    check: function(rawName, currentName){
      if (timer) clearTimeout(timer);
      const mySeq = ++seq;
      timer = setTimeout(async function(){
        const check = validateUsername(rawName);
        if (!check.ok){ onResult({ state: "invalid" }); return; }
        if (currentName && usernameKey(check.name) === usernameKey(currentName)){
          onResult({ state: "own", name: check.name });
          return;
        }
        const taken = await RRG.usernameTakenByOther(check.name);
        if (mySeq !== seq) return;
        if (taken === null) onResult({ state: "unknown", name: check.name });
        else onResult({ state: taken ? "taken" : "available", name: check.name });
      }, 400);
    },
    cancel: function(){ if (timer) clearTimeout(timer); seq++; }
  };
}
RRG.saveProfile = async function(data){
  RRG.saveError = "";
  const updates = {};
  if (data.username !== undefined){
    const check = validateUsername(data.username);
    if (!check.ok) return false;
    updates.username = check.name;
    updates.displayName = check.name;
  }
  if (data.avatarId !== undefined && data.avatarId) updates.avatarId = data.avatarId;
  if (data.description !== undefined){
    const d = validateDescription(data.description);
    if (!d.ok) return false;
    updates.description = d.description;
  }
  if (data.showCounters !== undefined) updates.showCounters = !!data.showCounters;
  if (data.showVerses !== undefined) updates.showVerses = !!data.showVerses;
  if (data.showWords !== undefined) updates.showWords = !!data.showWords;
  if (RRG.user){
    // Username uniqueness: claim the name BEFORE writing the profile.
    // Claiming my current name again is a no-op (and backfills the
    // index for profiles created before the index existed); claiming a
    // new name that another account holds blocks the whole save.
    const oldName = RRG.username();
    if (updates.username){
      const claim = await RRG.claimUsername(updates.username);
      if (!claim.ok){
        RRG.saveError = "That username is taken — please choose another.";
        return false;
      }
    }
    try {
      await RRG._db.ref("users/" + RRG.user.uid + "/profile").update(updates);
    } catch(e){ return false; }
    RRG.profile = Object.assign({}, RRG.profile || {}, updates);
    // A successful rename frees the old name for someone else.
    if (updates.username && oldName && usernameKey(oldName) !== usernameKey(updates.username)){
      RRG.releaseUsername(oldName);
    }
    rrgEmit();
    return true;
  }
  // Guests never claim a name, but an account-owned name is refused.
  if (updates.username){
    const taken = await RRG.usernameTakenByOther(updates.username);
    if (taken === true){
      RRG.saveError = "That username is taken — please choose another.";
      return false;
    }
  }
  const g = guestGet() || {};
  if (updates.username) g.name = updates.username;
  if (updates.avatarId) g.avatarId = updates.avatarId;
  if (updates.description !== undefined) g.description = updates.description;
  if (updates.showCounters !== undefined) g.showCounters = updates.showCounters;
  if (updates.showVerses !== undefined) g.showVerses = updates.showVerses;
  if (updates.showWords !== undefined) g.showWords = updates.showWords;
  guestSet(g);
  rrgEmit();
  return true;
};
RRG.sendLink = async function(email, returnUrl){
  if (!RRG._auth) throw new Error("Accounts are unavailable right now.");
  const url = returnUrl || window.location.href.split(/[?#]/)[0];
  await RRG._auth.sendSignInLinkToEmail(email, { url: url, handleCodeInApp: true });
  lsSet("rrgSignInEmail", email);
  return true;
};
RRG.validEmail = function(email){ return /^[^@\s]+@[^@\s]+\.[^@\s]+$/.test(email); };
RRG.isEmailLink = function(){
  try { return !!(RRG._auth && RRG._auth.isSignInWithEmailLink(window.location.href)); }
  catch(e){ return false; }
};
// ── Email-link completion (v2.15.0 — the owner's report, 19 Dec 2026) ──
// The old version fell back to a native prompt dialog for the email when
// the stored one was missing — the normal phone case, where the
// mail app opens the link in its own browser, so this device never
// stored it — and a failure dropped the player back on the sign-up
// choices with the real Firebase error swallowed by the caller's
// catch, so the player saw "nothing happen". Now the contract is:
//   stored email present  → complete silently, exactly as before;
//   no email anywhere     → { status: "needs-email" }, NOTHING is
//     consumed, and the sign-in page shows its in-page
//     Confirm-your-email step and calls back with the typed email;
//   Firebase refuses      → the error THROWS with the attempted
//     email attached (err.linkEmail), so the page lands on its
//     recovery step with the real reason (RRG.emailLinkErrorInfo)
//     and a one-tap fresh link to that same email.
RRG.completeEmailLink = async function(confirmedEmail){
  if (!RRG.isEmailLink()) return { status: "not-a-link" };
  let email = lsGet("rrgSignInEmail");
  if (!email && confirmedEmail) email = String(confirmedEmail).trim();
  if (!email) return { status: "needs-email" };
  try {
    await RRG._auth.signInWithEmailLink(email, window.location.href);
  } catch(e){
    if (e && typeof e === "object") e.linkEmail = email;
    throw e;
  }
  lsSet("rrgSignInEmail", "");
  return { status: "signed-in", email: email };
};
// The friendly face of a Firebase email-link error: a plain-words
// title + explanation for every code the completion can realistically
// throw, and a fallback that still names the raw code (the recovery
// step shows it in small text) instead of swallowing it.
RRG.emailLinkErrorInfo = function(err){
  const code = (err && err.code) || "";
  let title = "That sign-in link didn't work";
  let message = "Something went wrong while finishing your sign-in. Send yourself a fresh link below and try again.";
  if (code === "auth/expired-action-code"){
    title = "That sign-in link has expired";
    message = "Sign-in links only stay valid for a while, and this one has run out of time. Send yourself a fresh link below — and open it soon after it arrives.";
  } else if (code === "auth/invalid-action-code"){
    title = "That sign-in link can't be used";
    message = "This link has already been used, or it didn't arrive complete (some email apps change or shorten long links). Send yourself a fresh link below and open the new one instead.";
  } else if (code === "auth/invalid-email" || code === "auth/user-mismatch" || code === "auth/invalid-credential"){
    title = "That email doesn't match this link";
    message = "The email address doesn't match the one this sign-in link was sent to, so it can't finish the sign-in. Check the address for typos — or, if the link went to a different address, use “Use a different email” below to start again with the right one.";
  } else if (code === "auth/network-request-failed"){
    title = "The connection dropped";
    message = "Your sign-in couldn't be finished because the connection failed. Check you're online, then send yourself a fresh link below and try again.";
  } else if (code === "auth/user-disabled"){
    title = "This account has been disabled";
    message = "The account for that email address has been disabled, so it can't sign in. Please get in touch if you think this is a mistake.";
  } else if (code === "auth/too-many-requests"){
    title = "Too many attempts just now";
    message = "There have been a lot of sign-in attempts in a short time, so new ones are paused briefly. Wait a few minutes, then send yourself a fresh link below.";
  } else if (code === "handoff/expired"){
    // v2.18.0: not a Firebase code — the sign-in page raises it when
    // a cross-device hand-off record arrives too stale to claim.
    title = "That hand-off took too long";
    message = "Your other device verified the link, but more than 10 minutes had passed by the time this device came to use it, so the hand-off was dropped. Send yourself a fresh link below and open it sooner.";
  }
  return { title: title, message: message, code: code };
};
// ── Cross-device email-link hand-off (v2.18.0 — the owner, 19 Dec 2026) ──
// The owner's ask: "sign in via email on desktop but verify using a
// different device that has that email." An email link signs in
// whichever device OPENS it — so the requesting device now plants a
// long random hand-off ID in the link's continue URL, and the device
// that opens the link (the owner's simplification: it ONLY verifies — it
// never signs in there and is never offered a choice) writes the
// full link URL to linkHandoffs/<id> in the database and shows a
// dead-end "Verified!" page. The requesting device polls that key;
// when the record lands it completes the sign-in LOCALLY with the
// stored link, deletes the record, and routes as normal. The ID is
// the secret: 24 characters from the friend-code alphabet (~119
// bits), never listed (the rules grant access by exact key only).
// A link with NO handoff parameter — every link sent before this
// version, and every plain RRG.sendLink send (Settings' switch-by-
// email, the recovery resend) — behaves exactly as v2.15.0.
RRG.HANDOFF_TTL_MS = 10 * 60 * 1000;
RRG.makeHandoffId = function(){
  let id = "";
  const values = new Uint32Array(24);
  if (window.crypto && window.crypto.getRandomValues) window.crypto.getRandomValues(values);
  for (let i = 0; i < 24; i++){
    const n = window.crypto && window.crypto.getRandomValues ? values[i] : Math.floor(Math.random() * 4294967296);
    id += CODE_CHARS[n % CODE_CHARS.length];
  }
  return id;
};
RRG.validHandoffId = function(id){
  return typeof id === "string" && /^[A-Z2-9]{20,}$/.test(id) &&
    id.split("").every(function(ch){ return CODE_CHARS.indexOf(ch) !== -1; });
};
RRG.handoffIdFromUrl = function(url){
  const m = /[?&]handoff=([A-Za-z0-9]+)/.exec(String(url || ""));
  return m && RRG.validHandoffId(m[1]) ? m[1] : "";
};
// The requesting device's local note of the hand-off it is waiting
// on. Its presence (with a matching ID) is also how a device knows a
// landing link is its OWN request — the same-browser open keeps the
// v2.15.0 silent completion — while a landing link whose ID matches
// no local pending record belongs to another device's request and
// takes the verify-only path.
RRG.handoffPendingGet = function(){
  try {
    const raw = lsGet("rrgPendingHandoff");
    const rec = raw ? JSON.parse(raw) : null;
    if (!rec || typeof rec !== "object") return null;
    if (!RRG.validHandoffId(rec.id) || typeof rec.email !== "string" || typeof rec.ts !== "number") return null;
    return rec;
  } catch(e){ return null; }
};
RRG.handoffPendingSet = function(rec){
  try { lsSet("rrgPendingHandoff", JSON.stringify(rec || {})); } catch(e){}
};
RRG.handoffPendingClear = function(){ lsSet("rrgPendingHandoff", ""); };
// Send a sign-in link whose continue URL carries a fresh hand-off
// ID, and remember the pending hand-off locally. RRG.sendLink itself
// is untouched (it also stores the email, which is what keeps the
// same-browser open silent). The pending record is written only
// after the send succeeds — a failed send leaves nothing waiting.
RRG.sendLinkHandoff = async function(email){
  const id = RRG.makeHandoffId();
  const base = window.location.href.split(/[?#]/)[0];
  await RRG.sendLink(email, base + "?handoff=" + id);
  RRG.handoffPendingSet({ id: id, email: email, ts: Date.now() });
  return id;
};
// The opening device's whole job: hand the link back, unconsumed.
// Deliberately NO signInWithEmailLink here — the link stays live
// for the requesting device to use.
RRG.handoffVerify = async function(handoffId){
  if (!RRG._db) throw new Error("Accounts are unavailable right now.");
  await RRG._db.ref("linkHandoffs/" + handoffId).set({
    link: window.location.href,
    ts: firebase.database.ServerValue.TIMESTAMP
  });
  return true;
};
RRG.handoffFetch = async function(handoffId){
  if (!RRG._db) return null;
  const snap = await RRG._db.ref("linkHandoffs/" + handoffId).once("value");
  return snap && typeof snap.val === "function" ? snap.val() : null;
};
RRG.handoffDelete = async function(handoffId){
  try { if (RRG._db) await RRG._db.ref("linkHandoffs/" + handoffId).remove(); } catch(e){}
  return true;
};
// Fresh = a real record whose server timestamp is at most the TTL
// old. A small negative age is allowed: the record's clock is the
// server's, the reader's is the device's, and the two can disagree
// by a little without anything being wrong.
RRG.handoffRecordFresh = function(rec, nowMs){
  if (!rec || typeof rec !== "object") return false;
  if (typeof rec.link !== "string" || !rec.link) return false;
  if (typeof rec.ts !== "number") return false;
  const age = nowMs - rec.ts;
  return age <= RRG.HANDOFF_TTL_MS && age >= -60000;
};
// The requesting device completes the sign-in with the handed-back
// link. Same failure contract as completeEmailLink: a refusal
// throws with the attempted email attached (err.linkEmail) so the
// page lands on its recovery step with the real reason.
RRG.completeHandoffLink = async function(email, linkUrl){
  if (!RRG._auth) throw new Error("Accounts are unavailable right now.");
  try {
    await RRG._auth.signInWithEmailLink(email, linkUrl);
  } catch(e){
    if (e && typeof e === "object") e.linkEmail = email;
    throw e;
  }
  lsSet("rrgSignInEmail", "");
  RRG.handoffPendingClear();
  return { status: "signed-in", email: email };
};
// ── Google sign-in (v2.5.16 — the owner, 17 Dec 2026) ──
// A second way in beside the email link, added after the 16–17 Dec
// lockout: the sign-in emails landed in spam, the retries tripped
// Firebase's send limit, and sends were refused outright. Google
// sign-in has no email to send and nothing to throttle. It hands off
// to the EXACT same post-sign-in path as every other method —
// onAuthStateChanged → rrgLoadAccount → the page's route() — so there
// is no parallel logic anywhere: a Google user with a complete
// profile goes home, a Google user without one gets the same
// name + character flow an email user gets (that flow keys off
// "signed in but no profile", never off how the player arrived).
//
// The account-exists case is the one that needs care. The project
// keeps Firebase's "one account per email" ON, and the owner's real
// account is an email-link account — so his first Google attempt
// answers auth/account-exists-with-different-credential. The Google
// credential from that error is stashed (below); the sign-in page
// explains the situation and sends him an email link instead; and
// the moment that email-link sign-in completes, the stash is linked
// onto the SAME account with linkWithCredential. His uid — and
// therefore his profile, stats, friends and name claim — never
// changes, and from then on either way in works. Linking is a
// courtesy, never a gate: any failure is reported and entry proceeds.
const GOOGLE_LINK_KEY = "rrgPendingGoogleLink";
const GOOGLE_REDIRECT_KEY = "rrgGoogleRedirect";
// Set by RRG.consumePendingGoogleLink: "" | "linked" | "failed".
RRG.googleLinkNote = "";
RRG.stashPendingGoogleLink = function(error){
  // The pending credential rides on the error: credentialFromError
  // is the canonical extraction, error.credential the legacy shape.
  // Only the rebuildable parts are stashed (the two OAuth tokens);
  // the credential itself is rebuilt at link time.
  let credential = null;
  try {
    if (firebase.auth && firebase.auth.GoogleAuthProvider && firebase.auth.GoogleAuthProvider.credentialFromError){
      credential = firebase.auth.GoogleAuthProvider.credentialFromError(error);
    }
  } catch(e){}
  if (!credential && error && error.credential) credential = error.credential;
  const email = (error && error.email) ||
    (error && error.customData && error.customData.email) || "";
  const data = {
    email: email,
    idToken: credential && credential.idToken ? String(credential.idToken) : "",
    accessToken: credential && credential.accessToken ? String(credential.accessToken) : ""
  };
  try { lsSet(GOOGLE_LINK_KEY, JSON.stringify(data)); } catch(e){}
  return email;
};
RRG.pendingGoogleLink = function(){
  try {
    const raw = lsGet(GOOGLE_LINK_KEY);
    if (!raw) return null;
    const data = JSON.parse(raw);
    return data && (data.idToken || data.accessToken) ? data : null;
  } catch(e){ return null; }
};
RRG.clearPendingGoogleLink = function(){
  try { lsSet(GOOGLE_LINK_KEY, ""); } catch(e){}
};
RRG.pendingGoogleCredential = function(stash){
  if (!stash || (!stash.idToken && !stash.accessToken)) return null;
  try {
    return firebase.auth.GoogleAuthProvider.credential(
      stash.idToken || null, stash.accessToken || null);
  } catch(e){ return null; }
};
RRG.signInWithGoogle = async function(){
  if (!RRG._auth) return { status: "error", message: "Accounts are unavailable right now." };
  const provider = new firebase.auth.GoogleAuthProvider();
  // The owner has more than one Google account; always offer the chooser.
  provider.setCustomParameters({ prompt: "select_account" });
  try {
    await RRG._auth.signInWithPopup(provider);
    // Success needs nothing here: onAuthStateChanged loads the
    // account and the page routes — the same path as an email link.
    return { status: "signed-in" };
  } catch(e){
    const code = e && e.code ? e.code : "";
    if (code === "auth/popup-closed-by-user" || code === "auth/cancelled-popup-request"){
      // The player changed their mind — stay quiet, no error banner.
      return { status: "cancelled" };
    }
    if (code === "auth/account-exists-with-different-credential"){
      const email = RRG.stashPendingGoogleLink(e);
      return { status: "account-exists", email: email };
    }
    if (code === "auth/popup-blocked"){
      // Fall back to the full-page redirect; the result (or the
      // account-exists error) is picked up by resolveGoogleRedirect
      // when the browser comes back to the sign-in page.
      try { lsSet(GOOGLE_REDIRECT_KEY, "1"); } catch(e2){}
      try {
        await RRG._auth.signInWithRedirect(provider);
        return { status: "redirect" };
      } catch(e3){
        try { lsSet(GOOGLE_REDIRECT_KEY, ""); } catch(e4){}
        return { status: "error", message: "Google sign-in didn't work just then. Please try again, or use an email link." };
      }
    }
    return { status: "error", message: "Google sign-in didn't work just then. Please try again, or use an email link." };
  }
};
RRG.resolveGoogleRedirect = async function(){
  // Called by the sign-in page on load. Only runs when a redirect
  // fallback is actually outstanding (the flag set in
  // signInWithGoogle), so ordinary loads pay nothing. A successful
  // redirect sign-in needs no handling — onAuthStateChanged routes
  // it — but an account-exists refusal ONLY surfaces here.
  if (!RRG._auth || !RRG._auth.getRedirectResult) return null;
  let flagged = "";
  try { flagged = lsGet(GOOGLE_REDIRECT_KEY) || ""; } catch(e){}
  if (!flagged) return null;
  try { lsSet(GOOGLE_REDIRECT_KEY, ""); } catch(e){}
  try {
    const result = await RRG._auth.getRedirectResult();
    return result && result.user ? "signed-in" : null;
  } catch(e){
    if (e && e.code === "auth/account-exists-with-different-credential"){
      RRG.stashPendingGoogleLink(e);
      return "account-exists";
    }
    return "error";
  }
};
RRG.consumePendingGoogleLink = async function(){
  // After an email-link sign-in completes: if a Google credential is
  // stashed, link it onto this (same) account. The stash is cleared
  // in every terminal case — linked, failed, or unusable — so a
  // stale stash can never retry-loop; it is KEPT only when nobody is
  // signed in yet, for the sign-in that is still to come.
  const stash = RRG.pendingGoogleLink();
  if (!stash) return "none";
  const user = RRG._auth && RRG._auth.currentUser;
  if (!user) return "none";
  RRG.clearPendingGoogleLink();
  const credential = RRG.pendingGoogleCredential(stash);
  if (!credential){
    RRG.googleLinkNote = "failed";
    return "failed";
  }
  try {
    await user.linkWithCredential(credential);
    RRG.googleLinkNote = "linked";
    return "linked";
  } catch(e){
    // credential-already-in-use, provider-already-linked,
    // requires-recent-login… all land here: the player is signed in
    // regardless, and the page tells them Google wasn't connected.
    RRG.googleLinkNote = "failed";
    return "failed";
  }
};
RRG.signOut = async function(){
  RRG.clearPendingGoogleLink();
  if (!RRG._auth) return;
  try {
    if (RRG._presenceRef) await RRG._presenceRef.update({ online: false, lastSeen: firebase.database.ServerValue.TIMESTAMP });
  } catch(e){}
  try { await RRG._auth.signOut(); } catch(e){}
};
// ── Friend requests (v2.14.0 — the owner, 19 Dec 2026) ──────────────
// Adding a friend is a REQUEST now, not an instant mutual add
// (design: ~/workspace/friend-requests/DESIGN.md — Discord's one
// Pending home, Facebook's silent decline, Steam's checkable
// pending state). Requests live under each user, mirroring the
// friends/invites shapes:
//   users/<me>/friendRequests/out/<them> = { name, code, ts }
//   users/<them>/friendRequests/in/<me>  = { name, code, ts }
// A request exists = pending — there is no status field and no
// terminal state; accept, decline and cancel are deletions (plus,
// for accept, the old mutual friends write, verbatim). Decline is
// SILENT: the sender is never told; their Sent row simply
// disappears, indistinguishable from never-seen. Re-requesting
// after a decline or cancel is allowed immediately. Sending to
// someone who already asked YOU completes the friendship (the
// cross-request rule), and the listener self-heals the
// simultaneous-send race the same way. A pending request unlocks
// nothing — DMs stay friends-only (dmIsFriend reads friends only).
function rrgTimeAgo(ts){
  const s = Math.max(0, Math.floor((Date.now() - (ts || 0)) / 1000));
  if (s < 60) return "just now";
  const m = Math.floor(s / 60); if (m < 60) return m + "m ago";
  const h = Math.floor(m / 60); if (h < 24) return h + "h ago";
  const d = Math.floor(h / 24); if (d < 7) return d + "d ago";
  const w = Math.floor(d / 7); if (w < 5) return w + "w ago";
  return Math.floor(d / 30) + "mo ago";
}
RRG.timeAgo = rrgTimeAgo;
// The one source of truth for "where do I stand with this player" —
// every surface (lobby button, code form, Friends panel) renders
// from it, so they can never disagree.
RRG.friendState = function(uid){
  if (!uid) return "stranger";
  if (RRG.user && uid === RRG.user.uid) return "self";
  if (RRG.friends && RRG.friends[uid]) return "friends";
  const req = RRG.friendRequests || { in: {}, out: {} };
  if (req.in && req.in[uid]) return "in";
  if (req.out && req.out[uid]) return "out";
  return "stranger";
};
RRG.friendStateForCode = function(code){
  // Room records always carry a uid; this is the fallback for any
  // surface that only has a friend code (the pre-v2.14.0 lobby
  // button checked friendship by code the same way).
  if (!code) return "stranger";
  if (RRG.profile && code === RRG.profile.friendCode) return "self";
  const lists = [RRG.friends || {}, (RRG.friendRequests || {}).in || {}, (RRG.friendRequests || {}).out || {}];
  const states = ["friends", "in", "out"];
  for (let i = 0; i < lists.length; i++){
    const hit = Object.keys(lists[i]).some(function(uid){ return lists[i][uid] && lists[i][uid].code === code; });
    if (hit) return states[i];
  }
  return "stranger";
};
// The accept transition as one multi-path update: the old mutual
// add, verbatim, plus every request entry between the pair deleted
// (all four keys, so no race leaves a dangling half). theirEntry
// is the snapshot from my in/out list — it carries THEIR name and
// code; my side of their friends list carries my live profile.
function rrgFriendshipUpdates(theirUid, theirEntry){
  const me = RRG.user.uid;
  const now = Date.now();
  const entry = theirEntry || {};
  const updates = {};
  updates["users/" + me + "/friends/" + theirUid] = { name: entry.name || "Player", code: entry.code || "", addedAt: now };
  updates["users/" + theirUid + "/friends/" + me] = { name: RRG.username() || "Player", code: (RRG.profile && RRG.profile.friendCode) || "", addedAt: now };
  updates["users/" + me + "/friendRequests/in/" + theirUid] = null;
  updates["users/" + me + "/friendRequests/out/" + theirUid] = null;
  updates["users/" + theirUid + "/friendRequests/in/" + me] = null;
  updates["users/" + theirUid + "/friendRequests/out/" + me] = null;
  return updates;
}
function rrgRequestCleanupUpdates(theirUid){
  // Deletions only — used when the friendship already exists and a
  // request pair is somehow still lying around (self-heal).
  const me = RRG.user.uid;
  const updates = {};
  updates["users/" + me + "/friendRequests/in/" + theirUid] = null;
  updates["users/" + me + "/friendRequests/out/" + theirUid] = null;
  updates["users/" + theirUid + "/friendRequests/in/" + me] = null;
  updates["users/" + theirUid + "/friendRequests/out/" + me] = null;
  return updates;
}
RRG.acceptFriendRequest = async function(theirUid){
  if (!RRG.user || !theirUid) return { ok: false, msg: "That request isn't there any more." };
  const req = RRG.friendRequests || { in: {}, out: {} };
  const entry = (req.in || {})[theirUid] || (req.out || {})[theirUid];
  if (!entry) return { ok: false, msg: "That request isn't there any more." };
  const info = RRG.friendReqInfo[theirUid] || {};
  const name = info.name || entry.name || "Player";
  try {
    const updates = (RRG.friends && RRG.friends[theirUid])
      ? rrgRequestCleanupUpdates(theirUid)
      : rrgFriendshipUpdates(theirUid, entry);
    await RRG._db.ref().update(updates);
    return { ok: true, msg: "🎉 You and " + name + " are now friends.", name: name };
  } catch(e){
    return { ok: false, msg: "That request couldn't be accepted just then. Please try again.", name: name };
  }
};
RRG.declineFriendRequest = async function(theirUid){
  // Silent by design (Facebook/Discord semantics): deletions only,
  // no message to the sender — their Sent row simply disappears.
  if (!RRG.user || !theirUid) return { ok: false };
  try {
    const updates = {};
    updates["users/" + RRG.user.uid + "/friendRequests/in/" + theirUid] = null;
    updates["users/" + theirUid + "/friendRequests/out/" + RRG.user.uid] = null;
    await RRG._db.ref().update(updates);
    return { ok: true };
  } catch(e){
    return { ok: false };
  }
};
RRG.cancelFriendRequest = async function(theirUid){
  // The sender's mirror-image cleanup — also silent on the other
  // side: their Incoming row simply isn't there next time.
  if (!RRG.user || !theirUid) return { ok: false };
  const entry = ((RRG.friendRequests || {}).out || {})[theirUid] || {};
  const info = RRG.friendReqInfo[theirUid] || {};
  const name = info.name || entry.name || "Player";
  try {
    const updates = {};
    updates["users/" + RRG.user.uid + "/friendRequests/out/" + theirUid] = null;
    updates["users/" + theirUid + "/friendRequests/in/" + RRG.user.uid] = null;
    await RRG._db.ref().update(updates);
    return { ok: true, msg: "Friend request to " + name + " cancelled.", name: name };
  } catch(e){
    return { ok: false, msg: "That request couldn't be cancelled just then. Please try again.", name: name };
  }
};
// Self-heal (design §2.6): whenever the same uid sits in BOTH my
// in and out lists — we asked each other, possibly in the same
// instant — the pair completes into a friendship; and any request
// pair left dangling next to an existing friendship is cleaned.
// Runs from the friendRequests listener; idempotent, and the
// re-entry guard keeps a slow write from stacking a second pass.
function rrgHealFriendRequests(){
  if (!RRG.user || !RRG._db || RRG._healingRequests) return;
  const req = RRG.friendRequests || { in: {}, out: {} };
  const inR = req.in || {}, outR = req.out || {};
  const targets = [];
  Object.keys(inR).forEach(function(uid){
    if (outR[uid] || (RRG.friends && RRG.friends[uid])) targets.push(uid);
  });
  Object.keys(outR).forEach(function(uid){
    if (!inR[uid] && RRG.friends && RRG.friends[uid]) targets.push(uid);
  });
  if (!targets.length) return;
  RRG._healingRequests = true;
  (async function(){
    try {
      for (let i = 0; i < targets.length; i++){
        const uid = targets[i];
        const updates = (RRG.friends && RRG.friends[uid])
          ? rrgRequestCleanupUpdates(uid)
          : rrgFriendshipUpdates(uid, inR[uid] || outR[uid]);
        await RRG._db.ref().update(updates);
      }
    } catch(e){}
    RRG._healingRequests = false;
  })();
}
RRG.sendFriendRequest = async function(codeRaw){
  if (!RRG.user) return { ok: false, msg: "Sign in first, then you can send friend requests." };
  const code = String(codeRaw || "").trim().toUpperCase();
  if (!validCodeFormat(code)) return { ok: false, msg: "Please enter a six-character friend code." };
  if (RRG.profile && code === RRG.profile.friendCode){
    return { ok: false, msg: "That's your own friend code — give it to a friend so they can add you." };
  }
  try {
    const db = RRG._db;
    const snapshot = await db.ref("friendCodes/" + code).once("value");
    const friendUid = snapshot.val();
    if (!friendUid || typeof friendUid !== "string"){
      return { ok: false, msg: "That friend code wasn't found. Check the code and try again." };
    }
    if (friendUid === RRG.user.uid){
      return { ok: false, msg: "That's your own friend code — give it to a friend so they can add you." };
    }
    if (RRG.friends && RRG.friends[friendUid]){
      return { ok: false, msg: "You're already friends with them. ✓" };
    }
    const profileSnapshot = await db.ref("users/" + friendUid + "/profile").once("value");
    const theirProfile = profileSnapshot.val() || {};
    const theirName = theirProfile.username || theirProfile.displayName || "Player";
    // Cross-request rule: they already asked me — sending back IS
    // accepting, and we land straight in the friendship.
    if (((RRG.friendRequests || {}).in || {})[friendUid]){
      const accepted = await RRG.acceptFriendRequest(friendUid);
      if (accepted.ok) return { ok: true, msg: "🎉 You and " + theirName + " are now friends.", name: theirName };
      return accepted;
    }
    // Duplicate send refused (Steam's pattern): the pending state
    // is a first-class, checkable thing, not a fire-and-forget.
    if (((RRG.friendRequests || {}).out || {})[friendUid]){
      return { ok: false, msg: "⏳ Your request to " + theirName + " is still waiting — you can cancel it below." };
    }
    const myName = RRG.username() || "Player";
    const now = Date.now();
    const updates = {};
    // Mirrored entries, one multi-path update: mine says who I
    // asked, theirs says who asked them. The rules let each side
    // write the entry keyed by their own uid in the other's list.
    updates["users/" + RRG.user.uid + "/friendRequests/out/" + friendUid] = { name: theirName, code: code, ts: now };
    updates["users/" + friendUid + "/friendRequests/in/" + RRG.user.uid] = { name: myName, code: (RRG.profile && RRG.profile.friendCode) || "", ts: now };
    await db.ref().update(updates);
    return { ok: true, msg: "📨 Friend request sent to " + theirName + " — they'll show up here once they accept.", name: theirName };
  } catch(e){
    return { ok: false, msg: "That request couldn't be sent just then. Please check your connection and try again." };
  }
};
RRG.removeFriend = async function(friendUid){
  if (!RRG.user || !friendUid) return { ok: false, msg: "That friend couldn't be removed just then." };
  const info = RRG.friendInfo[friendUid] || {};
  const entry = (RRG.friends || {})[friendUid] || {};
  const name = info.name || entry.name || "Player";
  try {
    const updates = {};
    // Mutual removal: clear my entry in their list and their entry in mine.
    updates["users/" + RRG.user.uid + "/friends/" + friendUid] = null;
    updates["users/" + friendUid + "/friends/" + RRG.user.uid] = null;
    // v2.14.0: no dangling request entries between the pair either
    // (there shouldn't be any — you can't request a friend — but a
    // race shouldn't get to leave one behind).
    updates["users/" + RRG.user.uid + "/friendRequests/in/" + friendUid] = null;
    updates["users/" + RRG.user.uid + "/friendRequests/out/" + friendUid] = null;
    updates["users/" + friendUid + "/friendRequests/in/" + RRG.user.uid] = null;
    updates["users/" + friendUid + "/friendRequests/out/" + RRG.user.uid] = null;
    await RRG._db.ref().update(updates);
    return { ok: true, msg: "🗑️ " + name + " removed from your friends.", name: name };
  } catch(e){
    return { ok: false, msg: "That friend couldn't be removed just then. Please check your connection and try again.", name: name };
  }
};
RRG.recordGame = function(grade, modePlayed, passageInfo){
  // Never rejects: a failed stats write must not disturb results or the
  // leaderboard, so callers can simply fire and forget. The transaction
  // mutates the existing stats node, so fields written by other parts of
  // the project (e.g. wordsRevealed from the 13 Pages site) are preserved.
  if (!RRG.user || !RRG.available) return Promise.resolve(false);
  try {
    const passageRecord = { translation: passageInfo.translation, chapter: passageInfo.chapter, verses: passageInfo.from + "-" + passageInfo.to, label: passageInfo.label };
    if (passageInfo.endChapter && passageInfo.endChapter !== passageInfo.chapter) passageRecord.endChapter = passageInfo.endChapter;
    const entry = {
      pct: grade.pct, correct: grade.correct, total: grade.total, mode: modePlayed,
      passage: passageRecord,
      at: Date.now()
    };
    // v2.2.0: passages can span chapters, so callers pass the full
    // "chapter:verse" key of every verse (verseKeys). The legacy
    // single-chapter shape (chapter + verse numbers) still works.
    const verseKeys = passageInfo.verseKeys && passageInfo.verseKeys.length
      ? passageInfo.verseKeys
      : (passageInfo.verses || []).map(function(v){ return passageInfo.chapter + ":" + v; });
    const uid = RRG.user.uid;
    const ref = RRG._db.ref("users/" + uid + "/stats");
    return ref.transaction(function(current){
      const stats = current || { gamesPlayed: 0, wins: 0, bestPct: 0, totalPctSum: 0, totalWordsCorrect: 0, totalWords: 0, lastPlayed: 0, history: [] };
      stats.gamesPlayed = (stats.gamesPlayed || 0) + 1;
      stats.bestPct = Math.max(stats.bestPct || 0, grade.pct);
      stats.totalPctSum = (stats.totalPctSum || 0) + grade.pct;
      stats.totalWordsCorrect = (stats.totalWordsCorrect || 0) + grade.correct;
      stats.totalWords = (stats.totalWords || 0) + grade.total;
      stats.lastPlayed = Date.now();
      if (grade.pct >= 100 && verseKeys.length){
        stats.versesMemorised = stats.versesMemorised || {};
        verseKeys.forEach(function(k){ stats.versesMemorised[k] = true; });
      }
      let history = [];
      if (Array.isArray(stats.history)) history = stats.history.slice();
      else if (stats.history && typeof stats.history === "object") history = Object.keys(stats.history).sort().map(function(k){ return stats.history[k]; });
      history.unshift(entry);
      stats.history = history.slice(0, 10);
      return stats;
    }).then(function(result){
      // Keep the small public trackers node in step with the private
      // stats (v2.2.0): friends may see these two numbers — each only
      // if its owner allows it — and nothing else.
      try {
        const st = (result && result.snapshot && result.snapshot.val()) || {};
        RRG._db.ref("users/" + uid + "/trackers").set({
          verses: versesMemorisedCount(st), words: wordsRevealedCount(st)
        }).catch(function(){});
      } catch(e){}
      return true;
    }).catch(function(){ return false; });
  } catch(e){
    return Promise.resolve(false);
  }
};
RRG.deleteAccount = async function(typed){
  // Danger zone (Settings). Gated twice: the Settings page only enables
  // its button when "DELETE" has been typed, and this function re-checks.
  if (!RRG.user) return { ok: false, msg: "You need to be signed in to delete an account." };
  if (typed !== "DELETE") return { ok: false, msg: "Type DELETE to confirm first." };
  const user = RRG.user, uid = user.uid, db = RRG._db;
  const myCode = RRG.profile && RRG.profile.friendCode;
  try {
    // Remove me from every friend's list first — the rules allow writing
    // the entry keyed by my own uid in someone else's friends list.
    const friendUids = Object.keys(RRG.friends || {});
    for (let i = 0; i < friendUids.length; i++){
      try { await db.ref("users/" + friendUids[i] + "/friends/" + uid).remove(); } catch(e){}
    }
    // v2.14.0: the same sweep for friend requests, both directions —
    // every counterparty in my in + out lists loses the entry keyed
    // by my uid (the rules permit it), so no request is left
    // pointing at a deleted account.
    const reqUids = {};
    Object.keys((RRG.friendRequests || {}).in || {}).forEach(function(u){ reqUids[u] = true; });
    Object.keys((RRG.friendRequests || {}).out || {}).forEach(function(u){ reqUids[u] = true; });
    const reqUidList = Object.keys(reqUids);
    for (let i = 0; i < reqUidList.length; i++){
      try { await db.ref("users/" + reqUidList[i] + "/friendRequests/in/" + uid).remove(); } catch(e){}
      try { await db.ref("users/" + reqUidList[i] + "/friendRequests/out/" + uid).remove(); } catch(e){}
    }
    if (myCode){ try { await db.ref("friendCodes/" + myCode).remove(); } catch(e){} }
    // Free the username so someone else can take it later.
    await RRG.releaseUsername(RRG.username());
    try { await db.ref("presence/" + uid).remove(); } catch(e){}
    try { await db.ref("users/" + uid).remove(); } catch(e){}
    await user.delete();
  } catch(e){
    if (e && e.code === "auth/requires-recent-login"){
      return { ok: false, msg: "For safety, Firebase needs a fresh sign-in before deleting. Sign out, sign in again, then delete straight away." };
    }
    return { ok: false, msg: "The account couldn't be fully deleted just then (" + (e && e.message ? e.message : "unknown error") + "). Some data may already have been removed." };
  }
  try { await RRG._auth.signOut(); } catch(e){}
  return { ok: true, msg: "Account deleted." };
};
function rrgAddButtonHTML(record){
  // The lobby / leaderboard friend button (in the lobby since
  // v2.0.0; verified and hardened in v2.2.0, item 6). It renders only
  // when the VIEWER is signed in (guests never see it) and the other
  // player is signed in too (only they publish a uid + friend code).
  // v2.14.0: the button renders the RRG.friendState for the other
  // player — friends ✓ / request received (Accept + Decline inline)
  // / request sent / stranger (📨 Send request) — so the lobby can
  // never disagree with the Friends panel. State is checked by uid
  // first — room records carry it — and by friend code as a
  // fallback (RRG.friendStateForCode), as the friendship check was
  // before. Sending uses RRG.sendFriendRequest; the Accept/Decline
  // buttons carry the uid for the page's click handler.
  if (!RRG.user || !RRG.profile || !record || !record.friendCode) return "";
  if (record.uid && record.uid === RRG.user.uid) return "";
  if (record.friendCode === RRG.profile.friendCode) return "";
  const state = record.uid ? RRG.friendState(record.uid) : RRG.friendStateForCode(record.friendCode);
  if (state === "friends") return ' <span class="note">· friends ✓</span>';
  if (state === "in" && record.uid){
    return ' <span class="note">📩 Requested you — </span>' +
      '<button type="button" class="small" data-reqaccept="' + escapeHTML(record.uid) + '">✓ Accept</button> ' +
      '<button type="button" class="small" data-reqdecline="' + escapeHTML(record.uid) + '">✖ Decline</button>';
  }
  if (state === "out") return ' <span class="note">⏳ Request sent</span>';
  return ' <button type="button" class="small" data-addfriend="' + escapeHTML(record.friendCode) + '">📨 Send request</button>';
}

// ── Shared shell (v2.1.0): minimal top bar + collapsible left sidebar ──
// The owner's bible.com-inspired rework (voice call, 16 Dec 2026): the top bar
// is "abandoned almost completely" — just the logo at top left and the
// account at top right — and navigation moves into a left sidebar that
// "can be hidden and shown or like expanded and shown". The sidebar has
// three remembered states (expanded / icons-only / hidden); the state is
// applied to <html> by each page's pre-paint bootstrap, so the layout is
// final from the first frame (no-snapping rule) and the content margin
// glides when the state changes. On narrow screens the sidebar becomes
// an overlay drawer opened from the top bar's menu button. The mobile
// bottom tab bar (Home / Read / Play) is kept from the v2.0.0 shell.
// The Read link points at the 13 Pages TEST copy while the Project is in
// test (the owner's v2.0.1 ruling) and opens in the SAME tab: it is a different
// origin, so sign-in cannot carry across — continuity there is visual
// only, and nothing here fakes it.
const READ_URL = "origin.html";
const SIDEBAR_KEY = "rrgSidebar";
// ── Active Showdown session (v2.2.0, item 4) ──
// While a player is in a Showdown room (lobby or mid-match), the game
// page records the session here; every OTHER page's top bar then shows
// a "↩ Return to Session" pill (orange outline, the owner's exact ask) that
// takes them back to game.html, which restores the room. The flag is
// cleared when they leave the room or the room closes.
const SESSION_KEY = "rrgActiveSession";
function rrgSessionGet(){
  try {
    const raw = lsGet(SESSION_KEY);
    const s = raw ? JSON.parse(raw) : null;
    return s && s.code ? s : null;
  } catch(e){ return null; }
}
function rrgSessionSet(s){
  try { lsSet(SESSION_KEY, s ? JSON.stringify(s) : ""); } catch(e){}
}
function rrgSessionClear(){ rrgSessionSet(null); }
function rrgPageName(){
  const p = window.location.pathname || "";
  if (/showdown\.html$/.test(p)) return "game";
  if (/messages\.html$/.test(p)) return "messages";
  if (/settings\.html$/.test(p)) return "settings";
  if (/home\.html$/.test(p)) return "home";
  return "signin";
}
function rrgSidebarState(){
  try {
    const v = window.localStorage.getItem(SIDEBAR_KEY);
    if (v === "hidden" || v === "expanded") return v;
    // v2.5.6: the mini state is abolished — a stored "mini" from
    // before loads as SHOWN and is re-persisted as "expanded", so
    // the old value never strands anyone on a state that no longer
    // exists. Anything else unrecognised also reads as shown.
    if (v === "mini"){
      try { window.localStorage.setItem(SIDEBAR_KEY, "expanded"); } catch(e){}
    }
  } catch(e){}
  return "expanded";
}
function rrgSetSidebar(state){
  // Two states only since v2.5.6: shown ("expanded") or "hidden" —
  // anything else (including a legacy "mini") normalises to shown.
  const s = state === "hidden" ? "hidden" : "expanded";
  const el = document.documentElement;
  el.classList.remove("sb-expanded", "sb-hidden");
  el.classList.add("sb-" + s);
  // v2.5.14: "hidden" also closes the ≤899px drawer. The drawer is
  // body-class driven (sb-drawer-open) while the desktop panel is
  // html-class driven; since v2.5.14 ONE outside-press handler closes
  // the menu at every width through this path, so this path must
  // clear both representations of "open" or a narrow-screen close
  // would write the key and leave the drawer standing.
  if (s === "hidden" && document.body) document.body.classList.remove("sb-drawer-open");
  try { window.localStorage.setItem(SIDEBAR_KEY, s); } catch(e){}
  rrgSyncMenuAria();
}
function rrgMenuOpenNow(){
  // The one answer to "is the left popup open right now": on narrow
  // screens, the drawer's open class; on desktop, the remembered
  // sidebar state. Used for the button's initial aria-expanded
  // (v2.5.7, audit D3) and by every sync after it.
  if (window.matchMedia && window.matchMedia("(max-width: 899px)").matches){
    return document.body.classList.contains("sb-drawer-open");
  }
  return rrgSidebarState() !== "hidden";
}
function rrgSyncMenuAria(){
  // The menu button's aria-expanded mirrors what a press would
  // undo: on desktop, the panel's shown/hidden state; on narrow
  // screens, the drawer's open/closed state.
  const btn = document.getElementById("sbToggleBtn");
  if (!btn) return;
  btn.setAttribute("aria-expanded", rrgMenuOpenNow() ? "true" : "false");
}
function rrgToggleSidebar(){
  // Narrow screens: the sidebar is a drawer — the top-bar button just
  // opens/closes it; the remembered desktop state is left untouched.
  if (window.matchMedia && window.matchMedia("(max-width: 899px)").matches){
    document.body.classList.toggle("sb-drawer-open");
    rrgSyncMenuAria();
    return;
  }
  // Desktop: the top-bar button is the ONLY sidebar control (v2.2.2 —
  // the sidebar's own « and Hide buttons are gone, at the owner's word).
  // Since v2.5.6 it is a plain show/hide toggle — the mini state it
  // used to cycle through (expanded → mini → hidden) is abolished.
  rrgSetSidebar(rrgSidebarState() === "hidden" ? "expanded" : "hidden");
}
let rrgSbOutsideWired = false;
function rrgSidebarOutsideDown(ev){
  // v2.5.12 (the owner, 17 Dec 2026, voice call): he likes that Origin's
  // menu card — and the profile pill's card — disappear when he
  // clicks away from them, and asked for the same on every hub page
  // (Home, Friends, Messages, Showdown, Settings — one shell, so one
  // handler covers all five). On desktop the sidebar used to stay
  // open until the hamburger toggled it; now an outside press closes
  // it. The mechanism mirrors the profile panel's exactly: a
  // once-wired document pointerdown that never touches the event —
  // no preventDefault, no stopPropagation — so the press still
  // lands on whatever he clicked (a link, a button, a verse
  // control) exactly as before.
  // v2.5.14 (the owner, 17 Dec 2026, 2:41 PM AEDT, clarifying his "blank
  // tint on pill selection"): "the grey tint that encompasses the
  // page once that top left pill is selected" — the backdrop dim.
  // Origin deleted its backdrop at every width in its v2.8.20; the
  // hub still dimmed behind its drawer at ≤899px, and the backdrop
  // element was the ≤899px tap-to-close. With the owner's standing rule
  // (change comments apply to mobile AND desktop unless specified)
  // the hub now matches Origin exactly: there is NO backdrop at any
  // width, and this handler is the tap-to-close at ≤899px too — it
  // no longer returns on narrow screens. One coherent behaviour at
  // every width: a press outside the menu card (and outside the
  // top bar / profile panel, which sit above where the backdrop
  // used to be) closes the menu, and the press is never swallowed,
  // so the thing he tapped still activates. "Is it open" is asked
  // of rrgMenuOpenNow() — the one answer for both widths (the
  // drawer's body class at ≤899px, the remembered state on
  // desktop) — and the close goes through the hamburger's own
  // state path (rrgSetSidebar), which since this version also
  // clears the drawer's body class, so the stored state follows
  // the visible state and the card does not reappear on the next
  // page load.
  if (!rrgMenuOpenNow()) return;
  const t = ev && ev.target;
  if (!t || !t.closest) return;
  if (t.closest("#projSidebar")) return; // inside the card — not an outside press
  if (t.closest(".topbar")) return; // the bar's own controls (hamburger, chip) run their own handlers
  if (t.closest("#sbToggleBtn")) return; // the hamburger toggles it itself (inside .topbar, named for clarity)
  if (t.closest(".pp-panel")) return; // the profile panel sits above the menu; interacting with it is not an outside press
  if (t.closest("#profilePanelPop")) return;
  rrgSetSidebar("hidden");
}
let rrgPageshowWired = false;
function rrgResyncSidebarOnShow(){
  // v2.5.15: re-sync the painted sidebar state from the LIVE key
  // every time a hub page is SHOWN. Live checks on 17 Dec 2026
  // repeatedly showed the hub arriving with its menu CLOSED after
  // The owner left Origin with the menu open — while a probe page read
  // the saved key ("rrgSidebar") as "expanded" throughout in a run
  // where the same hop worked. The failure is intermittent, and
  // the consistent explanation is a stale PRELOADED copy of the
  // page: hub pages prerender each other (v2.5.4/v2.5.8), a
  // prerendered copy paints its sidebar state from the key as it
  // stood when the copy was CREATED (the pre-paint snippet runs
  // then, and renderShell syncs its aria then), and if the key
  // changed in between — the owner opening the menu on the page he was
  // actually looking at — the activated copy arrived wearing the
  // old state, with nothing anywhere that re-read the key. This
  // handler is that re-read, on the one event that fires for
  // every kind of showing: a normal load, a prerender activation
  // and a back/forward-cache restore all fire pageshow. (The
  // codebase also listens for prerenderingchange — RRG.init's
  // boot gate — so the same handler is registered there too;
  // whichever fires second finds the state already matching and
  // does nothing.)
  // It is a pure re-sync: the painted state is compared with
  // rrgSidebarState() and, if they already match, the handler
  // does NOTHING at all — no write, no aria churn, no animation.
  // If they differ, the correction goes through the existing
  // apply path (rrgSetSidebar — the only writes are the ones that
  // path already makes) with the panel's transition suppressed
  // for the duration: the panel was never "opened" on this page,
  // it is being set right, so it must not re-fade into place.
  const s = rrgSidebarState();
  const el = document.documentElement;
  const expanded = el.classList.contains("sb-expanded");
  const hidden = el.classList.contains("sb-hidden");
  const current = expanded && !hidden ? "expanded" : (hidden && !expanded ? "hidden" : null);
  if (current === s) return;
  el.classList.add("sb-resync");
  rrgSetSidebar(s);
  void el.offsetWidth; // settle the suppressed application before the class lifts
  el.classList.remove("sb-resync");
}
let rrgEscWired = false;
function renderShell(){
  const page = rrgPageName();
  // Before Firebase answers, paint the chip from the local cache so it
  // appears at its final size with the player's real name and character
  // — no placeholder swelling into place (smooth-loading rule).
  const idn = RRG.identity() || rrgCachedIdentity();
  const hasId = !!(idn && (idn.name || idn.avatarId));
  const chipName = idn ? (idn.name || (idn.guest ? "Guest" : "Player")) : "";
  const chipAv = idn ? idn.avatarId : "";
  const bar = $("topbar");
  if (bar){
    bar.className = "topbar";
    // v2.18.3: the door badge's first paint comes from the live
    // counters, exactly like the sidebar badges below — the pill
    // is written into the button here and kept live in place by
    // rrgRenderDoorBadge from the two badge listeners.
    const doorTotal = rrgDoorBadgeCount();
    bar.innerHTML =
      // v2.5.0: the menu button + mark travel inside ONE floating pill
      // (.tb-pill-left) — the bar itself is transparent now and the
      // pill carries the surface (see app.css + SHELL-SPEC.md).
      '<span class="tb-pill-left">' +
      // v2.5.7 (audit D3): one ARIA contract with Origin — the button
      // names the sidebar it controls (aria-controls="projSidebar",
      // the aside's id below) and its aria-expanded is INITIALISED
      // to the true state (the drawer's open class at ≤899px, the
      // remembered sidebar state on desktop), not a hard-coded
      // placeholder that a later sync has to correct.
      '<button type="button" class="tb-menu" id="sbToggleBtn" aria-label="' + rrgDoorBadgeLabel(doorTotal) + '" aria-controls="projSidebar" aria-expanded="' + (rrgMenuOpenNow() ? "true" : "false") + '">☰' +
      // v2.18.3: the door badge — the combined waiting count on
      // the button itself (see rrgDoorBadgeCount). aria-hidden:
      // the button's label carries the count for assistive tech.
      '<span class="tb-badge" id="sbDoorBadge" aria-hidden="true"' + (doorTotal > 0 ? "" : " hidden") + ">" +
      (doorTotal > 99 ? "99+" : String(doorTotal)) + "</span></button>" +
      '<a class="tb-mark" href="home.html"><img class="tb-logo" src="assets/logo-icon.png" alt="">' +
      '<span class="tb-word">13 Pages <b>Project</b></span></a>' +
      '</span>' +
      '<span class="tb-session-slot" id="tbSessionSlot"></span>' +
      (hasId
        ? '<button type="button" class="tb-chip" id="profileChipBtn" aria-haspopup="dialog" aria-expanded="false">' + avatarHTML({ avatarId: chipAv }) + "<span>" + escapeHTML(chipName) + "</span></button>"
        : (page === "signin" ? "" : '<a class="tb-signin" href="index.html">Sign in</a>'));
    const toggle = $("sbToggleBtn");
    if (toggle) toggle.addEventListener("click", rrgToggleSidebar);
    rrgSyncMenuAria();
    const chipBtn = $("profileChipBtn");
    if (chipBtn) chipBtn.addEventListener("click", rrgToggleProfilePanel);
    rrgRenderSessionPill();
    if (profilePanelOpen) renderProfilePanel();
  }
  const sb = $("sidebar");
  if (sb){
    const item = function(href, icon, label, key){
      // v2.4.0: the Messages item carries the unread badge (total
      // across conversations, hidden at zero). renderShell rebuilds
      // the sidebar on every RRG change, so the badge is written
      // from the live total here; rrgRenderDmBadge also updates it
      // in place the moment a meta lands.
      // v2.5.7: the badge is also hidden while the showMsgBadge
      // setting (Settings page) is off — see msgBadgePref.
      const badge = key === "messages"
        ? '<span class="sb-badge" id="sbMsgBadge"' + (msgBadgePref() && (RRG.dmUnreadTotal || 0) > 0 ? "" : " hidden") + ">" +
          ((RRG.dmUnreadTotal || 0) > 99 ? "99+" : String(RRG.dmUnreadTotal || 0)) + "</span>"
        : key === "friends"
        // v2.14.0: the Friends item carries the incoming friend-
        // request count (rrgRenderFriendBadge keeps it live in
        // place, exactly like the Messages badge above; Origin's
        // drawer carries the identical span — shell rule).
        ? '<span class="sb-badge" id="sbFriendBadge"' + (rrgFriendRequestCount() > 0 ? "" : " hidden") + ">" +
          (rrgFriendRequestCount() > 99 ? "99+" : String(rrgFriendRequestCount())) + "</span>"
        : "";
      // v2.5.7 (audit D9): one active-state rule with Origin — the
      // active item carries aria-current="page", and the Friends
      // item CAN be active: it is the Home page in its #friends
      // state (its old key matched no page name, so it never lit).
      // Home is active on the Home page in every other state.
      const friendsHere = page === "home" && window.location.hash === "#friends";
      const active = key === "friends" ? friendsHere : (key === "home" ? (page === "home" && !friendsHere) : page === key);
      return '<a class="sb-item' + (active ? " active" : "") + '" href="' + href + '"' + (active ? ' aria-current="page"' : "") + ">" +
        '<span class="sb-icon">' + icon + '</span><span class="sb-label">' + label + "</span>" + badge + "</a>";
    };
    sb.innerHTML =
      // v2.5.14: there is no sb-backdrop element any more — the dim
      // is deleted at every width (the owner, 17 Dec 2026, 2:41 PM AEDT;
      // Origin's v2.8.20 pattern). The ≤899px tap-to-close it used
      // to provide is rrgSidebarOutsideDown's job now.
      // v2.5.7 (audit D8/D3): the aside carries Origin's id,
      // projSidebar — the menu button's aria-controls names it, and
      // both sides now expose the same DOM hook to the contract test.
      '<aside class="sidebar" id="projSidebar" aria-label="13 Pages Project">' +
        '<nav class="sb-nav">' +
          item("home.html", "🏠", "Home", "home") +
          item("home.html#friends", "👥", "Friends", "friends") +
          item("messages.html", "💬", "Messages", "messages") +
          item(READ_URL, "📖", "Origin", "read") +
          item("showdown.html", "🎮", "Showdown", "game") +
          item("settings.html", "⚙️", "Settings", "settings") +
        "</nav>" +
      "</aside>";
    // v2.2.2: the sidebar carries no buttons of its own (the owner: "i dont
    // think we need the attached button for closing the expanded
    // sidebar") — the top-bar menu button does everything (show/hide
    // on desktop, drawer toggle on mobile). Esc closes the drawer too;
    // wired once, however often renderShell fires.
    // v2.2.6: the sidebar head (logo + "13 Pages Project" wordmark) is
    // gone too — with the sidebar open it duplicated the top bar's mark
    // right beside it (the owner's screenshot: the logo four times on one
    // screen; the owner: "Yes, declutter the sidebar head"). The head was
    // purely presentational — no buttons or controls lived in it — and
    // the top bar is always visible, so the nav now starts at Home.
    if (!rrgEscWired){
      rrgEscWired = true;
      document.addEventListener("keydown", function(ev){
        if (ev.key === "Escape"){ document.body.classList.remove("sb-drawer-open"); rrgSyncMenuAria(); }
      });
      // v2.5.7 (audit D9): the Friends item's active state lives in
      // the URL hash (home.html#friends), and following that link
      // from the Home page itself changes only the hash — re-render
      // the shell so the highlight (and aria-current) follows.
      window.addEventListener("hashchange", function(){ renderShell(); });
    }
    // v2.5.12: the outside-press close (rrgSidebarOutsideDown) —
    // wired once, however often renderShell fires, so re-renders
    // never stack a second listener. A prerendered copy of the page
    // cannot be pressed before activation, and if the prerender is
    // discarded its document (and this listener) dies with it.
    // v2.5.14: this is now the close path at EVERY width — the
    // backdrop element and its click handler that used to stand
    // below are deleted with the dim itself.
    if (!rrgSbOutsideWired){
      rrgSbOutsideWired = true;
      document.addEventListener("pointerdown", rrgSidebarOutsideDown);
    }
    // v2.5.15: the pageshow re-sync (rrgResyncSidebarOnShow) —
    // wired once, however often renderShell fires. Registered
    // here, during the page's own boot, it is always in place
    // before the page can be shown: on a normal load pageshow
    // follows the load event, and on a prerendered copy this boot
    // ran in the background, so the listener is waiting when the
    // activation fires pageshow (and prerenderingchange).
    if (!rrgPageshowWired){
      rrgPageshowWired = true;
      window.addEventListener("pageshow", rrgResyncSidebarOnShow);
      document.addEventListener("prerenderingchange", rrgResyncSidebarOnShow);
    }
    const navLinks = sb.querySelectorAll(".sb-item");
    for (let i = 0; i < navLinks.length; i++){
      navLinks[i].addEventListener("click", function(){ document.body.classList.remove("sb-drawer-open"); rrgSyncMenuAria(); });
    }
  }
  // v2.5.13 (the owner, 17 Dec 2026, 2:31 PM AEDT): "remove the Home Read
  // Play bar at the bottom globally" — the shell-rendered bottom tab
  // bar that used to be filled in here is removed entirely, at every
  // width (the owner's standing rule the same minute: his change comments
  // apply to mobile AND desktop unless specified). The sidebar is
  // the way around now; the pages' #tabbar placeholders went with it.
  themeInit();
  rrgInstallPreloads();
  initProjectBackground();
}

// ── Preloading (v2.5.4 — the owner: "any way to make things preload so
// there's no need to change page files? Currently feels clunky
// doing so") ──
// Page-to-page navigation used to be a full cold load every time.
// The shell now teaches the browser to PRERENDER the other hub
// pages before they are needed, so following a sidebar link swaps
// in a page that has already loaded — the multi-page site feels
// instant without becoming a single-page app (the page files stay
// exactly as they are; this installer is the whole feature).
//   • Browsers with Speculation Rules: a <script
//     type="speculationrules"> (inserted here, once, from
//     renderShell) prerenders the other four hub pages at
//     "moderate" eagerness — the browser starts only when the
//     player hovers / presses toward a link, never on page load.
//     Since v2.5.8 it ALSO prerenders Origin (a different app on
//     the same origin): the owner felt the asymmetry — hub pages swapped
//     in instantly while Origin, merely prefetched, still loaded
//     cold. Prerendering Origin is safe only because Origin
//     v2.8.16 carries the same gate this app has (its boot defers
//     while document.prerendering, mirroring RRG.init below), so a
//     prerendered-but-never-opened Origin can never write presence
//     or counters either. The two versions deploy together, Origin
//     first — do not ship this prerender rule without Origin's
//     gate already live.
//   • Fallback (no Speculation Rules support): <link rel="prefetch">
//     for the same destinations (Origin included, as a prefetch —
//     the fallback has no prerender), added on the FIRST pointer
//     interaction with a hub link — the trigger this build picked;
//     it mirrors the moderate-intent signal instead of spending
//     bandwidth on idle speculation.
// Guardrails: nothing is preloaded at all on a Save-Data
// connection or a 2g-class link (effectiveType slow-2g / 2g).
// Account state needs no guard: every hub page resolves auth
// client-side from the local cache and refreshes silently, so a
// prerendered page presents exactly what a cold load would — and
// RRG.init refuses to boot Firebase while a page is still
// prerendering (see RRG.init), so a prerender can never write
// presence, backfill trackers or claim a username before it is
// activated.
const PRELOAD_PAGES = ["index.html", "home.html", "showdown.html", "settings.html", "messages.html"];
let rrgPreloadsInstalled = false;
function rrgPreloadTargets(){
  const self = { signin: "index.html", home: "home.html", game: "showdown.html",
    settings: "settings.html", messages: "messages.html" }[rrgPageName()] || "index.html";
  return PRELOAD_PAGES.filter(function(p){ return p !== self; });
}
function rrgPreloadAllowed(){
  try {
    const c = navigator.connection;
    if (c){
      if (c.saveData) return false;
      const et = c.effectiveType || "";
      if (et === "slow-2g" || et === "2g") return false;
    }
  } catch(e){}
  return true;
}
function rrgInstallPreloads(){
  if (rrgPreloadsInstalled) return;
  rrgPreloadsInstalled = true;
  if (!rrgPreloadAllowed()) return;
  const targets = rrgPreloadTargets();
  if (typeof HTMLScriptElement !== "undefined" && typeof HTMLScriptElement.supports === "function" &&
      HTMLScriptElement.supports("speculationrules")){
    try {
      const s = document.createElement("script");
      s.type = "speculationrules";
      s.textContent = JSON.stringify({
        // v2.5.8: Origin joins the hub pages in the prerender list
        // (was prefetch-only until Origin v2.8.16 added its
        // prerender safety gate — see the block comment above).
        prerender: [{ urls: targets.concat([READ_URL]), eagerness: "moderate" }]
      });
      document.head.appendChild(s);
      return;
    } catch(e){}
  }
  // Fallback: prefetch on the first pointer interaction with a hub
  // link (hover or press), then disarm — once is enough.
  const arm = function(ev){
    const t = ev.target;
    const a = t && t.closest ? t.closest("a[href]") : null;
    if (!a) return;
    let hit = false;
    try {
      const href = a.getAttribute("href") || "";
      if (href === READ_URL) hit = true;
      else {
        const u = new URL(href, window.location.href);
        if (u.origin === window.location.origin &&
            PRELOAD_PAGES.indexOf(u.pathname.split("/").pop() || "") >= 0) hit = true;
      }
    } catch(e){}
    if (!hit) return;
    document.removeEventListener("pointerover", arm, true);
    document.removeEventListener("pointerdown", arm, true);
    targets.concat([READ_URL]).forEach(function(href){
      try {
        const l = document.createElement("link");
        l.rel = "prefetch";
        l.href = href;
        document.head.appendChild(l);
      } catch(e){}
    });
  };
  document.addEventListener("pointerover", arm, true);
  document.addEventListener("pointerdown", arm, true);
}

// ── Return to Session pill (v2.2.0, item 4) ──
// Lives in a reserved slot in the top bar (the slot is always in the
// DOM, so the pill fading in can never move the mark or the chip —
// the bar's height is fixed and the chip is right-anchored). It shows
// on every page EXCEPT the game page itself, and only while a session
// flag exists.
function rrgRenderSessionPill(){
  const slot = $("tbSessionSlot");
  if (!slot) return;
  const s = rrgPageName() !== "game" ? rrgSessionGet() : null;
  slot.innerHTML = s
    ? '<a class="tb-session" href="showdown.html" title="You have a Showdown session waiting">↩ Return to Session</a>'
    : "";
}

// ── Profile panel (v2.2.0, items 11+12) ──
// The owner: clicking the profile at top right should open "a smooth but
// quick expanding pill containing a tighter version of the settings
// page" — omit the music section unless in Showdown, omit the privacy
// section. So the panel carries: the profile summary + Edit profile
// (which opens the existing editor), the two per-tracker switches
// (presented as personal-trackers controls, not a "privacy" block),
// and the account actions. On the Showdown page only, a compact music
// block joins it (the game page supplies it through the
// __rrgPanelMusic hooks). The full settings.html page is untouched.
// The panel is an overlay anchored under the chip — it never touches
// the page layout (no-snapping rule) — and closes on outside click,
// Esc, or a second click on the chip.
let profilePanelOpen = false;
let profilePanelWired = false;
function rrgEnsureProfilePanel(){
  let panel = $("profilePanelPop");
  if (panel) return panel;
  panel = document.createElement("div");
  panel.id = "profilePanelPop";
  panel.className = "pp-panel";
  panel.setAttribute("role", "dialog");
  // v2.5.7 (audit D17): Origin's label, adopted — the panel is the
  // profile AND the mini settings on both sides now.
  panel.setAttribute("aria-label", "Profile and mini settings");
  document.body.appendChild(panel);
  if (!profilePanelWired){
    profilePanelWired = true;
    panel.addEventListener("click", function(ev){
      const t = ev.target;
      if (!t || !t.closest) return;
      const switchRow = t.closest("[data-switch-slot]");
      if (switchRow){
        rrgCloseProfilePanel();
        RRG.switchAccount(parseInt(switchRow.getAttribute("data-switch-slot"), 10));
        return;
      }
      if (t.closest("#ppEditBtn")){
        rrgCloseProfilePanel();
        if (rrgPageName() === "home"){
          const btn = $("editProfileBtn");
          if (btn){ btn.click(); return; }
        }
        rrgGo("home.html#edit");
        return;
      }
      if (t.closest("#ppSignOutBtn")){
        rrgCloseProfilePanel();
        RRG.signOut().then(function(){ rrgGo("index.html"); });
        return;
      }
      if (t.closest("#ppGuestLeaveBtn")){
        rrgCloseProfilePanel();
        guestClear();
        rrgGo("index.html");
        return;
      }
    });
    panel.addEventListener("change", function(ev){
      const t = ev.target;
      if (!t) return;
      if (t.id === "ppShowVerses" || t.id === "ppShowWords"){
        const patch = {};
        patch[t.id === "ppShowVerses" ? "showVerses" : "showWords"] = t.checked;
        RRG.saveProfile(patch);
        return;
      }
      if (t.id === "ppMusicMute" && typeof window.__rrgPanelMusicMute === "function"){
        window.__rrgPanelMusicMute(t.checked);
      }
    });
    document.addEventListener("pointerdown", function(ev){
      if (!profilePanelOpen) return;
      const panelEl = $("profilePanelPop");
      const chip = $("profileChipBtn");
      if (panelEl && panelEl.contains(ev.target)) return;
      if (chip && chip.contains(ev.target)) return;
      rrgCloseProfilePanel();
    });
    document.addEventListener("keydown", function(ev){
      if (ev.key === "Escape" && profilePanelOpen) rrgCloseProfilePanel();
    });
  }
  return panel;
}
function renderProfilePanel(){
  const panel = rrgEnsureProfilePanel();
  const idn = RRG.identity() || rrgCachedIdentity();
  if (!idn){ panel.innerHTML = ""; return; }
  const page = rrgPageName();
  let html =
    '<div class="pp-head">' + avatarHTML(idn) +
      '<div class="pp-head-main"><b>' + escapeHTML(idn.name || (idn.guest ? "Guest" : "Player")) + "</b>" +
      '<span class="desc-line">' + escapeHTML(idn.description || "No description yet") + "</span></div></div>" +
    '<button type="button" class="pp-action" id="ppEditBtn">✏️ Edit profile</button>' +
    '<div class="pp-section"><div class="pp-section-title">📊 Personal trackers — who can see them</div>' +
      '<label class="switch-row pp-switch"><input type="checkbox" id="ppShowVerses"' + (trackerVisibleFor(idn, "verses") ? " checked" : "") + '> 📖 Verses memorised</label>' +
      '<label class="switch-row pp-switch"><input type="checkbox" id="ppShowWords"' + (trackerVisibleFor(idn, "words") ? " checked" : "") + '> 🔎 Words revealed</label>' +
    "</div>";
  html += '<div class="pp-section"><div class="pp-section-title">\uD83C\uDF17 Theme</div>' +
    '<div class="pp-theme">' + themeSegHTML() + "</div></div>";
  // Music belongs to Showdown only (the owner, item 11): the game page
  // fills this block through its hook; everywhere else it stays out.
  if (page === "game" && typeof window.__rrgPanelMusicHTML === "function"){
    html += '<div class="pp-section"><div class="pp-section-title">🎵 Music</div>' + window.__rrgPanelMusicHTML() + "</div>";
  }
  html += '<div class="pp-section"><div class="pp-section-title">👤 Account</div>';
  if (idn.guest){
    html += '<p class="note" style="margin:0 0 8px;">You\'re playing as a guest — this profile lives on this device only.</p>' +
      '<a class="pp-action" href="index.html">🔑 Sign in / create account</a>' +
      '<button type="button" class="pp-action" id="ppGuestLeaveBtn">Leave guest mode</button>';
  } else {
    html += '<button type="button" class="pp-action" id="ppSignOutBtn">🚪 Sign out</button>' +
      '<a class="pp-action" href="settings.html#account">➕ Add / switch account</a>' +
      '<a class="pp-action" href="settings.html">⚙️ All settings</a>' +
      '<a class="pp-action pp-danger" href="settings.html">🗑️ Delete account…</a>';
    // v2.13.0: the other accounts on this device, one tap to
    // switch — shown only when there ARE others (minimalism rule).
    RRG.accountsList().filter(function(e){ return e.slot !== (RRG._slot || 0); })
      .forEach(function(e){ html += rrgAccountRowHTML(e); });
  }
  html += "</div>";
  panel.innerHTML = html;
  themeSyncControls();
}
function rrgOpenProfilePanel(){
  const panel = rrgEnsureProfilePanel();
  renderProfilePanel();
  profilePanelOpen = true;
  // Force a reflow so the opening transition always runs from the
  // closed state (fade + slight rise — never a snap).
  panel.classList.remove("pp-open");
  void panel.offsetWidth;
  panel.classList.add("pp-open");
  const chip = $("profileChipBtn");
  if (chip) chip.setAttribute("aria-expanded", "true");
}
function rrgCloseProfilePanel(){
  const panel = $("profilePanelPop");
  profilePanelOpen = false;
  if (panel) panel.classList.remove("pp-open");
  const chip = $("profileChipBtn");
  if (chip) chip.setAttribute("aria-expanded", "false");
}
function rrgToggleProfilePanel(){
  if (profilePanelOpen) rrgCloseProfilePanel();
  else rrgOpenProfilePanel();
}

// ── 13 Pages Project background: animated halftone dot wave ──
// The shared Project background pattern, first built for the reading
// page (13pages-test v2.7.6) and adopted here for the hub pages in
// v2.1.0: a fixed canvas behind everything paints a grid of pale
// Muse-blue dots that RIDE a slow travelling wave — each dot drifts
// from its grid point (up to 0.18× the grid spacing vertically, half
// that sideways) while its size and opacity follow the same wave
// phase, so crests swell, brighten and move diagonally across the
// field — the web equivalent of the After Effects CC Ball Action /
// Trapcode Form look the owner likes — a whisper behind the page, never a
// screensaver. (Wave motion added in v2.1.1, matching 13pages-test
// v2.7.7.) True parallax added in v2.2.2 (the owner: "Make dot matrix true
// parallax and not move regardless of scroll state"): the canvas
// itself stays exactly as stabilised — fixed, large-viewport sized,
// resize-guarded — while the drawn field drifts at 0.15× the scroll
// distance, lerped toward the target each frame so it glides and
// never jumps; the offset wraps modulo the grid spacing, so no gap
// can open at the edges and the density is identical at any scroll
// position. prefers-reduced-motion gets one static frame with no
// parallax at all. Manners: density is capped, the loop pauses when
// the tab is hidden, and the canvas is fixed with
// pointer-events:none, so it can never move or block
// content. Scroll stability (v2.1.1, the owner's Fold8 twitch): the canvas
// CSS height is 100lvh and the resize handler ignores height-only
// changes of ≤120 px (mobile URL-bar jitter) — the grid rebuilds only
// on a width change or a genuine large height change, so scrolling
// never repaints the field at a new size. Runs once per page, however
// often renderShell fires.
let rrgBgStarted = false;
function initProjectBackground(){
  if (rrgBgStarted) return;
  const canvas = document.getElementById("projBg");
  if (!canvas || typeof canvas.getContext !== "function") return;
  let ctx;
  try { ctx = canvas.getContext("2d"); } catch (e) { return; }
  if (!ctx) return;
  rrgBgStarted = true;

  const mq = window.matchMedia ? window.matchMedia("(prefers-reduced-motion: reduce)") : null;
  let W = 0, H = 0, dots = [];
  let builtW = 0, builtH = 0, spacing = 24, ampY = 0, ampX = 0;
  let raf = null, running = false, startT = 0, lastDraw = -100;

  /* True parallax (v2.2.2): the field drifts at PARALLAX × the scroll
     distance. parCur lerps toward that target every animation frame,
     so the field glides — it never jumps, and when scrolling stops it
     settles the last few pixels gently. The drawn offset wraps modulo
     the grid spacing (see draw()), so the drift is seamless. */
  const PARALLAX = 0.15, PAR_LERP = 0.12;
  let parCur = 0;
  function scrollPos(){
    const y = window.scrollY || window.pageYOffset || 0;
    if (y) return y;
    const de = document.documentElement;
    return de ? (de.scrollTop || 0) : 0;
  }

  function reduced(){ return !!(mq && mq.matches); }
  function isDark(){ return document.documentElement.getAttribute("data-theme") === "dark"; }

  function build(){
    const dpr = Math.min(window.devicePixelRatio || 1, 1.5);
    W = window.innerWidth || 0;
    H = window.innerHeight || 0;
    builtW = W; builtH = H;
    canvas.width = Math.max(1, Math.round(W * dpr));
    canvas.height = Math.max(1, Math.round(H * dpr));
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    /* Spacing grows with viewport area so the dot count stays under ~4,200. */
    spacing = Math.max(24, Math.ceil(Math.sqrt((W * H) / 4200)));
    /* Wave amplitudes scale with the grid: a dot never drifts more than
       0.18× the spacing vertically, 0.09× sideways — motion, not migration. */
    ampY = spacing * 0.18;
    ampX = spacing * 0.09;
    dots = [];
    const cx = W / 2;
    /* Rows start one spacing ABOVE the viewport: the parallax offset
       (always < one spacing, wrapped) shifts the whole field up, and
       the extra row keeps the top edge covered at any offset. */
    for (let y = -spacing / 2; y < H + spacing; y += spacing) {
      for (let x = spacing / 2; x < W + spacing; x += spacing) {
        /* Faintest behind the central content column, stronger to the edges. */
        const edge = Math.min(1, Math.abs(x - cx) / (W * 0.40));
        const s = 0.35 + 0.65 * Math.pow(edge, 1.5);
        dots.push({ x: x, y: y, s: s });
      }
    }
  }

  function draw(t){
    ctx.clearRect(0, 0, W, H);
    /* Parallax shift for this frame: parCur wrapped into [0, spacing).
       Reduced motion never parallaxes — its single frame is the plain
       settled wave. */
    const parOff = reduced() ? 0 : (((parCur % spacing) + spacing) % spacing);
    const rgb = isDark() ? "76,154,255" : "0,100,209"; /* #4C9AFF dark / #0064D1 light */
    ctx.fillStyle = "#000";
    for (let i = 0; i < dots.length; i++) {
      const d = dots[i];
      /* One travelling wave, sampled at three phases. Size and opacity
         follow the combined phase (as they always have — crests are the
         big, bright dots), and now the dot's POSITION rides the wave
         too: vertical drift from the diagonal + x phases (in phase with
         the brightening, so a crest visibly lifts as it passes), plus a
         gentler sideways sway phase-shifted off the y phase. */
      const phA = d.x * 0.011 - t * 0.00042;
      const phB = d.y * 0.013 + t * 0.00031;
      const phD = (d.x + d.y) * 0.005 - t * 0.00021;
      const sA = Math.sin(phA), sB = Math.sin(phB), sD = Math.sin(phD);
      const n = (sA + sB + sD + 3) / 6;         /* 0..1 */
      const a = (0.04 + n * 0.09) * d.s;        /* alpha ~0.04–0.13 before the column fade */
      if (a <= 0.004) continue;
      const dy = ampY * (0.55 * sD + 0.45 * sA);   /* |dy| ≤ ampY = 0.18 × spacing */
      const dx = ampX * Math.sin(phB + 1.3);       /* |dx| ≤ ampX = 0.09 × spacing */
      ctx.beginPath();
      ctx.fillStyle = "rgba(" + rgb + "," + a.toFixed(3) + ")";
      ctx.arc(d.x + dx, d.y + dy - parOff, 0.7 + n * 1.5, 0, 6.2831853);
      ctx.fill();
    }
  }

  function frame(now){
    if (!running) return;
    if (!startT) startT = now;
    /* Glide the parallax offset toward its target every frame (the
       draw itself stays throttled to ~30 fps below). */
    parCur += (scrollPos() * PARALLAX - parCur) * PAR_LERP;
    if (now - lastDraw >= 33) { draw(now - startT); lastDraw = now; } /* ~30 fps is plenty */
    raf = window.requestAnimationFrame(frame);
  }
  function start(){
    if (running || reduced()) return;
    running = true;
    raf = window.requestAnimationFrame(frame);
  }
  function stop(){
    running = false;
    if (raf !== null && window.cancelAnimationFrame) window.cancelAnimationFrame(raf);
    raf = null;
  }
  function fadeIn(){
    window.requestAnimationFrame(function(){ canvas.classList.add("proj-bg-on"); });
  }
  function still(){
    stop();
    draw(1400); /* one settled frame of the wave */
    fadeIn();
  }

  let resizeTimer = null;
  window.addEventListener("resize", function(){
    if (resizeTimer) clearTimeout(resizeTimer);
    resizeTimer = setTimeout(function(){
      /* Scroll-twitch guard (v2.1.1): on mobile the URL bar showing and
         hiding changes innerHeight by well under 120 px on every scroll
         direction change — rebuilding then repaints the whole field at a
         new size mid-scroll, which reads as a twitch. Ignore height-only
         jitter; rebuild only on a width change or a genuine large height
         change (rotation, fold/unfold, window resize). */
      const nw = window.innerWidth || 0, nh = window.innerHeight || 0;
      if (nw === builtW && Math.abs(nh - builtH) <= 120) return;
      build();
      if (reduced()) draw(1400);
    }, 250);
  }, { passive: true });

  document.addEventListener("visibilitychange", function(){
    if (document.hidden) stop();
    else if (!reduced()) start();
  });

  if (mq) {
    const onMqChange = function(){ if (reduced()) still(); else start(); };
    if (typeof mq.addEventListener === "function") mq.addEventListener("change", onMqChange);
    else if (typeof mq.addListener === "function") mq.addListener(onMqChange);
  }

  /* Follow light/dark theme switches (a still frame must be repainted). */
  if (window.MutationObserver) {
    new MutationObserver(function(){
      if (reduced()) draw(1400);
    }).observe(document.documentElement, { attributes: true, attributeFilter: ["data-theme"] });
  }

  build();
  if (reduced()) {
    still();
  } else {
    draw(0);
    fadeIn();
    start();
  }
}

// ── Game title cards (v2.10.0 — the owner, 18 Dec 2026) ──
// The games-launcher pattern the owner asked for: selecting a game
// (sidebar, menu or a Home tile) opens a big title card FIRST —
// cover art, the game's icon and title, one short description
// and a ▶ Play now button — and Play is what navigates. The card
// is an overlay, so nothing about the shell moves (no snapping):
// it is fixed-position, its cover box reserves the art's aspect
// ratio before the image lands, and the three covers are
// preloaded (home.html carries <link rel="preload"> tags; every
// other page warms the same files through Image() below, behind
// the same Save-Data / 2g guard as the page preloads), so the
// card opens instantly with its art already in hand. ✕, a
// backdrop press and Esc all dismiss it. The owner's minimalism rule:
// a control that doesn't apply is HIDDEN, never disabled — while
// the new game (working title "Impostor"; the owner hasn't settled
// the name) had no page, its card showed an "In development"
// note INSTEAD of a Play button; since the v2.11.0 MVP gave it
// impostor.html, its url below is live and Play shows. No dead
// links anywhere.
const GAME_CARDS = {
  origin: {
    title: "Origin",
    url: "origin.html",
    cover: "assets/covers/cover-origin-jojo.jpg",
    icon: "assets/icons/icon-origin.png",
    desc: "Read the words of Revelation, hide them, and let them rise back to you."
  },
  showdown: {
    title: "Showdown",
    url: "showdown.html",
    cover: "assets/covers/cover-showdown-jojo.jpg",
    icon: "assets/icons/icon-showdown.png",
    desc: "Recite the passage from memory — fastest and most faithful wins."
  },
  impostor: {
    title: "Impostor",
    url: "impostor.html",
    cover: "assets/covers/cover-impostor-jojo.jpg",
    icon: "assets/icons/icon-impostor.png",
    desc: "Everyone knows the word but one. Find the pretender."
  }
};
RRG.GAME_CARDS = GAME_CARDS;
let rrgGameCardTimer = null;
function rrgGameCardEl(){
  let el = document.getElementById("gameCard");
  if (el) return el;
  el = document.createElement("div");
  el.id = "gameCard";
  el.className = "tc-backdrop";
  el.hidden = true;
  el.innerHTML =
    '<div class="tc-card" role="dialog" aria-modal="true" aria-labelledby="tcTitle">' +
      '<button type="button" class="tc-close" id="tcClose" aria-label="Close">✕</button>' +
      '<div class="tc-cover"><img id="tcCover" alt=""></div>' +
      '<div class="tc-body">' +
        '<div class="tc-head"><img class="tc-icon" id="tcIcon" alt=""><h2 class="tc-title" id="tcTitle"></h2></div>' +
        '<p class="tc-desc" id="tcDesc"></p>' +
        '<button type="button" class="tc-play" id="tcPlay">▶ Play now</button>' +
        '<p class="tc-soon" id="tcSoon" hidden>🚧 In development</p>' +
      '</div>' +
    '</div>';
  document.body.appendChild(el);
  el.addEventListener("pointerdown", function(ev){ if (ev.target === el) RRG.closeGameCard(); });
  el.querySelector("#tcClose").addEventListener("click", function(){ RRG.closeGameCard(); });
  el.querySelector("#tcPlay").addEventListener("click", function(){
    const def = GAME_CARDS[el._gameKey];
    if (def && def.url) window.location.href = def.url;
  });
  return el;
}
RRG.openGameCard = function(key){
  const def = GAME_CARDS[key];
  if (!def) return false;
  const el = rrgGameCardEl();
  el._gameKey = key;
  if (rrgGameCardTimer){ clearTimeout(rrgGameCardTimer); rrgGameCardTimer = null; }
  el.querySelector("#tcCover").src = def.cover;
  el.querySelector("#tcIcon").src = def.icon;
  el.querySelector("#tcTitle").textContent = def.title;
  el.querySelector("#tcDesc").textContent = def.desc;
  // Minimalism: Play exists only where a game page exists; the
  // in-development note takes its place, never a dead button.
  el.querySelector("#tcPlay").hidden = !def.url;
  el.querySelector("#tcSoon").hidden = !!def.url;
  // v2.12.0 (the owner, 18 Dec 2026): lock the page scroll while the
  // card is open, so the page's own scrollbar never shows beside
  // the popup. html already reserves its gutter
  // (scrollbar-gutter: stable in app.css), so hiding the
  // scrollbar cannot shift anything — no snapping.
  document.documentElement.classList.add("tc-open");
  if (document.body) document.body.classList.add("tc-open");
  el.hidden = false;
  void el.offsetWidth; // let the fade start from the hidden state
  el.classList.add("show");
  const play = el.querySelector("#tcPlay");
  try { (def.url ? play : el.querySelector("#tcClose")).focus({ preventScroll: true }); } catch(e){}
  return true;
};
RRG.closeGameCard = function(){
  const el = document.getElementById("gameCard");
  if (!el || el.hidden) return;
  el.classList.remove("show");
  if (rrgGameCardTimer) clearTimeout(rrgGameCardTimer);
  rrgGameCardTimer = setTimeout(function(){
    el.hidden = true; rrgGameCardTimer = null;
    // v2.12.0: release the scroll lock with the card.
    document.documentElement.classList.remove("tc-open");
    if (document.body) document.body.classList.remove("tc-open");
  }, 200);
};
// Which game a link points at: an explicit data-game wins;
// otherwise the two game pages by their exact relative href (the
// sidebar's Origin item is READ_URL, "origin.html"; the Home
// tiles carry the same hrefs).
function rrgGameKeyForLink(a){
  const marked = a.getAttribute("data-game");
  if (marked && GAME_CARDS[marked]) return marked;
  if (a.tagName !== "A") return null;
  const href = a.getAttribute("href") || "";
  if (href === "origin.html") return "origin";
  if (href === "showdown.html") return "showdown";
  return null;
}
let rrgGameCardsWired = false;
function rrgWireGameCards(){
  if (rrgGameCardsWired) return;
  rrgGameCardsWired = true;
  // Warm the art so the card opens instantly on every page, not
  // just Home (which preloads through <link> tags) — behind the
  // same data-saver guard as the page preloads.
  if (rrgPreloadAllowed()){
    Object.keys(GAME_CARDS).forEach(function(k){
      const cover = new Image(); cover.src = GAME_CARDS[k].cover;
      const icon = new Image(); icon.src = GAME_CARDS[k].icon;
    });
  }
  document.addEventListener("click", function(ev){
    if (ev.defaultPrevented) return;
    // Modified clicks keep their native meaning (new tab, etc.).
    if (ev.button !== 0 || ev.metaKey || ev.ctrlKey || ev.shiftKey || ev.altKey) return;
    const t = ev.target;
    const a = t && t.closest ? t.closest("a, [data-game]") : null;
    if (!a) return;
    const key = rrgGameKeyForLink(a);
    if (!key) return;
    ev.preventDefault();
    RRG.openGameCard(key);
  });
  // The data-game tile that is not a link (Impostor, on Home)
  // still answers the keyboard like a button.
  document.addEventListener("keydown", function(ev){
    if (ev.key === "Escape"){ RRG.closeGameCard(); return; }
    if (ev.key !== "Enter" && ev.key !== " ") return;
    const t = ev.target;
    if (!t || !t.getAttribute || t.tagName === "A" || t.tagName === "BUTTON") return;
    const key = t.getAttribute("data-game");
    if (key && GAME_CARDS[key]){ ev.preventDefault(); RRG.openGameCard(key); }
  });
}
if (document.readyState === "loading") document.addEventListener("DOMContentLoaded", rrgWireGameCards);
else rrgWireGameCards();
