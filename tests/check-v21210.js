// check-v21210 — an invite link opens the room, in every game that gives one
// (v2.121.0). Copy invite wrote "impostor.html?code=…" while that page never
// read the code: check-v21160 read the invite's words and followed nothing.
//   node tests/check-v21210.js
"use strict";
const fs = require("fs"), path = require("path"), vm = require("vm"), root = path.join(__dirname, "..");
const read = f => fs.readFileSync(path.join(root, f), "utf8"); let pass = 0, fail = 0;
const check = (n, ok) => { ok ? pass++ : (fail++, console.log("FAIL  " + n)); };
function fn(src, head){ const i = src.indexOf(head); if (i < 0) return ""; let d = 0;
  for (let k = src.indexOf("{", i); k < src.length; k++){ if (src[k] === "{") d++; else if (src[k] === "}" && --d === 0) return src.slice(i, k + 1); } return ""; }
const app = read("app-common.js"), imp = read("impostor.html");

// Every page that offers Copy invite reads the code its link carries, and forgets it on leaving.
const givers = fs.readdirSync(root).filter(f => /\.html$/.test(f) && /RRG\.inviteText\(/.test(read(f)));
check("three games give an invite link", givers.length === 3);
for (const f of givers){ const s = read(f);
  check(f + " reads the room code from its address", /\/\[\?&\]code=\(\[A-Z2-9\]\{6\}\)/.test(s));
  check(f + " takes the code out of the address on leaving", /RRG\.roomLinkDone\(\)/.test(s)); }

// Impostor, played: what happens to somebody who opens the link.
function open(o){
  const box = { value: "" }, out = { joined: [], said: "" };
  const ctx = { impState: { db: 1, code: null }, window: { location: { search: o.search } }, $: () => box, rrgSessionGet: () => o.held || null,
    sessionStorage: { getItem: k => (o.store || {})[k] || null, removeItem(){} }, impJoinRoom: () => out.joined.push(box.value), impCreateRoom(){}, impSeatTokenMatches: h => !h.otherTab, TPSeat: { mine: () => null },
    impSetStatus: t => { out.said = t; }, RRG: { ready: true, identity: () => o.name ? { name: o.name } : null, t: (k, p) => k + ":" + p.code }, JSON };
  vm.runInNewContext("let impIntentTried=false,impIntentConsumed=false;" + fn(imp, "function impLinkCode(") + fn(imp, "function impConsumeIntents(") + ";impConsumeIntents();impConsumeIntents();", ctx);
  out.box = box.value; return out;
}
check("somebody with a name goes straight in, once", open({ search: "?code=abc234", name: "Grace" }).joined.join() === "ABC234");
{ const r = open({ search: "?code=ABC234" });
  check("without a name: the code is filled in and the page asks for the name", !r.joined.length && r.box === "ABC234" && r.said === "imp.linkName:ABC234"); }
check("a seat still held in that room is left to the restore", !open({ search: "?code=ABC234", name: "Grace", held: { code: "ABC234" } }).joined.length);
check("a seat another tab sat down in: the link leads into it", open({ search: "?code=ABC234", name: "Grace", held: { code: "ABC234", otherTab: true } }).joined.join() === "ABC234");
check("an accepted invite wins over the address", open({ search: "?code=ABC234", name: "Grace", store: { rrgJoinInvite: "XYZ789" } }).joined.join() === "XYZ789");
check("no link, nothing happens", (r => !r.joined.length && !r.box && !r.said)(open({ search: "", name: "Grace" })));
const w = (app.match(/"imp\.linkName":\s*\{ en: "([^"]+)", ko: "([^"]+)"/) || []);
const btn = app.match(/"sd\.joinWithCode":\s*\{ en: "([^"]+)", ko: "([^"]+)"/) || [];
check("said in English and Korean, naming the button by its own words", !!w[2] && !!btn[2] && w[1].includes(btn[1]) && w[2].includes(btn[2]) && /id="impJoinBtn" data-i18n="sd\.joinWithCode"/.test(imp));
console.log("check-v21210: " + pass + " passed, " + fail + " failed"); process.exit(fail ? 1 : 0);
