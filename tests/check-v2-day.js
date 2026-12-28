// tests/check-v2-day.js — day and night in the world (world-day.js): night from every full hour, day from every half hour, the same moment for everybody.
//   node tests/check-v2-day.js
const D = require("../world-day.js"), M = 60e3, H = 3600e3; let n = 0, bad = 0; const check = (t, ok, x) => { n++; if (!ok){ bad++; console.log("FAIL  " + t + (x === undefined ? "" : " — " + JSON.stringify(x))); } };
const at = (h, m, s = 0) => Date.UTC(2026, 11, 28, h, m, s);
for (const h of [0, 1, 13, 23]){
  check(h + ":10 is night", D.now(at(h, 10)).light === 0 && D.now(at(h, 10)).dark && D.now(at(h, 10)).part === "night"); check(h + ":45 is day", D.now(at(h, 45)).light === 1 && !D.now(at(h, 45)).dark && D.now(at(h, 45)).part === "day");
  check(h + ":00 it turns dark", D.now(at(h, 0)).dark && !D.now(at(h, 0) - 1).dark); check(h + ":30 it turns light", !D.now(at(h, 30)).dark && D.now(at(h, 30) - 1).dark); check("half way at the change", Math.abs(D.now(at(h, 0)).light - .5) < .001 && Math.abs(D.now(at(h, 30)).light - .5) < .001);
}
let last = D.now(at(5, 0)).light, step = 0; for (let t = at(5, 0); t < at(7, 0); t += 1000){ const x = D.now(t); step = Math.max(step, Math.abs(x.light - last)); last = x.light; if (!(x.light >= 0 && x.light <= 1)) bad++; } check("no jump from one second to the next", step < .02, step);
check("what is left until the change", D.now(at(9, 10)).till === 20 * M && D.now(at(9, 45)).till === 15 * M, [D.now(at(9, 10)), D.now(at(9, 45))]);
for (const [name, zone] of [["summer", at(13, 0)], ["winter", Date.UTC(2026, 6, 1, 14, 0)]]){ const h = new Date(zone).toLocaleString("en-AU", { timeZone: "Australia/Sydney", hour: "numeric", minute: "2-digit", hour12: false }); check("midnight in Sydney is night, " + name, /^(24|0?0):00/.test(h) && D.now(zone).dark && D.now(zone + 5 * M).light === 0, h); }
D.hold(1); check("held for a picture", D.now().light === 1 && !D.now().dark); D.hold(0); check("held at night", D.now().light === 0 && D.now().dark); D.hold(null); check("let go again", D.now(at(3, 45)).light === 1);
const fs = require("fs"), path = require("path"), js = fs.readFileSync(path.join(__dirname, "../square.js"), "utf8"); check("the village goes by it", /TPDay\.now\(\)/.test(js) && !/getHours/.test(js));
console.log("check-v2-day: " + (n - bad) + "/" + n); process.exit(bad ? 1 : 0);
