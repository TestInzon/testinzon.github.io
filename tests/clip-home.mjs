// stage "home": My house, every character, on and beside every vehicle, with every furnishing, sitting on every seat, reacting
import { load, read, Look, T, under } from "./clip-kit.mjs";
export const files = /^(characters3d|house|homes3d|garages3d|furnish|vehicles3d|models3d|race3d|tests\/clip)/;
export const parts = async () => (await load("characters3d.js")).CHARACTER_IDS;
export async function run(id, o = {}) {
  const C3 = await load("characters3d.js"), H3 = await load("house3d.js"), F3 = await load("furnish3d.js"), av = Object.entries(C3.AVATAR_TO_CHARACTER).find(([, c]) => c === id)[0], L = new Look(), acc = o.acc ? Object.keys((await import("./clip-wear.mjs").then(m => m.pieces())).MORE).filter(k => k.startsWith(av + "-")) : [];
  let say = "", stage = null; const c = document.createElement("canvas"); c.width = 900; c.height = 700; const H = await H3.open(c, { id: av, calm: false, lite: true, badges: 5 }); H.size(900, 700);
  L.name = (q, root) => { if (!stage || root) return ""; if (q === stage.apron) return "floor"; for (const t of Object.values(stage.things.here)) if (under(q, t.g)) return t.name; if (stage.car && under(q, stage.car.g)) return "vehicle " + stage.car.ride; if (under(q, stage.plate)) return "plate"; if (stage.rug && under(q, stage.rug)) return "home rug"; if (under(q, stage.room.group)) return "home " + (q.name || ""); return ""; };
  globalThis.__drawn = S => { stage = H.stage(); L.sitting = say.startsWith("the pose") || !!stage.spin || !!stage.things.sits && stage.want.at !== undefined; L.scene(S, say); };
  let t = 1; const see = async (what, w, n = 5) => { say = what; await H.show(w); for (let i = 0; i < 6; i++) H.step(.1, t += .1); for (let i = 0; i < n; i++) { for (let k = 0; k < 4; k++) H.step(.12, t += .12); H.draw(); } };
  const rides = ["car", ...Object.keys(H3.RIDES)], things = Object.keys(F3.THINGS);
  for (const ride of rides) { await see(`on the ${ride}`, { ride }, 6); for (const a of acc) await see(`on the ${ride} with ${a}`, { ride, look: { acc: { ["a-" + a]: "own" } } }, 3); }
  await see("close", { ride: "car", close: true }); H.react("hello"); await see("close, waving", { ride: "car", close: true }, 4);
  /* the silly poses and the little shows, on their own clock */
  const show = (await load("house-show3d.js")).stage(H);
  for (const ride of o.quick ? ["car"] : rides) { await H.show({ ride }); for (let i = 0; i < 6; i++) H.step(.1, t += .1); for (const p of new Set(show.choices())) { show.pose(p); for (let e = .1; e < 2.6; e += .25) { say = `the pose ${p} on the ${ride}, ${e.toFixed(1)} s`; show.at(e); H.step(.12, t += .12); H.draw(); } show.stop(); } }
  show.end();
  for (const k of things) await see(`with ${k}`, { ride: "car", home: { [F3.THINGS[k].at]: k }, at: F3.THINGS[k].at }, 3);
  for (const k of things.filter(k => F3.THINGS[k].at === "rug")) { await see(`with ${k}, beside the car`, { ride: "car", home: { rug: k } }, 3); H.react("got"); await see(`with ${k}, cheering`, { ride: "car", home: { rug: k } }, 5); }
  /* garages somebody arranged (My house, Arrange): twelve pieces anywhere, turned any way, the same ones in every run */
  let r = [...id].reduce((n, q) => n * 31 + q.charCodeAt(0) | 0, 7); const chance = n => { r = Math.imul(r ^ r >>> 15, 0x2c1b3c6d) + 0x9e3779b9 | 0; return (r >>> 0) % n; }, WALL = ["wall", "door"];
  for (let g = 0; g < (o.quick ? 2 : 8); g++) {
    const home = things.map(k => [chance(1e6), k]).sort((a, b) => a[0] - b[0]).slice(0, 12).map(([, k]) => WALL.includes(F3.THINGS[k].at) ? [k, chance(3), chance(600) - 300, 90 + chance(170)] : [k, chance(760) - 380, chance(560) - 300, chance(360)]), what = "arranged " + home.map(e => e.join(".")).join(" ");
    await see(what, { ride: "car", home }, 3); H.react("got"); await see(what + ", cheering", { ride: "car", home }, 4); const ride = rides[1 + chance(rides.length - 1)]; await see(`${what}, on the ${ride}`, { ride, home }, 3);
  }
  H.end(); globalThis.__drawn = null; return L;
}
