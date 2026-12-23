// check-v2468 — the Messages page is offline (v2.46.8): its address sends you
// to Home before anything loads. node tests/check-v2468.js
const fs = require("fs"), path = require("path");
const h = fs.readFileSync(path.join(__dirname, "..", "messages.html"), "utf8");
let pass = 0, fail = 0;
function check(n, ok){ if (ok) pass++; else { fail++; console.log("FAIL  " + n); } }
const head = h.slice(0, h.indexOf("</head>"));
const redirect = head.indexOf('window.location.replace("home.html")');
check("redirects to Home with a script", redirect > -1);
check("and with a meta refresh, for no-script browsers", /<meta http-equiv="refresh" content="0; url=home\.html">/.test(head));
const first = s => { const i = head.indexOf(s); return i < 0 ? Infinity : i; };
check("the redirect runs before any stylesheet or script loads", redirect < first("<link") && redirect < first("<script src"));
check("kept out of search results", /<meta name="robots" content="noindex">/.test(head));
check("no live page links to it", ["index.html","home.html","friends.html","profile.html","settings.html","origin.html","fast-victorious.html","stamp.html"]
  .every(p => !/href="messages\.html/.test(fs.readFileSync(path.join(__dirname, "..", p), "utf8"))));
console.log("check-v2468: " + pass + "/" + (pass + fail));
process.exit(fail ? 1 : 0);
