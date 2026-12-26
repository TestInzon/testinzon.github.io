/* download.js: "Download everything", on Settings.
   The owner, 26 Dec 2026: "Download everything button in settings and mention its benefits".
   The work itself is done in device.js (TPDevice.all) and sw.js, on every page: here is only what one sees and presses.
   · The size is the real one, counted from the site's own list (files.json), without what this browser never asks for.
   · It says honestly what still needs the internet, that mobile data is used, when it rests and why, and when the device is full.
   · A browser that can't keep the site is told so, and the switch in release.js takes the whole panel away. */
(function(root){
  "use strict";
  var S = {
    h: { en: "Download everything", ko: "모두 내려받기" },
    note: { en: "Keep all of 13 Pages on this device.", ko: "13 Pages 전체를 이 기기에 저장해요." },
    b1: { en: "Pages and games open right away.", ko: "페이지와 게임이 바로 열려요." },
    b2: { en: "It saves mobile data: an update only brings what's new.", ko: "모바일 데이터를 아껴요. 업데이트할 때 새로워진 것만 받아요." },
    b3: { en: "On a weak connection, pictures, sounds and 3D are already there.", ko: "인터넷이 약해도 그림, 소리, 3D가 이미 준비되어 있어요." },
    net: { en: "Playing with others and your account still need the internet.", ko: "다른 사람과 함께할 때와 계정에는 인터넷이 필요해요." },
    get: { en: "Download {left}", ko: "{left} 내려받기" }, rest: { en: "Download the other {left}", ko: "남은 {left} 내려받기" }, plain: { en: "Download", ko: "내려받기" },
    size: { en: "Looking up the size…", ko: "크기를 확인하는 중…" }, some: { en: "{have} of {all} are already on this device.", ko: "{all} 중 {have}가 이미 이 기기에 있어요." },
    cell: { en: "You're on mobile data, and this uses about {left} of it. Wi-Fi is better.", ko: "지금 모바일 데이터를 쓰고 있어요. 약 {left}가 들어요. Wi-Fi에서 받는 게 좋아요." },
    maybe: { en: "Best over Wi-Fi: on mobile data it uses about {left}.", ko: "Wi-Fi에서 받는 게 좋아요. 모바일 데이터로는 약 {left}가 들어요." },
    runs: { en: "Downloading: {have} of {all}", ko: "내려받는 중: {all} 중 {have}" }, go: { en: "You can go on using 13 Pages. It rests while you play a round.", ko: "13 Pages를 계속 써도 돼요. 라운드 중에는 잠시 쉬어요." },
    pause: { en: "Pause", ko: "잠시 멈춤" }, on: { en: "Continue", ko: "계속" }, stop: { en: "Stop", ko: "그만 받기" },
    paused: { en: "Paused: {have} of {all}", ko: "멈춤: {all} 중 {have}" }, stays: { en: "What's here stays here.", ko: "받은 것은 그대로 남아 있어요." },
    off: { en: "Waiting for the internet: {have} of {all}", ko: "인터넷을 기다리는 중: {all} 중 {have}" }, offD: { en: "It goes on by itself.", ko: "연결되면 저절로 이어져요." },
    wait: { en: "Waiting for Wi-Fi: {have} of {all}", ko: "Wi-Fi를 기다리는 중: {all} 중 {have}" }, waitD: { en: "Continue uses about {left} of mobile data.", ko: "계속하면 모바일 데이터를 약 {left} 써요." },
    done: { en: "Everything is on this device", ko: "모두 이 기기에 있어요" }, doneD: { en: "{all}. After an update, only what's new is downloaded, by itself.", ko: "{all}. 업데이트하면 새로워진 것만 저절로 받아요." },
    full: { en: "This device has no more room: {have} of {all}", ko: "기기에 공간이 부족해요: {all} 중 {have}" }, fullD: { en: "13 Pages works as before. Make some room and continue, or remove the download.", ko: "13 Pages는 그대로 쓸 수 있어요. 공간을 비우고 계속하거나, 받은 것을 지우세요." },
    small: { en: "This browser gives 13 Pages only {room}, and everything needs {left}.", ko: "이 브라우저가 13 Pages에 내주는 공간은 {room}인데, 모두 받으려면 {left}가 필요해요." },
    drop: { en: "Remove download", ko: "받은 것 지우기" }, dropQ: { en: "Remove {have} from this device? Your account and progress stay.", ko: "이 기기에서 {have}를 지울까요? 계정과 기록은 그대로예요." }, yes: { en: "Remove", ko: "지우기" }, no: { en: "Keep it", ko: "그대로 두기" }, gone: { en: "Removed. 13 Pages works as before.", ko: "지웠어요. 13 Pages는 그대로 쓸 수 있어요." },
    cant: { en: "This browser can't keep a website on the device. 13 Pages works here as always.", ko: "이 브라우저에서는 웹사이트를 기기에 저장할 수 없어요. 13 Pages는 평소처럼 쓸 수 있어요." }
  };
  root.TPDownloadWords = S;
  if (typeof document === "undefined") return;
  var panel = document.getElementById("downloadPanel"), D = window.TPDevice; if (!panel || !D) return;
  var asks = false, msg = "", room = Infinity, phone = !!(window.matchMedia && matchMedia("(pointer: coarse)").matches);
  function lang(){ return RRG.langPref() === "ko" ? "ko" : "en"; }
  function t(k, p){ return S[k][lang()].replace(/\{(\w+)\}/g, function(m, x){ return p[x]; }); }
  function mb(n){ return (n < 1e6 ? "1" : n < 1e7 ? (Math.ceil(n / 1e5) / 10).toFixed(1).replace(/\.0$/, "") : String(Math.round(n / 1e6))) + " MB"; }
  panel.innerHTML = '<h2>' + (window.TPIcons ? TPIcons.html("download") : "") + '<span></span></h2><p class="note u-flat" data-k="note"></p><ul class="dl-why"><li></li><li></li><li></li></ul><p class="note" data-k="net"></p>' +
    '<div class="dl-now"><p class="dl-line" role="status"></p><div class="target-track" role="progressbar" aria-valuemin="0" aria-valuemax="100"><div class="target-fill"></div></div><p class="note" data-k="more"></p>' +
    '<div class="btn-row"><button type="button" data-dl="a"></button><button type="button" data-dl="b"></button></div></div>';
  function q(s){ return panel.querySelector(s); }
  var el = { h: q("h2 > span:last-child"), note: q('[data-k="note"]'), why: panel.querySelectorAll(".dl-why li"), net: q('[data-k="net"]'), line: q(".dl-line"), track: q(".target-track"), fill: q(".target-fill"), more: q('[data-k="more"]'), a: q('[data-dl="a"]'), b: q('[data-dl="b"]') };
  function put(e, s){ if (e.textContent !== s) e.textContent = s; e.hidden = !s; }

  /* what is said, and what the two buttons do, for each state: [line, more, first button, what it does, second button, what it does, bar] */
  function view(s){
    var p = { all: mb(s.all), have: mb(s.have), left: mb(s.left), room: mb(room) };
    if (!s.able) return [t("cant", p), "", "", "", "", "", 0];
    if (asks) return [t("dropQ", p), "", t("yes", p), "drop", t("no", p), "keep", 0];
    if (!s.known) return s.on ? [t("size", p), "", t("pause", p), "pause", t("stop", p), "stop", 0] : [t("size", p), "", t("plain", p), "start", "", "", 0];
    if (s.done && s.on) return [t("done", p), t("doneD", p), "", "", t("drop", p), "ask", 1];
    if (s.full) return [t("full", p), t("fullD", p), t("on", p), "start", t("drop", p), "ask", 1];
    if (s.on && s.paused) return [t("paused", p), t("stays", p), t("on", p), "start", t("stop", p), "stop", 1];
    if (s.on && !s.line) return [t("off", p), t("offD", p), t("pause", p), "pause", t("stop", p), "stop", 1];
    if (s.on && s.waits) return [t("wait", p), t("waitD", p), t("on", p), "start", t("stop", p), "stop", 1];
    if (s.on) return [t("runs", p), t("go", p), t("pause", p), "pause", t("stop", p), "stop", 1];
    if (room < s.left) return [t("small", p), "", "", "", "", "", 0];
    var much = s.have > s.all * .12;   // more than the site keeps by itself: somebody has downloaded before
    return [msg || (much ? t("some", p) : s.mobile || phone ? t(s.mobile ? "cell" : "maybe", p) : ""), msg || !much ? "" : s.mobile || phone ? t(s.mobile ? "cell" : "maybe", p) : "", t(much ? "rest" : "get", p), "start", much ? t("drop", p) : "", much ? "ask" : "", 0];
  }
  var acts = {}, last = "";
  function draw(){
    var s = D.all.state(); panel.hidden = !!s.shut;
    if (s.shut) return;
    put(el.h, t("h")); put(el.note, t("note")); ["b1", "b2", "b3"].forEach(function(k, i){ put(el.why[i], t(k)); }); put(el.net, t("net"));
    var v = view(s), share = s.all ? Math.min(1, s.have / s.all) : 0;
    put(el.line, v[0]); put(el.more, v[1]); put(el.a, v[2]); put(el.b, v[4]); acts = { a: v[3], b: v[5] };
    el.a.classList.toggle("primary", v[3] === "start"); el.a.classList.toggle("danger", v[3] === "drop"); el.a.parentNode.hidden = !v[2] && !v[4];
    el.track.hidden = !v[6]; el.fill.style.width = (share * 100).toFixed(1) + "%"; el.track.setAttribute("aria-valuenow", Math.round(share * 100)); el.track.setAttribute("aria-label", t("h"));
    var now = v[3] + v[5] + v[6]; panel.dataset.state = now; last = now;
  }
  [el.a, el.b].forEach(function(b){ b.addEventListener("click", function(){
    var a = acts[b.getAttribute("data-dl")]; msg = "";
    if (a === "ask") asks = true; else if (a === "keep") asks = false;
    else if (a === "drop"){ asks = false; D.all.drop().then(function(){ msg = t("gone", {}); draw(); }); }
    else if (D.all[a]) D.all[a]();
    draw();
  }); });
  D.on("change", draw); document.addEventListener("tp-lang-change", function(){ msg = ""; draw(); });
  function size(){ D.all.look(); D.all.room().then(function(n){ room = n; draw(); }); }
  draw(); size(); root.TPDownload = { draw: draw, view: view };
})(typeof window !== "undefined" ? window : globalThis);
