/* character.js · choosing a character: the turning ring, and the quick window.
   ─────────────────────────────────────────────────────────────────────
   The owner, 25 Dec 2026: "clicking on the profile photo in the modal after
   pressing the top right pill initiates a carousel to quickly change character".

   1. createCarousel(box, { selectedId, onSelect }) is the site's one ring of ten:
      signing up, Edit mode, a guest's set-up and the window below. The one in
      front is chosen. It follows the finger, a flick takes it one further, the
      arrows and the arrow keys turn it by one, a tap brings a side one forward.
      Each wears what this player has put on it (shells.js) and has the eyes that
      are chosen below. A tap on the one in front, or another eye colour, brings its
      face close, in the ring's own place (the owner: "a closer preview of avatar face
      when most desired, e.g. when clicking again on the avatar when they're already
      selected"). Looking never picks anything. A tap, Escape, a phone's back or
      turning on goes back out.
      Where the device can, the one in front is the real 3D model (avatar3d.js; the owner,
      26 Dec 2026: "so that the user can start zooming in and out and rotating the avatar
      here"). A swipe always brings the next one, on the model too: a new player on a small
      phone swiped, as everybody does first, and only spun the one she had (2 Jan 2027).
      The round button at the top turns it, two fingers, the wheel or + and - go from the
      whole body to the eyes, a tap goes to the face and back. Close by, where no other one
      is in sight, a drag turns it. The arrows stand in the ring itself, always in view. Its picture stands there until the model is ready, and wherever there
      is no 3D it stays, with the picture of the face for a close look.
   2. TPCharacter.open({ from, scene, title, go, onDone }) is the quick window, the
      same on every page. All of it is optional:
        from    what was pressed; the focus goes back there
        scene   function(id){ return { src, line }; }  a picture behind the one in
                front and a line of words under its name (My house)
        title   function(){ return words }      go   function(id, name){ return words }
        onDone  function(id), once it is saved. Closing changes nothing.
      It saves to the account or the guest and tells the room (below).
   3. TPCharacter.seat(ref, record, room): a game hands in the player's own seat on
      every change. In a lobby the others see the new character at once. While a
      match is on they keep seeing the one it began with, on cars, cards and the
      podium, and the new one takes the seat when the room is back in the lobby.
   Origin doesn't load app-common.js: it hands in its own ways with use(). */
window.TPCharacter = (function(){
  "use strict";
  var W = {
    title: ["Change character", "캐릭터 바꾸기"], close: ["Close", "닫기"], now: ["You're {who} now", "지금은 {who}예요"], go: ["Change to {who}", "{who}로 바꾸기"],
    eyes: ["Use these eyes", "이 눈으로 하기"], done: ["Hello, {who}!", "안녕, {who}!"], saving: ["Saving…", "저장하는 중…"], fail: ["That didn't save. Try once more.", "저장하지 못했어요. 한 번 더 눌러 주세요."],
    wait: ["No connection yet. It saves by itself when you're back online.", "아직 연결이 없어요. 다시 연결되면 저절로 저장돼요."],
    later: ["The others see {who} when this game is over.", "이번 게임이 끝나면 다른 사람에게도 {who}로 보여요."],
    near: ["{who}. See the face up close", "{who}. 얼굴 가까이 보기"], far: ["{who} up close. Back to all characters", "가까이 본 {who}. 모든 캐릭터로 돌아가기"],
    closer: ["Closer", "가까이 보기"], away: ["Further away", "멀리 보기"], turn: ["Drag to turn", "끌어서 돌리기"], round: ["Turn around", "돌려 보기"],
    choose: ["Choose {who}", "{who} 선택"], prev: ["Previous character", "이전 캐릭터"], next: ["Next character", "다음 캐릭터"]
  };
  // what stands behind each, softly: its own colour, light enough for both looks of the page
  var TINT = { dolphin: "#4FB3E8", wombat: "#C98F5C", turtle: "#63B65B", cockatoo: "#EDBE2C", koala: "#97A4B4", platypus: "#B98252", kookaburra: "#5FA6DA", magpie: "#8C97AB", kangaroo: "#E3935A", wallaby: "#D98A6E" };
  var own = null;
  var hub = {
    lang: function(){ return RRG.langPref(); }, list: function(){ return AVATARS.map(function(a){ return a.id; }); }, first: function(){ return DEFAULT_AVATAR_ID; },
    name: function(id){ return rrgT("avatar." + id); }, species: function(id){ return rrgT("avatar." + id + ".species"); },
    root: "", eyeName: function(k){ return rrgT("eyes." + k); }, look: function(id, eye){ return TPLook.of(id, eye); }, src: function(id, look){ return avatarSrc({ avatarId: id, look: look }); },
    me: function(){ return { id: (RRG.identity() || rrgCachedIdentity() || {}).avatarId, eye: TPLook.eye() }; }, save: function(id, eye){ return RRG.saveProfile({ avatarId: id, eye: eye }); }
  };
  function H(){ return own || hub; }
  // 핀 → 핀으로, 핀이에요; 코다 → 코다로, 코다예요
  function tail(name){ var c = name.charCodeAt(name.length - 1) - 0xAC00; return c >= 0 && c < 11172 ? c % 28 : 0; }
  function t(k, name){
    var ko = H().lang() === "ko", s = W[k][ko ? 1 : 0]; if (!name) return s;
    if (ko){ var e = tail(name); if (e){ s = s.replace("{who}예요", "{who}이에요"); if (e !== 8) s = s.replace("{who}로", "{who}으로"); } }
    return s.replace("{who}", name);
  }
  function esc(s){ return String(s).replace(/[&<>"]/g, function(c){ return { "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" }[c]; }); }
  function calm(){ try { return matchMedia("(prefers-reduced-motion: reduce)").matches; } catch(e){ return false; } }

  // ── pictures there before they are looked at ──
  var held = {};
  function load(src){ if (!held[src]){ var i = held[src] = new Image(); i.src = src; i.ready = i.decode ? i.decode().then(function(){ return true; }, function(){ return false; }) : new Promise(function(f){ i.onload = i.onerror = f; }); } return held[src].ready; }
  // the panel at the top right calls this as it opens: the one in front and its neighbours first
  function face(id, eye){ return H().src(id, H().look(id, eye)); }
  function warm(){
    var ids = H().list(), n = ids.length, me = H().me(), at = Math.max(0, ids.indexOf(me.id)), order = ids.map(function(id, i){ var d = Math.abs(i - at); return [Math.min(d, n - d), id]; }).sort(function(a, b){ return a[0] - b[0]; });
    order.slice(0, 5).forEach(function(o){ load(face(o[1], me.eye)); });
    return Promise.all(order.slice(0, 3).map(function(o){ return load(face(o[1], me.eye)); })).then(function(){ order.slice(5).forEach(function(o){ load(face(o[1], me.eye)); }); });
  }

  // ── 3D ── a chip of its own to draw with, and a line that isn't being saved (?3d=always asks for it anyway, as in the games; a check sets TPRing3D)
  var VER = (function(){ try { return (/\?v=[\d.]+/.exec(document.currentScript.src) || [""])[0]; } catch(e){ return ""; } })();
  function able(){
    if (window.TPGL && TPGL.flat && TPGL.flat()) return false;      // Ultra low
    if (window.TPRing3D !== undefined) return !!window.TPRing3D; if (/[?&]3d=always\b/.test(location.search)) return true; var n = navigator.connection || {}; if (n.saveData || /2g/.test(n.effectiveType || "") || able.not) return false;
    if (able.is === undefined) able.is = window.TPGL ? TPGL.can(true) : (function(){ try { return !!document.createElement("canvas").getContext("webgl2", { failIfMajorPerformanceCaveat: true }); } catch(e){ return false; } })(); return able.is;
  }
  function lite(){ return Math.min(window.innerWidth, window.innerHeight) < 700 && (navigator.hardwareConcurrency || 4) <= 4; }

  // ── the ring ──
  // How each place in the ring stands, by its distance from the front: how far aside, turned, back, how big, how clear.
  // Worked out so that two on either side show and the rest wait unseen behind them (v2.0.7, v2.27.0, v2.30.0).
  // Where each head is in its large picture (768 across): left, top, right, chin, with a little air. The tips of Sunny's crest, of Roo's and
  // Wally's ears and the outer fur of Koda's may run out of the frame, or their faces would stay small. Then what pieces reach beyond the head.
  // A new head or piece: python3 tools/close.py measures it, tests/check-v2-close.js says where one is missing (a hat that is, is shown with room to spare).
  var HEAD = { dolphin: [158, 154, 610, 598], wombat: [146, 194, 614, 612], turtle: [166, 194, 600, 590], cockatoo: [196, 140, 625, 621], koala: [88, 198, 676, 590], platypus: [148, 160, 625, 561], kookaburra: [166, 142, 598, 600], kangaroo: [140, 172, 640, 654], wallaby: [122, 132, 646, 607], magpie: [160, 208, 608, 606] };
  var WORN = { "dolphin-coral": [183, 146, 585], "dolphin-fishhat": [131, 138, 636], "dolphin-headphones": [130, 321, 638], "dolphin-starfish": [481, 263, 579], "wombat-cap": [289, 130, 478], "wombat-ladybird": [496, 186, 586],
    "wombat-lamp": [180, 238, 578], "wombat-own": [498, 231, 617], "wombat-pencil": [501, 246, 610], "turtle-own": [481, 198, 660], "turtle-pearl": [472, 272, 587], "turtle-snail": [514, 302, 608],
    "turtle-sunhat": [103, 96, 661], "turtle-teacup": [251, 83, 500], "cockatoo-comb": [497, 343, 560], "cockatoo-rollers": [235, 261, 542], "cockatoo-star": [206, 270, 566], "cockatoo-sunflower": [481, 351, 564],
    "koala-beanie": [84, 0, 659], "koala-crown": [138, 81, 623], "koala-gumflower": [575, 351, 706], "koala-own": [116, 115, 667], "koala-sign": [577, 372, 671], "platypus-boater": [139, 147, 632],
    "platypus-dragonfly": [541, 189, 652], "platypus-duck": [302, 33, 462], "platypus-lily": [388, 142, 563], "platypus-own": [184, 182, 600], "kookaburra-butterfly": [487, 250, 608], "kookaburra-mic": [168, 394, 607],
    "kookaburra-partyhat": [248, 0, 496], "kookaburra-tophat": [185, 51, 620], "kangaroo-bushhat": [68, 199, 696], "kangaroo-desertpea": [517, 174, 673], "kangaroo-laurel": [160, 264, 605], "kangaroo-own": [191, 307, 573],
    "kangaroo-plaster": [545, 188, 648], "wallaby-bottlebrush": [263, 156, 550], "wallaby-olive": [446, 146, 629], "wallaby-own": [419, 192, 629], "wallaby-pinwheel": [463, 202, 641], "wallaby-pot": [279, 90, 489],
    "magpie-helmet": [112, 0, 632], "magpie-jewels": [501, 284, 604], "magpie-own": [206, 123, 621], "magpie-paperhat": [181, 15, 598], "magpie-ticket": [475, 278, 616] };
  var FAN = [[0, 0, 0, 1, 1], [56, 38, 78, .86, 1], [90, 44, 84, .72, .72], [104, 46, 88, .62, 0], [104, 47, 88, .6, 0], [104, 48, 88, .59, 0]];
  function carousel(box, o){
    o = o || {}; var solid = able();
    var ids = H().list(), n = ids.length, find = function(id){ var i = ids.indexOf(id); return i < 0 ? Math.max(0, ids.indexOf(H().first())) : i; };
    var core = window.TPShellsCore, eyeOf = function(k){ return core ? core.eyeOf({ eye: k }) : ""; };
    var sel = find(o.selectedId), pos = sel, wide = 1, eye = eyeOf(o.eye);
    box.innerHTML = ""; box.classList.add("car-wrap"); box.classList.toggle("can-3d", solid);
    var top = document.createElement("div"); top.className = "car-top";
    var stage = document.createElement("div"); stage.className = "car-stage";
    var cards = ids.map(function(id){
      var b = document.createElement("button"), who = H().name(id);
      b.type = "button"; b.className = "car-card"; b.setAttribute("data-avatar", id);
      b.innerHTML = '<span class="car-face"><img src="' + esc(face(id, eye)) + '" alt="" width="84" height="84" decoding="sync" draggable="false"></span><span class="car-lens" aria-hidden="true"><span class="tp-ic tp-ic-search" aria-hidden="true"></span></span><span class="avatar-name">' + esc(who) + '</span><span class="avatar-species">' + esc(H().species(id)) + "</span>";
      b.addEventListener("click", function(ev){ if (ids[sel] === id){ if (!ev.detail || ev.timeStamp - tapped > 400) near(); } else select(id, true); });
      stage.appendChild(b); return b;
    });
    var nav = document.createElement("div"); nav.className = "car-nav";
    nav.innerHTML = '<button type="button" class="car-arrow" data-car-prev aria-label="' + t("prev") + '"><span class="tp-ic tp-ic-left" aria-hidden="true"></span></button><span class="car-front-name" aria-live="polite"></span>' +
      '<button type="button" class="car-arrow" data-car-next aria-label="' + t("next") + '"><span class="tp-ic tp-ic-right" aria-hidden="true"></span></button>';
    top.appendChild(stage); top.appendChild(nav); box.appendChild(top);
    var eyes = document.createElement("div"); eyes.className = "eye-pick"; if (core) box.appendChild(eyes);
    var said = nav.querySelector(".car-front-name");
    // with the model in the middle there is more air: one on either side, whole, and a second where the page is wide
    function wideFan(){
      var w = cards[0].offsetWidth || 128, half = (stage.clientWidth || 320) / 2, sure = function(turn, deep, big, x){      // a card turned and set back, so that its middle is seen x points beside the middle
        var a = turn * Math.PI / 180, d = deep * wide, back = 900 / (900 + d * Math.cos(a)), on = w * .5 * big * back * Math.cos(a); x = x(on); return { f: [(x / back - d * Math.sin(a)) / w * 100, turn, deep, big, 1], x: x, on: on }; };
      var low = stage.clientHeight && stage.clientHeight < 216; box.classList.toggle("car-low", !!low); var big = Math.min(.66, Math.max(.5, (stage.clientHeight - (low ? 100 : 108)) / (cards[(sel + 1) % n].offsetHeight || 1)));      // between the round buttons above and below them, also where the ring is low
      var one = sure(28, 96, big, function(on){ return Math.min(half - on - 8, w * .5 + on + 26); }), two = sure(36, 110, big * .88, function(on){ return one.x + one.on + on * .8; }), f = two.f; f[4] = two.x + two.on < half ? .75 : 0;
      return [[0, 0, 0, 1, 1], one.f, f].concat([f, f, f].map(function(q){ return [q[0], q[1], q[2] + 4, q[3], 0]; }));
    }
    function draw(){
      var F = solid ? wideFan() : FAN; cards.forEach(function(c, i){
        var d = ((i - pos) % n + n) % n; if (d > n / 2) d -= n;
        var a = Math.min(5, Math.abs(d)), k = Math.floor(a), f = F[k], g = F[Math.min(5, k + 1)], m = function(q){ return f[q] + (g[q] - f[q]) * (a - k); }, s = d < 0 ? -1 : 1;
        c.style.transform = "translateX(" + (s * m(0)).toFixed(2) + "%) rotateY(" + (-s * m(1)).toFixed(2) + "deg) translateZ(" + (-m(2) * wide).toFixed(1) + "px) scale(" + m(3).toFixed(3) + ")";
        c.style.zIndex = String(20 - Math.round(a * 2)); c.style.opacity = m(4).toFixed(3); c.style.visibility = m(4) < .02 ? "hidden" : "visible";
      });
    }
    function name(){
      cards.forEach(function(c, i){ var f = i === sel, who = H().name(ids[i]); c.classList.toggle("front", f); c.tabIndex = f ? 0 : -1; c.setAttribute("aria-label", t(f ? model && model.close ? "far" : "near" : "choose", who)); });
      stage.style.setProperty("--cc", TINT[ids[sel]] || "");
      var w = H().name(ids[sel]) + " · " + H().species(ids[sel]); if (said.textContent !== w) said.textContent = w;
    }
    function front(i, fire){ if (i === sel) return; leave(); sel = i; name(); if (!g) arrive(); if (ids[i] === "dolphin" || eyes._of === "dolphin") paintEyes(); if (fire && typeof o.onSelect === "function") o.onSelect(ids[i]); }
    function select(id, fire){ far(true); var i = find(id); front(i, fire); pos = i; draw(); }
    function turn(by){ var had = top.contains(document.activeElement) && !nav.contains(document.activeElement); select(ids[(sel + by + n) % n], true); if (had) cards[sel].focus({ preventScroll: true }); }
    nav.querySelector("[data-car-prev]").addEventListener("click", function(){ turn(-1); });
    nav.querySelector("[data-car-next]").addEventListener("click", function(){ turn(1); });
    box.addEventListener("keydown", function(ev){ if (ev.key === "ArrowLeft" || ev.key === "ArrowRight"){ ev.preventDefault(); turn(ev.key === "ArrowLeft" ? -1 : 1); } });
    // on a computer the arrow keys work at once, also before anything in the ring was pressed; not while somebody writes or another window lies over it
    function keys(ev){
      if (ev.key !== "ArrowLeft" && ev.key !== "ArrowRight" || ev.defaultPrevented || ev.ctrlKey || ev.metaKey || ev.altKey || ev.shiftKey) return; var a = document.activeElement; if (!box.contains(top)){ document.removeEventListener("keydown", keys); return; }
      if (a && a !== document.body && a.checkVisibility && a.checkVisibility() || !top.checkVisibility || !top.checkVisibility()) return; var r = stage.getBoundingClientRect(), e = document.elementFromPoint(r.left + r.width / 2, r.top + r.height / 2); if (!e || !top.contains(e)) return;
      ev.preventDefault(); turn(ev.key === "ArrowLeft" ? -1 : 1);
    }
    document.addEventListener("keydown", keys);
    // ── the eyes (v2.296.0) ── the first is the character's own colour; a pick goes with the person when the character changes
    function paintEyes(){
      if (!core) return; var had = eyes.contains(document.activeElement); eyes._of = ids[sel];
      eyes.innerHTML = '<div class="eye-title">' + esc(H().eyeName("title")) + '</div><div class="eye-row" role="radiogroup" aria-label="' + esc(H().eyeName("title")) + '">' + [""].concat(core.EYES).map(function(k){
        return '<button type="button" class="eye-opt" role="radio" aria-checked="' + (k === eye) + '" tabindex="' + (k === eye ? 0 : -1) + '" data-eye="' + k + '"><i class="eye-' + (k || (ids[sel] === "dolphin" ? "finn" : "own")) + '" aria-hidden="true"></i><span>' + esc(H().eyeName(k || "own")) + "</span></button>"; }).join("") + "</div>";
      if (had) eyes.querySelector('[aria-checked="true"]').focus({ preventScroll: true });
    }
    function faces(){ cards.forEach(function(c, i){ var m = c.querySelector("img"), s = face(ids[i], eye); if (m.getAttribute("src") !== s) m.setAttribute("src", s); }); if (model) V.show(ids[sel], H().look(ids[sel], eye)); }
    function setEye(k, fire){
      k = eyeOf(k); if (k === eye && !fire) return; eye = k; faces(); paintEyes(); if (close) layers(); if (!fire) return;
      near(true); if (window.TPSfx) TPSfx.play("toggleOn"); if (typeof o.onSelect === "function") o.onSelect(ids[sel]);
    }
    eyes.addEventListener("click", function(ev){ var b = ev.target.closest(".eye-opt"); if (b) setEye(b.getAttribute("data-eye"), true); });
    eyes.addEventListener("keydown", function(ev){
      var all = core ? [""].concat(core.EYES) : [], by = { ArrowRight: 1, ArrowDown: 1, ArrowLeft: -1, ArrowUp: -1 }[ev.key]; if (!by) return;
      ev.preventDefault(); ev.stopPropagation(); setEye(all[(all.indexOf(eye) + by + all.length) % all.length], true);
    });
    // ── the face close by ── grows out of the picture in front, in the ring's own place, and goes back into it. The small
    // picture stands in until the large one is there: the face, and on it only what a colour or other eyes change.
    var close = null, watcher = null, grown = null;

    // ── the one in front, as the real model ──
    var V = null, model = null, opening = null, soon = 0, FACE = .7, pad = null;
    function begin(){
      if (!solid || opening) return; opening = import("./avatar3d.js" + VER).then(function(m){ FACE = m.FACE; if (opening) return m.open(stage, { calm: calm(), lite: lite(), only: !!o.window, tired: function(){ able.not = true; drop(); } }); })
        .then(function(v){ if (!v) return; if (!opening){ v.end(); return; } V = v; arrive(0); }).catch(function(e){ console.warn("avatar3d", e); drop(); });
    }
    // the picture's head on the stage: there the model begins
    function head(){ var a = stage.getBoundingClientRect(), i = cards[sel].querySelector("img").getBoundingClientRect(), h = HEAD[ids[sel]], k = i.width / 768; return { x: i.left - a.left - stage.clientLeft + (h[0] + h[2]) / 2 * k, y: i.top - a.top - stage.clientTop + (h[1] + h[3]) / 2 * k, h: (h[3] - h[1]) * k }; }
    function arrive(ms){
      clearTimeout(soon); if (!V) return; var there = new Promise(function(f){ setTimeout(f, ms === undefined ? 400 : ms); });      // it is fetched while its card still glides to the middle
      soon = setTimeout(function(){
        if (!V || g || model) return; var id = ids[sel]; V.zoom(close ? FACE : 0);
        V.show(id, H().look(id, eye), close ? null : head, there).then(function(ok){ if (!ok || !V || ids[sel] !== id || g) return; model = { close: false }; stage.classList.add("is-live"); if (close) far(true, true); sync(); if (!model.close) V.react("join"); }).catch(function(e){ console.warn("avatar3d", e); if (V && ids[sel] === id) drop(); });
      }, ms === undefined ? 140 : ms);
    }
    function leave(){ clearTimeout(soon); if (!V) return; if (model){ if (model.close) wayBack(false); model = null; stage.classList.remove("is-live", "is-close"); pads(); } V.hide(); }
    function drop(){ var v = V; leave(); V = null; opening = null; solid = false; box.classList.remove("can-3d"); if (v) v.end(); draw(); }
    function lay(){ if (V && !able()) drop(); }      // Ultra low picked meanwhile: the drawn picture
    document.addEventListener("tp-gfx", lay);
    // whether it is looked at from close by: the ring around it goes, a phone's back button comes back out
    function sync(){
      if (!model) return; var c = V.at() > .06; if (c !== model.close){ model.close = c; stage.classList.toggle("is-close", c); wayBack(c); name(); if (typeof o.onNear === "function") o.onNear(c); } pads();
    }
    function zoomTo(z){ if (!model) return; V.zoom(z); sync(); }
    function by(d){ var S = [0, .38, FACE, 1], at = V.at(), n = d > 0 ? S.filter(function(s){ return s > at + .05; })[0] : S.filter(function(s){ return s < at - .05; }).pop(); zoomTo(n === undefined ? (d > 0 ? 1 : 0) : n); }
    function wayBack(on){ if (watcher){ watcher.onclose = null; watcher.destroy(); watcher = null; } if (on && window.CloseWatcher) try { watcher = new CloseWatcher(); watcher.onclose = function(){ watcher = null; far(); }; } catch(e){ watcher = null; } }
    function pads(){
      if (!pad){ if (!model) return; pad = document.createElement("div"); pad.className = "car-pad"; pad.innerHTML = '<button type="button" data-z="1" aria-label="' + t("closer") + '"><span class="tp-ic tp-ic-plus" aria-hidden="true"></span></button><button type="button" data-z="-1" aria-label="' + t("away") + '"><span class="tp-ic tp-ic-minus" aria-hidden="true"></span></button><button type="button" class="car-round" data-turn aria-label="' + t("round") + '"><span class="tp-ic tp-ic-turn" aria-hidden="true"></span></button><span class="car-hint" aria-hidden="true"></span>'; stage.appendChild(pad);
        pad.addEventListener("click", function(ev){ var b = ev.target.closest("button"); if (b && model && b.hasAttribute("data-turn")) V.nudge(Math.PI / 1.2); else if (b && model){ by(+b.getAttribute("data-z")); if (b.classList.contains("off")) pad.querySelector("button:not(.off)").focus({ preventScroll: true }); } }); pad.addEventListener("pointerdown", function(ev){ ev.stopPropagation(); }); }
      var z = V ? V.at() : 0, B = pad.querySelectorAll("button"); [z > .97, z < .03].forEach(function(off, i){ B[i].classList.toggle("off", off); B[i].tabIndex = off ? -1 : 0; B[i].setAttribute("aria-label", t(i ? "away" : "closer")); });
      var h = pad.querySelector(".car-hint"); h.textContent = t("turn"); B[2].setAttribute("aria-label", t("round")); h.classList.toggle("off", !model || !model.close || turned());
    }
    function turned(yes){ try { if (yes) localStorage.setItem("tp_turned", "1"); return turned.is = turned.is || !!yes || localStorage.getItem("tp_turned") === "1"; } catch(e){ return turned.is = turned.is || !!yes; } }
    // what the frame shows of the picture: from just above the head to just under the chin, and whatever is worn on it, whole
    function frame(files){
      var h = HEAD[ids[sel]].slice(); files.forEach(function(f){ var p = /(wear\/)?big\/([a-z]+)(?:-([a-z]+)2?)?/.exec(f), a = p && WORN[p[2] + "-" + (p[1] ? p[3] : p[3] ? "" : "own")]; if (!a && p && p[1] && core && core.at(p[2], p[3]) === "head") a = [88, 20, 690, 0]; if (a) h = [Math.min(h[0], a[0]), Math.min(h[1], a[1]), Math.max(h[2], a[2]), h[3]]; });
      var s = close.querySelector(".car-big").style, w = h[2] - h[0], t = h[3] - h[1]; [["--x", (h[0] + h[2]) / 2], ["--w", w], ["--t", h[1]], ["--h", t]].forEach(function(v){ s.setProperty(v[0], (v[1] / 768).toFixed(4)); });
    }
    function layers(){
      var id = ids[sel], l = H().look(id, eye), col = core ? core.colourOf(id, l) : "", p = H().root + "avatars/big/" + id, list = [p + ".webp?v=6"]; if (col) list.push(p + "-" + col + ".webp?v=6"); if (eye) list.push(p + "-e-" + eye + ".webp?v=6");
      var on = window.TPWear && TPWear.big(id, l); if (on) list = on.map(function(f){ return H().root + f; });      // v2.359.0: with everything that is on
      frame(list); var key = list.join(), pic = close.querySelector(".car-big"), first = pic.querySelector("img"), small = face(id, eye); if (first.getAttribute("src") !== small) first.src = small; close._key = key;
      Promise.all(list.map(load)).then(function(ok){
        if (!close || close._key !== key) return; var was = pic.querySelector("span"), now = document.createElement("span"); if (ok.indexOf(false) >= 0){ if (was) was.remove(); return; }   // one is missing: the small picture stays
        list.forEach(function(s){ var i = new Image(); i.alt = ""; i.decoding = "sync"; i.src = s; now.appendChild(i); }); pic.appendChild(now); if (was) setTimeout(function(){ was.remove(); }, 200);
      });
    }
    function spot(){   // where the small face is, seen from the close one
      var a = close.getBoundingClientRect(), f = cards[sel].querySelector(".car-face").getBoundingClientRect(), side = close.querySelector(".car-big").offsetWidth, up = close.querySelector(".car-big").offsetTop, in_ = close.querySelector(".car-big").offsetLeft, s = f.width / side;
      return { clip: "inset(" + [f.top - a.top, a.right - f.right, a.bottom - f.bottom, f.left - a.left].map(function(n){ return Math.max(0, n).toFixed(1) + "px"; }).join(" ") + " round " + (f.width / 2).toFixed(1) + "px)", pic: "translate(" + (f.left - a.left - in_).toFixed(1) + "px," + (f.top - a.top - up).toFixed(1) + "px) scale(" + s.toFixed(4) + ")" };
    }
    function move(there, then){
      var p = close.querySelector(".car-big"); p.getAnimations().forEach(function(a){ a.cancel(); });      // still nodding: it turns about its neck, the flight starts from the corner
      var z = spot(), R = getComputedStyle(close).borderTopLeftRadius, c = [{ clipPath: z.clip }, { clipPath: "inset(0px 0px 0px 0px round " + R + ")" }], m = [{ transform: z.pic }, { transform: "none" }];
      var q = { duration: there ? 380 : 260, easing: there ? "cubic-bezier(.22,.61,.21,1)" : "cubic-bezier(.4,0,.3,1)", fill: "both" }; if (!there){ c.reverse(); m.reverse(); }
      if (grown) grown.forEach(function(a){ a.cancel(); }); grown = [close.animate(c, q), p.animate(m, q)]; grown[0].onfinish = function(){ var g = grown; grown = null; if (then) then(); if (g && there) g.forEach(function(a){ a.cancel(); }); };
    }
    function near(quiet){
      if (model){ if (model.close && !quiet) far(); else if (V.at() < FACE) { V.face(); zoomTo(FACE); } return; }
      if (close){ if (!quiet) far(); return; }
      Array.prototype.forEach.call(top.querySelectorAll(".car-near"), function(w){ w.remove(); });   // one still on its way out
      close = document.createElement("div"); close.className = "car-near"; close.innerHTML = '<div class="car-big"><img alt=""></div><button type="button" class="car-far" aria-label="' + esc(t("far", H().name(ids[sel]))) + '"><span class="car-back" aria-hidden="true"><span class="tp-ic tp-ic-x" aria-hidden="true"></span></span></button>';
      top.appendChild(close); stage.classList.add("is-near"); layers();
      if (!quiet || cards[sel] === document.activeElement) close.querySelector(".car-far").focus({ preventScroll: true });
      if (!calm() && close.animate) move(true, function(){ var i = close && close.querySelector(".car-big"); if (i){ var neck = (i.style.getPropertyValue("--x") * 100).toFixed(1) + "% 78%"; i.animate(["none", "rotate(-2.4deg)", "rotate(1.8deg)", "none"].map(function(t){ return { transform: t, transformOrigin: neck }; }), { duration: 620, easing: "ease-in-out" }); } });   // it nods hello
      var x = null, at = null, me = close;
      close.addEventListener("pointerdown", function(ev){ x = at = ev.clientX; });
      close.addEventListener("pointermove", function(ev){ at = ev.clientX; });
      close.addEventListener("click", function(ev){ var d = x === null || !ev.detail ? 0 : ev.clientX - x; x = null; if (Math.abs(d) > 34) turn(d < 0 ? 1 : -1); else far(); });
      close.addEventListener("pointercancel", function(){ x = null; });
      close.addEventListener("touchend", function(ev){ if (x === null || at === null || Math.abs(at - x) <= 34 || close !== me) return; ev.preventDefault(); var d = at - x; x = null; turn(d < 0 ? 1 : -1); }, { passive: false });
      if (window.CloseWatcher) try { watcher = new CloseWatcher(); watcher.onclose = function(){ watcher = null; far(); }; } catch(e){ watcher = null; }
      if (typeof o.onNear === "function") o.onNear(true);
    }
    // at once: another one is coming to the front
    function far(at_once, stay){
      if (model && !stay){ if (model.close){ V.face(); zoomTo(0); } if (!close) return; }
      if (!close) return; var was = close, had = was.contains(document.activeElement); if (watcher){ watcher.onclose = null; watcher.destroy(); watcher = null; }
      var out = function(){ was.remove(); }; stage.classList.remove("is-near");
      if (at_once || calm() || !was.animate){ if (grown) grown = null; close = null; if (calm() || !was.animate) out(); else { was.style.pointerEvents = "none"; was.animate([{ opacity: 1 }, { opacity: 0 }], { duration: 160, easing: "ease-in", fill: "forwards" }).onfinish = out; setTimeout(out, 400); } }
      else { was.style.pointerEvents = "none"; move(false, out); setTimeout(out, 600); close = null; }
      if (had) cards[sel].focus({ preventScroll: true });
      if (!stay && typeof o.onNear === "function") o.onNear(false);
    }
    box.addEventListener("keydown", function(ev){
      if (!model || ev.ctrlKey || ev.metaKey || ev.altKey || !stage.contains(ev.target)) return; var k = ev.key, z = k === "+" || k === "=" ? 1 : k === "-" || k === "_" ? -1 : 0, a = model.close ? { ArrowLeft: -1, ArrowRight: 1 }[k] : 0;
      if (z) by(z); else if (a){ V.nudge(a); turned(true); pads(); } else return; ev.preventDefault(); ev.stopPropagation();
    }, true);
    box.addEventListener("keydown", function(ev){ if (ev.key === "Escape" && (close || model && model.close)){ ev.preventDefault(); ev.stopPropagation(); far(); } }, true);
    // under the finger
    // One finger moves the ring, wherever it lies; two bring the character closer, a tap goes to its face and back. Close by, one finger turns it.
    var hand = null, tapped = -1e4, F = new Map();
    function gap(){ var a = Array.from(F.values()); return Math.hypot(a[0].x - a[1].x, a[0].y - a[1].y) || 1; }
    stage.addEventListener("pointerdown", function(ev){
      if (ev.button || !model) return; if (!model.close && !F.size && !g) return; if (g && g.on) return;
      if (g){ F.set(g.id, { x: g.last, y: ev.clientY }); hand = { x: g.last, y: ev.clientY, v: 0, at: ev.timeStamp, far: true }; g = null; }
      F.set(ev.pointerId, { x: ev.clientX, y: ev.clientY }); try { stage.setPointerCapture(ev.pointerId); } catch(e){}
      if (F.size === 2){ hand.pinch = gap(); hand.z = V.at(); hand.far = true; V.hold(); } else if (F.size === 1) hand = { x: ev.clientX, y: ev.clientY, x0: ev.clientX, y0: ev.clientY, v: 0, at: ev.timeStamp, t0: ev.timeStamp, far: false };
      ev.stopImmediatePropagation();
    });
    stage.addEventListener("pointermove", function(ev){
      if (!hand || !F.has(ev.pointerId)) return; ev.stopImmediatePropagation(); F.set(ev.pointerId, { x: ev.clientX, y: ev.clientY }); if (!model) return;
      if (F.size === 2){ zoomTo(hand.z + Math.log(gap() / hand.pinch) / V.range()); return; } if (F.size > 2) return;
      if (!hand.far){ var mx = Math.abs(ev.clientX - hand.x0), my = Math.abs(ev.clientY - hand.y0); if (Math.hypot(mx, my) < 6) return; hand.far = true; hand.x = ev.clientX; hand.y = ev.clientY; V.hold(); stage.classList.add("is-turned"); }
      var dx = ev.clientX - hand.x, ms = ev.timeStamp - hand.at; if (ms > 0) hand.v = .6 * dx / ms + .4 * hand.v; hand.at = ev.timeStamp; V.turn(dx, ev.clientY - hand.y); hand.x = ev.clientX; hand.y = ev.clientY;
      if (!hand.told && Math.abs(ev.clientX - hand.x0) > 40){ hand.told = true; turned(true); pads(); }
    });
    var off = function(ev){
      if (!F.has(ev.pointerId)) return; ev.stopImmediatePropagation(); F.delete(ev.pointerId); if (!hand) return;
      if (F.size === 1 && model){ var l = Array.from(F.values())[0]; hand.x = hand.x0 = l.x; hand.y = l.y; hand.v = 0; if (V.at() < .1) zoomTo(0); return; } if (F.size) return;
      var h = hand; hand = null; stage.classList.remove("is-turned"); if (!model) return; if (h.far){ V.let_go(ev.type === "pointerup" && ev.timeStamp - h.at < 80 ? h.v : 0); return; }
      if (ev.type === "pointerup" && ev.timeStamp - h.t0 < 600){ tapped = ev.timeStamp; far(); }
    };
    stage.addEventListener("pointerup", off); stage.addEventListener("pointercancel", off);
    stage.addEventListener("touchmove", function(ev){ if (ev.cancelable && model && hand && (ev.touches.length > 1 || model.close || hand.far)) ev.preventDefault(); }, { passive: false });
    // the wheel: over a page that scrolls it stays the page's, until somebody has come closer (or pinches on a touchpad)
    stage.addEventListener("wheel", function(ev){
      if (!model || !(o.window || model.close || ev.ctrlKey)) return; var at = V.at(), to = Math.max(0, Math.min(1, at - Math.max(-60, Math.min(60, ev.deltaY)) * (ev.ctrlKey ? .012 : .0032))); if (to < .06 && ev.deltaY > 0) to = 0; ev.preventDefault(); if (to !== at) zoomTo(to);
    }, { passive: false });
    var g = null;
    stage.addEventListener("pointerdown", function(ev){ if (ev.button) return; g = { id: ev.pointerId, x: ev.clientX, pos: pos, at: ev.timeStamp, step: Math.max(60, cards[0].offsetWidth * .62), last: ev.clientX, v: 0, on: false }; });
    stage.addEventListener("pointermove", function(ev){
      if (!g || ev.pointerId !== g.id) return;
      var dx = ev.clientX - g.x; if (!g.on){ if (Math.abs(dx) < 7) return; g.on = true; g.x = ev.clientX; dx = 0; stage.classList.add("is-held"); leave(); try { stage.setPointerCapture(g.id); } catch(e){} }
      var ms = ev.timeStamp - g.at; if (ms > 0){ g.v = .6 * (ev.clientX - g.last) / ms + .4 * g.v; g.at = ev.timeStamp; g.last = ev.clientX; }
      pos = g.pos - dx / g.step; draw(); front(((Math.round(pos) % n) + n) % n, true);
    });
    var let_go = function(ev){
      if (!g || ev.pointerId !== g.id) return; var was = g; g = null; if (!was.on) return;
      stage.classList.remove("is-held");
      var to = Math.round(pos); if (ev.type === "pointerup" && ev.timeStamp - was.at < 80 && Math.abs(was.v) > .35 && Math.abs(pos - was.pos) < 1.4) to = was.pos + (was.v < 0 ? 1 : -1);   // a flick: one further, however short
      to = ((to % n) + n) % n; front(to, true); pos = to; void stage.offsetWidth; draw();
    };
    stage.addEventListener("pointerup", let_go); ["pointerup", "pointercancel"].forEach(function(k){ stage.addEventListener(k, function(){ if (!g && !model) arrive(); }); }); stage.addEventListener("pointercancel", let_go);
    if (window.ResizeObserver) new ResizeObserver(function(){ var w = cards[0].offsetWidth / 128; if (w && (solid || Math.abs(w - wide) > .01)){ wide = w; draw(); } }).observe(stage);
    document.addEventListener("tp-lang-change", function(){
      if (!box.contains(top)) return; name(); paintEyes(); nav.querySelector("[data-car-prev]").setAttribute("aria-label", t("prev")); nav.querySelector("[data-car-next]").setAttribute("aria-label", t("next"));
      pads(); cards.forEach(function(c, i){ c.querySelector(".avatar-name").textContent = H().name(ids[i]); c.querySelector(".avatar-species").textContent = H().species(ids[i]); });
    });
    name(); paintEyes(); draw(); if (o.window || !window.IntersectionObserver) setTimeout(begin, 0);
    else if (solid){ var first = new IntersectionObserver(function(e){ if (!e[e.length - 1].isIntersecting) return; first.disconnect(); if (document.readyState === "complete") begin(); else window.addEventListener("load", function(){ setTimeout(begin, 300); }); }); first.observe(stage); }      // on a page: once somebody sees it, after everything else
    return {
      getSelected: function(){ return ids[sel]; }, setSelected: function(id, withEye){ select(id, false); if (withEye !== undefined) setEye(withEye, false); },
      getEye: function(){ return eye; }, getLook: function(){ return H().look(ids[sel], eye); }, near: function(){ near(true); }, far: function(){ far(); }, isNear: function(){ return !!close || !!(model && model.close); }, cheer: function(){ if (model) V.react("finish"); return !!model; }, model: function(){ return V; },
      end: function(){ document.removeEventListener("tp-gfx", lay); document.removeEventListener("keydown", keys); leave(); var v = V; V = null; opening = null; solid = false; if (v) v.end(); },
      refresh: function(){ faces(); if (close) layers(); name(); draw(); },
      stage: stage, card: function(id){ return cards[find(id)]; }
    };
  }

  // ── the quick window ──
  var sheet = null, st = null;
  function q(s){ return sheet.querySelector(s); }
  function build(){
    if (sheet) return;
    sheet = document.createElement("div"); sheet.className = "cp-sheet"; sheet.id = "characterSheet"; sheet.hidden = true;
    sheet.innerHTML = '<div class="cp-card" role="dialog" aria-modal="true" aria-labelledby="cpTitle"><button type="button" class="cp-x" aria-label="' + esc(t("close")) + '"><span class="tp-ic tp-ic-x" aria-hidden="true"></span></button><h2 id="cpTitle"></h2><div class="cp-ring"></div>' +
      '<p class="cp-line"></p><div class="cp-go"><p class="cp-now"><span class="tp-ic tp-ic-check" aria-hidden="true"></span><b></b></p><button type="button" class="cp-yes"></button></div><p class="cp-note" role="status"></p></div>';
    document.body.appendChild(sheet);
    sheet.addEventListener("click", function(ev){ if (ev.target === sheet || ev.target.closest(".cp-x")) close(); else if (ev.target.closest(".cp-yes")) yes(); });
    sheet.addEventListener("keydown", function(ev){
      if (ev.key === "Escape"){ ev.preventDefault(); ev.stopPropagation(); if (st && st.ring && st.ring.isNear()) st.ring.far(); else close(); return; }
      if (ev.key !== "Tab") return;
      var f = Array.prototype.filter.call(sheet.querySelectorAll("button"), function(b){ return b.tabIndex >= 0 && b.getClientRects().length && getComputedStyle(b).visibility !== "hidden"; }), i = f.indexOf(document.activeElement);
      if (ev.shiftKey ? i <= 0 : i === f.length - 1){ ev.preventDefault(); f[ev.shiftKey ? f.length - 1 : 0].focus(); }
    });
    // the page behind stays where it is; a small screen may scroll the card itself
    var hold = function(ev){ var c = q(".cp-card"); if (!c.contains(ev.target) || c.scrollHeight <= c.clientHeight + 1) ev.preventDefault(); };
    sheet.addEventListener("wheel", hold, { passive: false }); sheet.addEventListener("touchmove", function(ev){ if (ev.cancelable) hold(ev); }, { passive: false });
  }
  function status(){
    try {
      if (typeof mpState !== "undefined" && mpState.active && mpState.room) return mpState.room.status;
      if (typeof impState !== "undefined" && impState.code && impState.room) return impState.room.status;
    } catch(e){}
    return "";
  }
  function words(set, id, name){ return typeof set === "function" ? set(id, name) : ""; }
  function paint(){
    var id = st.ring.getSelected(), who = H().name(id), same = id === st.now && st.ring.getEye() === st.eye, o = st.o, room = status();
    q("#cpTitle").textContent = words(o.title) || t("title"); q(".cp-x").setAttribute("aria-label", t("close"));
    q(".cp-now").classList.toggle("off", !same); q(".cp-yes").classList.toggle("off", same); q(".cp-yes").tabIndex = same ? -1 : 0; q(".cp-now").setAttribute("aria-hidden", same ? "false" : "true");
    q(".cp-now b").textContent = st.did ? t("done", who) : t("now", H().name(st.now));
    if (!same) q(".cp-yes").textContent = st.slow ? t("saving") : words(o.go, id, who) || (id === st.now ? t("eyes") : t("go", who));
    q(".cp-note").textContent = st.note ? t(st.note) : !same && room && room !== "lobby" ? t("later", who) : "";
    var s = o.scene && o.scene(id); q(".cp-line").textContent = (s && s.line) || ""; if (s && s.src) scene(s.src);
    H().list().forEach(function(x){ st.ring.card(x).classList.toggle("is-me", x === st.now); });
  }
  // one picture gives way to the next, and only once the next is there
  function scene(src){
    if (st.scene === src) return; st.scene = src; var mine = st;
    load(src).then(function(){
      if (st !== mine || st.scene !== src) return;
      var i = document.createElement("i"), was = Array.prototype.slice.call(st.ring.stage.querySelectorAll(".cp-scene")); i.className = "cp-scene"; i.style.backgroundImage = 'url("' + src + '")';
      st.ring.stage.insertBefore(i, st.ring.stage.querySelector(".car-card")); void i.offsetWidth; i.classList.add("on");
      setTimeout(function(){ was.forEach(function(w){ w.remove(); }); }, calm() ? 0 : 420);
    });
  }
  function open(o){
    o = o || {}; if (st) return; build();
    var me = H().me(), now = H().list().indexOf(me.id) < 0 ? H().first() : me.id;
    var mine = st = { o: o, now: now, eye: me.eye, from: o.from || document.activeElement, scene: "", note: "", slow: false, busy: false, did: false, ring: null, room: status() };
    var put = function(){
      if (st !== mine || st.ring) return;
      st.ring = carousel(q(".cp-ring"), { window: true, selectedId: now, eye: me.eye, onSelect: function(){ if (!st || st.busy) return; st.note = ""; paint(); } });
      paint(); sheet.hidden = false; q(".cp-card").scrollTop = 0; st.ring.card(now).focus({ preventScroll: true });
      if (o.scene) warm().then(function(){ H().list().forEach(function(id){ var s = o.scene(id); if (s && s.src) load(s.src); }); });
    };
    warm().then(put); setTimeout(put, 260);   // the three in front are there when it opens; a slow line doesn't hold it up
  }
  function close(){
    if (!st) return; var was = st; st = null; sheet.hidden = true; if (was.ring) was.ring.end(); q(".cp-ring").inert = false;
    var f = was.from; f = f && f.id && document.getElementById(f.id) || f; if (f && f.isConnected && f.focus) f.focus({ preventScroll: true });
    if (!was.did) return;
    var c = document.querySelector("#profileChipBtn img"); if (c && c.animate && !calm()) c.animate([{ opacity: 0, transform: "scale(.8)" }, { opacity: 1, transform: "none" }], { duration: 320, easing: "cubic-bezier(.22,.61,.21,1)" });
  }
  function yes(){
    if (!st || st.busy) return; var mine = st, id = st.ring.getSelected(), eye = st.ring.getEye(); if (id === st.now && eye === st.eye) return;
    st.busy = true; st.note = ""; q(".cp-ring").inert = true;
    var a = setTimeout(function(){ if (st === mine){ st.slow = true; paint(); } }, 500), b = setTimeout(function(){ if (st === mine){ st.note = "wait"; paint(); } }, 6000);
    Promise.resolve(H().save(id, eye)).catch(function(){ return false; }).then(function(ok){
      clearTimeout(a); clearTimeout(b);
      if (ok){ document.dispatchEvent(new CustomEvent("tp-character", { detail: { id: id, eye: eye } })); if (typeof mine.o.onDone === "function") mine.o.onDone(id); }
      if (st !== mine) return;
      st.busy = st.slow = false; st.note = "";
      if (!ok){ q(".cp-ring").inert = false; st.note = "fail"; paint(); return; }
      st.now = id; st.eye = eye; st.did = true; st.ring.far(); paint(); q(".cp-x").focus({ preventScroll: true });
      if (window.TPSfx) TPSfx.play("confirm");
      var c = st.ring.card(id).querySelector(".car-face"); if (!st.ring.cheer() && c.animate && !calm()) c.animate([{ transform: "none" }, { transform: "translateY(-12px) scale(1.06)", offset: .35 }, { transform: "none", offset: .7 }, { transform: "translateY(-3px)", offset: .84 }, { transform: "none" }], { duration: 560, easing: "ease-out" });
      setTimeout(function(){ if (st === mine) close(); }, 1100);
    });
  }

  // ── the seat in a room ──
  var told = {};
  function seat(ref, rec, room){
    var s = room && room.status;
    if (st && !st.did && st.room === "lobby" && s && s !== "lobby") close();   // the match begins: nothing lies over it
    if (st) st.room = s;
    if (!ref || !rec || rec.isBot || s !== "lobby" || !RRG.ready || (RRG.user ? !RRG.profile : !guestComplete())) return;
    var id = hub.me().id; if (!id || id === rec.avatarId || hub.list().indexOf(id) < 0) return;
    var key = String(ref) + id; if (told[key]) return; told[key] = 1; setTimeout(function(){ delete told[key]; }, 5000);
    var put = { avatarId: id }; if (window.TPShells && (!RRG.user || TPShells.known())) put.look = TPLook.some(TPLook.of(id, TPLook.eye()));
    ref.update(put).then(function(){ delete told[key]; }, function(){});
  }
  // a new character is taken, here or on another device: a lobby that has nothing else to say still shows it at once
  function again(){
    var s = null; try { if (typeof mpState !== "undefined" && mpState.active) s = mpState; else if (typeof impState !== "undefined" && impState.code) s = impState; } catch(e){}
    var rec = s && s.room && s.roomRef && (s.room.players || {})[s.playerId]; if (!rec) return;
    var ref = s.roomRef.child("players/" + s.playerId); if (window.TPLook) TPLook.seat(ref, rec); seat(ref, rec, s.room);
  }
  document.addEventListener("tp-character", function(){ setTimeout(again, 0); });
  document.addEventListener("DOMContentLoaded", function(){ if (typeof RRG !== "undefined" && RRG.onChange) RRG.onChange(function(){ setTimeout(again, 0); }); });   // app-common.js comes after this file
  document.addEventListener("tp-lang-change", function(){ if (st && st.ring) paint(); });
  return { open: open, close: close, warm: warm, seat: seat, carousel: carousel, ring: function(){ return st && st.ring; }, use: function(o){ own = o; }, isOpen: function(){ return !!st; }, words: t };
})();
function createCarousel(box, options){ return TPCharacter.carousel(box, options); }
