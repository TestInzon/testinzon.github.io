/* race-watch.js: who is home can look along the race at the players still on
   the way. Load it after race-bar.js.
   v2.320.0 (the owner, 25 Dec 2026: "when finishing a race before others, allow
   me to scrub through the preview to see the players lagging behind").
     Under the race on the waiting screen lies the whole road as one line with
   everybody's face on it. Drag the race or the line to look along it, tap a
   face or a car to go along with that player; it stays where you let go. One
   button leads back to the finish, and it goes there by itself when somebody
   comes in close, so nobody misses it.
     It shows places on the road, as the race itself does: never what somebody
   types, and no number of one player's in a round of two teams.
     Both roads ask view(shell) where to look (race-bar.js, race3d.js):
     { x, fast, id }   the middle of the picture, 0 to 1; fast while it is
                       being dragged; id of the player it goes along with
     null              as always */
window.RaceWatch = (function(){
  "use strict";
  const NEAR = 0.93, SPAN = 0.5, SHELLS = /Wait$|^stRace$/;   // Stamp the Word stays on its own round screen when you're done
  const S = { key: "", mode: "end", x: 1, id: "", held: false, told: {}, used: false, shell: null, rows: [], total: 0 };
  const still = !!(window.matchMedia && window.matchMedia("(prefers-reduced-motion: reduce)").matches);
  const clamp = function(v, a, b){ return Math.max(a, Math.min(b, v)); };
  function t(k, o){ return RRG.t(k, o); }
  function play(n){ try { if (window.TPSfx) window.TPSfx.play(n); } catch(e){} }
  function rows(){ return S.rows; }
  function row(id){ return rows().filter(function(r){ return r.id === id; })[0]; }
  function at(id){ return RaceMotion.at(id, performance.now()).x; }
  function coming(list){ return list.filter(function(r){ return !r.me && !r.finished && !r.offline; }); }
  function on(shell, list){
    const me = (list || []).filter(function(r){ return r.me; })[0];
    return SHELLS.test(shell.id) && !!me && me.finished && coming(list).length > 0;
  }
  function here(){ return S.mode === "follow" ? at(S.id) : S.mode === "free" ? S.x : 1; }
  function view(shell){ return shell && shell === S.shell && S.mode !== "end" ? { x: here(), fast: S.held || still, id: S.mode === "follow" ? S.id : "" } : null; }

  function build(shell){
    const box = document.createElement("div");
    box.className = "rw";
    box.innerHTML = '<p class="rw-hint"><span class="rw-hand" aria-hidden="true"></span><span class="rw-hint-t"></span>' +
      '<button type="button" class="rw-end">' + RRG.ic("flag") + '<b></b></button></p>' +
      '<div class="rw-line"><div class="rw-bar" role="slider" tabindex="0" aria-valuemin="0" aria-valuemax="100"><i class="rw-win"></i></div><div class="rw-faces"></div></div>';
    shell.appendChild(box); shell._rw = box; box._faces = {};
    const bar = box.querySelector(".rw-bar");
    bar.addEventListener("keydown", keys);
    box.querySelector(".rw-end").addEventListener("click", function(){ play("tap"); end(); bar.focus({ preventScroll: true }); });
    drag(box.querySelector(".rw-line"), true); drag(shell, false);
    return box;
  }
  /* ── looking along ── */
  function look(mode, x, id){ S.mode = mode; S.x = clamp(x, 0, 1); S.id = id || ""; if (!S.used){ S.used = true; if (S.shell && S.shell._rw) S.shell._rw.classList.add("rw-used"); try { localStorage.setItem("tp_rw_seen", "1"); } catch(e){} } draw(); }
  function end(){ S.mode = "end"; S.x = 1; S.id = ""; draw(); }
  function follow(id){ const r = row(id); if (!r) return; play("flick"); if (r.me || r.finished) end(); else look("follow", at(id), id); }
  /* sideways it looks along the race, up and down the page scrolls; a short press is a tap */
  function drag(el, line){
    let p = null;
    el.addEventListener("pointerdown", function(e){
      if (!S.shell || e.button > 0 || p) return;
      const road = line ? el : e.target.closest && e.target.closest(".rb-track, .r3d-host"); if (!road || !el.contains(road)) return;
      p = { id: e.pointerId, x: e.clientX, y: e.clientY, from: here(), road: road, w: Math.max(1, road.clientWidth), face: e.target.closest(line ? ".rw-face" : ".rb-edge[data-id]"),   // on the race: the sign at the edge of who is out of the picture
         moved: false };
    });
    el.addEventListener("pointermove", function(e){
      if (!p || e.pointerId !== p.id) return;
      const dx = e.clientX - p.x, dy = e.clientY - p.y;
      if (!p.moved){ if (Math.abs(dx) < 7) return; if (Math.abs(dy) > Math.abs(dx)){ p = null; return; } p.moved = true; S.held = true; p.x = e.clientX; try { p.road.setPointerCapture(p.id); } catch(x){} S.shell.classList.add("rw-held"); return; }
      e.preventDefault();
      look("free", line ? place(el, e.clientX) : p.from - (e.clientX - p.x) / p.w * reach());
    });
    const up = function(e){
      if (!p || e.pointerId !== p.id) return;
      const q = p; p = null; S.held = false; if (S.shell) S.shell.classList.remove("rw-held");
      if (q.moved || e.type !== "pointerup"){ if (q.moved) q.road.addEventListener("click", stop, { capture: true, once: true }); setTimeout(function(){ q.road.removeEventListener("click", stop, true); }, 60); return; }
      if (q.face) follow(q.face.dataset.id); else if (line) look("free", place(el, e.clientX)); else { const id = near(e.clientX, q.road); if (id) follow(id); }
    };
    el.addEventListener("pointerup", up); el.addEventListener("pointercancel", up);
  }
  function stop(e){ e.preventDefault(); e.stopPropagation(); }
  function place(el, x){ const b = el.getBoundingClientRect(); return clamp((x - b.left - 16) / Math.max(1, b.width - 32), 0, 1); }
  /* how much of the road the picture shows, for the finger to keep hold of it */
  function reach(){ const s = S.shell; if (s && s.classList.contains("r3d") && window.Race3D && Race3D.span) return Race3D.span(); return s && s._cam ? s._cam.b - s._cam.a : SPAN; }
  function near(x, road){
    const left = road.getBoundingClientRect().left; let best = "", d = 64;
    rows().forEach(function(r){
      const m = S.shell._markers && S.shell._markers[r.id], c = S.shell.classList.contains("r3d") ? Race3D.seen(r.id) : m && !m._off ? (function(){ const b = m.querySelector(".rb-rig").getBoundingClientRect(); return b.left + b.width / 2 - left; })() : null;
      if (typeof c === "number" && Math.abs(c - (x - left)) < d){ d = Math.abs(c - (x - left)); best = r.id; }
    });
    return best;
  }
  function keys(e){
    const step = { ArrowLeft: -0.04, ArrowDown: -0.04, ArrowRight: 0.04, ArrowUp: 0.04 }[e.key];
    if (step) look("free", here() + step);
    else if (e.key === "Home") look("free", 0);
    else if (e.key === "End") end();
    else if (e.key === "PageDown" || e.key === "PageUp"){   // to the next one still on the way
      const back = e.key === "PageDown", list = coming(rows()).map(function(r){ return { id: r.id, x: at(r.id) }; }).filter(function(r){ return r.id !== S.id && (back ? r.x < here() : r.x > here()); }).sort(function(a, b){ return back ? b.x - a.x : a.x - b.x; });
      if (list[0]) follow(list[0].id); else if (!back) end();
    } else return;
    e.preventDefault();
  }

  /* ── what it says and shows ── */
  function said(){
    const r = S.mode === "follow" && row(S.id); if (!r) return "";
    const left = Math.max(1, S.total - Math.round(r.p * S.total));
    return r.team ? t("rw.with", { name: r.name }) : t("rw.go", { name: r.name, n: left });
  }
  function draw(){
    const shell = S.shell, box = shell && shell._rw; if (!box) return;
    const say = box.querySelector(".rw-hint-t"), words = said() || t("rw.hint"); if (say._said !== words){ say._said = words; say.innerHTML = botWords(words); }   // v2.361.0: a bot's name with its robot
    box.classList.toggle("rw-says", S.mode === "follow");
    const x = here(), bar = box.querySelector(".rw-bar"), away = S.mode !== "end", w = Math.max(1, box.querySelector(".rw-faces").clientWidth);
    box.classList.toggle("rw-away", away);
    bar.setAttribute("aria-valuenow", Math.round(x * 100)); const v = away ? said() || Math.round(x * 100) + "%" : t("rw.atEnd"); if (bar.getAttribute("aria-valuetext") !== v) bar.setAttribute("aria-valuetext", v);
    const span = away ? reach() : 0.08, a = clamp(x - span / 2, 0, 1), b = clamp(x + span / 2, 0, 1), win = box.querySelector(".rw-win");
    win.style.transform = "translateX(" + (a * w).toFixed(1) + "px)"; win.style.width = ((b - a) * w + 32).toFixed(0) + "px";
    rows().forEach(function(r){ const f = box._faces[r.id]; if (f){ f.style.transform = "translateX(" + (at(r.id) * w).toFixed(1) + "px)"; const s = S.mode === "follow" && S.id === r.id; if (f.classList.contains("rw-with") !== s){ f.classList.toggle("rw-with", s); f.setAttribute("aria-pressed", String(s)); } } });
  }
  let running = false;
  function tick(){
    const s = S.shell;
    if (!s || s.hidden || !s.isConnected || !s.offsetParent || !s._rw || s._rw.hidden){ running = false; return; }
    draw(); requestAnimationFrame(tick);
  }
  /* with every painting of the race: is there anybody left to look at, and is somebody nearly home */
  function paint(shell, list, total){
    if (!SHELLS.test(shell.id)) return;
    if (!list || !on(shell, list)){ if (shell._rw && !shell._rw.hidden){ shell._rw.hidden = true; shell.classList.remove("rw-on", "rw-held"); } if (S.shell === shell){ S.mode = "end"; S.held = false; S.shell = null; } return; }
    const key = rrgRaceKey(); if (S.key !== key){ S.key = key; S.told = {}; S.mode = "end"; S.id = ""; list.forEach(function(r){ if (r.finished) S.told[r.id] = 1; }); }
    S.shell = shell; S.rows = list; S.total = total || 0;
    const box = shell._rw || build(shell), fresh = box.hidden || !box._lang; box.hidden = false; shell.classList.add("rw-on");
    if (shell.lastElementChild !== box && !S.held) shell.appendChild(box);   // always under the road, also when the 3D one arrives later
    const lang = document.documentElement.lang || "en";
    if (fresh || box._lang !== lang){
      box._lang = lang; box.querySelector(".rw-end b").textContent = t("rw.end"); box.querySelector(".rw-bar").setAttribute("aria-label", t("rw.bar"));
      let seen = false; try { seen = localStorage.getItem("tp_rw_seen") === "1"; } catch(e){} box.classList.toggle("rw-first", !seen && !still);
    }
    const have = {}, faces = box.querySelector(".rw-faces");
    list.forEach(function(r){
      have[r.id] = true; let f = box._faces[r.id];
      if (!f){ f = box._faces[r.id] = document.createElement("button"); f.type = "button"; f.dataset.id = r.id; f.innerHTML = '<img alt="">'; f.addEventListener("click", function(e){ if (!e.detail) follow(r.id); }); faces.appendChild(f); }   // a press is told by the drag above; this is the keyboard's
      const rec = avatarById(r.avatarId) || avatarById(DEFAULT_AVATAR_ID), img = f.firstChild, src = rec ? avatarSrc({ avatarId: rec.id, look: r.look }) : ""; if (src && img.getAttribute("src") !== src) img.setAttribute("src", src);
      const c = "rw-face" + (r.me ? " me" : "") + (r.team ? " tm-" + r.team : "") + (r.finished ? " home" : "") + (S.mode === "follow" && S.id === r.id ? " rw-with" : ""); if (f.className !== c) f.className = c;
      const bot = isBotSeat(r.id) ? " (" + t("sd.botSign") + ")" : "", l = r.finished ? t("rw.home", { name: r.name + bot }) : t("rw.face", { name: r.name + bot }); if (f.getAttribute("aria-label") !== l) f.setAttribute("aria-label", l);
      f.tabIndex = r.finished ? -1 : 0;
    });
    Object.keys(box._faces).forEach(function(id){ if (!have[id]){ box._faces[id].remove(); delete box._faces[id]; } });
    if (S.mode === "follow" && (!have[S.id] || row(S.id).finished)) end();
    // somebody comes in close: to the finish, once for each of them, unless the race is in your hand
    const close = list.filter(function(r){ return !r.me && !r.offline && !S.told[r.id] && (r.finished || r.p >= NEAR || (1 - r.p) * S.total <= 1.5); });
    if (close.length && !S.held){ close.forEach(function(r){ S.told[r.id] = 1; }); if (S.mode !== "end" && !(S.mode === "follow" && close.some(function(r){ return r.id === S.id; }))) end(); }
    draw(); if (!running){ running = true; requestAnimationFrame(tick); }
  }
  return { paint: paint, view: view, follow: follow, end: end, state: function(){ return { mode: S.mode, x: here(), id: S.id }; } };
})();
