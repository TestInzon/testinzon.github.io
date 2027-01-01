// tools/pictures/run.mjs: every screen of 13 Pages in pictures, with one command, and what changed since the last time.
// The owner, January 2, 2027, after a night of checks that passed by program and still let a tail stand in a car: "maybe combine those stress tests with screenshots of everything".
//   node tools/pictures/run.mjs OUT [--was DIR] [--only pages,windows,games,universe,motion] [--part name] [--sheets]
//   OUT       where the pictures, the sheets and README.md go (several hundred MB: not into the repository)
//   --was     an earlier run, or its prints.json: what is new or changed since then gets its own sheets, sheets/changed
//   --only    just these areas       --part   just the jobs whose name holds this word       --sheets   only make the sheets of what is there
// The areas: pages     every page as five kinds of visitor, twelve looks                     windows   every button of every page pressed
//            games     lobbies, rounds, votes, results: the checks that play them keep their pictures (TP_SAVE, SAVE, OUT)
//            universe  13 Universe played with stick and taps, a picture at every step       motion    the same camera, in series: appearing, getting on, bends, moves, windows as they open
// Somebody then looks at EVERY sheet, enlarged (13pages/ux-check.md, 3d-check.md). "All passed" below is about the commands, never about how anything looks.
// Runs at most one job with 3D and one without at a time: more make this computer so slow that the pictures lie. All of it takes about three hours, each area alone 15 to 60 minutes.
import { spawn, spawnSync } from "child_process"; import fs from "fs"; import path from "path"; import { fileURLToPath } from "url";
const HERE = path.dirname(fileURLToPath(import.meta.url)), ROOT = path.join(HERE, "../.."), A = process.argv.slice(2), opt = n => { const i = A.indexOf("--" + n); return i < 0 ? "" : A[i + 1] || "yes"; };
const OUT = A[0] && !A[0].startsWith("--") ? path.resolve(A[0]) : ""; if (!OUT){ console.log(fs.readFileSync(fileURLToPath(import.meta.url), "utf8").split("\n").filter(l => l.startsWith("//")).map(l => l.slice(3)).join("\n")); process.exit(1); }
const only = opt("only") ? opt("only").split(",") : ["pages", "windows", "games", "universe", "motion"], word = opt("part"), T = n => path.join(ROOT, "tests", n + ".mjs"), P = n => path.join(HERE, n + ".mjs");
const PAGES = ["home", "universe", "friends", "profile", "settings", "account", "review", "photos"].map(x => x + ".html"), JOURNEYS = fs.readdirSync(path.join(HERE, "journeys")).map(f => f.replace(".mjs", ""));
/* [area, name, file, arguments, minutes at most, with 3D] */
const JOBS = [["pages", "", P("pages"), [], 30, 0],
  ...["phone-en-light", "foldup-ko-dark", "pc-en-light"].flatMap(k => [["windows", "", P("windows"), [k, PAGES.join(), "rich"], 20, 0], ["windows", "house", P("windows"), [k, "house.html", "rich", "3d"], 40, 1]]), ["windows", "guest", P("windows"), ["phone-ko-dark", "index.html,home.html,profile.html,review.html", "guest"], 15, 0],
  ...["inside", "round-rows", "heads", "names-whole", "chat", "big-room", "night", "still-round", "chat-button", "roomy", "neat", "own-lists"].map(t => ["games", t, T(t), [], 20, 0]),
  ...JOURNEYS.map(j => ["universe", "", P("play"), [j], 40, 1]), ...["rooms", "hall-inside", "harbour", "world-hall"].map(t => ["universe", t, T(t), [], 20, 1]), ["motion", "", P("motion"), [], 60, 1]];
async function job([area, name, file, args, minutes]){ const dir = path.join(OUT, area, name), what = [area, name, path.basename(file, ".mjs"), ...args].filter(Boolean).join(" ").slice(0, 90); fs.mkdirSync(dir, { recursive: true }); const t0 = Date.now(), log = fs.openSync(path.join(OUT, area, "log.txt"), "a"); fs.writeSync(log, `\n== ${what}\n`);
  const mine = file.startsWith(HERE), play = file === P("play"), q = spawn("nice", ["-n", "5", process.execPath, file, ...(play ? [args[0], dir] : mine ? [dir, ...args] : args)], { cwd: ROOT, env: { ...process.env, OUT: dir, SAVE: dir, TP_SAVE: dir }, stdio: ["ignore", log, log] }), end = setTimeout(() => q.kill("SIGKILL"), minutes * 6e4);
  const code = await new Promise(f => q.on("exit", c => f(c))); clearTimeout(end); fs.closeSync(log); console.log(`${code === 0 ? "ok  " : code === null ? "TIME" : "LOOK"}  ${what}, ${Math.round((Date.now() - t0) / 1000)} s`); }
if (!opt("sheets")){ const list = JOBS.filter(j => only.includes(j[0]) && (!word || j.slice(0, 4).join(" ").includes(word))); console.log(list.length + " jobs"); const line = async L => { for (const j of L) await job(j); }; await Promise.all([line(list.filter(j => !j[5])), line(list.filter(j => j[5]))]); }
const s = spawnSync("python3", [path.join(HERE, "sheets.py"), OUT, ...(opt("was") ? [opt("was")] : [])], { encoding: "utf8" }); console.log((s.stdout || "") + (s.stderr || "").slice(-600) + `Now look at every sheet in ${OUT}/sheets, enlarged.`); process.exit(s.status || 0);
