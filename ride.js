/* ride.js — v2.731.0 · everything about riding in one call, for the page of the world
   ─────────────────────────────────────────────────────────────────
   It puts together how a ride moves and is told (ride-core.js), how it looks (ride3d.js), sounds (ride-sound.js) and is steered (ride-ui.js, ride.css). Before it the
   page loads ride-core.js, together-core.js and ride-ui.js as plain scripts, and sfx.js.

     const F = rideFloor(() => ground)                        the place we are in now (free, height, kind, spots …). company() gets the same: company({ floor: F, ways, camera: … })
     const R = riding({ S, C, R, company, floor: F, ways, host, view, clock, send, … })
       ways       { near, passes, route } of the place        host, view   where the buttons go; what a finger drags to look round
       send       { ride(line)    my way in place of a walk's line, on the very same key     stands(line)  my empty vehicle, "" for none: a key of its own, seldom
                    act(what, id) "bump" or "knock", as wave and high five are sent }
       friend(id) true: they may ride along with me and I with them (nobody without it)     name(id)   what they are called
       near big jumps say warn   the world's own list of things nearby, its large button, its jump, its line at the top, its kind warning (ride-ui.js)
       lang() lite calm   as everywhere      blocked(id)  true: neither slowed down for, nor touched, nor seen
       foot(x, y, run)    the stick and the keys on foot; without it company.push is used      own: false  the place has its own stick
       typing()           somebody writes: the keys rest       may()  false: nobody gets on just now (a round is being joined, say)
     R.step(dt) before company.step(dt), once a picture       R.camera   give it to company({ camera })
     R.told(id, line, place?) → true: it was a ride's       R.stands(id, line, place?)     place: the ground of whoever is in another place than I am
           R.act(id, what, x) → true: it was one of ours       R.gone(id)
     R.enter(x, z, q)   through a gate              R.mine  { riding, kind, near, far, coming, v }      R.off() .paint() .end()
   Switched off, riding() is never called and nothing of it is fetched: one line, RIDES in the world's own file. */
import { rides, rideFloor, kindOf } from './ride3d.js?v=2.1169.0';
import { voices, hit, NAMES } from './ride-sound.js?v=2.1169.0';
export { rideFloor, kindOf };
export function riding(o) {
  const Co = o.company, F = o.floor, me = () => Co.me, F0 = window.TPSfx, send = o.send || {}; let n = 0, dead = false, U = null;
  const V = voices({ line: () => F0 && F0.line ? F0.line() : null, most: o.lite ? 2 : 3 }); /* the sounds a handful at a time: all at once they held the page (v2.788.0) */ if (F0 && F0.preload) { const L = [].concat(NAMES); (function some() { if (dead || !L.length) return; F0.preload(L.splice(0, 3)); setTimeout(some, 90); })(); }
  const Z = rides({ S: o.S, C: o.C, eye: o.eye, view: o.view, R: o.R, ground: F, company: Co, ways: o.ways, clock: o.clock, lite: o.lite, calm: o.calm, blocked: o.blocked, friend: o.friend, name: o.name, away: o.away, cut: o.cut, seat: o.seat, doors: o.doors, runs: o.runs, afoot: o.afoot, bag: o.bag, said: l => send.ride && send.ride(l), stands: l => send.stands && send.stands(l), stepped: o.stepped,
    hulls: o.hulls, shadow: o.shadow, happened(what, x) { if (dead) return; hit(what, x); if (U) U.happened(what, x); if (what === 'on') setTimeout(() => V.blip(me() && me().id), 420); if ((what === 'bump' || what === 'knock') && x.mine && x.id && x.id[0] !== '~' && send.act) send.act(what, x.id); if (o.happened) o.happened(what, x); } });
  F.me = me; F.rides = () => { const L = []; for (const a of Z.all.values()) if (a.ride && a.ride.root.visible && Math.abs(a.ride.v || 0) < .4 && !(a.ride.h > .5) && !(o.blocked && o.blocked(a.id))) L.push(a.ride); return L; };
  if (o.host && window.TPRideUI) U = window.TPRideUI({ host: o.host, view: o.view, lang: o.lang, own: o.own, quiet: o.quiet, typing: o.typing, near: o.near, big: o.big, falls: o.falls, jumps: o.jumps, fast: o.fast, sprint: o.sprint, wet: o.wet, say: o.say, warn: o.warn, foot: o.foot || ((x, y, run) => Co.push(x, y, run)), Z: o.may ? new Proxy(Z, { get: (z, k) => k === 'on' || k === 'call' ? (...a) => o.may() ? z[k](...a) : false : z[k], set: (z, k, v) => { z[k] = v; return true; } }) : Z });
  return {
    Z, ui: U, camera: (C, p, dt) => Z.view.step(dt), get mine() { return Z.mine; }, get riding() { const p = me(); return !!(p && p.riding && p.riding.V); }, get view() { return Z.view; },
    step(dt) { if (dead) return; if (U) U.frame(); Z.step(dt); if (n++ % 4 === 0) V.frame(Z.heard()); },
    told: (id, line, place) => Z.told(id, line, place), stands: (id, line, place) => Z.where(id, line, place), gone: id => Z.gone(id), room: id => Z.room(id), along: (id, who) => Z.along(id, who), hovering: () => Z.hovering(), hold: on => Z.hold(on), enter: (x, z, q) => Z.enter(x, z, q), off: () => Z.off(), paint: () => U && U.paint(),
    /* somebody's ride has touched somebody: the page of whoever drove says so, the others work out from where the two are which way they sway */
    act(id, what, x) { if (what !== 'bump' && what !== 'knock') return false; const a = Co.people.get(id), b = Co.people.get(x); if (!a || !b || a === me() || o.blocked && (o.blocked(id) || o.blocked(x))) return true; const dx = b.x - a.x, dz = b.z - a.z, l = Math.hypot(dx, dz) || 1; if (l > 6) return true; const v = what === 'bump' ? 1.3 : Math.max(1.5, Math.min(8, Math.abs((a.riding ? a.riding.v : 0)) + 1)); if (what === 'knock' && b !== me()) return true; Z.met(x, what, dx / l, dz / l, v); if (what === 'bump' && b === me()) hit('bump', { mine: true }); return true; },
    end() { if (dead) return; dead = true; V.end(); if (U) U.end(); Z.end(); F.rides = F.me = null; }
  };
}
