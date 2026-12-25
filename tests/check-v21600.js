// check-v21600 — the credits the site owes (v2.160.0, v2.162.0, v2.195.0). The voices: one
// quiet line at the foot of every page that can play one, and only there.
// Everything else: one quiet part, the last thing in Settings.
// Add music, voices, pictures or a Bible version that ask for a credit? Put it there.
const fs = require("fs"), path = require("path");
const root = path.join(__dirname, ".."), read = f => fs.readFileSync(path.join(root, f), "utf8");
let pass = 0, fail = 0;
function check(n, ok){ if (ok) pass++; else { fail++; console.log("FAIL " + n); } }
const app = read("app-common.js"), set = read("settings.html"), css = read("app.css");
const foot = (set.match(/<footer class="credits" id="siteCredits">[\s\S]*?<\/footer>/) || [""])[0];
check("Settings has its credits", !!foot);
check("they are the last thing on the page", !/<(div|section|main|p|h2|footer|button)\b/.test(set.slice(set.indexOf(foot) + foot.length).split("<script")[0]) && set.indexOf(foot) > set.lastIndexOf('class="panel"'));
const word = k => { const m = app.match(new RegExp('"credit\\.' + k + '":\\s*\\{\\s*en: "((?:[^"\\\\]|\\\\.)*)",\\s*ko: "((?:[^"\\\\]|\\\\.)*)"')); return m ? [JSON.parse('"' + m[1] + '"'), JSON.parse('"' + m[2] + '"')] : ["", ""]; };
for (const k of ["title", "music", "bible", "art"]){
  const [en, ko] = word(k);
  check(k + ": on the page, the same words as in the table", !!en && foot.includes('credit.' + k + '">' + en + "<"));
  check(k + ": in Korean too", /[가-힣]/.test(ko));
}
const both = (k, re) => word(k).every(s => re.test(s));
// A page plays a voice when its own code, or a script it loads, says a recorded line.
const pages = fs.readdirSync(root).filter(f => /\.html$/.test(f));
const talks = f => { const h = read(f), js = [...h.matchAll(/<script[^>]+src="([^":?]+\.js)/g)].map(m => m[1]).filter(n => n !== "sfx.js" && fs.existsSync(path.join(root, n)));
  return [h, ...js.map(read)].some(t => /TPSfx\.say\(|"nar-"/.test(t)); };
const loud = pages.filter(talks), line = '<footer class="voiced-by" data-i18n="credit.voiced">' + word("voiced")[0] + "</footer>";
check("the three games play recorded voices", ["fast-victorious.html", "impostor.html", "stamp.html"].every(f => loud.includes(f)));
check("every page that plays one names elevenlabs.io, in both languages", word("voiced").every(s => /elevenlabs\.io/.test(s)) && /[가-힣]/.test(word("voiced")[1]) && loud.every(f => read(f).includes(line)));
check("as the very last thing on the page", loud.every(f => !/<(div|section|p|button|footer)\b/.test(read(f).split(line)[1].split("<script")[0])));
check("and no page that plays none", pages.filter(f => !loud.includes(f)).every(f => !/voiced-by|elevenlabs/i.test(read(f))));
check("it is away in a match, and takes no tap", /body\.in-round \.voiced-by,\s*body:has\(#stageRoot:is\([^)]*\[data-stage="round"\][^{]*\{ display:none; \}/.test(css) && /\.voiced-by\{[^}]*pointer-events:none/.test(css) && !/\.voiced-by\{[^}]*position:/.test(css));
const tracks = [...app.slice(app.indexOf("const MUSIC_TRACKS")).split("];")[0].matchAll(/title: "([^"]+)", by: "([^"]+)"/g)];
check("every track that can be picked is named, with who made it", tracks.length > 0 && tracks.every(t => word("music").every(s => s.includes("“" + t[1] + "”") && s.includes(t[2]))));
check("the music's site and licence are linked", both("music", /href="https:\/\/incompetech\.com"/) && both("music", /href="https:\/\/creativecommons\.org\/licenses\/by\/4\.0\/"/));
check("each Bible version says whose text it is", both("bible", /NIV® © 1973, 1978, 1984, 2011 Biblica, Inc\./) && both("bible", /개역한글판/) && /Korean Bible Society/.test(word("bible")[0]) && /대한성서공회/.test(word("bible")[1]));
check("the artwork line says created with Grok, and only for part of it", /created with Grok/i.test(word("art")[0]) && /Grok으로/.test(word("art")[1]) && /^(Partial|Some)/.test(word("art")[0]) && /일부/.test(word("art")[1]));
check("every credit has a Korean twin", [...foot.matchAll(/<(?:p|h2)\b[^>]*>/g)].every(m => /data-i18n(-html)?="credit\./.test(m[0])));
check("no claim of a permission nobody gave", !/permission|허락을 받/i.test(word("bible").join()));
check("no other page carries these", fs.readdirSync(root).filter(f => /\.html$/.test(f) && f !== "settings.html").every(f => !/incompetech|creativecommons|data-i18n(-html)?="credit\.(?!voiced)/.test(read(f))));
check("quiet but there: small, and never hidden", /\.credits\{[^}]*font-size:\.7\d?rem/.test(css) && !/\.credits[^{}]*\{[^}]*(display:\s*none|visibility:\s*hidden|opacity)/.test(css + read("shell-pills.css") + read("game-frame.css")));
console.log("check-v21600: " + pass + "/" + (pass + fail));
process.exit(fail ? 1 : 0);
