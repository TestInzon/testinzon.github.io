// check-v21460 — Korean words on the comic buttons can be read (v2.146.0).
const fs = require("fs"), path = require("path"), css = fs.readFileSync(path.join(__dirname, "..", "comic.css"), "utf8");
const ok = /html\[lang\^="ko"\] body\{ font-synthesis-weight:none; \}/.test(css) && /html\[lang\^="ko"\] button\.primary[^}]*font-synthesis:none/.test(css);
console.log(ok ? "check-v21460: 1/1" : "FAIL the Korean display face is thickened by the browser again");
process.exit(ok ? 0 : 1);
