// check-v2-lead-on — testinzon.github.io leads on to only13.pages.dev, and only13 never leads to itself. Takes a moment, needs no browser.
// The owner, 3 January 2027: "Redirect all testinzon.github.io to only13.pages.dev". The branch main is those pages, the branch live is the site.
//   node tests/check-v2-lead-on.js         for live: fails if one page that leads on got in there (somebody joined main), or if nothing would stop it on its way up
//   node tests/check-v2-lead-on.js main    for main: fails if a page there doesn't lead on, if a wrong address doesn't, or if devices would go on with the pages they keep
// In the browser: node tests/lead-on.mjs
const fs = require("fs"), path = require("path"), { pathToFileURL } = require("url"), root = process.env.TP_ROOT || path.join(__dirname, "..");
const read = f => fs.readFileSync(path.join(root, f), "utf8"), is = f => fs.existsSync(path.join(root, f)); let pass = 0, fail = 0;
const check = (n, ok, more) => { ok ? pass++ : (fail++, console.log("FAIL  " + n + (more === undefined ? "" : "  " + JSON.stringify(more).slice(0, 300)))); };
(async () => {
  const L = await import(pathToFileURL(path.join(root, "tools/lead-on.mjs")).href), html = fs.readdirSync(root).filter(f => /\.html$/.test(f)), leads = html.filter(f => read(f).includes(L.MARK)), off = /files:\s*"off"/.test(read("release.js"));
  if (process.argv[2] === "main"){
    check("every page leads on, just as tools/lead-on.mjs writes it", html.length > 20 && html.every(f => read(f) === L.page(f)), html.filter(f => read(f) !== L.page(f)));
    check("a wrong address leads on too", is("404.html"));
    check("devices throw the kept pages away instead of opening them", off && /unregister/.test(read("sw.js")) && !/addEventListener\("fetch"/.test(read("sw.js")));
    check("an upload from here can't reach only13", !/branches: *\[[^\]]*main/.test(read(".github/workflows/cloudflare.yml")));
  } else {
    check("no page here leads on: only13 would lead to itself, for ever. Did somebody join main?", !leads.length, leads);
    check("no 404.html here, tools/cloudflare.mjs writes the one for only13", !is("404.html"));
    check("devices keep the site's files", !off);
    check("what goes up is looked at once more", /MARK/.test(read("tools/cloudflare.mjs")));
    const hook = is("tools/hooks/pre-push") && read("tools/hooks/pre-push"); if (hook) check("the hook asks for it at live and at main", /check-v2-lead-on\.js" main/.test(hook) && / check-v2-lead-on[ ;]/.test(hook));
  }
  // what each page says by itself
  for (const f of ["index.html", "404.html", "stamp.html"]){ const s = L.page(f), to = L.TO + (f === "stamp.html" ? "/stamp.html" : "/");
    check(f + ": without scripts to the same page", s.includes('content="0; url=' + to + '"') && s.includes('href="' + to + '" target="_top"'));
    check(f + ": in both languages, and never at only13 itself", /lang="ko">[^<]*[가-힣]/.test(s) && /only13\.pages\.dev" \|\| window\.top !== window\.self\) return;[^]*l\.replace\(go\.href\)/.test(s) && s.indexOf("l.replace(") > s.indexOf("</main>")); }
  console.log(`check-v2-lead-on${process.argv[2] === "main" ? " main" : ""}: ${fail ? fail + " failed, " : ""}${pass} passed`); process.exit(fail ? 1 : 0);
})().catch(e => { console.log("FAIL  " + (e && e.stack || e)); process.exit(1); });
