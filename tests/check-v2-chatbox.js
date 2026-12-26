// check-v2-chatbox.js — Impostor's chat box stands in its place in every moment of a round. The owner, 26 Dec 2026: "the lobby chat
// disappeared. how can we prevent that for next time?", "I think we can keep the chatbox at all times". tests/kept.mjs looks for it in a browser.
const fs = require("fs"), path = require("path"), read = f => fs.readFileSync(path.join(__dirname, "..", f), "utf8");
let pass = 0, fail = 0; const check = (n, ok, x) => { ok ? pass++ : fail++; console.log((ok ? "PASS  " : "FAIL  ") + n + (ok || x === undefined ? "" : " " + JSON.stringify(x))); };
const html = read("impostor.html"), app = read("app-common.js"), css = ["impostor-ui.css", "impostor-cine.css", "game-surface.css", "app.css", "lobby.css"].map(read).join("\n").replace(/\/\*[\s\S]*?\*\//g, "");
const hides = [...css.matchAll(/([^{}]*)\{([^{}]*)\}/g)].filter(m => /display:\s*none|visibility:\s*hidden/.test(m[2]) && /\.chat-row(?![^,]*>\s*(input|button))|#impChatSendBtn|\.chat-wrap\.is-resting(?!\s+\.chat-row\s*>\s*input\s*$)/.test(m[1])).map(m => m[1].trim());
check("no style hides the typing row, Send or the resting chat", !hides.length, hides);
const cut = (a, b) => html.slice(html.indexOf(a), html.indexOf(b)), S = "const IMP_CHAT_QUIET", src = cut(S, "function impChatSay(key)");
check("one place says who can write, and no moment is quiet (the owner: \"Can chat in all of those\")", (html.match(/IMP_CHAT_QUIET/g) || []).length === 4 && /const IMP_CHAT_QUIET = \{\};/.test(html));
const F = new Function("impState", "impIsOut", "impGhostTalks", "impSilenced", "impByWhom", src + "; return { open: impChatOpen, rests: impChatRests };"), at = o => F({ playerId: "me" }, () => !!o.out, () => !!o.ghost, () => !!o.hush, (i, a, b) => i.count === 1 ? b : a);
const T = k => (new RegExp('"' + k.replace(/\./g, "\\.") + '":\\s*\\{ en: "([^"]+)", ko: "([^"]+)"').exec(app) || []).slice(1);
for (const phase of ["night", "reveal", "clues", "debate", "vote", "steal", "results"]) for (const [who, o] of [["a player", {}], ["the silenced one", { hush: 1 }], ["just out", { out: 1 }], ["out, their chat ready", { out: 1, ghost: 1 }]]){
  const g = at(o), open = g.open({}, { phase, count: 2 }, false), want = phase === "results" || !!o.ghost || !o.hush && !o.out; check(`${phase}, ${who}: ${want ? "can write" : "the box rests"}`, open === want);
  if (!open){ const [a, b] = g.rests({}, { phase, count: 2 }); check(`${phase}, ${who}: the box says so in a few words and gives the reason, English and Korean`, T(a).length === 2 && T(a)[0].length <= 30 && T(b).length === 2, [a, b]); } }
{ // the words on the board: all or none, so a refusal tells an impostor nothing
  const vm = require("vm"), ctx = { console, Math, window: {} }; vm.createContext(ctx); vm.runInContext(read("impostor-bank.js") + "\n;this.BANK = window.IMPOSTOR_BANK;", ctx);
  const cats = ctx.BANK.categories, by = {}; for (const c of cats) for (const w of c.words) by[w.w] = [w.w, w.ko].filter(Boolean);
  vm.runInContext("function impGhostTalks(r){ return !!r.ghost; } function impWordFormsOf(w){ return BY[w] || [w]; }\n" + cut("function impNorm(s){", "// The tokens of the word that a clue may not touch") + cut("function impChatNamesWord", "function impRenderChatGate") + ";this.names = impChatNamesWord;", Object.assign(ctx, { BY: by }));
  const room = (grid, x) => Object.assign({ status: "playing", imp: { phase: "clues", grid } }, x), all = cats.flatMap(c => c.words.map(w => w.w)); let missed = [], over = [];
  for (const c of cats){ const g = c.words.map(w => w.w); for (const w of g) for (const f of by[w]) for (const t of [f, f.toUpperCase() + "!", "I think it's " + f + ", no?", f + " 같아요"]) if (!/^(the )?amen!?$/i.test(t) && t !== "아멘" && t !== "아멘!" && !ctx.names(room(g), t)) missed.push(t); }
  check("every word on the board is refused, the secret one like all the others, in both languages", !missed.length, missed.slice(0, 6));
  for (const t of ["Hello everyone!", "Amen!", "아멘", "아멘 아멘!", "I trust Joel", "Joel's clue is odd", "누가 수상해요?", "저는 아니에요", "Your clue is too easy", "good one haha", "Why did you write that?", "단서가 이상해요", "저도 그렇게 생각해요", "vote for Hannah", "잘했어요!"]) if (ctx.names(room(all), t)) over.push(t);
  check("what people simply say goes through, with every word of the game on the board", !over.length, over);
  check("in the results, in the lobby and among those who are out every word is free", !ctx.names(room(all, { imp: { phase: "results", grid: all } }), all[0]) && !ctx.names(room(all, { status: "lobby" }), all[0]) && !ctx.names(room(all, { ghost: 1 }), all[0]));
  const fn = cut("function impChatNamesWord", "function impRenderChatGate"); check("the refusal never looks at a role or at the secret word, and says the same to everybody", !/role|myReveal|deal|secret\b.*=/.test(fn.replace(/\/\/[^\n]*/g, "")) && T("imp.chatWord").length === 2 && !/secret|impostor|비밀|임포스터/i.test(T("imp.chatWord").join())); }
check("the words never ask for a role", !/reveal\.role|myReveal|impostorId/.test(src));
check("a press on the resting box or on Send always answers", /\$\("impChatRest"\)\.addEventListener\("click", impChatRestTap\)/.test(html) && /if \(!room \|\| impChatRestTap\(\)\) return;/.test(html) && !/impChatSendBtn"\)\.disabled/.test(html));
console.log(`check-v2-chatbox: ${pass} passed, ${fail} failed`); process.exit(fail ? 1 : 0);
