#!/usr/bin/env node
/* check-v21740.js — v2.174.0. Three looks the owner met on 25 December 2026: the
   status light jumped to its new colour ("fades into that color"), the tick in its
   ring wasn't centred, and the ten characters stood 6 and 4 ("two rows of 5").
   Drawn and measured by st.mjs, tick.py and hero.mjs (13pages/ux-rig). */
const fs = require("fs"), path = require("path"), vm = require("vm"), root = path.join(__dirname, ".."), read = f => fs.readFileSync(path.join(root, f), "utf8");
let bad = 0, n = 0; const check = (name, ok) => { n++; if (!ok){ bad++; console.log("  ✗ " + name); } };
const css = read("status.css"), js = read("status.js"), app = read("app-common.js"), acss = read("app.css"), origin = read("origin.html");

// ── 1 · The light fades, also when the page draws it again halfway ──
let now = 1e6; const D = class extends Date { static now(){ return now; } };
const ctx = { window: { addEventListener(){} }, document: { addEventListener(){}, hidden: false }, setInterval(){}, setTimeout(){}, localStorage: {}, Date: D, getComputedStyle: () => ({ backgroundColor: "rgb(1, 2, 3)" }) };
vm.createContext(ctx); vm.runInContext(js, ctx); const T = ctx.window.TPStatus;
check("the first time a light shows, it just shows", T.dotLook("available", "me").style === "" && !/turn/.test(T.dotLook("available", "me").cls));
const a = T.dotLook("busy", "me");
check("a change starts from the colour it had", /turn/.test(a.cls) && a.style.includes("--was:var(--st-available)") && a.style.includes("delay:-0ms"));
now += 250; const b = T.dotLook("busy", "me");
check("drawn again halfway, it carries on from there", /turn/.test(b.cls) && b.style.includes("--was:var(--st-available)") && b.style.includes("delay:-250ms"));
now += 400; check("then it stands still", T.dotLook("busy", "me").style === "");
check("each friend's light has its own memory", T.dotLook("away", "f1").style === "" && T.dotLook("busy", "f2").style === "" && /--st-away/.test(T.dotLook("busy", "f1").style));
check("no name, no fade", T.dotLook("busy").style === "" && T.dotLook("away").style === "");
const cls = { v: "pdot st-busy", contains(c){ return this.v.split(" ").includes(c); } }, dot = { get className(){ return cls.v; }, set className(v){ cls.v = v; }, classList: cls, style: "", setAttribute(k, v){ this[k] = v; }, offsetWidth: 1 };
T.paintDot(dot, "away", "me");
check("a light that stands there fades from the colour on the screen", cls.v === "pdot st-away turn" && /--was:rgb\(1, 2, 3\)/.test(dot.style));
dot.style = "x"; T.paintDot(dot, "away", "me"); check("told the same again, it isn't started over", dot.style === "x");
check("the fade ends in the light's own colour", /@keyframes pdotTurn\{ from\{ background-color:var\(--was\); \} \}/.test(css) && /\.pdot\.turn\{ animation:pdotTurn/.test(css));
check("less motion: no fade", /prefers-reduced-motion: reduce\)\{[^@]*\.pdot\.turn\{ animation:none; \}/.test(css));
for (const s of ["available", "away", "busy", "offline"]) check("--st-" + s + " is a colour", new RegExp("--st-" + s + ":#[0-9A-F]{6}").test(css));
check("nobody paints a light by hand", ![app, origin, read("friends.html"), read("profile.html"), read("home.html")].some(s => /className = "pdot"|pdot' \+ TPStatus\.dotClass/.test(s)));
check("your own light is called me, in the bar and on your profile", app.includes('avatarPresenceHTML({ avatarId: avatarId }, st, "me", TPStatus.selfDoing())') && app.includes("#profileAvatar .pdot") && !/avatarPresenceHTML\([^;]*, true\)/.test(read("profile.html")));

// ── 2 · The tick's middle is the ring's middle ──
const m = css.match(/--sp-tick:url\("[^"]*viewBox='0 0 (\d+) (\d+)'[^"]*d='M([\d.]+) ([\d.]+)L([\d.]+) ([\d.]+)L([\d.]+) ([\d.]+)'/) || [], v = m.slice(1).map(Number);
const xs = [v[2], v[4], v[6]], ys = [v[3], v[5], v[7]], mid = l => (Math.min(...l) + Math.max(...l)) / 2;
check("the drawing is centred", v.length === 8 && Math.abs(mid(xs) - v[0] / 2) < .05 && Math.abs(mid(ys) - v[1] / 2) < .05);
check("it fills the ring, not placed by eye", /\.sp-check::after\{[^}]*inset:0;[^}]*\}/.test(css) && !/\.sp-check::after\{[^}]*(left|top):[\d.]+px/.test(css));

// ── 3 · Two rows of five ──
const strip = read("index.html").match(/<div class="ob-hero">[\s\S]*?<\/div>/)[0];
check("ten characters stand on the sign-in page", (strip.match(/<img /g) || []).length === 10);
check("always five to a row, smaller together when it's narrow", (acss.match(/\.ob-hero\{[^}]*grid-template-columns:[^;]*;/g) || []).every(r => /repeat\(5, minmax\(0, (\d+px|clamp\(\d+px, [^;]+, \d+px\))\)\)/.test(r)) && !/\.ob-hero\{[^}]*flex-wrap/.test(acss) && !/\.ob-hero img\{[^}]*width:\d+px/.test(acss));
check("impostor: the chat button has a name for a screen reader", /id="impChatPill"[^>]*aria-label/.test(read("impostor.html")));
console.log(bad ? `check-v21740: ${bad} of ${n} FAILED` : `check-v21740: ${n}/${n} passed`); process.exit(bad ? 1 : 0);
