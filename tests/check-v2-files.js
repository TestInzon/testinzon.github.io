// check-v2-files.js: the list of files that sw.js goes by is right for this release, and nobody can be left with an old version.
// files.json has to match the files, or people's devices would take an old script for the newest one. If it is old and there are
// changes that aren't committed yet, it is WRITTEN ANEW here and goes along with them (git add -A); if everything is committed
// already, this fails: run "node tools/files.js", commit files.json, and check again.
// Fails also if: release.js has another number than the pages; the switch stands half way; a page lacks device.js; a page or
// script lets in another worker or opens the store by itself; sw.js carries a release number or answers for another site.
//   node tests/check-v2-files.js        What it does in a browser: tests/files.mjs
const fs = require("fs"), path = require("path"), cp = require("child_process"), F = require("../tools/files.js"), root = F.root, read = f => fs.readFileSync(path.join(root, f), "utf8");
let pass = 0, fail = 0; const check = (n, ok, x) => { ok ? pass++ : (fail++, console.log("FAIL  " + n + (x ? ": " + x : ""))); };
const git = (...a) => { try { return cp.execFileSync("git", a, { cwd: root }).toString(); } catch (e){ return ""; } };

// ── the list ──
const now = F.make(), was = fs.existsSync(path.join(root, "files.json")) ? read("files.json") : "", open = git("status", "--porcelain").split("\n").filter(Boolean);
if (now !== was){
  if (open.length){ fs.writeFileSync(path.join(root, "files.json"), now); console.log("files.json was old and has been written anew: it belongs into this commit (git add -A)"); }
  else check("files.json matches the files: run node tools/files.js and commit it", false);
}
const j = JSON.parse(now), names = Object.keys(j.f), size = s => parseInt(s.replace(/^.{8}-?/, ""), 36);
check("the list is long enough", names.length > 1800, names.length);
check("every page, script and style is on it", fs.readdirSync(root).filter(f => /\.(html|js|css)$/.test(f) && !/^(sw|release)\.js$/.test(f)).every(f => j.f[f]));
check("no test, tool, note or rule is on it", !names.some(f => /^(tests|tools|docs)\/|\.md$|database\.rules|testing\.json|^sw\.js|^release\.js|^files\.json/.test(f)));
check("every line has a sum and a size", names.every(f => /^[\w-]{8}-?[0-9a-z]+$/.test(j.f[f]) && size(j.f[f]) >= 0));
names.filter((f, i) => i % 97 === 0).forEach(f => check(f + ": its size", size(j.f[f]) === fs.statSync(path.join(root, f)).size));
check("raising the numbers changes no sum", (() => { const b = read("app-common.js"), t = require("crypto"), sum = s => t.createHash("sha256").update(s.replace(/\?v=\d+\.\d+\.\d+/g, "?v=")).digest("hex"); return sum(b) === sum(b.replace(/\?v=\d+\.\d+\.\d+/g, "?v=9.9.9")); })());
check("none of the first five faces is on it", !names.some(f => /(chick|eagle|lion|sheep|tiger)/i.test(f)));

// ── the number, the switch ──
const rel = read("release.js"), v = F.release(), mode = F.mode(), pages = fs.readdirSync(root).filter(f => /\.html$/.test(f)), nums = new Set(pages.flatMap(f => read(f).match(/\?v=\d+\.\d+\.\d+/g) || []));
check("release.js has the number of the pages", nums.size === 1 && nums.has("?v=" + v), [...nums].join() + " and " + v);
check("release.js is small and says one number", rel.length < 1200 && (rel.match(/\?v=\d/g) || []).length === 1);
check("release.js says once, and only where it counts, whether files are kept", (rel.match(/files:\s*"/g) || []).length === 1 && /^self\.TPRelease = \{[^}]*files: "\w+"/m.test(rel));   // a word in its note was taken for the switch once
check("plays_with is a release that has been", /plays_with:\s*"2\.\d+\.\d+"/.test(rel));
const sw = read("sw.js"), dev = read("device.js"), offs = [mode === "off", sw === F.GONE, /, ON = false;/.test(dev), fs.existsSync(path.join(root, "tools/sw-kept.js"))];
check("the switch stands on, idle or off, in all its places", /^(on|idle|off)$/.test(mode) && offs.every(x => x === offs[0]), mode + " " + offs.join());
const kept = offs[0] ? read("tools/sw-kept.js") : sw;
check("the way out is written into the worker: release.js says off, or is gone", /mode === "off"\) return retire\(\)/.test(kept) && /status === 404/.test(kept) && /registration\.unregister\(\)/.test(kept));
check("and into the one that takes its place", /caches\.delete/.test(F.GONE) && /unregister\(\)/.test(F.GONE) && /skipWaiting/.test(F.GONE));

// ── the worker ──
check("sw.js carries no release number, so it changes only when it is meant to", !/\d+\.\d+\.\d+/.test(sw.replace(/"0\.0\.0"/, "")));
check("it answers for this site alone", /q\.url\.indexOf\(HERE\) !== 0\) return;/.test(kept) && !/https?:\/\//.test(kept));
check("only for what is read, never for what is sent", /q\.method !== "GET"/.test(kept));
check("nothing that somebody wants fresh comes from the store", /no-store\|reload\|no-cache/.test(kept) && /testing\\\.json/.test(kept));
check("a script is looked at before anybody gets it", /right: s === sum/.test(kept) && /if \(x\.right\) return asked [^;]*made\(x\.body, path, v\)/.test(kept));
/* 28 December 2026, "bit of lag … even after downloading the files", "just switching between pages": what the worker handed out didn't say how long it
   holds, so every page asked it for all of its sixty files anew. Played in a browser: tests/files.mjs moves */
check("what is handed out says how long it holds, a page never", /max-age=31536000, immutable/.test(kept) && /\\\.html\$\/\.test\(path\) \|\| \(isCode\(path\) && !v\) \? "no-cache"/.test(kept));
check("a move within the one app waits for no line", /move = q\.destination === "iframe"/.test(kept) && /if \(move && mem\.v && !aside\) return;/.test(kept));
{ const l = require("fs").readdirSync(require("path").join(__dirname, "..")).filter(f => /\.html$/.test(f)).filter(f => /fonts\.googleapis\.com\/css2[^"]*wght@\d+;/.test(require("fs").readFileSync(require("path").join(__dirname, "..", f), "utf8")));
  check("the letters are asked for as one range (400..700), not weight by weight: the same files, but a third of the entries each page has to go through", !l.length, l.join()); }
check("no names, no mail", !/@\w+\.\w+/.test(sw + dev + rel));

// ── the pages ──
pages.filter(f => f !== "showdown.html" && f !== "busy.html" && f !== "emailed.html").forEach(f => { const s = read(f), a = s.indexOf('<script src="device.js?v='), b = s.indexOf('<script src="homescreen.js?v='), c = s.indexOf('<script src="ahead.js?v=');
  check(f + ": device.js once, in the head, right after homescreen.js", a > b && s.slice(b, a).split("\n").length === 2 && s.split('<script src="device.js').length === 2 && (c < 0 || a < c)); });
fs.readdirSync(root).filter(f => /\.(js|html)$/.test(f) && !/^(sw|device)\.js$/.test(f)).forEach(f => { const s = read(f).replace(/^\s*\/\/.*$/gm, ""); check(f + ": leaves the worker and its store to device.js", !/serviceWorker\s*\.|["']serviceWorker["']|\bcaches\s*\.\s*(open|delete)/.test(s)); });
check("our own test computers don't get it unasked", /TP_FILES === true/.test(dev));
check("nothing by itself with data saver, never in a round", /saveData/.test(dev) && /!playing\(\)/.test(dev));
// ── two versions of a file put together by hand: no marks left behind, and every script can be read (28 Dec 2026: a push with such marks shut the village for some minutes) ──
{ const marks = fs.readdirSync(root).filter(f => /\.(js|css|html|json|md)$/.test(f) && /^(<{7}|>{7}) /m.test(read(f))), broken = fs.readdirSync(root).filter(f => /\.js$/.test(f) && !/^(translations|sw)/.test(f)).filter(f => { const s = read(f); if (/^\s*(import|export)\b/m.test(s)) return false; try { new (require("vm").Script)(s, { filename: f }); return false; } catch (e){ return true; } }); check("no marks of a merge in any file", !marks.length, marks); check("every plain script can be read", !broken.length, broken); }
// ── "Download everything" on Settings ──
require(path.join(root, "download.js")); const W = globalThis.TPDownloadWords, slots = t => (t.match(/\{\w+\}/g) || []).sort().join();
Object.entries(W).forEach(([k, w]) => check("download.js " + k + ": English and Korean, with the same numbers in them", !!w.en && /[가-힣]/.test(w.ko) && slots(w.en) === slots(w.ko) && !/[\u2013\u2014]/.test(w.en + w.ko)));
check("it says that playing with others needs the internet, and never that everything works without", /need the internet/.test(W.net.en) && !/offline|without (the )?internet/i.test(Object.values(W).map(w => w.en).join(" ")));
{ const s = read("settings.html"); check("Settings has its place and its script, after device.js", s.split('id="downloadPanel"').length === 2 && s.indexOf('src="download.js?v=') > s.indexOf('src="device.js?v=')); check("the switch takes the panel away", /panel\.hidden = !!s\.shut/.test(read("download.js")) && /shut: off \|\| !ON/.test(dev)); }
console.log((fail ? "FAILED" : "OK") + " check-v2-files: " + pass + " passed, " + fail + " failed"); process.exit(fail ? 1 : 0);
