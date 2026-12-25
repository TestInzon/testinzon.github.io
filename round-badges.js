/* round-badges.js — v2.304.0 · the badge everybody gets after a round, and its moment
   ─────────────────────────────────────────────────────────────
   Fast & Victorious had it first (v2.273.0). The owner, 25 Dec 2026: the badge under a
   name "looks like it's placing itself there … multiple times before settling", "but it
   would be good if it was emphasised indeed for each person that receives a badge"; and on
   26 Dec, for Stamp the Word: "also after each round they should receive the little badges".
   So both games share one landing, from this file.
   One place, one time: on the round's board, from the last row up to the first, each
   row lights up, its badge comes in bigger and settles under the name with a glint
   and a soft stamp. At most 3 seconds for a full room. When is worked out from the
   room's clock, so every screen shows the same badge land, a refresh shows the ones that
   have landed as they stand, and no redraw can play one again. No other list plays a landing.
     TPBadges.make(o) with o = { def(key) = { art, key } or null, text(key), me(), now(),
       still(), plan() = the board now on the page, key(room, id) }
     In teams plan.one is the badge everybody gets: it lands once, in plan.els["*"].
     gives { times, frame, tag, line }. Checked by tests/check-v22730.js, tests/lands.mjs. */
(function(root){
"use strict";
var MOST = 3000, EACH = 650, TOUCH = 260;
function $(id){ return document.getElementById(id); }
function esc(s){ return String(s).replace(/[&<>"]/g, function(c){ return "&#" + c.charCodeAt(0) + ";"; }); }
function stamp(gain){ var S = root.TPSfx; if (S && S.clip) S.clip("stamp", { gain: gain }); }
function make(o){
  var seen = {};
  function inner(def){ return RRG.badge(def.art) + "<span class=\"bdg-w\">" + esc(o.text(def.key)) + "</span>"; }
  /* The badges' part of the board's time: the points first, then these. none: a round that gives none. */
  function times(plan, from, until, none){
    plan.badges = plan.one ? [{ id: "*", titleKey: plan.one }] : none ? [] : plan.newOrder.filter(function(r){ return !!r.titleKey && !!o.def(r.titleKey); }).reverse();
    var n = plan.badges.length, each = n ? Math.min(EACH, MOST / n, (until - from) / (n + 1)) : 0;
    return { at: until - n * each, each: each };
  }
  /* The table under the board shows a badge once it has landed above, standing still. */
  function out(id){
    document.querySelectorAll('#leaderboardBody [data-title-for].wait').forEach(function(t){ if (t.getAttribute("data-title-for") === id) t.classList.remove("wait"); });
  }
  function frame(plan, sched, e, still){
    // In a full room my own row can stand below the edge of a phone. Then my badge
    // lands beside my own words at the top as well, in a place kept free for it.
    // (looked at once the page has settled around the board, while that is still unseen)
    if (!plan.youLook && (still || e >= 500) && plan.els && plan.badges && $("recapBoard").offsetHeight){
      plan.youLook = true;
      var mine = plan.newOrder.map(function(r){ return r.id; }).indexOf(o.me()), def = mine < 0 || !plan.newOrder[mine].titleKey ? null : o.def(plan.newOrder[mine].titleKey);
      var all = $("recapBoard").getBoundingClientRect(), foot = all.top + all.height * (mine + 1) / plan.newOrder.length;
      if (def && plan.badges.length && foot + window.scrollY > window.innerHeight - 110){
        $("recapYou").insertAdjacentHTML("beforeend", "<span class=\"title-line bdg wait\">" + inner(def) + "</span>");
        plan.you = $("recapYou").lastElementChild; plan.you.style.cssText = "--bs:1.3;--bi:2.1";
      }
    }
    (plan.badges || []).forEach(function(r, i){
      var el = plan.els && plan.els[r.id], at = sched.badgeAt + i * sched.badgeEach, me = r.id === o.me() || r.id === "*";
      if (!el || !el.title || el.landed) return;
      if (still || e >= at + 900){ el.landed = true; el.li.classList.remove("bdg-on"); el.title.classList.remove("land"); el.title.classList.add("in"); out(r.id); if (me && plan.you) plan.you.className = "title-line bdg in"; return; }
      if (e >= at && !el.landing){
        el.landing = true;
        // as large as the room beside the points allows, never over them
        var w = el.title.offsetWidth, room = el.title.parentNode.offsetWidth;
        el.title.style.setProperty("--bs", String(Math.max(1.04, Math.min(me ? 1.5 : 1.3, room / Math.max(1, w))).toFixed(3)));
        el.title.style.setProperty("--bi", me ? "2.3" : "1.9");
        el.li.style.setProperty("--bd", Math.round(at - e) + "ms");
        el.li.classList.add("bdg-on"); el.title.classList.add("land"); out(r.id);
        if (me && plan.you){ plan.you.style.setProperty("--bd", Math.round(at - e) + "ms"); plan.you.className = "title-line bdg land"; }
      }
      if (e >= at + TOUCH && !el.heard){
        el.heard = true;
        var b = (me && plan.you || el.li).getBoundingClientRect();
        if (e - at < TOUCH + 250 && b.bottom > 0 && b.top < window.innerHeight) stamp(me ? .5 : .28);
      }
    });
  }
  /* The badge under a name on the board, still to land. */
  function tag(id, key){
    var def = key ? o.def(key) : null;
    return def ? "<span class=\"title-line bdg\" data-title-for=\"" + esc(id) + "\">" + inner(def) + "</span>" : "";
  }
  /* The same in a list that is only read. alone: this list is the only place there is, so it
     lands here, once per mark (o.key), and only near its moment (late: not at all). */
  function line(id, key, alone, late){
    var def = key ? o.def(key) : null;
    if (!def) return "";
    var plan = o.plan(), el = plan && plan.els && plan.els[id], shown = el ? el.landing || el.landed : false, mark = o.key(id);
    if (alone && !seen[mark]){
      seen[mark] = late ? 1 : performance.now();
      if (!late) setTimeout(function(){ stamp(.5); }, TOUCH);
    }
    var since = alone ? performance.now() - seen[mark] : 1e9, land = since < 700 && !o.still();
    return "<span class=\"title-line bdg" + (land ? " land" : alone || shown ? " in" : " wait") + "\"" + (land ? " style=\"--bs:1.3;--bi:2.3;--bd:-" + Math.round(since) + "ms\"" : "") +
      " data-title-for=\"" + esc(id) + "\">" + inner(def) + "</span>";
  }
  return { times: times, frame: frame, tag: tag, line: line, inner: inner, mark: o.key };
}
root.TPBadges = { make: make, TOUCH: TOUCH };
})(typeof window !== "undefined" ? window : this);
