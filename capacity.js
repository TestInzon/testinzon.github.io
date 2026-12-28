/* capacity.js — v2.654.0 · "Site capacity" in the admin area (admin.js, admin.html#capacity).
   How many of the 100 places are taken now, and when 25, 50, 75 and 100 were
   reached. It stood on a page of its own, busy.html ("Busy times"), until
   v2.654.0 (the owner, 28 Dec 2026: "implement Busy times page in the Admin area
   ... something more accurate to what it's for"); that address leads here now.
   · The name stands once, S.name below: the tab takes it from there. Not "online":
     guests who read or play alone take no place and aren't counted, and the page
     says so right under the number.
   · tally.js does the counting, on every page as before. Here it is only read:
     when the tab is opened, once more after three seconds (this page takes its own
     place a second after connecting), then every 15 seconds while somebody looks.
   · The number may be read by everybody signed in, the times by one account (the
     database's rules, tally/marks). A helper is told so in words, and as soon as
     the rules let helpers read them, they stand here without a change to this file.
   · Read by once(): that goes by a plain web request when the site is full
     (plain.js), which is when somebody wants to look. */
(function(root){
  "use strict";
  var TZ = "Australia/Sydney", MARKS = [25, 50, 75, 100], FIRST = 12, STEP = 30, AGAIN = 15000;
  /* What the database gave: the marks, newest first, and the seats that are taken. */
  function sorted(got){ return Object.keys(got || {}).map(function(k){ return got[k]; }).filter(function(m){ return m && /^(25|50|75|100)$/.test(m.m) && m.t > 0; }).sort(function(a, b){ return b.t - a.t || b.m - a.m; }); }
  function taken(seats){ return Object.keys(seats || {}).filter(function(k){ return seats[k]; }).length; }
  /* Monday = 0, and the hour of the day as a fraction, both in Sydney. */
  function spot(ms){
    var p = {}; new Intl.DateTimeFormat("en-GB", { timeZone: TZ, weekday: "short", hour: "2-digit", minute: "2-digit", hourCycle: "h23" }).formatToParts(ms).forEach(function(x){ p[x.type] = x.value; });
    return { day: ["Mon", "Tue", "Wed", "Thu", "Fri", "Sat", "Sun"].indexOf(p.weekday), h: +p.hour + p.minute / 60 };
  }
  root.TPCapacityCore = { sorted: sorted, taken: taken, spot: spot };
  if (typeof document === "undefined") return;

  var S = {
    name: { en: "Site capacity", ko: "자리 현황" }, wait: { en: "Loading…", ko: "불러오는 중…" }, err: { en: "The marks couldn't be read just now. Refresh to try again.", ko: "지금은 기록을 읽을 수 없어요. 새로고침해 보세요." },
    now: { en: "Places taken right now", ko: "지금 쓰는 자리" }, of: { en: "{n} of 100", ko: "100자리 중 {n}자리" },
    yes: { en: "Counted", ko: "세는 사람" }, yesD: { en: "everybody signed in, and guests in a multiplayer room.", ko: "로그인한 사람, 멀티플레이 방의 게스트." }, not: { en: "Not counted", ko: "세지 않는 사람" }, notD: { en: "guests who read or play alone, as they hold no place.", ko: "혼자 읽거나 플레이하는 게스트. 자리를 쓰지 않아요." },
    week: { en: "When it gets busy", ko: "붐비는 때" }, weekL: { en: "Each mark by day of the week and time of day. The list has the same marks.", ko: "요일과 시간대별 기록이에요. 목록에 같은 기록이 있어요." }, full: { en: "100, full", ko: "100, 만석" },
    list: { en: "Every time a mark was reached", ko: "25, 50, 75, 100에 도달한 때" }, away: { en: "Full: somebody was turned away", ko: "만석: 들어오지 못한 사람이 있었어요" }, none: { en: "25 hasn't been reached yet.", ko: "아직 25자리에 도달한 적이 없어요." }, more: { en: "Show more", ko: "더 보기" },
    shut: { en: "Only the owner can see when 25, 50, 75 and 100 were reached. The number of places taken right now is there for you too.", ko: "25, 50, 75, 100자리에 도달한 때는 주인만 볼 수 있어요. 지금 쓰는 자리 수는 도우미도 볼 수 있어요." }, shutMe: { en: "The times are kept for another account of the owner's, so this one can't read them.", ko: "이 기록은 주인의 다른 계정에서만 볼 수 있어요." },
    how: { en: "What is counted", ko: "세는 방법" }, how1: { en: "Places out of the 100 that Firebase's free plan holds at once. One person with two devices can take two places.", ko: "Firebase 무료 플랜이 한 번에 받을 수 있는 100자리 중 쓰인 자리예요. 한 사람이 기기 두 대를 쓰면 두 자리일 수 있어요." },
    how2: { en: "Times are Sydney time. A mark is listed again only after the number has dropped by 5 (after 100: to 85, and an hour later). No names are kept.", ko: "시간은 시드니 시간이에요. 같은 숫자는 5 이상 줄었다가 다시 늘 때만 새로 적혀요(100은 85까지 줄고 한 시간이 지난 뒤). 이름은 저장하지 않아요." }
  };
  function ko(){ return RRG.langPref() === "ko"; }
  function raw(k, p){ return S[k][ko() ? "ko" : "en"].replace(/\{(\w+)\}/g, function(m, x){ return p && p[x] != null ? p[x] : ""; }); }
  function t(k, p){ return escapeHTML(raw(k, p)); }
  function when(ms, o){ return new Intl.DateTimeFormat(ko() ? "ko-KR" : "en-AU", Object.assign({ timeZone: TZ }, o)).format(ms); }

  var on = "", said = null, marks = null, now = null, times = "wait", shown = FIRST, timer = 0;   // times: wait, ok, no (the rules keep them), err
  function changed(){ if (on && said) said(); }
  async function read(){
    var me = on; if (!me) return;
    var ref = function(p){ return RRG._db.ref("tally/" + p).once("value").then(function(s){ return s.val(); }); };
    await Promise.all([
      ref("seats").then(function(v){ if (me === on) now = taken(v); }, function(){}),
      times === "no" ? null : ref("marks").then(function(v){ if (me === on){ marks = sorted(v); times = "ok"; } }, function(x){ if (me === on && times !== "ok") times = /permission|denied|401/i.test(String(x && x.message || x)) ? "no" : "err"; })
    ]);
    if (me === on) changed();
  }
  function next(ms){ clearTimeout(timer); timer = setTimeout(function(){ if (!on) return; if (document.hidden) return next(AGAIN); read().then(function(){ next(AGAIN); }, function(){ next(AGAIN); }); }, ms); }
  /* who: the account that looks, "" when nobody does (another tab of the area, signed out). */
  function watch(who, draw){
    said = draw; if (who === on) return;
    clearTimeout(timer); if (who && who !== watch.last){ marks = now = null; times = "wait"; shown = FIRST; watch.last = who; }
    on = who; if (on){ if (times === "no") times = "wait"; read(); next(3000); }
  }

  function dot(m){ return '<span class="cap-dot is-' + m + '"></span>'; }
  function item(m){
    return "<li><b>" + dot(m.m) + m.m + "</b><div>" + escapeHTML(when(m.t, { weekday: "short", day: "numeric", month: "short", year: "numeric" }) + ", " + when(m.t, { hour: "numeric", minute: "2-digit" })) + (m.w !== undefined ? '<div class="note">' + t("away") + "</div>" : "") + "</div></li>";
  }
  function html(owner){
    var n = now === null ? 0 : Math.min(100, now), up = MARKS.filter(function(m){ return n >= m; }).pop() || 0;
    var first = '<div class="panel cap-now"><h2>' + t("now") + '</h2><p class="cap-n">' + (now === null ? t("wait") : t("of", { n: "\u0001" }).replace("\u0001", "<b>" + now + "</b>")) + '</p><div class="cap-bar" aria-hidden="true"><i class="is-' + up + '" style="width:' + n + '%"></i></div>' +
      '<ul class="cap-who"><li><b>' + t("yes") + ":</b> " + t("yesD") + "</li><li><b>" + t("not") + ":</b> " + t("notD") + "</li></ul></div>";
    var how = '<div class="panel"><h2>' + t("how") + "</h2><p>" + t("how1") + '</p><p class="note">' + t("how2") + "</p></div>", a, b;
    if (times !== "ok"){
      a = first; b = '<div class="panel"><h2>' + t("week") + "</h2><p>" + t(times === "no" ? owner ? "shutMe" : "shut" : times) + "</p></div>" + how;
    } else {
      a = first + '<div class="panel"><h2>' + t("week") + '</h2><div id="capWeek"></div><ul class="cap-key">' + MARKS.map(function(m){ return "<li>" + dot(m) + (m === 100 ? t("full") : m) + "</li>"; }).join("") + "</ul></div>" + how;   // the list last: it is the one that grows
      b = '<div class="panel"><h2>' + t("list") + '</h2><ol class="cap-list">' + (marks.length ? marks.slice(0, shown).map(item).join("") : "<li>" + t("none") + "</li>") + "</ol>" + (marks.length > shown ? '<div class="btn-row"><button type="button" class="small" data-do="capMore">' + t("more") + "</button></div>" : "") + "</div>";
    }
    return '<div class="cols cap-all"><div class="col">' + a + '</div><div class="col">' + b + "</div></div>";
  }
  /* The week is drawn once its box stands in the page, as wide as that is. */
  function paint(){
    var box = document.getElementById("capWeek"); if (!box || times !== "ok") return;
    var NS = "http://www.w3.org/2000/svg", s = document.createElementNS(NS, "svg"), L = 40, R = 14, W = Math.max(240, box.clientWidth || 640), row = 34, T = 8, H = T + 7 * row + 24, x = function(h){ return L + (W - L - R) * h / 24; };
    var sig = [W, ko(), marks.length, (marks[0] || {}).t].join(); if (box.dataset.is === sig && box.firstChild) return; box.dataset.is = sig;
    s.setAttribute("viewBox", "0 0 " + W + " " + H); s.setAttribute("class", "cap-week"); s.setAttribute("role", "img"); s.setAttribute("aria-label", raw("weekL"));
    function add(tag, a, text){ var e = document.createElementNS(NS, tag); for (var k in a) e.setAttribute(k, a[k]); if (text) e.textContent = text; s.appendChild(e); return e; }
    for (var d = 0; d < 7; d++){ var y = T + d * row + row / 2; add("line", { x1: L, x2: W - R, y1: y, y2: y }); add("text", { x: 0, y: y + 4 }, when(Date.UTC(2027, 0, 4 + d, 2), { weekday: "short" })); }
    [0, 6, 12, 18, 24].forEach(function(h){ add("line", { x1: x(h), x2: x(h), y1: T, y2: H - 22 }); if (W < 290 && h % 12) return; add("text", { x: x(h), y: H - 6, "text-anchor": h === 0 ? "start" : h === 24 ? "end" : "middle" }, ko() ? h + "시" : when(Date.UTC(2027, 0, 4, 13 + h), { hour: "numeric" })); });
    marks.slice().reverse().forEach(function(m){ var p = spot(m.t); add("circle", { cx: x(p.h), cy: T + p.day * row + row / 2, r: 6, class: "is-" + m.m }); });
    box.replaceChildren(s);
  }
  root.addEventListener("resize", paint);
  document.addEventListener("visibilitychange", function(){ if (on && !document.hidden) next(300); });
  root.TPCapacity = { name: function(){ return raw("name"); }, watch: watch, html: html, paint: paint, more: function(){ shown += STEP; changed(); } };
})(typeof window !== "undefined" ? window : globalThis);
