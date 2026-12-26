/* arrange.js — v2.558.0 · My house: every piece where its owner wants it (the owner, 26 Dec 2026: "I was also thinking allowing the users a way to
   adjust where the furnishings go"). While it is on, a finger on a piece moves the piece and anywhere else turns the view; without it nothing can be moved by
   mistake. arrange3d.js does the moving and knows where there is room, shells.js keeps it, one arrangement for each character's garage.
     TPArrange.start({ h3, who, list, names, owned, show(list), save(list, then), paint, done })   .on()   .html()   .act(what)   .pick(name)   .stop()
   Every change is saved at once, so leaving the page loses nothing; "As it was" brings back the garage as it stood when somebody began. */
(function(){
  "use strict";
  var W = {
    title: ["Arrange your garage", "차고 배치하기"], how: ["Drag a thing to move it. Tap it to turn it or put it away.", "물건을 끌어서 옮겨요. 톡 누르면 돌리거나 치울 수 있어요."],
    keys: ["With a thing picked: arrow keys move it, R turns it, Delete puts it away, Escape lets go.", "물건을 고른 뒤 방향키로 옮기고, R로 돌리고, Delete로 치우고, Esc로 놓아요."],
    turn: ["Turn {what}", "{what} 돌리기"], wall: ["{what} to another wall", "{what} 다른 벽으로"], away: ["Put away {what}", "{what} 치우기"], undo: ["Undo", "되돌리기"], was: ["As it was", "처음대로"], ok: ["Done", "완료"],
    here: ["In your garage", "차고에 있어요"], out: ["Put away", "보관 중"], shelf: ["Your things", "내 물건"], n: ["{n} of {m} in this garage", "이 차고에 {n}개, {m}개까지"],
    back: ["No room there, so it went back.", "그 자리는 좁아서 제자리로 돌아왔어요."], stuck: ["No room for that here.", "여기서는 자리가 없어요."], full: ["This garage is full. Put something away first.", "차고가 꽉 찼어요. 먼저 하나를 치워 주세요."], none: ["No free place for it. Move something first.", "놓을 자리가 없어요. 먼저 다른 걸 옮겨 주세요."],
    moved: ["{what} moved", "{what} 옮겼어요"], gone: ["{what} put away", "{what} 치웠어요"], came: ["{what} is in your garage", "{what} 차고에 놓았어요"], undone: ["Undone", "되돌렸어요"], reset: ["As it was before", "처음 모습으로 돌아왔어요"], fail: ["That wasn't saved. Please try again.", "저장하지 못했어요. 다시 시도해 주세요."]
  };
  var o = null, A = null, list = [], first = "", steps = [], held = "", said = "", quiet = true, box = null, raf = 0, dragging = false, C = null;
  function ko(){ return RRG.langPref() === "ko" ? 1 : 0; }
  function t(k, p){ var s = W[k][ko()]; return p ? s.replace(/\{(\w+)\}/g, function(m, x){ return p[x] == null ? "" : p[x]; }) : s; }
  function name(k){ return o.names[k][ko()]; }
  function say(k, p, bad){ said = t(k, p); quiet = !bad; }
  function sound(k){ if (window.TPSfx) TPSfx.play(k); }
  function has(k){ return list.some(function(e){ return e[0] === k; }); }
  // what the 3D shows is what is kept: it may have found another place than the usual one
  function keep(undone){
    var before = C.sayRoom(list); list = A.list(); if (C.sayRoom(list) === before) return; if (!undone) steps.push(before); if (steps.length > 60) steps.shift();
    var to = o; to.save(list, function(ok){ if (!ok && o === to){ say("fail", null, true); to.paint(); } });
  }
  function told(what, k){
    if (!o || !A && what !== "pick") return;
    if (what === "move"){ if (!dragging){ dragging = true; said = ""; put(); } return; }
    dragging = false;
    if (what === "pick"){ if (held !== k){ held = k; said = ""; if (k) sound("tap"); o.paint(); } }
    else if (what === "stay"){ keep(); say("moved", { what: name(k) }); sound("shell"); o.paint(); }
    else if (what === "back"){ say("back", null, true); sound("toggleOff"); o.paint(); }
    put();
  }
  /* the two buttons keep beside the piece in the hand, inside the part of the picture that is free */
  function put(){
    if (!box) return; var w = A && held && !dragging ? A.where() : null, f = document.getElementById("hsOver"), v = document.getElementById("hsView").getBoundingClientRect(), r = f.getBoundingClientRect(); box.classList.toggle("on", !!w); if (!w) return;
    var bw = box.offsetWidth, bh = box.offsetHeight, x = Math.max(r.left + 8, Math.min(r.right - bw - 8, v.left + (w.l + w.r) / 2 - bw / 2)), y = v.top + w.t - bh - 10; if (y < r.top + 4) y = Math.min(r.bottom - bh - 8, v.top + w.b + 10); y = Math.max(r.top + 4, y);
    box.style.transform = "translate(" + Math.round(x - v.left) + "px," + Math.round(y - v.top) + "px)";
  }
  function loop(){ raf = o ? requestAnimationFrame(loop) : 0; put(); }
  function buttons(){
    if (!box){ box = document.createElement("div"); box.className = "hs-grab"; document.getElementById("hsView").appendChild(box); }
    if (!held){ if (box.contains(document.activeElement)){ var c = document.querySelector("#hsBody .hs-card"); if (c) c.focus({ preventScroll: true }); } box._h = ""; box.innerHTML = ""; return; }
    var hangs = /wall|door/.test(C.THINGS[held][0]), h = '<button type="button" data-arr="turn" aria-label="' + escapeHTML(t(hangs ? "wall" : "turn", { what: name(held) })) + '">' + RRG.ic("turn") + "</button>" + '<button type="button" data-arr="away" aria-label="' + escapeHTML(t("away", { what: name(held) })) + '">' + RRG.ic("inbox") + "</button>";
    if (box._h !== h){ var f = box.contains(document.activeElement) ? document.activeElement.getAttribute("data-arr") : ""; box._h = h; box.innerHTML = h; if (f) box.querySelector('[data-arr="' + f + '"]').focus({ preventScroll: true }); }
  }
  function html(){
    var L = list.map(function(e){ return e[0]; }), rest = Object.keys(C.THINGS).filter(function(k){ return L.indexOf(k) < 0 && o.owned(k); }), same = C.sayRoom(list) === first; buttons();
    var cards = L.concat(rest).map(function(k){ var inside = L.indexOf(k) >= 0; return '<button type="button" class="hs-card' + (k === held ? " on" : "") + (inside ? "" : " out") + '" aria-pressed="' + (k === held) + '" data-arr-pick="' + k + '"><img src="' + o.pic(k) + '" alt="" width="130" height="95"><b>' + escapeHTML(name(k)) + "</b><span>" + escapeHTML(t(inside ? "here" : "out")) + "</span></button>"; }).join("");
    return '<div class="hs-info hs-arr"><h2>' + escapeHTML(t("title")) + "</h2><p>" + escapeHTML(t("how")) + '</p><p class="hs-keys">' + escapeHTML(t("keys")) + "</p></div>" + '<div class="hs-roll"><div class="hs-shelf' + (L.length + rest.length < 4 ? " few" : "") + '" role="group" aria-label="' + escapeHTML(t("shelf")) + '">' + cards + "</div></div>" +
      '<p class="hs-said' + (quiet ? "" : " bad") + '" role="status">' + (said ? escapeHTML(said) : "<i>" + escapeHTML(t("n", { n: list.length, m: C.MOST })) + "</i>") + "</p>" +
      '<div class="hs-go hs-arr-go">' + (steps.length ? '<button type="button" data-arr="undo">' + RRG.ic("undo") + escapeHTML(t("undo")) + "</button>" : "") + (same ? "" : '<button type="button" data-arr="was">' + escapeHTML(t("was")) + "</button>") + '<button type="button" class="primary" data-arr="ok">' + escapeHTML(t("ok")) + "</button></div>";
  }
  function show(l, then){ var to = o; return to.show(l).then(function(){ if (o !== to) return; A.again(); if (then) then(); to.paint(); put(); }); }
  function pick(k){
    if (!A) return; if (has(k)){ A.pick(held === k ? "" : k); return; }
    if (list.length >= C.MOST){ say("full", null, true); sound("toggleOff"); o.paint(); return; }
    show(list.concat([[k]]), function(){ if (A.left().indexOf(k) >= 0){ say("none", null, true); sound("toggleOff"); return; } A.pick(k); keep(); say("came", { what: name(k) }); sound("shell"); });
  }
  function act(a){
    if (!A) return; var k = held;
    if (a === "turn"){ if (!A.turn()) say("stuck", null, true); o.paint(); }
    else if (a === "away" && k){ show(list.filter(function(e){ return e[0] !== k; }), function(){ keep(); say("gone", { what: name(k) }); sound("toggleOff"); }); }
    else if (a === "undo" && steps.length){ show(C.parseRoom(steps.pop()), function(){ keep(true); say("undone"); sound("tap"); }); }
    else if (a === "was"){ show(C.parseRoom(first), function(){ keep(); say("reset"); sound("tap"); }); }
    else if (a === "ok") stop(true);
  }
  function key(e){
    if (!o || e.ctrlKey || e.metaKey || e.altKey || /^(INPUT|TEXTAREA|SELECT)$/.test((e.target || {}).tagName || "")) return; var d = { ArrowLeft: [-1, 0], ArrowRight: [1, 0], ArrowUp: [0, -1], ArrowDown: [0, 1] }[e.key], step = e.shiftKey ? .2 : .06;
    if (e.key === "Escape"){ e.preventDefault(); e.stopPropagation(); if (held) A.pick(""); else stop(true); return; } if (!held || !A) return;
    if (d) A.nudge(d[0] * step, d[1] * step); else if (/^r$/i.test(e.key)) act("turn"); else if (e.key === "Delete" || e.key === "Backspace") act("away"); else return; e.preventDefault(); e.stopPropagation();
  }
  function click(e){ var b = e.target.closest && e.target.closest("[data-arr], [data-arr-pick]"); if (!o || !b || b.disabled) return; if (b.hasAttribute("data-arr")) act(b.getAttribute("data-arr")); else pick(b.getAttribute("data-arr-pick")); }
  function start(p){
    C = window.TPShellsCore; o = p; held = said = ""; steps = []; quiet = true; dragging = false; list = p.list; first = C.sayRoom(list); document.body.classList.add("hs-arranging"); document.addEventListener("keydown", key, true); document.addEventListener("click", click);
    return p.show(list).then(function(){ if (o !== p) return null; return p.h3.arrange(told); }).then(function(a){ if (o !== p){ if (a) p.h3.arrange(null); return; } if (!a) return stop(true); A = a; list = A.list(); first = C.sayRoom(list); p.paint(); loop(); });
  }
  function stop(tell){
    if (!o) return; var p = o; cancelAnimationFrame(raf); o = null; if (A) p.h3.arrange(null); A = null; held = ""; if (box){ box.remove(); box = null; } document.body.classList.remove("hs-arranging"); document.removeEventListener("keydown", key, true); document.removeEventListener("click", click); if (tell) p.done();
  }
  window.TPArrange = { start: start, stop: stop, on: function(){ return !!o; }, html: html, state: function(){ return { list: list, held: held, steps: steps.length, a: A }; } };
})();
