// ── Counts visits (v2.169.0), so the owner sees how many come each day and
// from which countries. GoatCounter does the counting: free, no cookies, and
// it works the country out from the connection without keeping the address.
//
// Every page loads this file once. It sends ONE small request per opening,
// straight to GoatCounter's own address for it (goatcounter.com/help/pixel),
// so no outside script runs on our pages. All it can ever say:
//   p, t   the page, by the name in the list below; never the address bar,
//          which can hold a room code or verses
//   r      the site a visitor came from, its name only; never a page of ours
//   s      how wide the screen is        b   opened by a test robot
// Test and Live are counted apart, by the address the page is opened at.
// Anywhere else (a computer of our own, a copy) nothing is sent.
// A new page: add its name here, or tests/check-v21690.js fails.
// It also starts here.js, which says that somebody is here right now.
(function(){
  "use strict";
  var PAGES = {
    index: "Sign in", home: "Home", origin: "Origin", where: "What's that verse again?", stamp: "Stamp the Word",
    "fast-victorious": "Fast & Victorious", impostor: "Impostor", friends: "Friends", add: "Friend's link",
    profile: "Profile", house: "My house", photos: "Photos", universe: "13 Universe", square: "Village square", review: "Your verses", settings: "Settings", account: "Account", admin: "Admin area", emailed: "Email link done"
  };
  var VER = (function(){ try { return (/\?v=[\d.]+/.exec(document.currentScript.src) || [""])[0]; } catch(e){ return ""; } })();
  try {
    if (window.tpVisit || window.tpLeaving) return;   // counted already, or on the way to another page
    var host = window.location.hostname;
    var site = /^(13pages\.github\.io|only13\.pages\.dev)$/.test(host) ? "13pages" : /^([a-z0-9-]+\.github\.io|testin13\.pages\.dev)$/.test(host) ? "revelation-reciting-game" : "";   // Live and Test, at GitHub and at Cloudflare
    var m = /^\/([a-z-]*)(?:\.html)?$/.exec(window.location.pathname), page = m && (m[1] || "index");
    if (!site || !page || !Object.prototype.hasOwnProperty.call(PAGES, page) || (window.top !== window && !window.TPInside)) return;   // inside our own page that stays (one-app.js) each page counts as ever
    window.tpVisit = true;
    try { if (window.localStorage.getItem("skipgc") === "t") return; } catch(e){}   // this browser asked not to be counted
    /* Who is here right now: here.js, once, in the page that stays (one-app.js). Not from the page an email opens, which only says "close this".
       A missing file changes nothing: handled there already, so no page opens anew for it. Nothing of this page is left in the other one */
    if (page !== "emailed") try {
      var stays = window.TPInside ? window.top : window;
      if (!stays.tpHere){ var h = stays.document.createElement("script"); h.onerror = stays.Boolean; h.src = "here.js" + VER; stays.document.head.appendChild(h); stays.tpHere = true; }
    } catch(e){}
    var from = "";
    try { var u = new URL(window.TPInside ? TPInside.from : document.referrer); if (/^https?:$/.test(u.protocol) && u.hostname !== host) from = u.origin; } catch(e){}
    var url = "https://" + site + ".goatcounter.com/count?p=" + encodeURIComponent(page === "index" ? "/" : "/" + page + ".html") +
      "&t=" + encodeURIComponent(PAGES[page]) + (from ? "&r=" + encodeURIComponent(from) : "") +
      "&s=" + (Number(window.screen && window.screen.width) || 0) + (navigator.webdriver ? "&b=153" : "") +
      "&rnd=" + Math.random().toString(36).slice(2, 7);
    var send = function(){
      // no cookies, no address of ours; blocked or down: the page never knows
      try { window.fetch(url, { credentials: "omit", referrerPolicy: "no-referrer", keepalive: true, priority: "low" }).catch(function(){}); } catch(e){}
    };
    if (document.visibilityState !== "hidden") return send();
    // opened in a tab nobody has looked at yet: count it when they do
    var seen = function(){ if (document.visibilityState === "hidden") return; document.removeEventListener("visibilitychange", seen); send(); };
    document.addEventListener("visibilitychange", seen);
  } catch(e){}
})();
