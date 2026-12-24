// check-v2468 — private messages are gone (v2.105.0; they were offline since
// v2.46.8). Fails if the page, its code, its database paths or its words come
// back, or if friends, requests and game invites lose the listeners they
// shared with it. node tests/check-v2468.js
const fs = require("fs"), path = require("path"), root = path.join(__dirname, "..");
const read = f => fs.readFileSync(path.join(root, f), "utf8");
let pass = 0, fail = 0;
function check(n, ok){ if (ok) pass++; else { fail++; console.log("FAIL  " + n); } }
check("messages.html is gone", !fs.existsSync(path.join(root, "messages.html")));
const files = fs.readdirSync(root).filter(f => /\.(js|html|css)$/.test(f) && !/^translations/.test(f));
files.forEach(f => {
  const t = read(f);
  check(f + ": no private-message path, page or code",
    !/dms\/|dmIndex|messages\.html"|\bdm(Send|Attach|Detach|Metas|Refs|ConvKey|IsFriend|MarkRead)\b|rrgDm[A-Z]|showMsgBadge|tp_msg_badge|\.dm-[a-z]/.test(t));
});
const app = read("app-common.js"), org = read("origin.html");
check("no words left for it (EN + KO)", !/"(dm\.\w+|msg\.(?!send")\w+|set\.(messagesH|msgNote|msgBadge\w+|badgeO\w+))":/.test(app));
check("the lobby chat keeps its Send button, both languages", /"msg\.send":\s*\{ en: "Send", ko: "보내기" \}/.test(app));
["friends", "invites", "friendRequests"].forEach(n => check("hub still listens to " + n, app.indexOf('rrgListen(db.ref("users/" + uid + "/' + n + '")') > -1));
const at = org.slice(org.indexOf("function badgesAttach"), org.indexOf("function badgesDetach"));
check("Origin still attaches requests, invites and the pop-up choice", /friendReqAttach\(\)/.test(at) && /invitesAttach\(\)/.test(at) && /deviceNotifications/.test(at));
check("Origin attaches on sign-in and drops on sign-out", /badgesAttach\(\);/.test(org) && (org.match(/badgesDetach\(\)/g) || []).length === 2);
console.log("check-v2468: " + pass + "/" + (pass + fail));
process.exit(fail ? 1 : 0);
