// tests/press-kit.mjs — puts a finger on everything that can be pressed in one view and looks at the picture (used by press.mjs)
export const before = () => { // runs before the page's own code: who listens for a press?
  window.PRK = new Set(); const add = EventTarget.prototype.addEventListener;
  EventTarget.prototype.addEventListener = function(k, f, o){ if (/^(click|pointerup|touchend)$/.test(k) && this instanceof Element) PRK.add(this); return add.call(this, k, f, o); };
  add.call(window, "click", e => { if (window.PRHOLD){ e.preventDefault(); e.stopImmediatePropagation(); } }, true);
};
const list = () => {
  const vis = e => { const r = e.getBoundingClientRect(); return r.width > 5 && r.height > 5 && !e.disabled && getComputedStyle(e).pointerEvents !== "none" && e.checkVisibility({ checkOpacity: true, checkVisibilityCSS: true }); };
  const hand = e => getComputedStyle(e).cursor === "pointer", all = [...document.body.querySelectorAll("*")].filter(vis), seen = {};
  // a hand begins here, or a button or a link stands here
  window.PRL = all.filter(e => !(e instanceof SVGElement) && !/^(INPUT|TEXTAREA|OPTION)$/.test(e.tagName) && (e.matches("button, a[href], summary, [role=button], [role=switch], [role=tab]") || (hand(e) && !hand(e.parentElement))))
    .filter(e => !e.querySelector("input[type=text]"));
  const PS = new Set(PRL), inside = e => { while ((e = e.parentElement)) if (PS.has(e)) return true; return false; };
  const deaf = all.filter(e => (PRK.has(e) || e.onclick) && !hand(e) && !e.matches("input, textarea") && !inside(e) && ![...PRL].some(k => e.contains(k)));
  const blue = all.concat(document.documentElement).filter(e => !/, 0\)$|transparent/.test(getComputedStyle(e).webkitTapHighlightColor)).length;
  return { blue, deaf: [...new Set(deaf.map(e => e.tagName + "." + e.className + "#" + e.id))], items: PRL.map((e, i) => { const s = e.tagName + "." + e.className + "|" + e.parentElement.className; seen[s] = (seen[s] || 0) + 1; return { i, n: seen[s], t: (e.innerText || "").trim().replace(/\s+/g, " ").slice(0, 26) || e.getAttribute("aria-label") || e.id, c: e.tagName.toLowerCase() + "." + [...e.classList].slice(0, 2).join(".") }; }) };
};
const aim = async i => { const e = PRL[i]; if (!e || !e.isConnected) return null; e.scrollIntoView({ block: "center", inline: "center", behavior: "instant" }); await new Promise(r => setTimeout(r, 60)); const r = e.getClientRects()[0]; if (!r) return null;
  for (const [fx, fy] of [[.5, .5], [.3, .5], [.7, .5], [.12, .5], [.5, .15], [.5, .85], [.9, .85], [.1, .2]]){ const x = r.left + r.width * fx, y = r.top + r.height * fy, h = document.elementFromPoint(x, y); if (!h || !e.contains(h)) continue; const own = h.closest("button, a[href], summary, [role=button], [role=switch], [role=tab], input"); if (own && own !== e && e.contains(own)) continue; return { x, y, box: [r.left, r.top, r.width, r.height], sx: scrollX, sy: scrollY }; } return null; };
const held = i => { const e = PRL[i], m = document.querySelector("[data-press]"), c = m && getComputedStyle(m); return { marked: !!m && (m === e || m.contains(e) || e.contains(m)), how: m && m.getAttribute("data-press"), active: !!m && m.hasAttribute("data-held"), down: c && c.translate, sel: c && c.userSelect }; };
// → what is wrong in this view
export async function press(p, o = {}){
  const cdp = await p.createCDPSession(), wrong = [], r = await p.evaluate(list); if (r.blue) wrong.push(r.blue + " elements still have the browser's square"); if (o.deaf) wrong.push(...r.deaf.map(d => "listens but shows no hand: " + d)); let n = 0;
  await p.evaluate(() => { window.PRHOLD = 1; const s = document.createElement("style"); s.textContent = "*,*::before,*::after{animation-play-state:paused!important;caret-color:transparent!important}"; document.head.append(s); });
  const V = await p.evaluate(() => [innerWidth, innerHeight, devicePixelRatio]), D = V[2], pic = clip => p.screenshot({ clip, captureBeyondViewport: false, encoding: "base64" });
  for (const x of r.items.filter(x => x.n <= 1)) for (let go = 0; go < 3; go++){ const a = await p.evaluate(aim, x.i); if (!a) break; const [l, t, w, h] = a.box, X = Math.max(0, l - 6), Y = Math.max(0, t - 6), clip = { x: X + a.sx, y: Y + a.sy, width: Math.min(V[0] - X, w + 16), height: Math.min(V[1] - Y, h + 16) }; if (!(clip.width > 6 && clip.height > 6)) break;
    const was = await pic(clip); await cdp.send("Input.dispatchTouchEvent", { type: "touchStart", touchPoints: [{ x: a.x, y: a.y }] }); await new Promise(f => setTimeout(f, 180 + go * 300)); const s = await p.evaluate(held, x.i).catch(() => null), now = await pic(clip).catch(async e => { console.log(x, a, clip, await p.evaluate(() => [location.href, scrollY, document.querySelector("[data-press]")?.outerHTML.slice(0,200)])); return was; }); if (o.keep) o.keep(x, was, now);
    await cdp.send("Input.dispatchTouchEvent", { type: "touchCancel", touchPoints: [] }); await new Promise(f => setTimeout(f, 60));
    const share = await p.evaluate(async (a, b) => { const g = async s => { const i = new Image(); i.src = "data:image/png;base64," + s; await i.decode(); const c = document.createElement("canvas"); c.width = i.width; c.height = i.height; const x = c.getContext("2d", { willReadFrequently: true }); x.drawImage(i, 0, 0); return x.getImageData(0, 0, i.width, i.height).data; }; const A = await g(a), B = await g(b); let n = 0; for (let k = 0; k < A.length; k += 4) if (Math.abs(A[k] - B[k]) + Math.abs(A[k + 1] - B[k + 1]) + Math.abs(A[k + 2] - B[k + 2]) > 24) n++; return n; }, was, now) / Math.max(1, Math.min(w, V[0]) * h * D * D);
    const need = s && s.how === "words" ? .015 : .25, ok = s && s.marked && s.active && share >= need;
    if (!ok && go < 2) continue; // the page may still have been moving: once more, then once more with patience
    n++; if (!ok) wrong.push(`"${x.t}" ${x.c}: ${!s || !s.marked ? "no press" : !s.active ? "not held" : "nothing to see (" + Math.round(share * 100) + "%)"}`); break; }
  return { n, wrong };
}
