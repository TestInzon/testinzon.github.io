// tools/lead-on.mjs: every page of testinzon.github.io (the branch main) only leads on to only13.pages.dev.
// The owner, 3 January 2027: "Redirect all testinzon.github.io to only13.pages.dev".
//   node tools/lead-on.mjs        run on main: writes every page and 404.html anew, and has each device throw the kept files of the old address away
// NEVER on live: only13.pages.dev is sent from there and would lead to itself. tests/check-v2-lead-on.js, the hook and tools/cloudflare.mjs each stop that.
// · An address keeps its page, its "?" and its "#": friends' invites, room codes, the page an email leads back to. A wrong address too (404.html).
// · replace(), not a new step: "back" goes to where one came from and never into this page again.
// · Nothing flashes: the words come only when the way on takes longer than a second and a half, on the ground the visitor is used to, light or dark.
//   The way on is taken at the very end of the page: a browser stops reading a page that leads on, and the words would be missing.
// · Inside the one app's frame (one-app.js, somebody who still has the old site open) it does nothing: the page outside sees that the next page
//   doesn't run there and opens it for real. So nobody is taken out of a game by a page that was only made ready.
// · Without scripts the browser is sent on as well, to the same page.
// · Pictures, sounds, scripts and lists stay where they are: whoever still has an old page open goes on with them.
// The way back: git revert of that one commit on main, then MAIN_TOO=1 git push origin HEAD:main
import fs from "node:fs"; import path from "node:path"; import { execFileSync } from "node:child_process"; import { fileURLToPath } from "node:url";
export const MARK = "LEADS ON TO THE NEW ADDRESS", TO = "https://only13.pages.dev";
export function page(f){
  const at = TO + (/^(index|404)\.html$/.test(f) ? "/" : "/" + f);
  return `<!DOCTYPE html>
<html lang="en">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1">
<title>13 Pages</title>
<script>
/* ${MARK} (tools/lead-on.mjs) */
(function(){
  if (location.hostname === "only13.pages.dev" || window.top !== window.self) return;
  var c = document.documentElement.classList, t = ""; try { t = localStorage.getItem("tp_theme"); } catch(e){}
  c.add("on"); if (t === "dark" || t === "light") c.add(t);
})();
</script>
<noscript><meta http-equiv="refresh" content="0; url=${at}"></noscript>
<link rel="canonical" href="${at}">
<link rel="icon" href="/assets/favicon.svg" type="image/svg+xml">
<style>
html{--ground:#F7FAFC;--ink:#0B2545;color-scheme:light}
@media (prefers-color-scheme:dark){html:not(.light){--ground:#0D141B;--ink:#EAF2FF;color-scheme:dark}}
html.dark{--ground:#0D141B;--ink:#EAF2FF;color-scheme:dark}
html,body{background:var(--ground);color:var(--ink)}
body{margin:0;min-height:100vh;min-height:100dvh;display:grid;place-items:center;padding:24px;box-sizing:border-box;text-align:center;font:18px/1.5 system-ui,-apple-system,"Apple SD Gothic Neo","Noto Sans KR",sans-serif}
@keyframes later{from{visibility:hidden}to{visibility:visible}}
html.on main{animation:later 1ms 1.5s both}
h1{font-size:28px;margin:0 0 8px}p{margin:0 0 20px}
a{display:inline-block;padding:14px 28px;border-radius:999px;background:#0B63D1;color:#fff;font-weight:700;text-decoration:none}
a:focus-visible{outline:3px solid #FFB400;outline-offset:3px}
</style>
</head>
<body>
<main>
<h1>13 Pages has moved</h1>
<p>It opens at its new address: only13.pages.dev<br><span lang="ko">새 주소에서 열려요: only13.pages.dev</span></p>
<a id="go" href="${at}" target="_top">Open 13 Pages <span lang="ko">· 열기</span></a>
</main>
<script>
(function(){
  var l = location, go = document.getElementById("go"); if (l.hostname === "only13.pages.dev" || window.top !== window.self) return;
  go.href = "${TO}" + (l.pathname === "/index.html" ? "/" : l.pathname.replace(/\\/{2,}/g, "/")) + l.search + l.hash;
  l.replace(go.href);
})();
</script>
</body>
</html>
`;
}
if (process.argv[1] && path.resolve(process.argv[1]) === fileURLToPath(import.meta.url)){
  const root = path.join(path.dirname(fileURLToPath(import.meta.url)), ".."), git = (...a) => execFileSync("git", a, { cwd: root }).toString().trim();
  if (git("branch", "--show-current") === "live" || git("rev-parse", "HEAD") === git("rev-parse", "origin/live")){ console.error("STOP: this is live, which only13.pages.dev is sent from. Only main leads on"); process.exit(1); }
  execFileSync(process.execPath, [path.join(root, "tools/files.js"), "off"], { stdio: "inherit" });      // while the pages are still the site's own: its list goes by them
  const list = fs.readdirSync(root).filter(f => /\.html$/.test(f) && f !== "404.html").concat("404.html");
  for (const f of list) fs.writeFileSync(path.join(root, f), page(f));
  console.log(list.length + " pages lead on to " + TO);
}
