// check-v2644 — the second live walk of the rebuilt lobby (Stamp's
// lobby, the player menu, chat lines).
// Fails if: the player menu's head names Host / Co-host in English
// only (it ignored Korean), its buttons carry emoji instead of drawn
// icons, the lobby chat title or the music button use emoji as their
// label, or a chat event line is stored as fixed text without its key
// (the host-handover line kept the writer's language for everyone).
// node tests/check-v2644.js
const fs = require("fs"), path = require("path"), vm = require("vm");
const read = f => fs.readFileSync(path.join(__dirname, "..", f), "utf8");
let pass = 0, fail = 0;
function check(n, ok){ if (ok) pass++; else { fail++; console.log("FAIL  " + n); } }
const EMOJI = /[\u{1F300}-\u{1FAFF}\u{2600}-\u{27BF}\u{2B50}\u{2B55}]/u;
for (const p of ["fast-victorious.html", "stamp.html"]){
  const s = read(p);
  check(p + ": menu head role uses the shared badge (reader's language)", /const role = target\.isBot \? "" : TPLobby\.badgeHTML\(target\);/.test(s) && !/" 👑 Host"/.test(s));
  check(p + ": menu buttons come from TPLobby.menuButtonHTML", /return (a === "moveTeam" && TPTeams\.count\(room\) > 2 \? TPTeams\.moveHTML\(room, playerId\) : )?TPLobby\.menuButtonHTML\(a, labels\[a\]\);/.test(s));
  const title = (s.match(/<div class="chat-title[^"]*" data-i18n="sd\.lobbyChat">[^<]*<\/div>/) || [""])[0];
  check(p + ": lobby chat title has a drawn icon and no emoji", /lv3-ic-chat/.test(title) && !EMOJI.test(title));
  for (const id of ["mpMuteBtn", "roundMuteBtn"]){
    const b = (s.match(new RegExp('<button[^>]*id="' + id + '"[^>]*>[^<]*</button>')) || [""])[0];
    check(p + ": " + id + " is a drawn speaker, not an emoji", /lv3-ic-sound/.test(b) && !EMOJI.test(b));
  }
  check(p + ": the mute sync swaps icon classes, not emoji text", /RRG\.soundPaint\(\)/.test(s) && /classList\.toggle\("lv3-ic-mute", off\)/.test(read("app-common.js")) && !/"🔇"/.test(s));
  // every chat event written straight to the room carries its key
  const pushes = s.match(/push\(\{ kind: "event", [^\n]*/g) || [];
  check(p + ": " + pushes.length + " direct chat event writes all carry a key", pushes.length > 0 && pushes.every(l => /key: /.test(l)));
  const cp = s.match(/chatPush\(\{ kind: "event", [^\n]*/g) || [];
  check(p + ": untyped chatPushEvent is no longer called", !/[^n] chatPushEvent\(|[;{(]\s*chatPushEvent\(/.test(s.replace(/function chatPushEvent\(/, "")));
}
const ac = read("app-common.js");
for (const k of ["sd.lobbyChat", "sd.copyInvite"]){
  const line = (ac.match(new RegExp('"' + k.replace(".", "\\.") + '":[^\\n]*')) || [""])[0];
  check(k + " has no emoji in English or Korean", line && !EMOJI.test(line) && /ko: "/.test(line));
}
check("impostor menu head names the host in the reader's language", /TPLobby\.badgeHTML\(target\)/.test(read("impostor.html")) && /sd\.lv\.host/.test(read("lobby.js")) && !/" 👑 Host"/.test(read("impostor.html")));
// run lobby.js: menu buttons drop the label's emoji and carry the icon
const ctx = { window: {}, document: { getElementById: () => null, addEventListener(){} , querySelectorAll: () => [] }, RRG: { t: k => k } };
ctx.window = ctx; vm.createContext(ctx);
try { vm.runInContext(read("lobby.js"), ctx); } catch (e) { console.log("lobby.js threw: " + e.message); }
const L = ctx.TPLobby || {};
check("lobby.js exports menuButtonHTML", typeof L.menuButtonHTML === "function");
if (typeof L.menuButtonHTML === "function"){
  const cases = [["viewProfile", "👤 View profile", "lv3-ic-user", "View profile"], ["removePlayer", "🚪 방에서 내보내기", "lv3-ic-door", "방에서 내보내기"],
    ["promoteHost", "👑 Promote to Host", "lv3-ic-crown", "Promote to Host"], ["makeCoHost", "⭐ 공동 호스트로", "lv3-ic-star", "공동 호스트로"], ["sendFriendRequest", "📨 Send request", "lv3-ic-userplus", "Send request"]];
  for (const [a, lab, ic, text] of cases){
    const h = L.menuButtonHTML(a, lab);
    check("menu button " + a + " -> " + ic + ", text '" + text + "'", h.includes(ic) && h.includes(">" + text + "</button>") && !EMOJI.test(h) && h.includes('data-menu-action="' + a + '"'));
  }
}
const css = read("lobby.css");
for (const c of ["chat", "user", "crown", "star", "sound", "mute"])
  check("lobby.css defines .lv3-ic-" + c, new RegExp("\\.lv3-ic-" + c + "\\{ --lv3-i:var\\(--lv3-i-" + c + "\\); \\}").test(css) && new RegExp("--lv3-i-" + c + ":url\\(").test(css));
console.log("check-v2644: " + pass + "/" + (pass + fail));
process.exit(fail ? 1 : 0);
