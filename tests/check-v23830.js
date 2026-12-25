// check-CHK.js · somebody waiting for a place, by a friend's link or a press, gets into the room when one opens.
// Fails if: the press ends with the note, it goes on after they did something else or while nobody looks at the page, two
// presses go on at once, or the page stops asking for a place while they wait.
const fs = require("fs"), path = require("path"), vm = require("vm"), app = fs.readFileSync(path.join(__dirname, "..", "app-common.js"), "utf8");
let pass = 0, fail = 0; const check = (n, ok) => { ok ? pass++ : (fail++, console.log("FAIL  " + n)); };
const a = app.indexOf("let rrgPress = null;"), z = app.indexOf("RRG.seatFail = "); check("the code is there", a > 0 && z > a);
function world(){
  let now = 1e6, id = 0; const timers = new Map(), on = {}, w = { needs: 0, said: [], pressed: 0, connected: false };
  const step = async ms => { for (const end = now + ms; now < end;){ now += 100; for (const [k, t] of [...timers]) if (timers.has(k) && now >= t.at){ if (t.every) t.at = now + t.every; else timers.delete(k); t.f(); } await null; await null; await null; } };
  const doc = { hidden: false, addEventListener: (k, f) => { on[k] = f; }, removeEventListener: (k, f) => { if (on[k] === f) delete on[k]; } };
  const c = { RRG: { seatId(){} }, document: doc, rrgT: k => k, Math, Promise, Date: { now: () => now }, setTimeout: (f, ms) => { timers.set(++id, { f, at: now + ms }); return id; }, clearTimeout: i => timers.delete(i), setInterval: (f, ms) => { timers.set(++id, { f, at: now + ms, every: ms }); return id; }, clearInterval: i => timers.delete(i) };
  c.TPConn = { state: () => ({ connected: w.connected }), need: () => { w.needs++; }, says: () => "full", open: () => new Promise(r => { const t0 = now, i = c.setInterval(() => { if (w.connected || now - t0 > 12000){ c.clearInterval(i); r(w.connected); } }, 100); }) };
  c.window = c; vm.runInNewContext(app.slice(a, z), c);
  const btn = { disabled: false, click(){ w.pressed++; } };
  return Object.assign(w, { step, doc, press: () => c.RRG.roomsOpen(x => w.said.push(x), btn), tap: (sel, note) => on.click && on.click({ target: { closest: q => q.includes("button") ? { closest: () => note ? {} : null } : null } }), live: () => timers.size });
}
(async () => {
  let w = world(), r = w.press(); await w.step(13000); check("no place: told so, and the press ends", await r === false && w.said.pop() === "full");
  const n = w.needs; await w.step(90000); check("it keeps asking for a place", w.needs - n >= 3); w.tap("button", true); w.connected = true; await w.step(1000);
  check("a place: the press goes on by itself, also after Try now", w.pressed === 1 && w.said.pop() === ""); await w.step(60000); check("once, and nothing is left running", w.pressed === 1 && w.live() === 0);
  w = world(); r = w.press(); await w.step(13000); await r; w.tap("button"); w.connected = true; await w.step(1000); check("they did something else: only told", w.pressed === 0 && w.said.pop() === "sd.roomNow");
  w = world(); r = w.press(); await w.step(13000); await r; w.doc.hidden = true; w.connected = true; await w.step(5000); check("nobody looks: it waits", w.pressed === 0); w.doc.hidden = false; await w.step(1000); check("until they are back", w.pressed === 1);
  w = world(); r = w.press(); await w.step(13000); await r; r = w.press(); await w.step(13000); await r; w.connected = true; await w.step(1000); check("two presses go on as one", w.pressed === 1);
  w = world(); w.connected = true; check("with a place nothing waits", await w.press() === true && w.live() === 0);
  check("said in both languages", /"sd\.roomNow":\s*\{ en: "[^"]+", ko: "[^"]*[가-힣][^"]*" \}/.test(app));
  console.log(`${pass} passed, ${fail} failed`); process.exit(fail ? 1 : 0);
})();
