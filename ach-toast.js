/* ach-toast.js — v2.118.0 · the "Achievement unlocked" message, one queue for
   every page. Loaded after icons.js by the hub pages and by Origin.
   Until now each unlock replaced the message before it: a first perfect game
   earned four at once, and the first three were gone in a few hundredths of a
   second. Now unlocks that land together share one message that names them, an
   unlock waits for the message before it, and an ordinary message that covers
   one too early is followed by it again.
   A page calls TPAch.setup(show) once, then TPAch.push({ name, art }) for each
   unlock, and TPAch.covered(ms) just before it shows any other message.
   Checked by tests/check-v21180.js. */
(function(root){
  "use strict";
  var GATHER = 900, ONE = 3600, EACH = 900, MOST = 7200, SEEN = 1800, GAP = 300, NAMES = 3, BADGES = 5;
  var waiting = [], timer = null, up = null, freeAt = 0, show = null;
  function arm(ms){ if (!timer) timer = setTimeout(next, ms); }
  function next(){
    timer = null;
    if (!waiting.length || !show) return;
    var wait = freeAt - Date.now();
    if (wait > 0){ arm(wait + GAP); return; }
    var list = waiting; waiting = [];
    var ms = Math.min(MOST, ONE + EACH * (list.length - 1));
    up = { list: list, at: Date.now() };
    freeAt = up.at + ms;
    show(list, ms);
    // v2.318.0: said long enough on a page somebody looks at, so the bell needn't say it again (bell.js)
    setTimeout(function(){ if (up && up.list === list && root.TPBell && !document.hidden) root.TPBell.saw(list.filter(function(x){ return x.id; }).map(function(x){ return "a:" + x.id; })); }, SEEN);
  }
  function push(item){
    if (waiting.some(function(w){ return w.name === item.name; })) return;
    if (item.first) waiting.unshift(item); else waiting.push(item);   // the one for everybody is always among the names said
    arm(GATHER);
  }
  function covered(ms){
    var t = Date.now();
    if (up && t < freeAt && t - up.at < SEEN) waiting = up.list.concat(waiting);
    up = null; freeAt = t + ms;
    if (waiting.length) arm(ms + GAP);
  }
  // v2.308.0: something else is said on the same line for ms (Impostor's narrator):
  // what waits comes after it, what is up already stays.
  function hold(ms){ freeAt = Math.max(freeAt, Date.now() + ms); }
  // The words for a list: t(key, params) is the page's own string table.
  function words(list, t){
    var names = list.map(function(x){ return x.name; });
    if (names.length === 1) return t("ach.unlocked", { label: names[0] });
    var label = names.slice(0, NAMES).join(" ") + (names.length > NAMES ? t("ach.andMore", { n: names.length - NAMES }) : "");
    return t("ach.unlockedMany", { n: names.length, label: label });
  }
  // Message as text, badges in front: beside one name, in a row above several.
  function paint(el, msg, arts, html){   // html: the message with its robots, already safe (botWords)
    var pics = (arts || []).slice(0, BADGES).map(function(a){ return root.TPIcons && root.TPIcons.badge ? root.TPIcons.badge(a) : ""; }).join("");
    if (html) el.innerHTML = html; else el.textContent = msg;
    var many = (arts || []).length > 1;
    el.classList.toggle("many", many);
    if (pics) el.insertAdjacentHTML("afterbegin", many ? '<span class="toast-badges">' + pics + "</span>" : pics);
  }
  // A guest earns nothing that is kept: say so once per visit.
  function guest(name, art, t){
    try { if (root.sessionStorage.getItem("tpAchGuestTold")) return false; root.sessionStorage.setItem("tpAchGuestTold", "1"); } catch(e){}
    push({ name: name, art: art, line: t("ach.guest", { label: name }) });
    return true;
  }
  root.TPAch = { setup: function(fn){ show = fn; }, push: push, covered: covered, hold: hold, busy: function(){ return waiting.length > 0 || Date.now() < freeAt; }, words: words, paint: paint, guest: guest };
})(typeof window !== "undefined" ? window : this);
