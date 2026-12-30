/* shell-ride.js: Lumi's own move: a friend rides on the shell, on land and in the water
   ─────────────────────────────────────────────────────────────────
   The owner, 29 Dec 2026: "It will be good if every avatar has a shstick of their own". Lumi presses Hop on beside a friend and goes down on all fours; the friend gets on by their own press, and off
   again whenever they like (Get off, Jump, or simply by doing something else). Lumi can set them down, too. Nobody is ever carried without having pressed, and nobody is held.
     const Z = shells({ V, near, play, say(words, ms), clock, calm, me(): my avatar's id, name(id), friend(id), net(), busy(): not just now, off(p): they stand on their own again })
     Z.button()        what Lumi's own button does just now: "on" (a friend is beside me, or on their way up), "hop" (somebody sits up there), "" (nobody near: she spins, move-core.js)          Z.heard(id, key, line)  true: it was one of mine          Z.gone(id)          Z.on  whose shell I sit on, ""
     Z.low(p)          Lumi goes on all fours: with somebody on the shell, or waiting for them (square-move.js asks, and calls Z.crawl for the body)          Z.after(dt)  once everybody stands where they
                       are in this picture: whoever rides is put onto the shell          Z.end()
   Over the wire: "carry|t" in place of an act, t in base 36: hop on, until twenty seconds later; "carry|0" no more. And from whoever rides, in place of their walk: "k|t|s12|x|z", on whose shell and
   where it began. Every page works out the rest: they sit where that page shows Lumi. Both say it themselves, so a line of one's own can't put anybody else anywhere.
   Checked by tests/check-v2-shell.js (the lines) and tests/shell.mjs (two people, every way off). */
import * as THREE from './vendor/three-0.160.0.module.min.js';
const WAIT = 20000, REACH = 3.4, clamp = (x, a, b) => Math.min(b, Math.max(a, x)), soft = x => { x = clamp(x, 0, 1); return x * x * (3 - 2 * x); };
export const C = {
  offer: t => 'carry|' + (t ? Math.round(t).toString(36) : '0'), rides: (t, host, x, z) => ['k', Math.round(t).toString(36), host, x.toFixed(1), z.toFixed(1)].join('|'),
  read(s) { let m = /^carry\|(0|[0-9a-z]{6,9})$/.exec(String(s || '')); if (m) return { k: 'offer', t: m[1] === '0' ? 0 : parseInt(m[1], 36) }; m = /^k\|([0-9a-z]{6,9})\|(s\d{1,2}|f[0-9a-z]{12})\|(-?\d{1,4}\.\d)\|(-?\d{1,4}\.\d)$/.exec(String(s || '')); return m ? { k: 'rides', t: parseInt(m[1], 36), host: m[2], x: +m[3], z: +m[4] } : null; }
};
export function shells(o) {
  const { V } = o, G = V.G, ups = new Map() /* who rides: { host, t, seat } */, offers = new Map() /* who waits for somebody: until when */, P = id => G.people.get(id), mine = () => G.me && G.me.id, a = new THREE.Vector3(), b = new THREE.Vector3(), c = new THREE.Vector3();
  let dead = false, listed = '', offered = 0, carried = false;
  const on = () => { const u = ups.get(mine()); return u ? u.host : ''; }, load = id => { for (const [g, u] of ups) if (u.host === id && P(g)) return g; return ''; }, asks = id => (offers.get(id) || 0) > o.clock() && !load(id);
  const wire = id => id === mine() ? (o.net() || {}).id || '' : id, local = id => o.net() && id === o.net().id ? mine() : id;
  /* may Lumi carry just now: on foot or swimming, not in a seat, a boat, a race, under the water */
  const able = h => !!h && !h.riding && !(h.act && h.act.still) && !(h.mv && h.mv.s && /^(dive|chute|nap|dig|ball|climb)$/.test(h.mv.s.mode));
  const free = p => !!p && !p.riding && !(p.mv && p.mv.s && /^(dive|chute)$/.test(p.mv.s.mode));
  /* on: they climb up in a third of a second, from wherever they stood, and sit */
  function seat(id, host, t) { const p = P(id), h = P(host); if (!p || !h || id === host || ups.get(host)) return false; if (load(host) && load(host) !== id) return false; const u = { host, t, p, x: p.x + p.ax, y: p.y, z: p.z + p.az, u: 0, way: p.way }; if (p.act) p.stop(); if (p === G.me) { V.moves.drop(); G.push(0, 0); V.moves.pressed = false; u.way = p.way; } else V.moves.quit(p); p.mv = null; p.body.off(); p.ax = p.az = 0; p.going = false; p.spot.visible = false; ups.set(id, u); offers.delete(host);
    u.step = p.step = (dt, now) => { p.dt = dt; p.in = 1; p.w.root.scale.setScalar(p.w.root.scale.x || 1); p.eyes(); p.w.update(dt, now / 1000); };
    p.w.step = () => { const B = p.w.bones, w = p.w; if (B.root) B.root.position.x = B.root.position.z = 0; if (B.tail1 && w.id !== 'finn') B.tail1.rotation.x += .42; p.body.loose(); }; p.w.pose(['koki', 'kiki', 'maggie'].includes(p.w.id) ? 'mvPerchWing' : 'mvPerch', { speed: 11 }); p.w.express('happy', { hold: 2.2 }); if (h.w) h.w.express('happy', { hold: 1.6 }); o.play('rideOn', id, host); return true; }
  /* off: beside Lumi, to the side where there is room; up in the air or out on the water simply from where they sit */
  function down(id, how) { const u = ups.get(id); if (!u) return; ups.delete(id); const p = P(id); if (!p || p !== u.p) return; if (p.step === u.step) delete p.step; p.w.step = p.afoot; p.spot.visible = true; p.body.here && p.body.here(); if (p.w.root.parent) p.w.pose('stand');
    const h = P(u.host), F = V.moves.ground_, q = h ? h.q : p.q; let x = p.x, z = p.z; if (h) { for (const s of [1, -1]) { const X = h.x + Math.cos(q) * .95 * s, Z = h.z - Math.sin(q) * .95 * s, f = F.floor(X, Z, p.y); if (!F.out(X, Z) && F.wall(X, Z, p.y) <= p.y + .3 && Math.abs(f - h.y) < 1.2) { x = X; z = Z; break; } } }
    if (p === G.me) { const v = h ? Math.hypot(h.vx, h.vz) : 0; V.moves.from(p, { x: how === 'jump' ? p.x : x, y: how === 'jump' ? p.y : Math.max(p.y - .1, F.floor(x, z, p.y)), z: how === 'jump' ? p.z : z, q, v: Math.min(v, 5), vy: how === 'jump' ? 6.5 : 1.6 }); p.x = V.moves.mine.x; p.z = V.moves.mine.z; V.moves.pressed = false; } else { p.y = F.floor(p.x, p.z, p.y); }
    if (how !== 'quiet') o.play('rideOff', id, u.host); }
  /* ── what I do ── */
  const beside = () => { const m = G.me; if (!m) return ''; let best = '', d = REACH; for (const p of G.people.values()) if (p && p !== m && p.id[0] !== '~' && o.friend(p.id) && !ups.has(p.id) && free(p)) { const r = Math.hypot(p.x - m.x, p.z - m.z); if (r < d && Math.abs(p.y - m.y) < 2) { d = r; best = p.id; } } return best; };
  const tell = t => { offered = t; const N = o.net(); if (N) N.line('d', C.offer(t)); };
  function ask() { const m = G.me; if (!m || !able(m)) return false; offers.set(m.id, o.clock() + WAIT); tell(o.clock()); const f = beside(); if (f) o.say('waits', f); o.play('rideAsk', m.id, ''); return true; }
  function stop() { const m = G.me; if (!m) return; const g = load(m.id); offers.delete(m.id); tell(0); if (g) { ups.get(g).no = o.clock(); down(g); } }
  function getOn(host) { const m = G.me, h = P(host); if (!m || !h || !asks(host) || !able(h) || !free(m) || o.busy()) return false; if (!seat(m.id, host, o.clock())) return false; const N = o.net(); if (N) N.line('w', C.rides(o.clock(), wire(host), m.x, m.z)); o.say('on', host); o.done('on'); return true; }
  const getOff = how => { if (on()) down(mine(), how); };
  const Z = {
    ups, offers, get on() { return on(); }, load, asks, ask, stop, getOn, getOff,
    button() { const m = G.me; if (!m || on()) return ''; if (load(m.id)) return 'hop'; if ((offers.get(m.id) || 0) > o.clock()) return 'on'; return able(m) && beside() ? 'on' : ''; }, get waits() { const m = G.me; return !!m && (offers.get(m.id) || 0) > o.clock(); }, get carries() { const m = G.me; return m ? load(m.id) : ''; },
    heard(id, key, line) { const m = C.read(line); if (!m) return false; if (m.k === 'offer' && key === 'd') { const till = m.t ? m.t + WAIT : 0, was = load(id); if (till > o.clock()) offers.set(id, till); else { offers.delete(id); if (!m.t && was) down(was); /* set down: whoever sat there hears it here, too, and says so with their own next line */ } return true; }
      if (m.k === 'rides' && key === 'w') { const host = local(m.host), u = ups.get(id); if (u && u.host === host) return true; if (u) down(id, 'quiet'); const h = P(host); /* only onto the shell of a turtle, and onto mine only while I have asked, or carry them already */ if (host === mine() && !(offered && o.friend(id))) return true; if (h && h.w.id !== 'lumi') return true; Z.wait.set(id, { host, t: m.t, x: m.x, z: m.z }); return true; } return true; },
    wait: new Map(), /* walks, rides or stands again: their own next line says so */ walks(id) { Z.wait.delete(id); if (ups.has(id)) down(id); }, gone(id) { Z.wait.delete(id); offers.delete(id); const g = load(id); if (g) down(g); down(id, 'quiet'); },
    /* ── the body ── */
    low(p) { return p.w.id === 'lumi' && !p.act && !p.riding && (!!load(p.id) || (offers.get(p.id) || 0) > o.clock()) && able(p); },
    crawl(p, w, dt) { dt = dt || 0; const B = w.bones, R = B.root, k = w.root.scale.y || 1, s = p.mv && p.mv.s, m = p.cr || (p.cr = { u: 0, c: 0 }), quiet = o.calm(); m.u = Math.min(1, m.u + dt / .28); const u = soft(m.u), v = Math.hypot(p.vx, p.vz), wet = !!s && s.mode === 'swim', air = !!s && !s.on && !wet; if (m.n !== w) { m.n = w; w.pose('mvCarry', { speed: 12 }); if (p.mv) p.mv.n = ''; }
      m.c += dt * (wet ? 1.8 + v * 1.3 : v * 3.1); const go = wet ? .6 : clamp(v / .8, 0, 1), st = Math.sin(m.c), hip = .52, lean = 1.16; R.rotation.x += lean * u; R.position.y += ((hip - hip * Math.cos(lean)) * .55 + (wet ? .16 : -.05) + (quiet ? 0 : Math.abs(Math.sin(m.c)) * .02 * go)) * u / k; R.position.z -= hip * Math.sin(lean) * .82 * u; if (!quiet) R.rotation.z += st * .05 * go * u; if (B.head) B.head.rotation.x -= .92 * u;
      for (const [e, g] of [['L', 1], ['R', -1]]) { const l = B['leg' + e], h = B['arm' + e], z = g * st * go; if (l) l.rotation.x += (air ? .3 : 0) - z * (wet ? .30 : .42); if (h) { Z.q.setFromAxisAngle(Z.x, (air ? .5 : 0) - z * (wet ? .55 : .42)); h.quaternion.premultiply(Z.q); if (wet) { Z.q.setFromAxisAngle(Z.y, g * .35 * Math.cos(m.c)); h.quaternion.premultiply(Z.q); } } } return true; },
    up(p, w) { if (p.cr) { p.cr = null; if (p.mv) p.mv.n = ''; else if (!p.act) w.pose('stand', { speed: 9 }); } }, q: new THREE.Quaternion(), x: new THREE.Vector3(1, 0, 0), y: new THREE.Vector3(0, 1, 0),
    after(dt) { if (dead) return; const t = o.clock(), m = G.me;
      for (const [id, k] of Z.wait) { const p = P(id), h = P(k.host); if (p && h && h.w.id === 'lumi' && !p.riding && Math.hypot(p.x - h.x, p.z - h.z) < 40) { Z.wait.delete(id); if (!seat(id, k.host, k.t)) continue; } }
      for (const [id, u] of [...ups]) { const p = P(id), h = P(u.host); if (!p || p !== u.p) { ups.delete(id); continue; } if (!h || !able(h)) { down(id); continue; }
        if (p === m) { if (V.moves.pressed || V.moves.held) { V.moves.press(false); down(id, 'jump'); continue; } if (p.act && p.act.still || p.riding || p.way !== u.way) { const w = p.way; down(id); if (p.way !== w && w !== u.way && w.k === 'p') p.way = w; continue; } }
        if (p.step !== u.step) { ups.delete(id); p.w.step = p.afoot; continue; }
        /* on the shell: behind Lumi's shoulders when they stand upright, on top of the back on all fours */ const B = h.w.bones; h.w.root.updateMatrixWorld(true); const e = (B.chest || B.root).matrixWorld; a.set(0, -.27, -.30).applyMatrix4(e); b.set(0, -.27, -1.30).applyMatrix4(e).sub(a).normalize(); a.y += clamp(b.y, 0, 1) * .10 - (1 - clamp(b.y, 0, 1)) * .17; if (b.y < .5) a.addScaledVector(c.set(b.x, 0, b.z), .16 * (1 - b.y));
        u.u = Math.min(1, u.u + dt / .36); const w = soft(u.u), hop = o.calm() ? 0 : Math.sin(u.u * Math.PI) * .45; p.x = u.x + (a.x - u.x) * w; p.z = u.z + (a.z - u.z) * w; p.y = u.y + (a.y - u.y) * w + hop; const d = h.q - p.q; p.q += (d - Math.round(d / (Math.PI * 2)) * Math.PI * 2) * (1 - Math.exp(-dt * 16)); p.vx = h.vx; p.vz = h.vz; p.set(); }
      /* what I can press */ let who = ''; if (m && !on() && !o.busy() && free(m)) { let d = REACH; for (const [id] of offers) if (id !== m.id && asks(id) && o.friend(id)) { const h = P(id); if (!h || h.w.id !== 'lumi') continue; const r = Math.hypot(h.x - m.x, h.z - m.z); if (r < d && Math.abs(h.y - m.y) < 2) { d = r; who = id; } } } const key = on() ? 'off' : who; if (key !== listed) { listed = key; o.entry(key, who); } const c_ = !!load(mine()); if (c_ !== carried) { carried = c_; o.hosts(c_); }
      if (offered && offered + WAIT < t && !load(mine())) offered = 0; },
    end() { dead = true; for (const id of [...ups.keys()]) down(id, 'quiet'); offers.clear(); o.entry('', ''); } };
  return Z;
}
