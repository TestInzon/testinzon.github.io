// check-v2790 — Friends online (v2.79.0, the owner 23 Dec 2026): a Home row
// under the Today card and a count beside the player's picture that
// opens the same list. Fails if: a friend on Appear offline (or hidden)
// can be listed; Away/Busy friends are dropped or lose their colour;
// the top-bar count shows with nobody online; a tap does not open the
// friend's profile (which carries Invite to a game); a string lacks
// Korean; the panel is not right under the Today card.
// node tests/check-v2790.js
const fs = require("fs"), path = require("path"), vm = require("vm");
const root = path.join(__dirname, "..");
const read = f => fs.readFileSync(path.join(root, f), "utf8");
let pass = 0, fail = 0;
function check(n, ok){ if (ok) pass++; else { fail++; console.log("FAIL  " + n); } }
const el = () => ({ style:{}, classList:{ add(){}, remove(){}, toggle(){}, contains(){ return false; } }, setAttribute(){}, getAttribute(){ return null; },
  addEventListener(){}, appendChild(){}, querySelector(){ return null; }, querySelectorAll(){ return []; }, innerHTML:"", textContent:"" });
const doc = { documentElement: el(), body: el(), head: el(), getElementById(){ return null; }, querySelector(){ return null; }, querySelectorAll(){ return []; },
  createElement(){ return el(); }, addEventListener(){}, readyState: "loading", fonts: null, cookie: "", hidden: false };
const store = {};
const ctx = { console: { log(){}, warn(){}, error(){} }, setTimeout: () => 0, clearTimeout(){}, setInterval: () => 0, clearInterval(){}, Date, Math, JSON, Promise, URLSearchParams,
  localStorage: { getItem: k => store[k] ?? null, setItem: (k, v) => { store[k] = String(v); }, removeItem(){} },
  sessionStorage: { getItem: () => null, setItem(){}, removeItem(){} }, navigator: { language: "en" },
  location: { search: "", href: "https://testinzon.github.io/home.html", pathname: "/home.html", hostname: "testinzon.github.io" },
  document: doc, matchMedia: () => ({ matches: false, addEventListener(){} }), requestAnimationFrame: () => 0, CustomEvent: function(){}, addEventListener(){}, innerWidth: 1280 };
ctx.window = ctx; vm.createContext(ctx);
for (const f of ["icons.js", "firebase-config.js", "status.js", "app-common.js"]) vm.runInContext(read(f), ctx, { filename: f });
const run = c => vm.runInContext(c, ctx);
// Five friends: available, away (chosen), busy, appear offline with live conns, hidden by the old switch.
run(`RRG.user = { uid: "me" };
RRG.friends = { a: {name:"Ann"}, b: {name:"Ben"}, c: {name:"Cal"}, d: {name:"Dee"}, e: {name:"Eve"}, f: {name:"Fay"} };
const live = (x) => ({ online: true, raw: Object.assign({ pv: 2, conns: { k: 1 } }, x) });
RRG.friendInfo = {
  a: { name: "Ann", presence: live({ status: "available" }) },
  b: { name: "Ben", presence: live({ status: "away" }) },
  c: { name: "Cal", presence: live({ status: "busy" }) },
  d: { name: "Dee", presence: live({ status: "offline" }) },
  e: { name: "Eve", showStatus: false, presence: live({ status: "available" }) },
  f: { name: "Fay", presence: { online: false, raw: { pv: 2 } } }
};`);
const list = run("RRG.onlineFriends().map(f => f.fuid + ':' + f.st).join(',')");
check("lists Available, Busy, Away in that order; never Appear offline, hidden or offline (" + list + ")", list === "a:available,c:busy,b:away");
const row = run('RRG.friendsOnlineHTML("row")');
check("each friend is a button that opens their profile", (row.match(/data-fo-uid=/g) || []).length === 3 && row.indexOf("Dee") < 0 && row.indexOf("Eve") < 0);
check("Away and Busy keep their colours on the picture", /pdot st-away/.test(row) && /pdot st-busy/.test(row) && /pdot on/.test(row));
const btn = run("rrgFriendsOnlineBtnHTML()");
check("top-bar count shows 3 with up to three faces", /id="tbFriendsBtn"/.test(btn) && /<span class="tbf-count" aria-hidden="true">3<\/span>/.test(btn) && (btn.match(/class="tbf-face"/g) || []).length === 3);
run(`RRG.friendInfo.a.presence = { online: false, raw: { pv: 2, status: "available" } }; RRG.friendInfo.b.presence = { online:false, raw:{pv:2} }; RRG.friendInfo.c.presence = { online:false, raw:{pv:2} };`);
check("top-bar count hidden when nobody is online", run("rrgFriendsOnlineBtnHTML()") === "");
const empty = run('RRG.friendsOnlineHTML("row")');
check("nobody online: a note and Invite a friend (to the Friends page)", /fo-empty/.test(empty) && /href="friends\.html"/.test(empty) && /Invite a friend/.test(empty));
run("RRG.friends = {}; RRG.friendInfo = {};");
check("no friends yet: Add a friend", /Add a friend/.test(run('RRG.friendsOnlineHTML("row")')));
run("RRG.user = null;");
check("signed out: nothing", run('RRG.friendsOnlineHTML("row")') === "" && run("rrgFriendsOnlineBtnHTML()") === "");
// Strings
const keys = ["fo.title", "fo.none", "fo.noFriends", "fo.invite", "fo.addFriend", "fo.all", "fo.btnLabel"];
const ko = keys.filter(k => { const ok = run(`(function(){ localStorage.setItem("tp_lang","ko"); return RRG.t(${JSON.stringify(k)}, {n:2}); })()`), en = run(`(function(){ localStorage.setItem("tp_lang","en"); return RRG.t(${JSON.stringify(k)}, {n:2}); })()`); return !ok || ok === en || /[a-z]{4,}/.test(ok.replace(/\{n\}/, "")); });
check("every Friends online string has Korean" + (ko.length ? " (" + ko.join(", ") + ")" : ""), !ko.length);
// Wiring
const app = read("app-common.js"), home = read("home.html");
check("a tap opens the friend's profile card (with Invite to a game)", /closest\("\[data-fo-uid\]"\)[\s\S]{0,200}RRG\.openFriendProfile\(item\.getAttribute\("data-fo-uid"\)\)/.test(app));
check("the top-bar count sits beside the picture", /rrgFriendsOnlineBtnHTML\(\) \+\s*\(hasId/.test(app));
check("Home: the panel comes right after the Today card", /id="todayPanel"[^\n]*\n\s*\n\s*<!-- v2\.79\.0[\s\S]{0,300}id="friendsOnlinePanel"/.test(home) && home.indexOf('id="friendsOnlinePanel"') < home.indexOf('id="studyPanel"'));
check("Home redraws the panel only when it changed", /if \(sig === foSig\) return;/.test(home) && /RRG\.langPref\(\) \+ "#"/.test(home));
check("opening one top-bar pop-over closes the other", /function rrgOpenFriendsOnline\(\)\{\s*if \(profilePanelOpen\) rrgCloseProfilePanel\(\);/.test(app) && /function rrgOpenProfilePanel\(\)\{\s*if \(rrgFoOpen\) rrgCloseFriendsOnline\(\);/.test(app));
check("styles in status.css (loaded on every page)", /\.tb-friends\{/.test(read("status.css")) && /\.fo-row\{/.test(read("status.css")));
console.log("check-v2790: " + (fail ? fail + " failed, " : "all ") + pass + " passed");
process.exit(fail ? 1 : 0);
