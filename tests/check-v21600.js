// check-v21600 — every credit the site owes is in one quiet part, the last
// thing in Settings (v2.160.0), and nowhere on a game's own page.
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
for (const k of ["title", "voices", "music", "bible"]){
  const [en, ko] = word(k);
  check(k + ": on the page, the same words as in the table", !!en && foot.includes('credit.' + k + '">' + en + "<"));
  check(k + ": in Korean too", /[가-힣]/.test(ko));
}
const both = (k, re) => word(k).every(s => re.test(s));
check("the narrator and the race announcer: elevenlabs.io, whenever a recording is in the site",
  /narrator/i.test(word("voices")[0]) && /race announcer/i.test(word("voices")[0]) && /내레이션/.test(word("voices")[1]) && /레이스/.test(word("voices")[1]) && both("voices", /elevenlabs\.io/));
const tracks = [...app.slice(app.indexOf("const MUSIC_TRACKS")).split("];")[0].matchAll(/title: "([^"]+)", by: "([^"]+)"/g)];
check("every track that can be picked is named, with who made it", tracks.length > 0 && tracks.every(t => word("music").every(s => s.includes("“" + t[1] + "”") && s.includes(t[2]))));
check("the music's site and licence are linked", both("music", /href="https:\/\/incompetech\.com"/) && both("music", /href="https:\/\/creativecommons\.org\/licenses\/by\/4\.0\/"/));
check("each Bible version says whose text it is", both("bible", /NIV® © 1973, 1978, 1984, 2011 Biblica, Inc\./) && both("bible", /개역한글판/) && /Korean Bible Society/.test(word("bible")[0]) && /대한성서공회/.test(word("bible")[1]));
check("no claim of a permission nobody gave", !/permission|허락을 받/i.test(word("bible").join()));
check("no other page carries a credit", fs.readdirSync(root).filter(f => /\.html$/.test(f) && f !== "settings.html").every(f => !/elevenlabs\.io|incompetech|creativecommons|data-i18n(-html)?="credit\./.test(read(f))));
check("quiet but there: small, and never hidden", /\.credits\{[^}]*font-size:\.7\d?rem/.test(css) && !/\.credits[^{}]*\{[^}]*(display:\s*none|visibility:\s*hidden|opacity)/.test(css + read("shell-pills.css") + read("game-frame.css")));
console.log("check-v21600: " + pass + "/" + (pass + fail));
process.exit(fail ? 1 : 0);
