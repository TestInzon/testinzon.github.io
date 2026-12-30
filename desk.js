/* desk.js — v2.431.0 · bug reports, the part every page carries.
   The owner, 26 Dec 2026: "a way to receive bug reports", handled "IN the 13
   pages app itself. Kind of like an admin feature". The form is report.js (on
   Settings), the admin area admin.html + admin.js. Here only what must be known
   on every page, and it costs next to nothing:
   · which page somebody was on before Settings, and the last three errors the
     page met, kept in this tab only (sessionStorage). They leave the device only
     inside a report, and the form says so.
   · is this account an admin? One small read a page: admins/<uid>, a list that
     only the owner's account can change (database rules). It only decides which
     doors are shown; what may be read or done, the rules decide.
   · news for the bell: an admin's new reports, a sender's answer.
   · a report written without a line waits on the device and goes out from the
     next page that has one (report.js is fetched only then).
   bell.js calls who() whenever it looks who is here, on the hub and on Origin. */
(function(root){
  "use strict";
  var NEWS_MS = 7 * 86400000, LOOK_MS = 600000, NONE_MS = 86400000;
  /* What a sender hears of: a fault fixed, or an answer in words. The newest first, for a week. */
  function answers(mine, now){
    return Object.keys(mine || {}).map(function(id){ return Object.assign({ id: id }, mine[id]); })
      .filter(function(r){ return typeof r.at === "number" && now - r.at < NEWS_MS && (r.st === "fixed" || r.text); })
      .sort(function(a, b){ return b.at - a.at; });
  }
  /* How many reports an admin hasn't seen: the marks are "q:<how many there had ever been>". */
  function unseen(made, seen){
    var last = Object.keys(seen || {}).reduce(function(m, k){ return k.indexOf("q:") === 0 ? Math.max(m, +k.slice(2) || 0) : m; }, 0);
    return Math.max(0, (made || 0) - last);
  }
  function madeOf(c){ return c && +c.made || 0; }
  /* An error, short, without anything that could say who or which room. */
  function tidy(s){ return String(s || "").replace(/https?:\/\/[^\s)]*\/([^\s\/?#)]*)[^\s):]*/g, "$1").replace(/[A-Za-z0-9_-]{26,}/g, "…").replace(/\b[A-Z2-9]{6}\b/g, "…").replace(/\s+/g, " ").trim().slice(0, 190); }
  root.TPDeskCore = { answers: answers, unseen: unseen, madeOf: madeOf, tidy: tidy };
  if (typeof document === "undefined") return;

  var here = (location.pathname.split("/").pop() || "index.html").replace(/\.html$/, "") || "index", src = (document.currentScript || {}).src || "";
  var VER = (/[?&]v=([\d.]+)/.exec(src) || [])[1] || "0";
  function sget(k){ try { return sessionStorage.getItem(k); } catch(e){ return null; } }
  function sset(k, v){ try { sessionStorage.setItem(k, v); } catch(e){} }
  function read(k){ try { return JSON.parse(localStorage.getItem(k) || "null"); } catch(e){ return null; } }
  function write(k, v){ try { if (v === null) localStorage.removeItem(k); else localStorage.setItem(k, JSON.stringify(v)); } catch(e){} }
  if (here !== "settings" && here !== "admin") sset("tp_last_page", here);

  function note(msg, file, line){
    msg = tidy(msg); if (!msg) return;
    var l = []; try { l = JSON.parse(sget("tp_errs") || "[]") || []; } catch(e){}
    msg = here + ": " + msg + (file ? " (" + tidy(file) + (line ? ":" + line : "") + ")" : "");
    if (l[l.length - 1] === msg) return;
    l.push(msg); sset("tp_errs", JSON.stringify(l.slice(-3)));
  }
  root.addEventListener("error", function(e){ if (e.message) note(e.message, e.filename, e.lineno); });
  root.addEventListener("unhandledrejection", function(e){ var r = e.reason; note(r && (r.message || r.code) || (typeof r === "string" ? r : ""), "promise"); });

  // ── Who is here ──
  var me = { uid: "", db: null }, answered = false, role = "", countRef = null, countCb = null, count = null, mine = null, mineOf = "";
  function changed(){ if (root.TPBell) TPBell.sync(); document.dispatchEvent(new CustomEvent("tp-desk-change")); }
  function let_go(){ if (countRef) try { countRef.off("value", countCb); } catch(e){} countRef = countCb = null; count = null; }
  function who(p){
    var uid = p.uid || "";
    if (uid === me.uid && (me.db || !p.db)) return;
    let_go(); me = { uid: uid, db: p.db || null }; answered = false;
    var was = read("tp_desk"); role = uid && was && was.who === uid ? was.role || "" : "";   // the door stands at once; the read below has the last word
    mine = null; mineOf = "";
    if (uid && me.db) me.db.ref("admins/" + uid + "/role").once("value").then(function(s){
      if (me.uid !== uid) return;
      var r = s.val(); answered = true; role = r === "owner" || r === "helper" ? r : "";
      write("tp_desk", role ? { who: uid, role: role } : null);
      if (role && !countRef){
        countRef = me.db.ref("reports/count"); countCb = function(c){ count = c.val() || {}; changed(); };
        countRef.on("value", countCb, function(){});
      }
      changed();
    }).catch(function(){});
    if (uid && me.db) own(false);
    flush();
  }
  /* My own reports, sent from whichever device: asked for once a day, more often while one is still open. */
  function own(now){
    var db = me.db, u = me.uid, c = read("tp_mine"); if (!db || !u) return Promise.resolve(null);
    if (c && c.who === u){ mine = c.r || {}; mineOf = u; } else c = null;
    var open = c && Object.keys(c.r || {}).some(function(k){ return c.r[k].st === "new" || c.r[k].st === "look"; });
    if (!now && c && Date.now() - c.at < (open ? LOOK_MS : NONE_MS)) return Promise.resolve(mine);
    return db.ref("reports/mine/" + u).once("value").then(function(s){
      if (me.uid !== u) return null;
      mine = s.val() || {}; mineOf = u; write("tp_mine", { who: u, at: Date.now(), r: mine }); changed(); return mine;
    }).catch(function(){ return null; });
  }
  // ── What waits for a line ──
  var fetching = false;
  function flush(){
    var w = read("tp_report_wait"); if (!w || !w.length || navigator.onLine === false || !me.uid || typeof RRG === "undefined") return;
    if (root.TPReport) return TPReport.flush();
    if (fetching) return; fetching = true;
    var s = document.createElement("script"); s.src = "report.js?v=" + VER; s.onload = function(){ TPReport.flush(); }; s.onerror = function(){ fetching = false; }; document.head.appendChild(s);
  }
  root.addEventListener("online", function(){ setTimeout(flush, 1500); });
  document.addEventListener("visibilitychange", function(){ if (!document.hidden && me.uid) own(false); });

  root.TPDesk = {
    ver: VER, who: who, own: own, flush: flush, changed: changed,
    role: function(){ return role; },
    asked: function(){ return answered; },      /* the list of admins itself has said so, not only what this device remembers */
    mine: function(){ return mineOf && mineOf === me.uid ? mine || {} : {}; },
    from: function(){ return sget("tp_last_page") || "home"; },
    errors: function(){ try { return (JSON.parse(sget("tp_errs") || "[]") || []).join("\n").slice(0, 600); } catch(e){ return ""; } },
    /* for bell.js */
    news: function(seen, now){ return { admin: !!role, made: role && count ? madeOf(count) : null, fresh: role && count ? unseen(madeOf(count), seen) : 0, mine: answers(this.mine(), now), known: !!mine }; }
  };
})(typeof window !== "undefined" ? window : globalThis);
