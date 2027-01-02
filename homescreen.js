// ── On the home screen (v2.205.0) ──
// The owner, 25 Dec 2026: "add a button in the setting to install this page
// into the homescreen? for mobile. (but greyed out if not available on
// their device)". This file is on every page, in the head. It
//   · keeps Chrome's offer to install for the button in Settings, so no
//     page ever shows a pop-up that asks people to install;
//   · tells Settings what this device can do (state);
//   · gives the page the app icon the person picked (v2.295.0);
//   · tints the phone's status bar like the page under it;
//   · opened from the home screen: stops the music when the person leaves,
//     as an app does (a browser tab may go on playing).
// The service worker (sw.js, let in by device.js) has nothing to do with
// installing: phones no longer need one for that. What it may keep and how
// nobody is left with an old page stands there; tests/check-v2-files.js.
//
// Test and Live: what gets installed opens the site it was installed from,
// because the manifest holds no address at all. The one from Test is called
// "13 Pages Test"; everywhere else it is plainly 13 Pages,
// so nothing has to change when these files go to Live.
(function(){
  "use strict";
  var w = window, d = document, n = w.navigator || {}, root = d.documentElement;
  var ua = String(n.userAgent || ""), touch = Number(n.maxTouchPoints) || 0;
  function mq(q){ try { return !!(w.matchMedia && w.matchMedia(q).matches); } catch(e){ return false; } }

  // ── the device ──
  // An iPad calls itself a Mac, a big Android tablet calls itself Linux; both have fingers on the glass.
  var ios = /iPhone|iPad|iPod/.test(ua) || (/Macintosh/.test(ua) && touch > 1);
  var android = /Android/i.test(ua) || (/Linux/.test(ua) && touch > 1 && mq("(pointer: coarse)"));
  var inside = n.standalone === true || !!(w.TPInside && w.TPInside.standalone) || mq("(display-mode: standalone)");
  // Another app's own browser can't add anything. On an iPhone every real browser says "Safari/".
  function inApp(){
    if (inside) return false;
    return /KAKAOTALK|FBAN|FBAV|FB_IAB|Instagram|\bLine\/|NAVER\(inapp|MicroMessenger|DaumApps|; wv\)/i.test(ua) || (ios && (!/Safari\//.test(ua) || /GSA\//.test(ua)));
  }
  // The owner, 26 Dec 2026: "can the webapp installations hide the browser icon on it?"
  // Only Chrome makes a real app on Android, with a plain icon. The others add a shortcut
  // and Android puts the browser's logo on it (MDN, "Making PWAs installable"; web.dev,
  // "Installation"). Settings says so in those, and only there. Samsung Internet makes an
  // app too, so it isn't named here; people report that Android then blocks it as "built
  // for an older version" (SamsungInternet/support#123), so the tip sends nobody there.
  // Brave says it is Chrome in its user agent, and answers only when asked.
  var logo = false;
  function putsLogo(){
    if (/SamsungBrowser\//.test(ua)) return false;
    var l = ((n.userAgentData || {}).brands || []).map(function(b){ return b.brand; });
    return /Firefox\/|EdgA\/|OPR\//.test(ua) || (l.length > 0 && l.indexOf("Google Chrome") < 0);
  }
  // The owner, 28 Dec 2026: the "logo looks small on the homescreen of my fold8 compared to other
  // apps". An app from Chrome shows more of the picture than a shortcut does, so each gets a picture
  // of its own (tools/build-app-icons.py). Whoever isn't surely Chrome gets the one for shortcuts,
  // where no feather is cut off.
  var cut = "";
  if (android){
    logo = putsLogo();
    if (!((n.userAgentData || {}).brands || []).some(function(b){ return b.brand === "Google Chrome"; })) cut = "-shortcut";
    try { if (n.brave && n.brave.isBrave) n.brave.isBrave().then(function(y){ if (y === true && !(logo && cut)){ logo = true; cut = "-shortcut"; anew(); } }, function(){}); } catch(e){}
  }
  // Before iOS 16.4 only Safari could add to the home screen.
  function oldIosBrowser(){
    var v = /OS (\d+)_(\d+)/.exec(ua);
    return ios && !!v && (+v[1] < 16 || (+v[1] === 16 && +v[2] < 4)) && /CriOS|FxiOS|EdgiOS|OPT\/|OPiOS|DuckDuckGo/.test(ua);
  }

  // ── Test wears its own name, and everybody the icon they picked ──
  // The owner, 26 Dec 2026: "they can choose which icon to install to their phone
  // with and which colour". Four icons, the first until somebody picks. Each has a
  // manifest of its own, because the browser takes name and icon from there. The pick
  // is kept like the other choices (tp_acct_appIcon, prefs/appIcon on the account).
  // The tab's icon is the same for all and stands in the page. An icon that is on a
  // phone already stays, on an iPhone and as a shortcut (web.dev, "Installation"), until it is
  // taken off and added again. An app from Chrome looks once a day when it is opened and takes
  // the new one by itself if no more than a tenth of the picture has changed, colour by colour
  // (Chromium, WebApkUpdateManager.java).
  var PICS = "?i=4";   // raised when the pictures change (tools/build-app-icons.py)
  var ICONS = ["line-black", "line-blue", "solid-black", "solid-blue"];
  var test = /^(testinzon\.github\.io|testin13\.pages\.dev)$/.test(w.location.hostname), tag = test ? "-test" : "", worn = "", first = "";
  function icon(){
    try {
      if (w.TPSeat && w.TPSeat.ofOther && w.TPSeat.ofOther("appIcon")) return ICONS[0];
      var v = JSON.parse(w.localStorage.getItem("tp_acct_appIcon") || "null");
      return ICONS.indexOf(v) < 0 ? ICONS[0] : v;
    } catch(e){ return ICONS[0]; }
  }
  function dress(){
    var m = d.querySelector('link[rel="manifest"]'), a = d.querySelector('link[rel="apple-touch-icon"]'), t = d.querySelector('meta[name="apple-mobile-web-app-title"]');
    worn = icon();
    if (m) m.setAttribute("href", "manifest" + (worn === ICONS[0] ? "" : "-" + worn) + cut + tag + ".webmanifest");
    if (a) a.setAttribute("href", "assets/homescreen/" + worn + "-apple.png" + PICS);
    if (t && test) t.setAttribute("content", "13 Pages Test");
  }
  dress(); first = worn;

  // ── the status bar's colour ──
  // Each page writes its two colours, light and dark, in the meta tag.
  var bar = d.querySelector('meta[name="theme-color"]');
  // The owner, 26 Dec 2026 (a picture): on an Android phone the same colour paints the strip under
  // the site once it stands on the home screen, and Home's was a strong blue under a brown room.
  // There it takes what the page ends with at the bottom (data-foot), and in the garage the
  // ground just above it (TPBar, garage-room.js).
  var ground = "";
  function tint(){
    if (!bar) return; var dark = root.getAttribute("data-theme") === "dark", foot = android && inside && (ground || bar.getAttribute(dark ? "data-foot-dark" : "data-foot"));
    bar.setAttribute("content", foot || bar.getAttribute(dark ? "data-dark" : "data-light"));
  }
  w.TPBar = { ground: function(c){ ground = c || ""; tint(); } };
  tint();
  if (bar && w.MutationObserver) new w.MutationObserver(tint).observe(root, { attributes: true, attributeFilter: ["data-theme"] });

  // ── what the button in Settings can do ──
  var offer = null, added = false, heard = [], due = 0, late = [];
  function tell(){ heard.forEach(function(f){ try { f(); } catch(e){} }); }
  function came(){ due = 0; late.splice(0).forEach(function(f){ f(); }); tell(); }
  w.addEventListener("beforeinstallprompt", function(ev){ ev.preventDefault(); offer = ev; added = false; came(); });
  // Another icon is picked: Chrome's offer was for the one before, so it goes, and
  // Chrome looks at the new manifest and offers again. Until then the button stays as it is.
  function wear(){
    if (icon() !== worn) anew();
  }
  function anew(){
    dress();
    if (offer || due){ offer = null; clearTimeout(due); due = setTimeout(came, 4000); }
    tell();
  }
  function choose(v){
    if (ICONS.indexOf(v) < 0 || typeof w.rrgPrefSet !== "function") return;
    w.rrgPrefSet("appIcon", v); wear();
  }
  w.addEventListener("appinstalled", function(){ offer = null; added = true; tell(); });
  function state(){
    if (inside) return "inside";          // opened from the home screen
    if (inApp()) return "inApp";          // inside KakaoTalk, Instagram ...
    if (oldIosBrowser()) return "safari"; // an old iPhone, not in Safari
    if (ios) return "ios";                // the steps
    if (!android) return "computer";
    if (added) return "added";            // on it already
    return offer || due ? "ready" : "android";   // one tap, or the steps by the browser's menu
  }
  // Chrome on Android can say whether it is there already.
  function look(){
    if (!android || inside || !n.getInstalledRelatedApps) return;
    try { n.getInstalledRelatedApps().then(function(l){ if (l && l.length && !offer){ added = true; tell(); } }, function(){}); } catch(e){}
  }
  // "accepted" | "dismissed" | "none". An offer can be used once; Chrome makes a new one when it likes.
  function add(){
    if (!offer && due) return new Promise(function(r){ late.push(r); }).then(add);
    var o = offer; offer = null;
    if (!o) return Promise.resolve("none");
    try {
      return Promise.resolve(o.prompt()).then(function(r){ return r && r.outcome ? r : o.userChoice; })
        .then(function(r){ return (r && r.outcome) || "dismissed"; }, function(){ return "none"; });
    } catch(e){ return Promise.resolve("none"); }
  }

  // ── a phone may close the app at any moment ──
  // A seat in a room is held by this window (sessionStorage), so another tab can't
  // take it. The app has one window, and the phone ends it when it likes: without
  // this, "Return to Session" would refuse the very person whose seat it is. So the
  // app puts the seat aside when it is left, and a new start of the app picks it up.
  var KEEP = /^(rrgSeatToken|sdSavedRooms|sdRoundDraft|stRoundLog|stMatchLog|impTalk|impMyClue|impChoice|impNotes|tpWhereShown|tpSoonRoom|impKey:.*|impDeal:.*)$/;
  if (inside) try {
    var ses = w.sessionStorage, loc = w.localStorage;
    if (!ses.getItem("tp_app")){
      ses.setItem("tp_app", "1");
      var was = JSON.parse(loc.getItem("tp_app_seat") || "null"), age = was ? Date.now() - was.at : -1;
      if (age >= 0 && age < 864e5) for (var key in was.v) if (KEEP.test(key) && ses.getItem(key) === null) ses.setItem(key, String(was.v[key]));   // rooms left behind go after a day
    }
    var aside = function(){
      try {
        var v = {}, i, k;
        for (i = 0; i < ses.length; i++){ k = ses.key(i); if (KEEP.test(k)) v[k] = ses.getItem(k); }
        if (v.rrgSeatToken) loc.setItem("tp_app_seat", JSON.stringify({ at: Date.now(), v: v })); else loc.removeItem("tp_app_seat");
      } catch(e){}
    };
    d.addEventListener("visibilitychange", function(){ if (d.hidden) aside(); });
    w.addEventListener("pagehide", aside);
  } catch(e){}

  // ── music stops when the person leaves the page, and goes on when they come back ──
  // v2.219.0: in a browser tab too, not only on the home screen: a locked phone or
  // another tab played on, and two games open sounded at once.
  if (w.HTMLMediaElement){
    var play = w.HTMLMediaElement.prototype.play, known = [], waiting = [];
    w.HTMLMediaElement.prototype.play = function(){
      if (known.indexOf(this) < 0) known.push(this);
      if (d.hidden){ if (waiting.indexOf(this) < 0) waiting.push(this); return Promise.resolve(); }
      return play.apply(this, arguments);
    };
    d.addEventListener("visibilitychange", function(){
      if (d.hidden) known.forEach(function(a){ if (!a.paused){ waiting.push(a); a.pause(); } });
      else waiting.splice(0).forEach(function(a){ try { var p = play.call(a); if (p && p.catch) p.catch(function(){}); } catch(e){} });
    });
  }

  w.TPHomeScreen = { ICONS: ICONS, icon: icon, wear: wear, choose: choose,
    picture: function(v){ return "assets/homescreen/" + v + "-icon-192.png" + PICS; },
    // an iPhone may have read the icon when the page came, so Settings loads anew before the steps
    stale: function(){ return ios && !inside && worn !== first; },
    // this browser can add it, but its logo will stand on the icon
    logo: function(){ var s = state(); return logo && (s === "ready" || s === "android"); },
    state: state, add: add, look: look, ios: ios, phone: ios || android, inside: inside, onChange: function(f){ heard.push(f); } };
})();
