// check-v2560 — Profile edits in place (v2.56.0). node tests/check-v2560.js
// The owner, 23 Dec 2026: "when edit mode, the settings to be edited place
// closer to the top?" Root cause: the editor was a separate block placed
// AFTER the achievements and the tracker switches, and Edit mode only hid
// the summary, so the form appeared far down (Save ~1150px on a phone),
// and the save/copy message sat at the very bottom of the panel.
// These checks keep every edit control and its message inside the card
// area, above anything long, and keep one home for each privacy switch.
const fs = require("fs"), path = require("path");
const root = path.join(__dirname, "..");
const read = f => fs.readFileSync(path.join(root, f), "utf8");
let pass = 0, fail = 0;
function check(n, ok){ if (ok) pass++; else { fail++; console.log("FAIL  " + n); } }
const html = read("profile.html"), css = read("app.css"), app = read("app-common.js"), set = read("settings.html");
const body = html.slice(html.indexOf("<body"));
const at = id => body.indexOf('id="' + id + '"');
// 1. Every edit control sits inside the card, in its field's own spot.
const cardStart = at("profileCard"), cardEnd = at("profileEditor");
check("the card and its picker exist", cardStart > 0 && cardEnd > cardStart);
["edNameInput", "edDescInput", "edCharBtn"].forEach(id => check(id + " sits inside the card", at(id) > cardStart && at(id) < cardEnd));
check("the name input sits right after the name line", at("edNameWrap") > at("profileName") && at("edNameWrap") < at("profileDesc"));
check("the description input sits right after the description line", at("edDescWrap") > at("profileDesc") && at("edDescWrap") < at("profileCounters"));
check("the character button sits under the avatar", at("edCharBtn") > at("profileAvatar") && at("edCharBtn") < at("profileName"));
// 2. Nothing long stands between the fields and Save, or Save and its message.
const longBlocks = ["profileAchievements", "statsPanel", "cementBox"];
["profileEditor", "edSaveBtn", "profileStatus", "edCarousel"].forEach(id =>
  check(id + " comes before achievements, stats and the cement box", longBlocks.every(b => at(id) > 0 && at(id) < at(b))));
check("Save comes straight after the picker", at("profileEditor") > at("edCharWrap") && at("profileEditor") < at("profileStatus"));
check("the old separate preview is gone (the card is the preview)", !/id="edPreview"/.test(html));
// 3. Privacy switches live in Settings only, and Settings saves them whole.
check("no tracker switches on Profile", !/profShow|trackerPrefs|saveProfile\(\{\s*show(Verses|Words)/.test(html));
check("Settings keeps both tracker switches", /id="setShowVerses"/.test(set) && /id="setShowWords"/.test(set));
check("Settings saves showCounters with them", /saveProfile\(\{ showVerses: verses, showWords: words, showCounters: verses \|\| words \}\)/.test(set));
check("only Settings saves the tracker prefs (one home per switch)",
  fs.readdirSync(root).filter(f => /\.html$/.test(f) && f !== "settings.html").every(f => !/saveProfile\(\{[^}]*show(Verses|Words)/.test(read(f))));
check("Profile links to Settings' privacy panel", /href="settings\.html#privacyPanel"/.test(html) && /id="privacyPanel"/.test(set));
check("the privacy panel clears the floating top bar when linked", /#privacyPanel\{ scroll-margin-top:70px; \}|#privacyPanel\s*\{[^}]*scroll-margin-top|, #privacyPanel\{ scroll-margin-top:70px; \}/.test(css));
check("the Settings link uses the theme accent, not the browser's default link colours", /\.tracker-link a\{ color:var\(--accent\);/.test(css) && /\.tracker-link a:hover[^{]*\{ color:var\(--accent-hover\)/.test(css));
// v2.56.4: a page that moves under a still pointer must not open hover pop-ups.
check("achievement pop-ups open on real pointer movement, once per tile entered",
  /const moved = ev\.clientX !== lastX \|\| ev\.clientY !== lastY;/.test(app) && /if \(!moved \|\| !fineHover\(\)\) return;/.test(app) && /if \(entered\) achPopOpen\(tile, false\);/.test(app));
check("app-common.js has no hover-to-open on mouseover (fires on page shifts)", !/addEventListener\("mouseover"/.test(app));
// 4. One switchboard decides edit vs view; every id it names exists.
const m = html.match(/function applyEditMode\(\)\{([\s\S]*?)\n\}/);
check("applyEditMode exists", !!m);
const ids = m ? Array.from(m[1].matchAll(/"([a-zA-Z]+)"/g)).map(x => x[1]).filter(x => !/^(hidden|editing|aria-expanded|false|profile\.\w+)$/.test(x)) : [];
check("applyEditMode names real ids (" + ids.length + ")", ids.length >= 10 && ids.every(id => at(id) > 0));
check("openEditor and closeEditor both go through applyEditMode",
  /function openEditor\(\)\{[\s\S]*?applyEditMode\(\);[\s\S]*?\n\}/.test(html) && /function closeEditor\(\)\{[\s\S]*?applyEditMode\(\);[\s\S]*?\n\}/.test(html));
check("Cancel restores what is saved (renderProfile after closing)", /function closeEditor\(\)\{[\s\S]*?renderProfile\(\);\s*\n\}/.test(html));
check("Escape cancels and Enter in the name saves", /ev\.key === "Escape" && prof\.editing/.test(html) && /ev\.key === "Enter" && !rrgComposing\(ev\)\)\{ ev\.preventDefault\(\); \$\("edSaveBtn"\)\.click\(\)/.test(html));
check("an #edit arrival lands on the profile panel", /\$\("profilePanel"\)\.scrollIntoView/.test(html));
// 5. English and Korean for every new line; no stale "Edit profile" hint.
function str(k){ const r = new RegExp('"' + k.replace(/\./g, "\\.") + '":\\s*\\{\\s*en:\\s*("(?:[^"\\\\]|\\\\.)*"),\\s*ko:\\s*("(?:[^"\\\\]|\\\\.)*")'); const x = app.match(r); return x ? { en: JSON.parse(x[1]), ko: JSON.parse(x[2]) } : null; }
["profile.editHint", "profile.changeChar", "profile.closeChar", "profile.trackerLink", "home.noDescEdit"].forEach(k => {
  const s = str(k);
  check(k + " has English and Korean (Korean written in Hangul, no English words)", s && s.en && s.ko && /[가-힣]/.test(s.ko) && !/[A-Za-z]{2,}/.test(s.ko));
});
const nd = str("home.noDescEdit");
check("the empty-description hint says to tap it (v2.330.0: that turns on Edit mode)", nd && /Tap to add/.test(nd.en) && /눌러서/.test(nd.ko) && !/Edit profile/.test(nd.en));
Array.from(html.matchAll(/data-i18n(?:-ph)?="([a-zA-Z0-9_.]+)"/g)).map(x => x[1]).filter((v, i, a) => a.indexOf(v) === i)
  .forEach(k => check("Profile key " + k + " has English and Korean", (() => { const s = str(k); return s && s.en && s.ko; })()));
// v2.56.8 (the owner): Profile has no tagline, in either language.
check("Profile's tagline is gone (page and both languages)", !/profile\.tagline/.test(html) && !/"profile\.tagline"/.test(app) && !/class="tagline"/.test(html));
// v2.59.1 (the owner): no subtitle lines under the Friends and Settings headings either.
["friends.html", "settings.html"].forEach(f => {
  const h = read(f);
  check(f + " has no subtitle line under its heading", !/class="tagline"/.test(h));
});
check("the Friends and Settings subtitle strings are gone in both languages", !/"friends\.tagline"|"set\.tagline"/.test(app));
// 6. No id is used twice on the page.
const allIds = Array.from(body.matchAll(/\sid="([^"]+)"/g)).map(x => x[1]);
check("no duplicate ids on Profile", allIds.length === new Set(allIds).size);
console.log("check-v2560: " + pass + "/" + (pass + fail));
process.exit(fail ? 1 : 0);
