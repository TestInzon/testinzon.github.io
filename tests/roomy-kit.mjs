// tests/roomy-kit.mjs — a list in an open window is never cut short while the screen has room (the owner, 28 December 2026: "invite
// friends modal that appears can be taller if affordable (on desktop at least too short)"). ROOMY runs in the page with the window's
// selector and returns one line per fault:
//   short   a part of it scrolls although the window could be more than 48 px taller between the top bar and the bar at the foot
//   off     the window reaches past the screen
//   empty   more than 40 px stand empty under what the window holds
export const ROOMY = sel => {
  const win = [...document.querySelectorAll(sel)].find(e => e.checkVisibility({ visibilityProperty: true, opacityProperty: true })); if (!win) return ["it isn't open"];
  const out = [], r = win.getBoundingClientRect(), q = e => e.getBoundingClientRect(), high = r.height, name = e => e.id ? "#" + e.id : "." + String(e.className).trim().split(/\s+/)[0];
  const bar = document.getElementById("pgBar"), foot = bar && !bar.hidden && bar.checkVisibility() && q(bar).top > innerHeight / 2 && +getComputedStyle(win).zIndex < 1000 ? q(bar).top : innerHeight, menu = document.querySelector("#topbar .tb-menu, #topbar button"), head = menu && q(menu).bottom > 0 && +getComputedStyle(win).zIndex < 1000 ? q(menu).bottom : 0;
  let page = false; for (let e = win.parentElement; e && e !== document.body; e = e.parentElement) if (/auto|scroll/.test(getComputedStyle(e).overflowY) && e.scrollHeight > e.clientHeight + 4) page = true; if (page) return out;   // on a very low screen the whole sheet scrolls, nothing in it is cut
  if (r.top < -1 || r.bottom > innerHeight + 1 || r.left < -1 || r.right > innerWidth + 1) out.push(`off: ${Math.round(r.left)} ${Math.round(r.top)} ${Math.round(r.right)} ${Math.round(r.bottom)} of ${innerWidth} x ${innerHeight}`);
  const free = foot - head - 32 - high; let hid = 0, who = null;
  for (const e of [win, ...win.querySelectorAll("*")]){ const c = getComputedStyle(e); if (!/auto|scroll|hidden|clip/.test(c.overflowY) || e.matches("img, svg, canvas, textarea, input, select") || !e.checkVisibility()) continue; const cut = e.scrollHeight - e.clientHeight; if (cut > 4 && /auto|scroll/.test(c.overflowY)){ hid += cut; who = who || e; } }
  if (who && free > 48) out.push(`short: ${Math.round(hid)} px of ${name(who)} are out of sight, and the window could be ${Math.round(free)} px taller`);
  const last = Math.max(...[...win.querySelectorAll("*")].filter(e => e.checkVisibility() && q(e).height && !e.children.length).map(e => q(e).bottom)); if (!who && r.bottom - last > 40 + parseFloat(getComputedStyle(win).paddingBottom)) out.push(`empty: ${Math.round(r.bottom - last)} px under what it holds`);
  return out; };
