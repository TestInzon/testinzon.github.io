// check-v21002 — the lobby keeps its players, score and chat after a round
// (v2.100.2). Runs the page's own stage code on a small made-up page, on a
// phone and a desktop, with and without reduced motion.
// Fails if: after a round any of the three is missing from the lobby, out of
// order, or not where a round needs it.
// node tests/check-v21002.js
const fs = require("fs"), path = require("path"), vm = require("vm");
const html = fs.readFileSync(path.join(__dirname, "..", "impostor.html"), "utf8");
let pass = 0, fail = 0;
function check(n, ok){ if (ok) pass++; else { fail++; console.log("FAIL  " + n); } }
const cut = (a, b) => html.slice(html.indexOf(a), html.indexOf(b));
const code = cut("const impStage = {", "function impReducedMotion(") + cut("function impDeriveStage(", "function impSyncStageChrome(");
function page(desktop, still){
  const byId = {}, q = [];
  const node = (id, kids) => {
    const cls = new Set(), n = { id, childNodes: [], parentNode: null, style: {}, hidden: false, attrs: {},
      closest(s){ let p = n; while (p && "#" + p.id !== s) p = p.parentNode; return p; },
      classList: { add: c => cls.add(c), remove: c => cls.delete(c), contains: c => cls.has(c) },
      setAttribute(k, v){ n.attrs[k] = v; }, getAttribute: k => n.attrs[k],
      appendChild(k){ return n.insertBefore(k, null); },
      insertBefore(k, ref){ if (k.parentNode) k.parentNode.childNodes.splice(k.parentNode.childNodes.indexOf(k), 1); const at = ref ? n.childNodes.indexOf(ref) : n.childNodes.length; n.childNodes.splice(at, 0, k); k.parentNode = n; return k; },
      get nextSibling(){ const a = n.parentNode.childNodes; return a[a.indexOf(n) + 1] || null; },
      get offsetParent(){ let p = n; while (p){ if (p.hidden || p.id === "impStageStore") return null; p = p.parentNode; } return {}; },
      get offsetWidth(){ return 1; }, getBoundingClientRect: () => ({ left: 0, top: 0, width: 10, height: 10 }) };
    (kids || []).forEach(k => n.appendChild(k)); return byId[id] = n;
  };
  node("stageRoot", [ node("stageMain", []), node("impStageStore", [ node("impSetupPanel"),
    node("lobbyPanel", ["playersAnchor", "mpPlayerList", "startBox", "sessionBoardAnchor", "sessionBoardWrap", "chatAnchor", "chatWrap", "end"].map(i => node(i))),
    node("impRoundPanel", [node("impChatInline")]) ]),
    node("impRail", ["impRailPlayersSlot", "impRailSessionSlot", "impRailChatSlot"].map(i => node(i))),
    node("impSheet", ["impSheetPlayersSlot", "impSheetChatSlot"].map(i => node(i))) ]);
  const ctx = vm.createContext({ console, window: { scrollY: 0, scrollTo(){} }, $: i => byId[i] || null, RRG: {}, impState: { room: null },
    impReducedMotion: () => still, impIsDesktop: () => desktop, requestAnimationFrame: f => f(), setTimeout: f => q.push(f),
    impSyncStageChrome: d => { byId.impRail.hidden = !(d.stage === "round" && desktop); byId.impSheet.hidden = true; }, impDebateBoost(){}, impSheetSet(){}, impWatching: () => false, impIsOut: () => false, impDayKey: r => r.round + ".1" });
  vm.runInContext(code + "\nthis.go = function(room){ impState.room = room; impApplyStage(); };", ctx);
  return { byId, go(room){ ctx.go(room); while (q.length) q.shift()(); } };
}
const ORDER = ["playersAnchor", "mpPlayerList", "startBox", "sessionBoardAnchor", "sessionBoardWrap", "chatAnchor", "chatWrap", "end"];
const R = phase => ({ status: "playing", round: 1, imp: { phase } });
for (const desktop of [false, true]) for (const still of [false, true]){
  const L = (desktop ? "desktop" : "phone") + (still ? ", reduced motion" : "") + ": ", p = page(desktop, still);
  // since v2.141.0 a phone's lobby chat is behind its button
  const lobby = () => p.byId.lobbyPanel.childNodes.map(n => n.id).join() === ORDER.filter(i => desktop || i !== "chatWrap").join() &&
    p.byId.impRoundPanel.parentNode.id !== "stageMain" && (desktop || p.byId.chatWrap.parentNode.id === "impSheetChatSlot") && p.byId.lobbyPanel.parentNode.id === "stageMain";
  p.go(null); p.go({ status: "lobby" }); check(L + "a new lobby has everything in place", lobby());
  for (let round = 1; round <= 2; round++){
    p.go(R("clues"));
    check(L + "round " + round + ": players and chat travel", p.byId.mpPlayerList.parentNode.id === (desktop ? "impRailPlayersSlot" : "impSheetPlayersSlot") && p.byId.chatWrap.parentNode.id === (desktop ? "impRailChatSlot" : "impSheetChatSlot"));
    ["debate", "vote", "steal", "results"].forEach(x => p.go(R(x)));
    p.go({ status: "lobby" });
    check(L + "after round " + round + " the lobby has its players, score and chat, in order", lobby());
  }
  p.go(R("vote")); p.go({ status: "lobby" }); check(L + "a round ended early too", lobby());
}
// v2.101.1: the last guess is one screen that says things once.
const css = fs.readFileSync(path.join(__dirname, "..", "app.css"), "utf8"), app = fs.readFileSync(path.join(__dirname, "..", "app-common.js"), "utf8");
check("the caught impostor sees the words once", /toggle\("imp-guessing", guessing\)/.test(html) && /imp-guessing > :is\(#impCategoryLine, #impTopic\), #impRoundArea\.imp-guessing > #impGrid\{ display:none; \}/.test(css));
check("no secret card once the impostor is known", /phase === "steal" \|\| impWatching\(room, impState\.playerId\)\)\{ box\.classList\.add\("hidden"\)/.test(html));
check("caught is said once, in the title", !/imp\.caughtH/.test(html + app) && !/"imp\.steal(SelfPre|Other)":[^\n]*(aught|잡혔)/.test(app));
check("nothing slides a title under the corner menu: in a round the page moves by hand only (v2.526.0)", !/scrollIntoView/.test(html.slice(html.indexOf("function impFocusPhase"), html.indexOf("function impRenderReveal("))));
console.log("check-v21002: " + pass + "/" + (pass + fail));
process.exit(fail ? 1 : 0);
