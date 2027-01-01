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

// TALL, for any window, not only one with a list: it is as tall as what it holds (the owner, 2 January 2027, of "You were away for a while": "the size of the box is really
// tall with too much empty space"). In the page with the window itself or its selector: "" or what is wrong. What stands from the top of the screen to its foot (a menu at the side) is left out.
//   foot    more than 40 px stand empty under the last thing in it          gap     more than 120 px between two things, one under the other
export const TALL = sel => {
  const win = typeof sel === "string" ? [...document.querySelectorAll(sel)].find(e => e.checkVisibility({ visibilityProperty: true, opacityProperty: true })) : sel; if (!win) return "it isn't open";
  const r = win.getBoundingClientRect(), c = getComputedStyle(win), L = []; if (r.height > innerHeight * .92) return "";
  for (const e of win.querySelectorAll("*")){ if (e.closest(".cosy-seal, .cosy-wood") || e.parentElement && e.parentElement.closest("svg") || !e.checkVisibility({ visibilityProperty: true, opacityProperty: true })) continue; const g = getComputedStyle(e), own = [...e.childNodes].some(n => n.nodeType === 3 && n.data.trim()) || e.matches("img, svg, canvas, button, input, select, textarea, hr, video") || (/url|gradient/.test(g.backgroundImage) || !/, 0\)$|transparent/.test(g.backgroundColor)) && e.getBoundingClientRect().height < r.height * .8; if (!own) continue; const q = e.getBoundingClientRect(); if (q.height > 1 && q.width > 1 && q.bottom > r.top && q.top < r.bottom) L.push([q.top, q.bottom]); }
  if (!L.length) return ""; L.sort((a, b) => a[0] - b[0]); let end = r.top, gap = 0; for (const [a, b] of L){ if (end > r.top) gap = Math.max(gap, a - end); end = Math.max(end, b); }
  const foot = r.bottom - end - parseFloat(c.paddingBottom) - parseFloat(c.borderBottomWidth); return [foot > 40 ? Math.round(foot) + " px stand empty at its foot" : "", gap > 120 ? Math.round(gap) + " px stand empty in its middle" : ""].filter(Boolean).join(", "); };
