#!/usr/bin/env node
/* check-v21550.js — v2.155.0. Found by the sweep after the start lights: on a
   phone held sideways the lower half of Stamp the Word's 3, 2, 1 went behind
   the black bar. cds2.mjs (13pages/ux-rig) measures it on eight screens. */
const fs = require("fs"), path = require("path"), root = path.join(__dirname, ".."), read = f => fs.readFileSync(path.join(root, f), "utf8");
let bad = 0, n = 0; const check = (name, ok) => { n++; if (!ok){ bad++; console.log("  ✗ " + name); } };
const css = read("stamp-film.css"), i = css.indexOf("@media (max-height:520px) and (orientation:landscape)"), side = css.slice(i, css.indexOf("@keyframes sfStampIn"));
const bar = (css.match(/\.sf-bar\{[^}]*height:max\(([^)]*)\)/) || [])[1];
check("sideways, the count has a layout of its own", i > 0 && /display:grid/.test(side));
check("it ends where the bottom bar begins", !!bar && side.includes("- max(" + bar + ")"));
check("the number stands beside the words, not under them", /\.cd-num\{ grid-column:2; grid-row:1 \/ span 4;/.test(side));
// 390 high is an ordinary phone, 320 the smallest: the number must fit between the bars
for (const h of [320, 360, 390, 430, 520]){ const b = Math.max(h * .09, 58), room = h - 84 - b, num = Math.min(h * .44, 176); check(`${h} high: the number (${Math.round(num)}) fits its room (${Math.round(room)})`, num <= room); }
const lob = read("lobby.css");
check("Send invites is in sight before anybody is ticked", /#inviteSendBtn:not\(\.show\)\{ visibility:visible;/.test(lob));
console.log(bad ? `check-v21550: ${bad} of ${n} FAILED` : `check-v21550: ${n}/${n} passed`); process.exit(bad ? 1 : 0);
