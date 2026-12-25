// check-v23550 — a friend's link (the owner, 26 Dec 2026: "a direct link to the user's page
// where they can press add friend (but if they dont have account brings them to sign up page)").
// Fails if: the link carries more than the code or points at another site; the invite is lost on
// one of the ways of signing in; the page names anybody before sign-in; Copy comes back without
// the choice; an old link can't be ended; many requests at once fill the page or the phone.
const fs = require("fs"), path = require("path"), vm = require("vm"), root = path.join(__dirname, "..");
const read = f => fs.readFileSync(path.join(root, f), "utf8");
let pass = 0, fail = 0; const check = (n, ok) => { if (ok) pass++; else { fail++; console.log("FAIL  " + n); } };
const js = read("friend-link.js"), app = read("app-common.js"), index = read("index.html"), add = read("add.html"), fr = read("friends.html"), mailed = read("emailed.html");

// ── the invite, kept ──
const store = init => { const m = new Map(Object.entries(init || {})); return { m, getItem: k => m.has(k) ? m.get(k) : null, setItem: (k, v) => m.set(k, String(v)), removeItem: k => m.delete(k) }; };
const load = (href, ls, now) => { const u = new URL(href), w = { location: { href, search: u.search }, localStorage: ls }; w.window = w;
  const D = class extends Date { static now(){ return now || 1e12; } }; const c = vm.createContext(Object.assign(w, { URL, URLSearchParams, Date: D, document: { addEventListener(){} }, navigator: {} })); vm.runInContext(js, c); return w.TPFriendLink; };
const T = "https://testinzon.github.io/", ls = store();
let L = load(T + "friends.html", store());
check("the link: this site, the page, the code and nothing else", L.url("ABC234") === T + "add.html?f=ABC234" && load("https://13pages.github.io/profile.html#edit", store()).url("ABC234") === "https://13pages.github.io/add.html?f=ABC234");
check("nobody invited: Home, and the plain sign-in page", L.next() === "home.html" && L.signIn("create") === "index.html" && !L.waiting());
L = load(T + "add.html?f=abc234&fbclid=x", ls);
check("opened: known, also in small letters and with what a chat app adds", L.here() === "ABC234" && L.next() === "add.html?f=ABC234");
check("the way in has it in its address", L.signIn("create") === "index.html?f=ABC234&do=create" && L.signIn("") === "index.html?f=ABC234");
check("kept on the device for the next page", load(T + "index.html", ls).next() === "add.html?f=ABC234");
check("for a week, then forgotten", load(T, ls, 1e12 + 6 * 864e5).waiting() === "ABC234" && load(T, ls, 1e12 + 8 * 864e5).waiting() === "" && !ls.m.size);
ls.setItem("tp_friend_invite", "{nonsense"); check("nonsense on the device does no harm", load(T, ls).next() === "home.html");
check("nor in the address", ["ab", "ABC23", "ABC2345", "ABC-34", "javascript:1", "%3Cb%3E"].every(x => load(T + "add.html?f=" + x, store()).waiting() === ""));
const no = { getItem(){ throw 1; }, setItem(){ throw 1; }, removeItem(){ throw 1; } }; check("a browser that stores nothing still has the address", load(T + "add.html?f=ABC234", no).next() === "add.html?f=ABC234");

// ── every way in leads back ──
check("sign-in page: the invite is taken before the first script that may leave", index.indexOf('src="friend-link.js') > 0 && index.indexOf('src="friend-link.js') < index.indexOf("Pre-paint routing"));
check("signed in, by whichever way: to the friend", /RRG\.finishAdd\(\)\.then\(function\(\)\{ rrgGo\(TPFriendLink\.next\(\)\); \}\)/.test(index));
check("a new account's last button too, a guest's not", /rrgGo\(flow\.mode === "guest" \? "home\.html" : TPFriendLink\.next\(\)\)/.test(index));
check("the form asked for opens at once", /\[\?&\]do=\(create\|signin\)/.test(index) && (index.match(/firstStep\(\)/g) || []).length === 3);
check("Sign in on any page takes it along", /RRG\.goSignIn = function\(how\)[\s\S]{0,600}TPFriendLink\.signIn\(how\)/.test(app));
check("so does the email for a new password, to its last page", /TPFriendLink\.waiting\(\) : ""/.test(app) && /\(f \? "&f=" \+ f : ""\)/.test(app) && /index\.html\?pw=new" \+ \(\/\^\[A-Z2-9\]\{6\}\$\//.test(mailed));
check("used up once somebody signed in sees it", /TPFriendLink\.clear\(\)/.test(add) && add.indexOf("TPFriendLink.clear()") > add.indexOf("RRG.profileComplete()"));

// ── the page ──
check("before sign-in it asks the database nothing and names nobody", /if \(!RRG\.user\)\{[^\n]*show\(CODE \? "invited" : "gone"\)/.test(add) && !/add\.name|theirs\(\)/.test(add.slice(add.indexOf("invited: function"), add.indexOf("ask: function"))));
const views = ["wait", "invited", "ask", '"in"', "out", "friends", "self", "gone", "away"]; check("every state has its words", views.every(v => new RegExp("\\n  " + v + ": function").test(add)));
check("names are written as text, never as code", /\$\("flH"\)\.textContent/.test(add) && /\$\("flSub"\)\.textContent/.test(add));
check("what a chat app shows names nobody", /og:title" content="A friend invited you[^"]*[가-힣]/.test(add) && /name="robots" content="noindex"/.test(add));
check("the five barred avatars aren't there", !/chick|eagle|lion|sheep|tiger/.test(add + js));
check("one tap accepts when they asked first", /Cross-request rule[\s\S]{0,300}acceptFriendRequest\(friendUid\)/.test(app));

// ── sharing ──
["friends.html", "profile.html", "index.html"].forEach(f => check(f + ": Share opens the sheet", /data-friend-share data-i18n="fl\.share"/.test(read(f)) && /src="friend-link\.js/.test(read(f)) && /friend-link\.css/.test(read(f))));
check("no bare Copy of the code is left", !/data-i18n="home\.copy"/.test(fr + read("profile.html")));
check("the sheet offers both, and a phone its own menu", /btn\("link"/.test(js) && /btn\("code"/.test(js) && /navigator\.share\(\{/.test(js) && /pointer: coarse/.test(js));
check("it comes and goes like every sheet, the phone's back closes it", /className = "peek-overlay fl-sheet"/.test(js) && /TPSoft\.fill/.test(js) && /"#flSheet", "#flClose"/.test(read("soft.js")));
const renew = app.slice(app.indexOf("RRG.renewFriendCode ="), app.indexOf("RRG.renewFriendCode =") + 900);
check("a new link ends the old one, in one change, and takes nothing else", /updates\["friendCodes\/" \+ old\] = null/.test(renew) && /profile\/friendCode"\] = code/.test(renew) && !/friends\//.test(renew.replace("friendCodes/", "")));

// ── a link in a big group ──
check("a few rows, the rest on a press", /const REQ_FEW = 5/.test(fr) && /inIds\.slice\(0, REQ_FEW\)/.test(fr) && /declineAllFriendRequests\(\)/.test(fr));
const many = new Function("Date", "notifySeen", /function rrgNotifyMany\(\)\{[\s\S]*?\n\}/.exec(app)[0] + "; return rrgNotifyMany;"); let at = 0; const m = many({ now: () => at }, {});
check("three pop-ups in ten minutes, then one for all", [0, 1, 2, 3, 4].map(i => (at = i * 1000, m())).join() === "false,false,false,true,true" && (at = 7e5, m()) === false);
check("the same in Origin", /fr:many/.test(read("origin.html")) && /"notify\.manyRequests"/.test(read("origin.html")));

// ── the database lets it through as it stands ──
const R = JSON.parse(read("database.rules.json")).rules;
check("a name and a character: signed-in people only", R.users.$uid.profile.username[".read"] === "auth != null" && R.users.$uid.profile.avatarId[".read"] === "auth != null" && R.friendCodes.$code[".read"] === "auth != null");
check("only accounts can ask", /!== 'anonymous'/.test(R.users.$uid.friendRequests.in.$other[".write"]));

// ── both languages ──
const S = [...app.matchAll(/"((?:fl|add)\.\w+)":\s*\{ en: "([^"]+)", ko: "([^"]+)" \}/g)]; check("the words, in English and Korean", S.length >= 38 && S.every(x => /[가-힣]/.test(x[3]) && !/[가-힣]/.test(x[2])));
const used = new Set([...(js + add + index + fr + read("profile.html")).matchAll(/["'](fl|add)\.(\w+)["']/g)].map(x => x[1] + "." + x[2]).filter(k => k !== "add.html")); check("each is there: " + [...used].filter(k => !S.some(x => x[1] === k)), [...used].every(k => S.some(x => x[1] === k)));
console.log("check-v23550: " + pass + "/" + (pass + fail)); process.exit(fail ? 1 : 0);
