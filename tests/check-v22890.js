// v2.289.0 — what opens on top of a page, and the chosen side of a selector, never change in one moment (the owner,
// 25 Dec 2026: "pressing Preview passage can be animated or have a softer transition into it", "transitioning from
// Timed rounds to Whole passage can be a smoother transition rather than instant"). tests/swaps.mjs presses them in a
// browser; this one needs none, and also holds the lobby's menus, which that one can't reach.
// Fails if: a page with a selector is without soft.js or motion.css; a frame of buttons with one chosen is made without
// the class tp-seg; a sheet or menu that is shown by hidden/.hidden and lies over the page is not in motion.css's list
// and has no fade of its own; the code empties a menu while it fades.
const fs = require("fs"), path = require("path"), root = path.join(__dirname, ".."), read = f => fs.readFileSync(path.join(root, f), "utf8");
let pass = 0, fail = 0; const check = (n, ok, x) => { if (ok) pass++; else { fail++; console.log("FAIL  " + n + (x ? " " + JSON.stringify(x) : "")); } };
const html = fs.readdirSync(root).filter(f => f.endsWith(".html")), css = fs.readdirSync(root).filter(f => f.endsWith(".css")), motion = read("motion.css"), soft = read("soft.js");
for (const f of html){ const s = read(f); if (!/selector\.css|tp-seg/.test(s)) continue; check(f + " loads soft.js and motion.css", /<script src="soft\.js\?v=[\d.]+" defer>/.test(s) && /motion\.css/.test(s)); }
// every rule that shuts a thing by hidden or .hidden, where the thing lies on top (fixed or absolute, with a z-index)
const all = css.map(f => read(f)).join("\n").replace(/\/\*[\s\S]*?\*\//g, "") + html.map(f => (read(f).match(/<style[\s\S]*?<\/style>/g) || []).join("\n")).join("\n").replace(/\/\*[\s\S]*?\*\//g, "");
const own = c => new RegExp("(^|[}\\s,])" + c.replace(".", "\\.") + "\\s*\\{([^}]*)\\}", "g");
const LEFT = { ".sd-chat-pill": "a button at the page's edge", ".pg-bar": "the bar at the foot of a lobby, part of the page's frame: it comes with its step", ".leave-wrap": "the same", ".sd-announce": "the 3, 2, 1: its words fly by themselves", ".imp-narrator": "the narrator's subtitle comes and goes with the voice" };
const shut = new Set(); for (const m of all.matchAll(/(\.[\w-]+)(\[hidden\]|\.hidden)\s*\{[^}]*display:\s*none/g)) shut.add(m[1]);
const bare = []; for (const c of shut){ const body = [...all.matchAll(own(c))].map(m => m[2]).join(";"); if (!/position:\s*(fixed|absolute)/.test(body) || !/z-index:\s*\d{2,}/.test(body)) continue; if (LEFT[c] || /transition:|animation:/.test(body) || motion.includes(c)) continue; bare.push(c); }
check("whatever lies on top and is shown or hidden fades (motion.css's list, or a transition of its own)", !bare.length, bare);
for (const c of [".peek-overlay", ".rv-sheet", ".lv3-botmenu", ".lv3-pop", ".player-menu", ".row-menu", ".leave-round-ask"]) check(c + " is in the list for coming and for going", motion.split(c).length > 2 || c === ".row-menu" || c === ".leave-round-ask", c);
check("a shut one takes no taps while it fades", /\[hidden\][^{]*\{[^}]*pointer-events:none/.test(motion));
check("less motion: the rise is off, the fade short", /prefers-reduced-motion: reduce\)\{\s*:root, body\.in-round\{ --soft-in:\.1s; --soft-out:\.08s; --soft-rise:0px; \}/.test(motion));
check("in a round it is quicker", /body\.in-round\{ --soft-in:\.1\ds/.test(motion));
for (const f of html.concat(["app-common.js", "lobby.js", "review.js", "review-page.js"])){ const s = read(f); check(f + ": no menu is emptied as it closes", !/menu\.classList\.add\("hidden"\); *menu\.innerHTML = ""/.test(s)); }
check("the study plan and the review change their card through TPSoft.fill", /TPSoft\.fill\(el, html\)/.test(read("review-page.js")) && /TPSoft\.fill\(el, html\)/.test(read("review.js")) && !/el\.innerHTML = '<div class="rv-card">/.test(read("review.js") + read("review-page.js")));
check("the question before leaving a round, and a friend's menu, leave through TPSoft.gone", (read("app-common.js").match(/TPSoft\.gone\(/g) || []).length === 2 && /TPSoft\.gone\(menuWas\)/.test(read("friends.html")));
// selectors: one component only, so that all of them slide
for (const f of html.concat(["app-common.js", "review.js", "review-page.js"])){ const s = read(f).replace(/<style[\s\S]*?<\/style>|\/\*[\s\S]*?\*\/|<!--[\s\S]*?-->/g, ""), odd = [...s.matchAll(/class="([^"]*\bseg(?![\w-])[^"]*)"/g)].map(m => m[1]).filter(c => !/\btp-seg\b|rv-ver-seg/.test(c)); check(f + ": every selector is a tp-seg (rv-ver-seg are separate buttons)", !odd.length, odd); }
check("the pill's picture is no button and is left out by glide.js", /over\.setAttribute\("data-glide-copy", ""\)/.test(soft) && /createElement\("span"\)/.test(soft) && !/createElement\("button"\)/.test(soft));
check("the choice counts at once: soft.js never stops or delays a press", !/preventDefault|stopPropagation/.test(soft));
check("a change by another host never carries off what is being touched (Stamp's lobby)", /TPSoft\.steady\(seg, paint\)/.test(read("stamp.html")));
check("what soft.js asks of glide.js is there", [...soft.matchAll(/TPGlide\.(\w+)\(/g)].every(m => new RegExp("return \\{[^\\n]*\\b" + m[1] + ":").test(read("glide.js"))));
check("nothing flies into a layer", !/view-transition-name/.test(motion.replace(/\/\*[\s\S]*?\*\//g, "")));
console.log("v22890: " + pass + "/" + (pass + fail)); process.exit(fail ? 1 : 0);
