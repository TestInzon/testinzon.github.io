// check-v2-cloudflare — the site at Cloudflare is the same site as at GitHub. Takes a second, needs no browser.
// Fails if: something players don't need would go along, or something they do need stays behind; a page would be sent on to an address without ".html"
// (Cloudflare does that by itself, and the menu, the games, friends' links and sw.js go by the whole name); a wrong address would answer with a page;
// a release could be kept too long; the site grows past what Cloudflare takes; or the files that ask "is this Live or Test?" don't agree on an address.
// node tests/check-v2-cloudflare.js        laid out for real: node tools/cloudflare.mjs <new folder>
const fs = require("fs"), path = require("path"), vm = require("vm"), { pathToFileURL } = require("url"), root = process.env.TP_ROOT || path.join(__dirname, "..");
const read = f => fs.readFileSync(path.join(root, f), "utf8"); let pass = 0, fail = 0;
const check = (n, ok, more) => { ok ? pass++ : (fail++, console.log("FAIL  " + n + (more === undefined ? "" : "  " + JSON.stringify(more).slice(0, 300)))); };
(async () => {
  // 1. what goes along
  const C = await import(pathToFileURL(path.join(root, "tools/cloudflare.mjs")).href);
  let list; try { list = C.files(); } catch(e){ list = process.env.TP_LIST ? fs.readFileSync(process.env.TP_LIST, "utf8").split("\n").filter(f => f && !C.STAYS.test(f)) : null; }
  if (list && list.length){
    const has = new Set(list), need = Object.keys(JSON.parse(read("files.json")).f).concat("sw.js", "release.js", "files.json", "testing.json");
    check("everything the pages use goes along", need.every(f => has.has(f) || !fs.existsSync(path.join(root, f))), need.filter(f => !has.has(f)));
    check("no test, tool, note, changelog or rule goes along", !list.some(f => /^(tests|tools|docs|\.[a-z]+)(\/|$)|\.md$|rules\.json$|\.(py|sh|mjs)$|(^|\/)\./.test(f)), list.filter(f => /\.md$|rules\.json$|\.(py|sh|mjs)$/.test(f)));
    check("well below the 20,000 files Cloudflare takes", list.length < 18000, list.length);
    check("none above the 25 MiB it takes", list.every(f => { try { return fs.statSync(path.join(root, f)).size < 25 * 1024 * 1024; } catch(e){ return true; } }));
    const html = list.filter(f => /^[^/]+\.html$/.test(f)), r = C.redirects(list).trim().split("\n");
    check("every page answers at its own address, without a detour", html.length > 15 && r.length === html.length && html.every(f => r.includes(f === "index.html" ? "/index.html / 200" : "/" + f + " /" + f.slice(0, -5) + " 200")));
    check("no page in a folder: those would be sent on", !list.some(f => /\/.*\.html$/.test(f)), list.filter(f => /\/.*\.html$/.test(f)));
  }
  // 2. how long it is kept
  const h = C.headers(false), rule = p => (h.split(/\n(?=\/)/).find(x => x.split("\n")[0] === p) || "");
  check("pages are asked for anew each time", !/Cache-Control/.test(rule("/*")) && !/\.html/.test(h));
  check("so are the release's number and the worker", ["/release.js", "/sw.js"].every(p => /! Cache-Control\n  Cache-Control: no-cache/.test(rule(p))));
  check("nothing is kept longer than ten minutes unasked", (h.match(/max-age=(\d+)/g) || []).every(x => +x.slice(8) <= 600));
  check("search engines stay away when asked to, and only then", /X-Robots-Tag: noindex/.test(C.headers(true)) && !/Robots/.test(h));
  check("a wrong address says so, in both languages", /lang="ko">[^<]*[가-힣]/.test(C.MISSING) && /noindex/.test(C.MISSING) && !/<script/.test(C.MISSING));
  // 3. every upload
  const y = read(".github/workflows/cloudflare.yml"), to = /MAIN_GOES_TO: *(\S+)/.exec(y);
  check("main never goes to only13, which everybody visits: that is for live alone", !!to && /^(""|testin13)$/.test(to[1]) && /= live \]; then echo "SITE=only13"/.test(y), to && to[1]);
  check("without a place to go nothing is uploaded", (y.match(/if: env\.CLOUDFLARE_API_TOKEN != '' && env\.SITE != ''/g) || []).length === 2);
  // (the hook isn't in the small copy a push is looked at with: only where it is)
  const hook = path.join(root, "tools/hooks/pre-push"), k = fs.existsSync(hook) && fs.readFileSync(hook, "utf8");
  if (k) check("a push to live is looked at as strictly as one to main, each against its own", /refs\/heads\/main\|refs\/heads\/live\)/.test(k) && !/(diff|bare)[^\n]*origin\/main/.test(k));
  check("the key is nowhere in the open", /secrets\.CLOUDFLARE_API_TOKEN/.test(y) && !/API_TOKEN: *["']?[\w-]{30,}/.test(y));
  // 4. one answer to "Live or Test?"
  const LIVE = ["13pages.github.io", "only13.pages.dev"], TEST = ["testinzon.github.io", "testin13.pages.dev"], NOT = ["only13.pages.dev.example.com", "abc.only13.pages.dev", "example.pages.dev", "localhost"];
  const say = (f, re, name) => { const m = re.exec(read(f)); if (!m){ check(f + " still says which address is which", false); return () => null; } return host => vm.runInNewContext("(" + m[1] + ")", { [name]: host, w: { location: { hostname: host } }, location: { hostname: host } }); };
  const here = say("here.js", /site = (.+?), nav =/, "host"), visits = say("visits.js", /var site = (.+?);/, "host"), home = say("homescreen.js", /var test = (.+?), tag/, "x"), admin = say("admin.js", /from 13 Pages \(" \+ (\(.+?"Live" : "Test"\))/, "x");
  LIVE.forEach(a => check(a + " is Live everywhere", here(a) === "/live" && visits(a) === "13pages" && home(a) === false && admin(a) === "Live", [here(a), visits(a), home(a), admin(a)]));
  TEST.forEach(a => check(a + " is Test everywhere", here(a) === "/test" && visits(a) === "revelation-reciting-game" && home(a) === true && admin(a) === "Test", [here(a), visits(a), home(a), admin(a)]));
  NOT.forEach(a => check(a + " is neither, and isn't counted", !here(a) && !visits(a) && !home(a)));
  console.log(`check-v2-cloudflare: ${fail ? fail + " failed, " : ""}${pass} passed`); process.exit(fail ? 1 : 0);
})().catch(e => { console.log("FAIL  " + (e && e.stack || e)); process.exit(1); });
