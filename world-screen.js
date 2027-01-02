/* world-screen.js — v2.718.0 · what lies over the world: the place's name (the map), the stick, the bag, Jump, one line of words, and the cards the bag opens
   ─────────────────────────────────────────────────────────────────
   The owner, 28 Dec 2026 (on a call): "make sure to audit everything so that the UI feels clean, the UX UI journey is clean, and things that are hidden can be
   hidden without being too hard to spot"; to the plan of the screen: "All of it." The plan with all its numbers: 13pages/friends-together/SCREEN.md.
   The owner, 2 Jan 2027: "separate the Bag and a Settings page for the overworld": the bag holds what one carries and nothing else; how the world looks, sounds and is played has a button of its own at the
   top right, "Settings" (key O), where every other page of the site has its settings. A line goes there with in: "set" (world-settings.js).
   FOUR THINGS to press while walking on a phone (stick, map, bag, Jump), a fifth only when something is near (near.js). Nobody adds a button. A new idea is
   the blue button (near.add), a tile or a line in the bag (tile, row), or it stands on the map.
     TWO MORE around Jump, each in a place of its own that nothing else ever takes: the move only this character has, right above Jump, and Fly to the left of that, above the bag, for the birds and for whoever owns
     the hang glider (the owner, 30 Dec 2026: "Separate the fly and special ability button so I can spam "spring" or "zigzag" etc."). Every tap counts, and neither changes under the finger or while one taps.
     const X = TPScreen({ host, stick, lang, play, calm, place, map, shells, busy, opening, push })
        X.tile({ id, icon, word: [EN, KO], key: "KeyG", at: 1, go })          one of the bag's tiles. page: () => html instead of go: a page in the same card
        X.row({ id, icon, word, key, at, go, side: () => "Call", half, stands: (card, anew) => })      one line under the tiles; attr: more attributes for its button; in: "set": a line of Settings, not of the bag
                        or html: () => a line of its own making (the helper's)
        X.drop(id)      X.fresh(id)  a gold dot on the bag and the tile, until it was opened once; X.fresh(id, true): once more, something has come in
        X.jump({ icon, word, go, up, ring: () => 0..1 })  what my body can do just now; null: nothing     X.jumps()  as if it were pressed
        X.second({ id, icon, word, go, up, ring })  the round button right above Jump: the character's own move, held like it, its key Q; null: nobody needs it
        X.fly({ … })       the one beside it: Fly, and Land in the air, its key Z
        X.boost({ …, on: () => bool })  Boost, above the move, or in its place where there is none; its key Shift. on: lit while it lasts
        X.nudge(words)      the first minute's line right above the stick, "" for none. All other words go through near.say (near.js): one line at a time
        X.sign(ms) the wooden sign with the place's name comes down under the round map and goes again (arrive.js calls it)
        X.disc     the round piece in the button at the top left, for the round map (world-map.js). o.map() → the big map's own html, o.mapped(element or null) → it is there, or gone
        X.spot("bag" | "set" | "map" | "jump" | "own" | "fly" | "stick" | "face" | "pals")   that button while it can be seen, else null (hint-by.js)
        X.open("bag" | "set" | "map" | a tile's id)   X.shut(then)   X.card   which one is open       X.stage(0..2)  0: somebody new who hasn't taken a step yet (hints and the places' names wait), 2: they have. Every button stands there all the time
        X.away({ stick, jump, bag, map, set })      true: not just now (fishing, a scene)          X.paint()       X.end()
   icon: the inside of a 24 x 24 drawing, or a name of RRG.ic. Keys go by where they lie (e.code), so a Korean keyboard works. */
(function(root){
"use strict";
var ICONS = { bag: "<path d='M6 10.5a6 6 0 0 1 12 0V18a2.5 2.5 0 0 1-2.5 2.5h-7A2.5 2.5 0 0 1 6 18z'/><path d='M9.5 5V4.3a1.8 1.8 0 0 1 1.8-1.8h1.4a1.8 1.8 0 0 1 1.8 1.8V5'/><path d='M9 20.3v-4.2a1.3 1.3 0 0 1 1.3-1.3h3.4a1.3 1.3 0 0 1 1.3 1.3v4.2M9.5 10h5'/><path d='M6 12.5c-1.7.2-2.6 1-2.6 2.5v2.6H6M18 12.5c1.7.2 2.6 1 2.6 2.5v2.6H18'/>",
  jump: "<path d='M12 14V4.5M8 8.2l4-4 4 4'/><path d='M4.5 19.5h4l1.6-2h3.8l1.6 2h4'/>", map: "<path d='M3.5 6.5L9 4l6 2.5 5.5-2.5v13.5L15 20l-6-2.5L3.5 20zM9 4v13.5M15 6.5V20'/>",
  car: "<path d='M3 15.5V13a2 2 0 0 1 2-2h1.6l2-4h6l3 4H19a2.2 2.2 0 0 1 2.2 2.2v2.3h-2'/><circle cx='7.4' cy='16' r='2.4'/><circle cx='16.8' cy='16' r='2.4'/><path d='M9.8 15.5h4.6'/>",
  camera: "<path d='M3.5 9a2 2 0 0 1 2-2h2l1.6-2.4h5.8L16.5 7h2a2 2 0 0 1 2 2v8.5a2 2 0 0 1-2 2h-13a2 2 0 0 1-2-2z'/><circle cx='12' cy='13' r='3.6'/>", telescope: "<path d='M3.2 12.8l12.3-6.9 2.9 5.1-12.3 5.4z'/><path d='M15.5 5.9l2.6-1.5 3.2 5.6-2.9 1M10.5 15l-3 6M11.5 14.6l3.5 6.4'/>",
  door: "<path d='M6 20.5V7.5a6 6 0 0 1 12 0v13M3.5 20.5h17M14.3 12.5v1.5'/>", seat: "<path d='M6.5 3.5V20M6.5 13h9.300a1.7 1.7 0 0 1 1.7 1.7V20M6.5 4.5h2.800v8.500'/>", stand: "<path d='M12 20V8.5M7.5 13L12 8.5l4.5 4.5M5 4.5h14'/>" };
var W = { bag: ["Bag", "가방"], map: ["Map", "지도"], set: ["Settings", "설정"], close: ["Close", "닫기"], back: ["Back", "뒤로"], key: ["Space", "스페이스"], shells: ["Shells", "조개"], fresh: ["Something new is inside", "새로운 것이 들어 있어요"] };
root.TPScreen = function(o){
  var el = o.host, D = document, tiles = {}, card = "", trail = [], news = {}, J = null, off = {}, on = [], pushed = false, mine = 0, stage = 2, dead = false, after = null, held = false;
  function ko(){ return o.lang() === "ko"; } function l(p){ return p[ko() ? 1 : 0]; } function esc(x){ return escapeHTML(String(x == null ? "" : x)); }
  function ic(i){ i = ICONS[i] || i || ""; return /</.test(i) ? "<svg viewBox='0 0 24 24' fill='none' stroke='currentColor' stroke-width='2.1' stroke-linecap='round' stroke-linejoin='round' aria-hidden='true'>" + i + "</svg>" : i ? RRG.ic(i) : ""; }
  function put(e, h){ if (e._h !== h){ e._h = h; e.innerHTML = h; } }
  function make(tag, cls, more){ var e = D.createElement(tag); e.className = cls; Object.keys(more || {}).forEach(function(k){ e.setAttribute(k, more[k]); }); el.appendChild(e); return e; }
  var place = make("button", "ws-place", { type: "button", "data-ws": "map", "data-fades": "" }), row = make("div", "ws-row"), sheet = make("div", "ws-over"), nudge = make("p", "ws-nudge", { role: "status" }), gear = make("button", "ws-b ws-cog", { type: "button", "data-ws": "set", "data-fades": "", "aria-haspopup": "dialog" }), root_ = "";      /* root_: which of the two, the bag or Settings, what is open came out of */
  place.innerHTML = '<span class="ws-disc"></span><span class="ws-name rests"></span>'; var disc = place.firstChild, name_ = place.lastChild, nameT = 0;      /* the round map (world-map.js) and under it what the place is called */
  row.innerHTML = '<button type="button" class="ws-b ws-carry" data-ws="bag" data-fades></button><button type="button" class="ws-b ws-jump" data-ws="jump" data-fades></button><button type="button" class="ws-b ws-jump ws-second" data-ws="second" data-fades hidden></button><button type="button" class="ws-b ws-jump ws-fly" data-ws="fly" data-fades hidden></button><button type="button" class="ws-b ws-jump ws-boost" data-ws="boost" data-fades hidden></button>'; var bag = row.firstChild, jump = row.children[1], RING = "<svg class='ws-ring' viewBox='0 0 100 100' aria-hidden='true'><circle cx='50' cy='50' r='47' pathLength='100'/></svg>";
  /* the way back (way-back.js), for whoever came from another page: right beside the name, however wide that is */
  var way = D.getElementById("tpBack"), wide = null; if (way && /in-world/.test(way.className)){ place.insertAdjacentElement("afterend", way);      /* not "back": that is the arrow of a page in the bag, and until v2.792.0 this name took its place, so the arrow did nothing */
    if (window.ResizeObserver){ wide = new ResizeObserver(function(){ el.style.setProperty("--ws-place", place.offsetWidth + "px"); }); wide.observe(place); } }
  function kbd(k){ return "<kbd aria-hidden='true'>" + esc(k) + "</kbd>"; }
  function letter(k){ return (k || "").replace(/^Key/, ""); }
  function sorted(kind){ return Object.keys(tiles).map(function(k){ return tiles[k]; }).filter(function(t){ return t.kind === kind && (t.in || "") === (card === "set" ? "set" : "") && !(t.gone && t.gone()); }).sort(function(a, b){ return (a.at || 50) - (b.at || 50); }); }

  /* ── what always stands there ── */
  /* X.sign(): the wooden sign under the round map says where one is, for a few seconds, and goes (the owner, 30 Dec 2026: "should appear temporarily showing the location but then disappear after some
     time"). What it says besides stays, small: how many people are here, or that one is hidden. The map says the place's name too, whenever it is opened */
  function sign(ms){
    if (dead) return; clearTimeout(nameT); name_.classList.remove("rests", "goes");
    if (!o.calm && name_.animate) name_.animate([{ opacity: 0, translate: "0 -10px", rotate: "9deg" }, { opacity: 1, translate: "0 0", rotate: "-6deg", offset: .28 }, { rotate: "4deg", offset: .52 }, { rotate: "-2deg", offset: .76 }, { rotate: "0deg" }], { duration: 1200, easing: "ease-in-out" });
    nameT = setTimeout(function(){ name_.classList.add("goes"); nameT = setTimeout(function(){ name_.classList.add("rests"); name_.classList.remove("goes"); }, 620); }, ms || 4000);
  }
  var drawn_ = 0;      /* X.paints: how often all this was drawn (tests/conch.mjs): only when something changes, never with every picture */
  function paint(){
    if (dead) return; drawn_++; var p = o.place(); put(name_, "<span>" + esc(p.words) + "</span>" + (p.n ? "<b>" + ic(p.mark || "users") + (p.see === "off" ? "" : p.n + (p.nw ? "<u>" + esc(p.nw) + "</u>" : "") /* "here", so that nobody takes it for the number of friends right under it */) + "</b>" : "") + kbd("M")); place.setAttribute("aria-label", p.words + (p.says ? ", " + p.says : "") + ", " + l(W.map)); place.setAttribute("aria-expanded", card === "map");
    put(bag, ic("bag") + "<span>" + esc(l(W.bag)) + "</span>" + kbd("B") + (Object.keys(news).length ? "<em title='" + esc(l(W.fresh)) + "'></em>" : "")); bag.setAttribute("aria-expanded", !!card && root_ === "bag");
    put(gear, ic("gear") + "<span>" + esc(l(W.set)) + "</span>" + kbd("O")); gear.setAttribute("aria-label", l(W.set)); gear.setAttribute("aria-expanded", !!card && root_ === "set"); gear.hidden = off.set === undefined ? !!off.map : !!off.set;
    if (J) put(jump, ic(J.icon) + "<span>" + esc(l(J.word)) + "</span>" + kbd(l(W.key)) + (J.ring ? RING : ""));
    SLOTS.forEach(function(s){ s.paint(); });
    /* everybody has all of them from the first picture on, somebody new too: the bag came up to a minute late (the owner, 2 Jan 2027: "the icon doesn't appear until a delay after entering universe"; tests/bag-door.mjs) */ jump.hidden = !J || !!off.jump; bag.hidden = !!off.bag; place.hidden = !!off.map; if (o.stick) o.stick.hidden = !!off.stick; el.classList.toggle("ws-nojump", jump.hidden); el.classList.toggle("ws-two", !own_.b.hidden || !fly_.b.hidden || !boost_.b.hidden); /* Boost alone stands above Jump too: the blue button lay on it for whoever rode */ el.classList.toggle("ws-both", !own_.b.hidden && !fly_.b.hidden); el.classList.toggle("ws-three", !own_.b.hidden && !boost_.b.hidden);
    draw();
  }
  function head(words, back){ var s = o.shells && card === "bag" ? o.shells() : ""; return '<div class="ws-head">' + (back ? '<button type="button" data-ws="back" aria-label="' + esc(l(W.back)) + '">' + RRG.ic("left") + "</button>" : "") + "<h2>" + esc(words) + "</h2>" + (s ? '<p aria-label="' + esc(l(W.shells)) + '">' + s + "</p>" : "") + '<button type="button" data-ws="shut" aria-label="' + esc(l(W.close)) + '">' + RRG.ic("x") + "</button></div>"; }
  /* the bag and its pages float beside one's own character (float.js, the owner: "not break immersion by pulling up a full screen menu"); only the map fills the picture */
  function packed(){ var e = D.createElement("div"); e.className = "ws-float"; return e; }
  var pack = packed(), fl = null;
  function lines(){ var T = sorted("tile"), R = sorted("row"); return head(l(W[card])) + '<div class="ws-in"><div class="ws-tiles n' + T.length + '">' + T.map(function(t){ return '<button type="button" data-ws="use" data-id="' + t.id + '"' + (t.attr || "") + ">" + ic(t.icon) + "<span>" + esc(l(t.word)) + "</span>" + (t.key ? kbd(letter(t.key)) : "") + (news[t.id] ? "<em></em>" : "") + "</button>"; }).join("") + '</div><div class="ws-list">' +
        R.map(function(t){ if (t.html) return '<div class="own">' + t.html() + "</div>"; var s = t.side ? t.side() : ""; return '<button type="button" data-ws="use" data-id="' + t.id + '"' + (t.attr || "") + ' class="' + (t.half ? "half" : "") + (t.pill ? " pilled" : "") + '">' + (t.face ? t.face() : ic(t.icon)) + "<span>" + esc(l(t.word)) + "</span>" + (t.key ? kbd(letter(t.key)) : "") + (s ? "<b>" + esc(s) + "</b>" : "") + (t.page ? RRG.ic("right") : "") + "</button>"; }).join("") + "</div></div>"; }
  function framed(h){ var t = tiles[card]; return '<div class="ws-card ws-' + (card === "bag" || card === "set" ? card : "page") + '" role="dialog" aria-label="' + esc(l(t ? t.word : W[card])) + '">' + h + "</div>"; }
  /* the very first opening was three times as slow as the next: the browser had never laid out such a window. It does so once unseen, under the opening picture */
  function warm(){
    if (dead || card || !o.float) return; var E = D.createElement("div"); card = "bag"; E.innerHTML = '<div class="fl-move"><div class="fl-in"><div class="fl-box" style="width:' + Math.min(440, el.clientWidth - 28) + 'px"><div class="ws-float">' + framed(lines()) + "</div></div></div></div>"; card = "";
    E.className = "fl" + (el.clientWidth < 600 ? " is-low" : ""); E.setAttribute("aria-hidden", "true"); E.inert = true; el.appendChild(E); if (root.TPCosy) TPCosy.seal(E.querySelector(".fl-in")); E.offsetHeight; requestAnimationFrame(function(){ requestAnimationFrame(function(){ E.remove(); }); });
  }
  /* the button that what is open belongs to: it comes out of there and goes back into there (float.js) */
  function door(){ var b = root_ === "set" ? gear : root_ === "pals" && el.querySelector(".ws-pals") || bag; return b.hidden || !b.offsetWidth ? null : b; }
  function bump(b, to){ if (b && !b.hidden && b.animate && !o.calm) b.animate([{ scale: to }, { scale: "1" }], { duration: 220, easing: "cubic-bezier(.3,.55,.2,1)" }); }
  function draw(){
    var h = "", t = tiles[card];
    if (card === "bag" || card === "set") h = lines();
    else if (card === "map") h = o.map ? o.map() : "";      /* fills the picture and draws itself (world-map.js) */
    else if (t && t.page) h = head(l(t.word), !t.first /* the first page of a button of its own: nothing to go back to */) + '<div class="ws-in">' + t.page() + "</div>";
    if (h && card !== "map") h = framed(h);
    var hangs = !!h && card !== "map" && !!o.float; if (!hangs && fl){ var g = fl; fl = null; pack = packed(); g.leave(); } /* it goes back into its button with all that is in it */ var S = hangs ? pack : sheet, rest = hangs ? sheet : pack, anew = S.dataset.of !== card; if (rest._h){ put(rest, ""); rest.dataset.of = ""; }
    if (h && card === "map"){ if (S._h !== h) put(S, h); } else if (h && S._h && S.dataset.of === card){ if (S._h !== h){ var was = S.querySelector(".ws-in"), y = was ? was.scrollTop : 0; put(S, h); S.firstChild.style.animation = "none"; S.querySelector(".ws-in").scrollTop = y; } } else put(S, h); S.dataset.of = h ? card : "";
    if (hangs && !fl){ var from = door(), f = fl = o.float(pack, { label: l(t ? t.word : W[card]), door: door, back: function(){ back(); return true; }, done: function(){ if (fl === f){ fl = null; if (card && card !== "map") shut(); } if (!fl) bump(from, "1.12"); /* it has swallowed it */ } }); if (!f){ o.float = null; return draw(); } } el.classList.toggle("ws-open", !!h); el.dataset.card = h ? card : ""; if (h && !hangs && root.TPCosy) TPCosy.seal(S.querySelector(".gm-side") || S.firstChild); if (o.mapped) o.mapped(card === "map" ? S.firstChild : null); if (h && t && t.stands) t.stands(S.firstChild, anew);
  }
  /* ── opening and shutting ── one card at a time; the phone's back button shuts it, like Escape, a press beside it and its own key */
  function open(k, from){
    if (dead || card === k) return; if (o.busy && o.busy(k) === true) return; if (o.opening) o.opening(k); trail = from ? trail.concat(from) : []; card = k; root_ = k === "map" ? "" : k === "set" ? k : tiles[k] && tiles[k].in || "bag" /* or "pals": my friends, with a button of their own (pals.js) */; if (news[k]) { delete news[k]; seen(k); } if (o.play) o.play("open"); if (!pushed) try { history.pushState({ ws: 1 }, ""); pushed = true; } catch(e){} paint(); var b = card !== "map" && fl ? null : sheet.querySelector(".ws-card"); if (b && root.matchMedia("(hover:hover)").matches){ b.tabIndex = -1; b.focus({ preventScroll: true }); }
  }
  function shut(then, quiet){ if (!card){ if (then) then(); return; } card = ""; trail = []; if (!quiet && o.play) o.play("close"); paint(); if (o.shut) o.shut(); if (pushed){ pushed = false; mine = performance.now(); if (then){ after = then; setTimeout(ran, 400); } history.back(); } else if (then) then(); }
  function ran(){ var f = after; after = null; if (f) f(); }
  function back(){ if (trail.length){ card = trail.pop(); if (o.play) o.play("tap"); paint(); } else shut(); }
  function popped(){ var own = performance.now() - mine < 1500; mine = 0; if (after) return ran(); if (!card || own /* our own step back, and the bag was pressed again before it came: it shut once more by itself */) return; pushed = false; if (trail.length){ card = trail.pop(); try { history.pushState({ ws: 1 }, ""); pushed = true; } catch(e){} paint(); return; } shut(); }
  function use(id, how){ var t = tiles[id]; if (!t || t.gone && t.gone()) return false; if (news[id]){ delete news[id]; seen(id); } if (t.page){ open(id, card === "bag" || card === "set" ? card : ""); return true; } if (t.stay){ if (o.play) o.play("tap"); t.go(how); paint(); return true; } if (t.attr) return false; if (o.play) o.play("tap"); if (card) shut(function(){ t.go(how); }, true); else t.go(how); return true; }
  function seen(id){ try { var L = JSON.parse(localStorage.getItem("tp_ws_seen") || "[]"); if (L.indexOf(id) < 0) localStorage.setItem("tp_ws_seen", JSON.stringify(L.concat(id).slice(-60))); } catch(e){} }
  function known(id){ try { return JSON.parse(localStorage.getItem("tp_ws_seen") || "[]").indexOf(id) >= 0; } catch(e){ return true; } }

  /* the first minute's own line, right above the stick. All other words: near.say (near.js) */
  function nudged(words){ if (words) nudge.textContent = words; nudge.classList.toggle("on", !!words); }

  /* ── hands ── */
  function jumps(){ if (!J || jump.hidden || o.busy && o.busy("jump")) return false; J.go(); return true; }
  function let_(){ if (held && J && J.up) J.up(); held = false; jump.classList.remove("down"); }
  /* a round button does its work as the finger comes down, and what stands on the screen changes at once: the click the browser sends after the finger went up would land on whatever stands there by then.
     Fly opened the glider and the same tap folded it again, by the Put away that had come up under the thumb (2 Jan 2027, seen with a tap as long as a real one) */
  function spent(b){ b.addEventListener("touchend", function(e){ if (e.cancelable) e.preventDefault(); }, { passive: false }); }
  spent(jump);
  jump.addEventListener("pointerdown", function(e){ if (e.button > 0) return; e.preventDefault(); held = true; jump.classList.add("down"); try { jump.setPointerCapture(e.pointerId); } catch(x){} jumps(); }); ["pointerup", "pointercancel", "lostpointercapture"].forEach(function(n){ jump.addEventListener(n, let_); });
  /* the two above it work in the same way, each by itself: all three can be down at once. A press goes through at once, however fast they follow each other; what stands there changes only once it was let go and
     nobody has tapped it for a moment, so whoever taps on never finds another button under the finger */
  /* a word stays inside its round button, whatever it says: one that would reach the rim is set a little smaller. Jump and the long row on a computer have room enough */
  function fit(b){ var s = b.querySelector("span:not(.tp-ic)"); if (!s || !b.offsetWidth) return; s.style.fontSize = ""; if (Math.abs(b.offsetWidth - b.offsetHeight) > 2) return; var r = b.offsetWidth / 2, y = Math.max(r - s.offsetTop - 2, s.offsetTop + s.offsetHeight - 3 - r), room = 2 * Math.sqrt(Math.max(0, (r - 3.5) * (r - 3.5) - y * y)); if (s.offsetWidth > room) s.style.fontSize = Math.max(9.5, parseFloat(getComputedStyle(s).fontSize) * room / s.offsetWidth).toFixed(2) + "px"; }
  if (root.ResizeObserver){ var fits = new ResizeObserver(function(L){ L.forEach(function(e){ fit(e.target); }); }); [2, 3, 4].forEach(function(i){ fits.observe(row.children[i]); }); } if (document.fonts && document.fonts.ready) document.fonts.ready.then(function(){ [2, 3, 4].forEach(function(i){ fit(row.children[i]); }); });
  var REST = 700; function slot(b, key){ var J = null, held = false, last = -1e9, S = { b: b, key: key,
      go: function(){ if (!J || b.hidden || o.busy && o.busy("jump")) return false; held = true; last = performance.now(); b.classList.add("down"); if (b.animate && !o.calm) { if (S.beat) S.beat.cancel(); S.beat = b.animate([{ scale: ".9" }, { scale: "1.06", offset: .55 }, { scale: "1" }], { duration: 170, easing: "ease-out" }); } J.go(); return true; },
      let: function(){ if (held && J && J.up) J.up(); held = false; b.classList.remove("down"); },
      set: function(j){ j = j || null; /* a "no" comes as null, false or nothing: taken for three different answers, the whole screen was drawn anew in every picture for everybody on foot, v2.1060.0 to v2.1154.0, and a press in the Musical Conch met a button that was no longer there */ if (j === J || (j && j.id) === (J && J.id)) return; if (j && J && (held || performance.now() - last < REST)) return; if (J) S.let(); J = j || null; paint(); },
      paint: function(){ if (J) put(b, ic(J.icon) + "<span>" + esc(l(J.word)) + "</span>" + kbd(key === "Shift" ? key : key.slice(3)) + (J.ring ? RING : "")); b.hidden = !J || !!off.jump; fit(b); }, ring: function(){ if (J && J.on) { var on = !!J.on(); if (on !== S.lit){ S.lit = on; b.classList.toggle("on", on); b.setAttribute("aria-pressed", on); } } if (J && J.ring) b.style.setProperty("--ring", (J.ring() * 100).toFixed(1)); }, get on(){ return !!J; } };
    b.addEventListener("pointerdown", function(e){ if (e.button > 0) return; e.preventDefault(); try { b.setPointerCapture(e.pointerId); } catch(x){} S.go(); }); ["pointerup", "pointercancel", "lostpointercapture"].forEach(function(n){ b.addEventListener(n, S.let); }); spent(b); b.addEventListener("contextmenu", function(e){ e.preventDefault(); }); return S; }
  var own_ = slot(row.children[2], "KeyQ"), fly_ = slot(row.children[3], "KeyZ"), boost_ = slot(row.children[4], "Shift") /* its key is heard by sprint.js, which knows a tap from a hold */, SLOTS = [own_, fly_, boost_];
  function toggle(a){ if (card && (card === a || root_ === a)) shut(); else if (card) shut(function(){ open(a); }, true); else open(a); }
  /* the bag and Settings answer the press itself, not the finger going up a tenth of a second later. Until it is up nothing in the window that comes out can be pressed: it lies right under the finger */
  var pressed = ""; function atPress(b, k){
    b.addEventListener("pointerdown", function(e){ if (e.button > 0 || e.isPrimary === false) return; pressed = k; el.classList.add("ws-pressing"); bump(b, ".9"); toggle(k); });
    b.addEventListener("touchend", function(e){ if (e.cancelable) e.preventDefault(); }, { passive: false }); b.addEventListener("contextmenu", function(e){ e.preventDefault(); });
  }
  function lifted(){ if (pressed || el.classList.contains("ws-pressing")) setTimeout(function(){ pressed = ""; el.classList.remove("ws-pressing"); }, 60); }
  atPress(bag, "bag"); atPress(gear, "set"); /* and the one of my friends: pals.js */ ["pointerup", "pointercancel"].forEach(function(n){ root.addEventListener(n, lifted, true); });
  function clicked(e){
    var b = e.target.closest("[data-ws]"); if (!b){ if (e.target === sheet) shut(); return; } var a = b.getAttribute("data-ws"); if (e.detail > 0) b.blur();
    if (pressed === a){ pressed = ""; return; } /* it went at the press already, this is the finger going up */
    if (a === "jump"){ if (e.detail === 0){ held = true; jumps(); let_(); } } else if (a === "second" || a === "fly" || a === "boost"){ if (e.detail === 0){ var s_ = a === "fly" ? fly_ : a === "boost" ? boost_ : own_; s_.go(); setTimeout(s_.let, a === "boost" ? 120 : 900); } } else if (a === "bag" || a === "set" || a === "map") toggle(a); else if (a === "shut") shut(); else if (a === "back") back(); else if (a === "use") use(b.getAttribute("data-id"), "press");
  }
  function typing(e){ var t = e.target; return e.ctrlKey || e.metaKey || e.altKey || t && (/^(INPUT|TEXTAREA|SELECT)$/.test(t.tagName) && t.type !== "range" || t.isContentEditable) || !!D.querySelector("[aria-modal='true']"); }
  function key(e){
    if (dead || typing(e)) return; if (e.key === "Escape"){ if (card){ e.preventDefault(); e.stopPropagation(); shut(); } return; } if (e.repeat){ if (e.code === "Space" && held) e.preventDefault(); return; }
    if (e.code === "Space"){ if (e.target && e.target.closest && e.target.closest("button, a, input")) return; e.preventDefault(); /* the bag or the map open: one jumps all the same */ held = true; jump.classList.add("down"); jumps(); return; }
    var s_ = SLOTS.filter(function(s){ return s.key === e.code && s.on; })[0]; if (s_){ e.preventDefault(); s_.go(); return; }
    if (card && /^Digit[1-9]$/.test(e.code)){ var b = (fl ? pack : sheet).querySelectorAll(".ws-in button:not([hidden])")[+e.code.slice(5) - 1]; if (b){ e.preventDefault(); b.click(); } return; }
    if (e.code === "KeyB" && !bag.hidden || e.code === "KeyM" && !place.hidden || e.code === "KeyO" && !gear.hidden){ var k = { KeyB: "bag", KeyM: "map", KeyO: "set" }[e.code]; if (o.busy && o.busy(k === "map" ? "map" : k === "set" ? "set" : "key")) return; e.preventDefault(); if (card && (card === k || root_ === k)) shut(); else if (card && k !== "map" && card !== "map") shut(function(){ open(k); }, true); else open(k); return; }
    if (off.bag || o.busy && o.busy("key")) return; Object.keys(tiles).some(function(id){ if (tiles[id].key !== e.code) return false; e.preventDefault(); if (card === id) shut(); else use(id, "key"); return true; });
  }
  function keyUp(e){ if (e.code === "Space") let_(); else SLOTS.forEach(function(s){ if (s.key === e.code) s.let(); }); }
  function lets(){ let_(); SLOTS.forEach(function(s){ s.let(); }); }
  el.addEventListener("click", clicked); root.addEventListener("keydown", key, true); root.addEventListener("keyup", keyUp, true); root.addEventListener("blur", lets); root.addEventListener("popstate", popped);
  on.push(function(){ el.removeEventListener("click", clicked); root.removeEventListener("keydown", key, true); root.removeEventListener("keyup", keyUp, true); root.removeEventListener("blur", lets); root.removeEventListener("popstate", popped); ["pointerup", "pointercancel"].forEach(function(n){ root.removeEventListener(n, lifted, true); }); });
  /* the button a hint speaks of (hint-by.js): only while it stands there for everybody to see */
  function spot(k){
    var e = { bag: bag, set: gear, map: place, jump: jump, own: own_.b, fly: fly_.b, boost: boost_.b, stick: o.stick, face: el.querySelector(".fe-btn"), pals: el.querySelector(".ws-pals") }[k]; if (!e || e.hidden || !e.offsetWidth) return null; return e.checkVisibility && !e.checkVisibility({ checkOpacity: true, checkVisibilityCSS: true, opacityProperty: true, visibilityProperty: true }) ? null : e;
  }
  return {
    get card(){ return card; }, spot: spot, get nudged(){ return nudge.classList.contains("on"); }, nudge: nudged, disc: disc, ic: ic, icons: ICONS, sheet: sheet, paint: paint, get paints(){ return drawn_; }, open: open, shut: shut, toggle: toggle, atPress: atPress, back: back, use: use, warm: warm, jumps: jumps, letter: letter, known: known,
    tile: function(t){ t.kind = "tile"; tiles[t.id] = t; paint(); }, row: function(t){ t.kind = "row"; tiles[t.id] = t; paint(); }, drop: function(id){ delete tiles[id]; delete news[id]; if (card === id) shut(); else paint(); },
    sign: sign, fresh: function(id, again){ if (again || !known(id)){ news[id] = 1; paint(); } }, jump: function(j, on){ /* on: the finger stays down, and what it held goes over into the new one */ if (J && J.up && held && !on) let_(); J = j; paint(); }, second: own_.set, fly: fly_.set, boost: boost_.set,
    ring: function(){ if (J && J.ring) jump.style.setProperty("--ring", (J.ring() * 100).toFixed(1)); SLOTS.forEach(function(s){ s.ring(); }); },
    stage: function(n){ if (n === undefined) return stage; if (n !== stage){ stage = n; paint(); } return stage; },
    away: function(x){ off = x || {}; paint(); }, end: function(){ dead = true; clearTimeout(nameT); if (wide) wide.disconnect(); on.forEach(function(f){ f(); }); [place, row, sheet, nudge, gear].forEach(function(e){ e.remove(); }); }
  };
};
root.TPScreen.W = W;
})(typeof window !== "undefined" ? window : globalThis);
