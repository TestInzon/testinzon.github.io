// tests/free.mjs: whatever one is doing, whoever wants to move moves (the owner, 30 Dec 2026: "Users should never feel inhibited to do anything"). In the real village: on a bench, on the grass, dancing,
// feeling something, with the bag or the map open, in a talk with a merchant, at a door, asked for a high five, dozing: walking, jumping and a bird's flying begin within half a second, with no other press first.
//   node tests/free.mjs [part of a state's name]
import { village } from "./village-kit.mjs"; const K = await village(); if (!K){ console.log("free: no browser here, not looked at"); process.exit(0); } const want = process.argv[2] || "";
const p = await K.open([1280, 720, 1], "en", { who: "magpie", blind: true }); await p.evaluate(async () => { for (let i = 0; i < 200 && !TPSquare.J; i++) await new Promise(r => setTimeout(r, 100)); }); await K.hand(p);
const r = await p.evaluate(async want => {
  const sleep = n => new Promise(r => setTimeout(r, n)), m = V.G.me, G = V.moves.G, X = TPSquare.X, S = TPSquare, Z = TPSquare.J.R.Z, out = []; let n = 0;
  const key = (code, down) => document.body.dispatchEvent(new KeyboardEvent(down ? "keydown" : "keyup", { code, key: code, bubbles: true, cancelable: true }));
  const turn = async s => { for (let i = 0; i < s * 20; i++){ ff(.05, 20); await sleep(6); } };
  const clear = async () => { ["KeyW", "Space", "KeyZ"].forEach(k => key(k, false)); for (let i = 0; i < 200 && Z.state; i++){ Z.push({ brake: true, go: 0, up: -1, turn: 0 }); await turn(.1); if (i > 40){ Z.off(); } } if (TPFloat.now) TPFloat.now.end(); if (X.card) X.shut(); if (V.G.doing("me")) V.G.stop("me"); V.press(false); V.moves.drop(); await turn(.3); };
  const at = async (x, z, q) => { m.mv = null; m.ax = m.az = 0; m.way = TPWay.stands(x, z, q, RRG.serverNow()); m.x = x; m.z = z; m.y = G.base(x, z, 0); V.look.yaw = V.look.to.yaw = q + Math.PI; await turn(.5); };
  let open = null; for (let i = 0; i < 40000 && !open; i++){ const a = i * 2.39996, d = 4 + i * .002, x = Math.cos(a) * d, z = Math.sin(a) * d; let ok = true; for (let k = 0; k < 16 && ok; k++) for (const e of [1, 3]) { const X_ = x + Math.sin(k * .3927) * e, Z_ = z + Math.cos(k * .3927) * e; if (G.wall(X_, Z_, G.base(X_, Z_, 0) + .1) > G.base(X_, Z_, 0) + .4 || G.sea(X_, Z_) !== null || S.near.list && 0) ok = false; } if (ok && !V.benches.some(b => Math.hypot(b.at[0] - x, b.at[1] - z) < 5) && !V.doors.some(b => Math.hypot(b.front[0] - x, b.front[1] - z) < 6)) open = [x, z, 0]; }
  const until = async (f, s) => { for (let i = 0; i < s * 10; i++){ if (f()) return true; await turn(.1); } return !!f(); };
  const T = {
    "standing": async () => { await at(...open); return true; },
    "on a bench": async () => { const b = V.benches[0]; await at(b.front[0], b.front[1], b.q + 3); await until(() => /^bench/.test(S.near.now), 6); await turn(.6); document.querySelector(".nr-go").click(); return until(() => V.G.doing("me") === "sit", 8); },
    "just getting onto a bench": async () => { const b = V.benches[0]; await at(b.front[0], b.front[1], b.q + 3); await until(() => /^bench/.test(S.near.now), 6); await turn(.6); document.querySelector(".nr-go").click(); await turn(.25); return true; },
    "dancing": async () => { await at(...open); V.G.do("me", "dance", RRG.serverNow()); await turn(.6); return V.G.doing("me") === "dance"; },
    "sitting on the ground": async () => { await at(...open); V.G.do("me", "sit", RRG.serverNow()); await turn(.8); return V.G.doing("me") === "sit"; },
    "waving": async () => { await at(...open); V.G.do("me", "wave", RRG.serverNow()); await turn(.3); return true; },
    "the bag open": async () => { await at(...open); key("KeyB", true); key("KeyB", false); await turn(.5); return X.card === "bag"; },
    "the map open": async () => { await at(...open); key("KeyM", true); key("KeyM", false); await turn(.5); return X.card === "map"; },
    "at a door, asked in": async () => { const d = V.doors[1]; await at(d.front[0], d.front[1], d.q + Math.PI); await until(() => /^door/.test(S.near.now), 6); document.querySelector(".nr-go").click(); await turn(.8); return !!S.state().open || !!TPFloat.now; },
    "talking with a merchant": async () => { const d = V.shops[0]; const f = d.front || d.at; await at(f[0], f[1], (d.q || 0) + Math.PI); await until(() => S.near.now && !/^door|^bench/.test(S.near.now), 6); document.querySelector(".nr-go").click(); await turn(1); return !!TPFloat.now; },
    "landing from high up": async () => { await at(...open); m.y += 9; V.moves.from(m, { x: m.x, y: m.y, z: m.z, q: m.q, v: 0 }); await until(() => !V.moves.busy, 4); return true; },
    "looking through my own eyes": async () => { await at(...open); if (!V.eyes){ key("KeyV", true); key("KeyV", false); } await turn(.3); return V.eyes; },
    "dozing": async () => { await at(...open); document.querySelector(".sq").classList.add("doze"); return true; },
  };
  for (const [name, get] of Object.entries(T)) { if (!name.includes(want)) continue; for (const [what, code, test] of [["walk", "KeyW", a => Math.hypot(m.x - a.x, m.z - a.z) > .35], ["jump", "Space", a => m.y > a.y + .25], ["fly", "KeyZ", () => !!Z.state && Z.state.air]]) {
    await clear(); const has = await get(); n++; if (!has){ out.push(name + ": could not be brought about for " + what); continue; } const a = { x: m.x, y: m.y, z: m.z }; key(code, true); let t = 0, ok = false; while (t < 1.2 && !ok){ ff(.05, 60); await sleep(3); t += .05; ok = test(a); } key(code, false); if (!ok || t > .75) out.push(name + ": " + what + (ok ? " begins after " + t.toFixed(2) + " s" : " does not begin") + " " + JSON.stringify([V.G.doing("me"), S.state().open, X.card, !!TPFloat.now, S.near.now]));
  } if (V.eyes){ key("KeyV", true); key("KeyV", false); } document.querySelector(".sq").classList.remove("doze"); }
  return { n, out }; }, want);
const bad = r.out.length || p.errs.length; console.log((bad ? "FAIL " : "ok   ") + "free to move out of everything: " + r.n + " tries" + (bad ? "\n  " + r.out.join("\n  ") + "\n  " + p.errs.slice(0, 3).join("\n  ") : "")); await K.end(); process.exit(bad ? 1 : 0);
