// check-v21090 — a page may load and call only the places it needs (v2.109.0).
// Every page carries one identical Content-Security-Policy line, right after
// the clean-start snippet. Fails if a page lacks it, if a script, style, font
// or call goes to a site the line does not name, or if an HTML attribute runs
// code (onclick="…"), which the line blocks: use addEventListener.
// Adding an outside service? Put its host in the line, the same in every page.
// ("&#42;" is a "*": written out it would open a comment for the other checks.)
// node tests/check-v21090.js
const fs = require("fs"), path = require("path"), root = path.join(__dirname, "..");
const read = f => fs.readFileSync(path.join(root, f), "utf8");
let pass = 0, fail = 0;
const check = (n, ok) => { ok ? pass++ : (fail++, console.log("FAIL  " + n)); };
const all = fs.readdirSync(root), pages = all.filter(f => /\.html$/.test(f)), code = pages.concat(all.filter(f => /\.(js|css)$/.test(f)));
const line = s => (s.match(/<\/script>\n<meta http-equiv="Content-Security-Policy" content="([^"]+)">/) || [])[1] || "";
const csp = line(read("home.html"));
pages.forEach(f => check(f + ": the same policy line, straight after the first script", !!csp && line(read(f)) === csp && read(f).split("Content-Security-Policy").length === 2 && read(f).indexOf("</script>") === read(f).indexOf("</script>\n<meta http-equiv")));
const d = {}; csp.replace(/&#42;/g, "*").split("; ").forEach(p => { const w = p.split(" "); d[w[0]] = w.slice(1); });
check("anything not named is this site only", (d["default-src"] || []).join() === "'self'" && (d["object-src"] || []).join() === "'none'" && (d["base-uri"] || []).join() === "'self'" && (d["form-action"] || []).join() === "'self'");
check("no code in attributes, no eval, no wide-open entry", (d["script-src-attr"] || []).join() === "'none'" && !/unsafe-eval| \*( |;|$)| https?:( |;|$)/.test(csp));
const allowed = (kind, host) => (d[kind] || []).some(s => { const h = s.replace(/^\w+:\/\//, ""); return h === host || (h[0] === "*" && host.endsWith(h.slice(1))); });
const need = (re, kind) => code.forEach(f => { let m; const s = read(f); while ((m = re.exec(s))) check(f + ": " + m[1] + " is named under " + kind, allowed(kind, m[1])); });
need(/(?:<script[^>]*src=|\.src = |from |import\()["']https:\/\/([^/"']+)/g, "script-src");
need(/<link[^>]*href="https:\/\/([^/"]+)[^"]*"[^>]*rel="stylesheet"/g, "style-src");
need(/fetch\(["']https:\/\/([^/"']+)/g, "connect-src");
["thirteen-pages-project-default-rtdb.firebaseio.com", "identitytoolkit.googleapis.com", "securetoken.googleapis.com"].forEach(h => check("accounts and rooms: " + h, allowed("connect-src", h)));
check("the sign-in window's helper frame", allowed("frame-src", (read("firebase-config.js").match(/authDomain: "([^"]+)"/) || [])[1]) && allowed("script-src", "apis.google.com"));
code.filter(f => !/^translations-/.test(f)).forEach(f => check(f + ": no code in HTML attributes", !/<[a-z][^<>]*\son[a-z]+=\\?["']/i.test(read(f).replace(/<!--[\s\S]*?-->/g, ""))));
check("the 3D race's library comes from this site", !/https?:\/\//.test((read("race3d.js").match(/^import .*$/gm) || ["http://"]).join()) && fs.existsSync(path.join(root, "vendor/three-LICENSE")));
console.log((fail ? "FAILED" : "OK") + " check-v21090: " + pass + " passed, " + fail + " failed"); process.exit(fail ? 1 : 0);
