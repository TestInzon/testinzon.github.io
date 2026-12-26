// check-v2-chatbox.js — Impostor's chat box stands in its place in every moment of a round. The owner, 26 Dec 2026: "the lobby chat
// disappeared. how can we prevent that for next time?", "I think we can keep the chatbox at all times". tests/kept.mjs looks for it in a browser.
const fs = require("fs"), path = require("path"), read = f => fs.readFileSync(path.join(__dirname, "..", f), "utf8");
let pass = 0, fail = 0; const check = (n, ok, x) => { ok ? pass++ : fail++; console.log((ok ? "PASS  " : "FAIL  ") + n + (ok || x === undefined ? "" : " " + JSON.stringify(x))); };
const html = read("impostor.html"), app = read("app-common.js"), css = ["impostor-ui.css", "impostor-cine.css", "game-surface.css", "app.css", "lobby.css"].map(read).join("\n").replace(/\/\*[\s\S]*?\*\//g, "");
const hides = [...css.matchAll(/([^{}]*)\{([^{}]*)\}/g)].filter(m => /display:\s*none|visibility:\s*hidden/.test(m[2]) && /\.chat-row(?![^,]*>\s*(input|button))|#impChatSendBtn|\.chat-wrap\.is-resting(?!\s+\.chat-row\s*>\s*input\s*$)/.test(m[1])).map(m => m[1].trim());
check("no style hides the typing row, Send or the resting chat", !hides.length, hides);
const cut = (a, b) => html.slice(html.indexOf(a), html.indexOf(b)), S = 'const IMP_CHAT_WRITES', src = cut(S, "function impChatRestTap()");
check("one place says when people can write", (html.match(/IMP_CHAT_WRITES/g) || []).length === 2);
const F = new Function("impState", "impIsOut", "impGhostTalks", "impSilenced", "impByWhom", src + "; return { open: impChatOpen, rests: impChatRests };"), at = o => F({ playerId: "me" }, () => !!o.out, () => !!o.ghost, () => !!o.hush, (i, a, b) => i.count === 1 ? b : a);
const T = k => (new RegExp('"' + k.replace(/\./g, "\\.") + '":\\s*\\{ en: "([^"]+)", ko: "([^"]+)"').exec(app) || []).slice(1);
for (const phase of ["reveal", "clues", "debate", "vote", "night", "steal", "results"]) for (const [who, o] of [["a player", {}], ["the silenced one", { hush: 1 }], ["somebody who is out", { out: 1 }], ["out, their chat ready", { out: 1, ghost: 1 }]]){
  const g = at(o), open = g.open({}, { phase, count: 2 }, false), want = phase === "results" || !!o.ghost || phase === "debate" && !o.hush && !o.out; check(`${phase}, ${who}: ${want ? "can write" : "the box rests"}`, open === want);
  if (!open){ const [a, b] = g.rests({}, { phase, count: 2 }); check(`${phase}, ${who}: the box says so in a few words and gives the reason, English and Korean`, T(a).length === 2 && T(a)[0].length <= 30 && T(b).length === 2, [a, b]); } }
check("the words never ask for a role", !/reveal\.role|myReveal|impostorId/.test(src));
check("a press on the resting box or on Send always answers", /\$\("impChatRest"\)\.addEventListener\("click", impChatRestTap\)/.test(html) && /if \(!room \|\| impChatRestTap\(\)\) return;/.test(html) && !/impChatSendBtn"\)\.disabled/.test(html));
console.log(`check-v2-chatbox: ${pass} passed, ${fail} failed`); process.exit(fail ? 1 : 0);
