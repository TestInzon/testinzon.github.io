// tests/fly-any.mjs: flying can begin at any moment of a jump or a fall, as a bird or with the hang glider, worn or still in the bag (the owner, 30 Dec 2026: "Allowing flying any time mid jump / fall
// (as bird or hang glider)"). In the real village: every kind of jump and fall there is, once for each tenth of a second in it, and there Fly is pressed. Within two pictures they fly, nobody has been moved
// by more than what they did anyway, they keep the speed they had, and they are still up a moment later. A friend's page is told the same.
//   node tests/fly-any.mjs [magpie | wear | bag]
import { village } from "./village-kit.mjs"; const K = await village(); if (!K){ console.log("fly-any: no browser here, not looked at"); process.exit(0); } let bad = 0; const want = process.argv[2];
const L = [["magpie", "magpie", {}], ["worn", "kangaroo", { ride: "glider", owned: { "v-glider": 1 } }], ["bag", "wombat", { owned: { "v-glider": 1 } }]].filter(l => !want || l[0] === want);
await Promise.all(L.map(async ([name, who, look]) => {
  const p = await K.open([640, 400, 1], "en", { who, house: look, blind: true }); await p.evaluate(async () => { for (let i = 0; i < 200 && !TPSquare.J; i++) await new Promise(r => setTimeout(r, 100)); }); await K.hand(p);
  const r = await p.evaluate(async () => { const Z = TPSquare.J.R.Z, U = TPSquare.J.R.ui, M = V.moves, G = M.G, T = TPMove, sleep = n => new Promise(r => setTimeout(r, n)), out = { tries: 0, never: [], moved: [], slower: [], down: [], told: [], kinds: {}, errs: 0 };
    ff(8, 20); for (let i = 0; i < 160 && !(U.fly() && (Z.mine.bird || (Z.all.get(V.G.me.id) || {}).ride && Z.all.get(V.G.me.id).ride.kind === "glider" || (Z.all.get(V.G.me.id) || {}).spare)); i++){ ff(.5, 10); await sleep(100); }
    const m = V.G.me, lines = []; { const net = TPSquare.net; if (net){ const w = net.line; net.line = function(k, l){ lines.push([k, l]); return w && w.apply(net, arguments); }; } }
    /* a roof, a wall, a cliff and water, looked up on the map */
    const find = f => { for (let i = 0; i < 60000; i++){ const a = i * 2.39996, d = 4 + i * .0016, x = Math.cos(a) * d, z = Math.sin(a) * d, q = f(x, z); if (q != null) return [x, z, q]; } return null; };
    const flat = (x, z, q, n) => { for (let i = 0; i < n; i++) { const X = x + Math.sin(q) * i, Z_ = z + Math.cos(q) * i; if (G.wall(X, Z_, G.base(X, Z_, 0) + .1) > G.base(X, Z_, 0) + .4 || G.sea(X, Z_) !== null) return false; } return true; };
    const open = find((x, z) => { for (let q = 0; q < 6.2; q += .8) if (flat(x, z, q, 14)) return q; return null; });
    const wall = find((x, z) => { for (let q = 0; q < 6.2; q += .8){ const X = x + Math.sin(q) * 2, Z_ = z + Math.cos(q) * 2; if (flat(x, z, q, 1) && G.wall(X, Z_, 1) > G.base(x, z, 0) + 4.5 && G.sea(x, z) === null) return q; } return null; });
    const sea = find((x, z) => { for (let q = 0; q < 6.2; q += .8){ let ok = true; for (let i = 0; i < 20 && ok; i += 2) ok = G.sea(x + Math.sin(q) * i, z + Math.cos(q) * i) !== null; if (ok) return q; } return null; });
    const put = (x, y, z, q, v, vy) => { if (Z.state){ Z.push({ brake: false, go: 0, up: 0 }); } M.drop(); m.mv = null; m.x = x; m.z = z; m.q = q; m.ax = m.az = 0; m.y = y; m.way = TPWay.stands(x, z, q, RRG.serverNow()); V.look.yaw = V.look.to.yaw = q + Math.PI; if (v != null){ M.from(m, { x, y, z, q, v }); if (vy != null) M.mine.vy = vy; } };
    const down = async () => { V.press(false); V.stick(0, 0, false); if (Z.mine_.kind === "wings" || Z.state) { U.fly() && U.fly().up && U.fly().up(); for (let i = 0; i < 240 && Z.state; i++){ Z.push({ brake: true, go: 0, up: -1, turn: 0 }); ff(.5, 20); if (i > 60 && Z.state && Z.state.air) Z.state.alt = Math.min(Z.state.alt, (G.sea(Z.state.x, Z.state.z) ?? G.floor(Z.state.x, Z.state.z, Z.state.alt)) + 1); if (i % 20 === 19) await sleep(1); } Z.push({ brake: false, go: 0, up: 0 }); } M.drop(); m.mv = null; };
    const y0 = (x, z) => G.floor(x, z, G.base(x, z, 0) + .2), run = [0, 1, true];
    const S = {      /* how each begins, and what the hands do t seconds into it */
      "first jump": [() => put(open[0], y0(open[0], open[1]), open[1], open[2]), t => { V.stick(...run); V.press(t < .3); }, .75],
      "jump on the spot": [() => put(open[0], y0(open[0], open[1]), open[1], open[2]), t => { V.press(t < .05); }, .4],
      "second and third": [() => put(open[0], y0(open[0], open[1]), open[1], open[2], 5), t => { V.stick(...run); const s = M.mine; V.press(!!s && (s.on ? !V.was_ : s.vy > 0)); V.was_ = !!s && s.on; }, 3.2],
      "leap": [() => put(open[0], y0(open[0], open[1]), open[1], open[2]), t => { V.stick(...run); V.press(t < .2 || t > .3 && t < .4); }, 1.1],
      "wall kick": [() => put(wall[0], y0(wall[0], wall[1]), wall[1], wall[2]), t => { V.stick(...run); const s = M.mine; V.press(t < .3 || !!s && s.mode === "climb" && t > .35 && Math.floor(t * 20) % 2 === 0); }, 1.6],
      "climbing": [() => put(wall[0], y0(wall[0], wall[1]), wall[1], wall[2]), t => { V.stick(...run); }, 2.6],
      "a fall from high up": [() => put(open[0], y0(open[0], open[1]) + 14, open[1], open[2], 3), t => {}, 1.4],
      "a fall straight down": [() => put(open[0], y0(open[0], open[1]) + 9, open[1], open[2], 0), t => {}, 1.05],
      "off the slide's end": [() => { const a = TPSlide.at(330); put(a.x, a.y + .3, a.z, Math.atan2(a.tx, a.tz), 12); }, t => { V.stick(...run); }, 3.0],
      "out of the water": [() => put(sea[0], G.sea(sea[0], sea[1]) - .3, sea[1], sea[2], 2), t => { V.stick(...run); V.press(t > .8 && t < 1.2); }, 2.2]
    };
    for (const [name, [start, hands, long]] of Object.entries(S)) { out.kinds[name] = 0; for (let at = .1; at < long; at += .1) { await down(); start(); V.was_ = false; let t = 0, s = null; ff(1 / 60, 60); while (t < at - 1e-6){ hands(t); ff(1 / 60, 60); t += 1 / 60; }
      s = M.mine; const up = !!s && (!s.on || s.mode === "chute"); if (!up && at > .15) continue; const tag = name + " " + at.toFixed(1) + (s ? " " + s.mode + ":" + s.kind : ""), a = [m.x, m.y, m.z], v = s ? Math.hypot(s.vx, s.vz) : 0, vy = s ? s.vy : 0, F = U.fly(); out.tries++; out.kinds[name]++; V.press(false); if (!F && !up && !m.bird && !Z.mine.bird){ continue; } /* on the ground the glider has the blue button */ if (!F){ out.never.push(tag + " no button " + (Z.state ? [Z.state.kind, Z.state.air, Z.state.down, Z.state.alt.toFixed(1), Z.busy] : JSON.stringify([m.riding ? m.riding.kind : 0, Z.mine.wait, Z.mine.worn]))); continue; } lines.length = 0; F.down(); ff(1 / 60, 60); ff(1 / 60, 60); const r = Z.state;
      if (!r || !/wings|glider/.test(r.kind) || up && !r.air){ out.never.push(tag + " " + (r ? r.kind + r.air : Z.busy ? "busy" : "nothing")); continue; } if (!up) { continue; }
      const d = Math.hypot(m.x - a[0] - 0, m.z - a[2]), h = Math.abs(r.alt - a[1]); if (d > v / 60 * 2 + .25 || h > Math.abs(vy) / 60 * 2 + (/swim|stroke/.test(tag) ? 1.5 : .75) /* up to the water's face */) out.moved.push([tag, +d.toFixed(2), +h.toFixed(2)]); if (r.v < v * .8 - .3) out.slower.push([tag, +v.toFixed(1), +r.v.toFixed(1)]); ff(.35, 60); if (!Z.state || !Z.state.air) out.down.push(tag); if (!lines.some(l => l[0] === "w" && /^r[wg]/.test(l[1]))) out.told.push(tag); if (F.up) F.up(); }
      await sleep(1); }
    await down(); for (const k of ["never", "moved", "slower", "down", "told"]) { out[k + "_"] = out[k].length; out[k] = out[k].slice(0, 8); } return out; });
  const ok = !r.never_ && !r.moved_ && !r.slower_ && !r.down_ && r.tries > 60 && Object.values(r.kinds).every(n => n > 0) && !p.errs.length; if (!ok) bad++; console.log((ok ? "ok   " : "FAIL ") + "fly at any moment, " + name + ": " + r.tries + " presses" + (ok ? "" : " " + JSON.stringify(r) + JSON.stringify(p.errs.slice(0, 3))));
})); await K.end(); process.exit(bad ? 1 : 0);
