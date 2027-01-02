// tools/cloudflare.mjs: lays out what goes to Cloudflare Pages, in a folder of its own. It uploads nothing.
//   node tools/cloudflare.mjs <new folder> [--hidden]
// .github/workflows/cloudflare.yml runs it after every push to live and uploads the folder.
//   --hidden: search engines are asked not to list the site (before the opening, and always on Test).
//
// · What goes along: every file of the site, as git knows it, without tests, tools, notes, the changelog and the database's rules.
// · Cloudflare sends somebody who asks for /home.html on to /home. Much of the site reads the ".html" in its own address (the menu, the games,
//   friends' links), and sw.js would get a detour in place of a page. _redirects therefore answers each page at the address it has always had.
// · Without a 404.html Cloudflare answers every wrong address with the sign-in page, and a missing script would come as a page. So there is one.
// · Pages are asked for anew each time, so a release arrives at once. All else may be kept ten minutes, as on GitHub: every script carries
//   the release's number behind it, and sw.js knows pictures, sounds and 3D by their content.
// Checks: tests/check-v2-cloudflare.js
import fs from "node:fs"; import path from "node:path"; import { execFileSync } from "node:child_process"; import { fileURLToPath } from "node:url"; import { MARK } from "./lead-on.mjs";
const root = process.env.TP_ROOT || path.join(path.dirname(fileURLToPath(import.meta.url)), "..");
export const STAYS = /^(tests|tools|docs)\/|(^|\/)\.|\.md$|^database\.rules\.json$/; const MOST = 20000, BIG = 25 * 1024 * 1024;
export function files(){ return execFileSync("git", ["ls-files", "-z"], { cwd: root, maxBuffer: 1 << 26 }).toString().split("\0").filter(f => f && !STAYS.test(f)); }
export function redirects(list){ return list.filter(f => /^[^/]+\.html$/.test(f)).map(f => f === "index.html" ? "/index.html / 200" : "/" + f + " /" + f.slice(0, -5) + " 200").join("\n") + "\n"; }
const ANEW = ["/release.js", "/sw.js"], KEPT = ["js", "css", "svg", "png", "webp", "ico", "mp3", "gz", "glb"];
export function headers(hidden){
  return "/*\n" + (hidden ? "  X-Robots-Tag: noindex, nofollow\n" : "") + "  Referrer-Policy: strict-origin-when-cross-origin\n" +
    KEPT.map(k => "/*." + k + "\n  Cache-Control: public, max-age=600\n").join("") + ANEW.map(f => f + "\n  ! Cache-Control\n  Cache-Control: no-cache\n").join("");
}
export const MISSING = `<!DOCTYPE html>
<html lang="en"><head><meta charset="UTF-8"><meta name="viewport" content="width=device-width, initial-scale=1"><meta name="robots" content="noindex"><title>13 Pages</title>
<style>body{margin:0;min-height:100vh;display:grid;place-content:center;justify-items:center;gap:20px;padding:24px;box-sizing:border-box;text-align:center;font:17px/1.5 system-ui,sans-serif;background:#F7FAFC;color:#14202B}
img{width:88px}p{margin:0}a{padding:12px 26px;border-radius:999px;background:#14202B;color:#fff;text-decoration:none}@media (prefers-color-scheme:dark){body{background:#0D141B;color:#F7FAFC}a{background:#F7FAFC;color:#14202B}}</style></head>
<body><img src="/assets/favicon.svg" alt=""><p>There is no page here.</p><p lang="ko">여기에는 페이지가 없어요.</p><a href="/home.html">13 Pages</a></body></html>
`;
if (process.argv[1] && path.resolve(process.argv[1]) === fileURLToPath(import.meta.url)){
  const out = process.argv[2] && path.resolve(process.argv[2]), hidden = process.argv.includes("--hidden");
  if (!out || out.startsWith("--")){ console.error("node tools/cloudflare.mjs <new folder> [--hidden]"); process.exit(1); }
  if (fs.existsSync(out)){ console.error(out + " is there already, name a new one"); process.exit(1); }
  const list = files(), v = /\?v=([\d.]+)/.exec(fs.readFileSync(path.join(root, "release.js"), "utf8"))[1]; let sum = 0;
  if (list.length + 3 > MOST){ console.error(list.length + " files, Cloudflare takes " + MOST); process.exit(1); }
  const leads = list.filter(f => /\.html$/.test(f) && fs.readFileSync(path.join(root, f), "utf8").includes(MARK)); if (leads.length || list.includes("404.html")){ console.error("STOP: " + (leads[0] || "404.html") + " belongs to testinzon.github.io and leads on to only13.pages.dev, which would lead to itself (tools/lead-on.mjs)"); process.exit(1); }
  for (const f of list){
    const from = path.join(root, f), n = fs.statSync(from).size, to = path.join(out, f); sum += n;
    if (n > BIG){ console.error(f + " is larger than the 25 MiB Cloudflare takes"); process.exit(1); }
    fs.mkdirSync(path.dirname(to), { recursive: true }); fs.copyFileSync(from, to);
  }
  fs.writeFileSync(path.join(out, "_redirects"), redirects(list)); fs.writeFileSync(path.join(out, "_headers"), headers(hidden)); fs.writeFileSync(path.join(out, "404.html"), MISSING);
  console.log(`v${v}: ${list.length} files, ${Math.round(sum / 1e6)} MB${hidden ? ", hidden from search engines" : ""}`);
}
