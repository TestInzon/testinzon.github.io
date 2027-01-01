/* report.js — v2.431.0 · "Report a bug", on Settings.
   The owner, 26 Dec 2026: "a way to receive bug reports with a Title, optional
   from who, Description, Screenshot is also required but they can tick a button
   saying no screenshot. perhaps this can be tucked away in the setting", and
   "guests cannot report bugs".
   · Accounts only: a guest gets the way to sign in, and lands back here. What
     was typed stays in this tab until it is sent.
   · The picture never leaves the device as it was: it is drawn anew, smaller
     (about 150 KB), which also drops what a photo carries along (place, time),
     and what is covered is painted over before it is sent. JPEG, because every
     browser can make one.
   · One write, all or nothing: the report, its picture, a line in the sender's
     own list and two counts. The rules allow 5 a day each, 120 a day and 400
     kept for everybody, so nobody can fill the free database.
   · Without a line it waits on the device (tp_report_wait) and goes out from
     whichever page has one next (desk.js), only for the account that wrote it.
   Read and answered in the admin area (admin.js). */
(function(root){
  "use strict";
  var MAX = { name: 80, text: 1500, from: 40 }, SHOT = 205000, WAIT_KEY = "tp_report_wait", DRAFT_KEY = "tp_report_draft", WEEK = 7 * 864e5, MOST_WAIT = 3;
  var PAGES = ["home", "origin", "where", "fast-victorious", "stamp", "impostor", "house", "friends", "profile", "review", "settings", "account", "index", "other"];
  /* The two counts, one step on: a day begins with its first report and lasts 24 hours. */
  function step(old, now, day, max){
    if (!old || old.at <= now - day) return { at: 0, n: 1 };
    return old.n + 1 > max ? null : { at: old.at, n: old.n + 1 };
  }
  root.TPReportCore = { step: step, MAX: MAX, PAGES: PAGES };
  if (typeof document === "undefined") return;

  var S = {
    open: { en: "Report a bug", ko: "문제 신고하기" }, more: { en: "Report another bug", ko: "또 신고하기" },
    guest: { en: "Sign in or create an account to report a bug, so we can write back to you.", ko: "답장을 드릴 수 있도록, 로그인하거나 계정을 만든 뒤 신고해 주세요." }, signin: { en: "Sign in / create account", ko: "로그인 / 계정 만들기" },
    name: { en: "Title", ko: "제목" }, namePh: { en: "What went wrong, in a few words", ko: "무엇이 잘못됐는지 짧게" }, nameNo: { en: "Give it a short title.", ko: "짧은 제목을 적어 주세요." },
    text: { en: "What happened?", ko: "어떤 일이 있었나요?" }, textPh: { en: "What did you do, and what did you see?", ko: "무엇을 했고, 무엇이 보였나요?" }, textNo: { en: "Tell us what happened.", ko: "어떤 일이 있었는지 적어 주세요." },
    where: { en: "Where?", ko: "어디에서요?" }, other: { en: "Somewhere else", ko: "다른 곳" }, p_index: { en: "Signing in", ko: "로그인" }, p_profile: { en: "Profile", ko: "프로필" }, p_review: { en: "Your verses", ko: "내 구절" },
    from: { en: "Your name (optional)", ko: "이름 (선택)" }, fromNote: { en: "Leave it empty to send no name. Your account's hidden ID still goes along, so that our answer finds you.", ko: "비워 두면 이름은 보내지 않아요. 답장이 닿도록 계정의 숨은 번호는 함께 보내요." },
    shot: { en: "Screenshot", ko: "스크린샷" }, pick: { en: "Choose a picture", ko: "사진 고르기" }, paste: { en: "or paste one here with Ctrl + V", ko: "또는 Ctrl + V로 붙여넣기" }, pasteMac: { en: "or paste one here with ⌘ V", ko: "또는 ⌘ V로 붙여넣기" },
    none: { en: "No screenshot", ko: "스크린샷 없음" }, shotNo: { en: "Add a screenshot, or tick No screenshot.", ko: "스크린샷을 넣거나, 스크린샷 없음을 눌러 주세요." }, bad: { en: "This file can't be opened as a picture. A screenshot works best.", ko: "사진으로 열 수 없는 파일이에요. 스크린샷이 가장 좋아요." }, making: { en: "Getting the picture ready…", ko: "사진을 준비하는 중…" },
    cover: { en: "Cover something", ko: "가리기" }, coverHow: { en: "Drag over anything private. It's painted over before it's sent.", ko: "가리고 싶은 곳을 문지르듯 끌어 주세요. 보내기 전에 까맣게 칠해져요." }, undo: { en: "Undo", ko: "되돌리기" }, done: { en: "Done", ko: "다 됐어요" }, remove: { en: "Remove", ko: "빼기" }, alt: { en: "Your screenshot, as it will be sent", ko: "보낼 스크린샷" },
    along: { en: "Sent with it: {list}, and the time.", ko: "함께 보내는 정보: {list}, 보낸 시각." }, version: { en: "version {v}", ko: "버전 {v}" }, freed: { en: "where you were stuck in 13 Universe", ko: "13 유니버스에서 갇혔던 곳" }, screen: { en: "screen size", ko: "화면 크기" }, language: { en: "language", ko: "언어" }, errs: { en: "the last errors this tab noticed", ko: "이 탭에서 난 최근 오류" },
    send: { en: "Send", ko: "보내기" }, sending: { en: "Sending…", ko: "보내는 중…" }, cancel: { en: "Cancel", ko: "취소" },
    thanks: { en: "Thank you! Your report is in.", ko: "고마워요! 신고를 받았어요." }, thanksD: { en: "Your bell tells you when it's fixed.", ko: "고쳐지면 종 모양 알림으로 알려 드릴게요." },
    later: { en: "Thank you! It's saved on this device.", ko: "고마워요! 이 기기에 저장했어요." }, laterD: { en: "It goes out by itself once you're back online and open 13 Pages.", ko: "인터넷에 다시 연결되어 13 Pages를 열면 저절로 보내져요." }, laterFull: { en: "This device is already holding three reports. They go out once you're back online.", ko: "이 기기에 이미 신고 3개가 기다리고 있어요. 다시 연결되면 보내져요." },
    dayMe: { en: "That's five reports in a day, thank you! Please send the next one tomorrow. Your words stay here.", ko: "하루에 다섯 번까지 신고할 수 있어요. 고마워요! 다음 신고는 내일 보내 주세요. 적은 내용은 그대로 있어요." }, dayAll: { en: "So many reports came in today that no more fit. Please try again tomorrow. Your words stay here.", ko: "오늘은 신고가 많아서 더 받을 수 없어요. 내일 다시 보내 주세요. 적은 내용은 그대로 있어요." },
    shut: { en: "Reports are closed for the moment. Please try again later. Your words stay here.", ko: "지금은 신고를 잠시 받지 않아요. 나중에 다시 보내 주세요. 적은 내용은 그대로 있어요." }, failed: { en: "It couldn't be sent. Please try again in a moment.", ko: "보내지 못했어요. 잠시 뒤에 다시 눌러 주세요." },
    yours: { en: "Your reports", ko: "내가 보낸 신고" }, waits: { en: "Waiting to go out", ko: "보내기 기다리는 중" }, st_new: { en: "Sent", ko: "보냄" }, st_look: { en: "We're looking into it", ko: "살펴보는 중" }, st_fixed: { en: "Fixed", ko: "고쳤어요" }, st_no: { en: "Closed", ko: "마무리됨" },
    del: { en: "Delete", ko: "삭제" }, delQ: { en: "Delete this report?", ko: "이 신고를 삭제할까요?" }, keep: { en: "Keep it", ko: "그대로 두기" }, all: { en: "Show all {n}", ko: "{n}개 모두 보기" }
  };
  function lang(){ return RRG.langPref() === "ko" ? "ko" : "en"; }
  function raw(k, p){ return S[k][lang()].replace(/\{(\w+)\}/g, function(m, x){ return p && p[x] != null ? p[x] : ""; }); }
  function t(k, p){ return escapeHTML(raw(k, p)); }
  function read(k){ try { return JSON.parse(localStorage.getItem(k) || "null"); } catch(e){ return null; } }
  function write(k, v){ try { if (!v || !v.length) localStorage.removeItem(k); else localStorage.setItem(k, JSON.stringify(v)); return true; } catch(e){ return false; } }
  var KEYS = { home: "nav.home", origin: "nav.origin", where: "nav.where", "fast-victorious": "nav.showdown", stamp: "nav.stamp", impostor: "nav.impostor", house: "nav.house", photos: "nav.photos", universe: "nav.world", square: "nav.world", friends: "nav.friends", settings: "nav.settings", account: "panel.accountPage" };
  function pageName(p){ return S["p_" + p] ? raw("p_" + p) : KEYS[p] ? RRG.t(KEYS[p]) : raw("other"); }

  // ── The device, in a few words ──
  // Chrome's kind says "Android 10; K" on every phone; asked nicely it tells the real version and model.
  var hint = null;
  try { navigator.userAgentData.getHighEntropyValues(["platformVersion", "model"]).then(function(h){ hint = h; if (st.open && !st.busy){ take(); render(); } }).catch(function(){}); } catch(e){}
  /* which graphics level they were playing on (the owner, 28 Dec 2026): what was picked, what was in use, and the lightest of this visit; and the chip. ko: for the form, which shows all that goes along */
  function graphics(ko){
    var T = window.TPGL; if (!T || !T.gfx) return ""; if (T.gfx().pick === "ultra") return ko ? "그래픽 매우 낮음 (2D)" : "graphics Ultra low (2D)"; if (!T.can()) return ko ? "3D 없음" : "no 3D"; if (!T.can(true)) return ko ? "3D 대신 그림" : "3D as still pictures"; var g = T.gfx(), n = function(k){ return ko ? { auto: "자동", high: "높음", medium: "보통", low: "낮음" }[k] : k.charAt(0).toUpperCase() + k.slice(1); };
    return (ko ? "그래픽 " : "graphics ") + n(g.pick) + (g.pick === "auto" ? ko ? " (지금 " + n(g.now) + ")" : ", " + n(g.now) + " in use" : "") + (g.least !== g.now ? ko ? ", 가장 가벼울 때 " + n(g.least) : ", " + n(g.least) + " at its lightest" : "");
  }
  /* where the village had to set them free lately, because they couldn't get away (free-net.js, TPFree.words; the owner, 30 Dec 2026: "make it impossible to be stuck anywhere") */
  function freed(){ try { var L = (JSON.parse(localStorage.getItem("tp_free") || "[]") || []).filter(function(n){ return Date.now() - n.t < 2592e5; }); return L.length ? ("freed " + L.length + "x: " + L.slice(-3).map(function(n){ return n.why + (n.how ? " (" + n.how + ")" : "") + " at " + n.at.join(", "); }).join("; ")).slice(0, 200) : ""; } catch(e){ return ""; } }
  function device(ko){
    var u = navigator.userAgent, m, os = (m = /Android ([\d.]+)(?:; ([^;)]+))?/.exec(u)) ? m[2] === "K" ? "Android" + (hint && hint.platformVersion ? " " + parseInt(hint.platformVersion, 10) : "") + (hint && hint.model ? " (" + hint.model + ")" : "") : "Android " + m[1] + (m[2] ? " (" + m[2].replace(/ Build.*/, "") + ")" : "") :
      /iPhone|iPod/.test(u) ? "iPhone, iOS " + ((/OS (\d+[_\d]*)/.exec(u) || [])[1] || "").replace(/_/g, ".") : /iPad/.test(u) || /Macintosh/.test(u) && navigator.maxTouchPoints > 1 ? "iPad" : /Windows/.test(u) ? "Windows" : /Mac OS X/.test(u) ? "Mac" : /CrOS/.test(u) ? "Chromebook" : /Linux/.test(u) ? "Linux" : "?";
    var b = navigator.brave ? "Brave" : (m = /(Edg|OPR|SamsungBrowser|Firefox|FxiOS|CriOS|KAKAOTALK|Instagram|Chrome)[\/ ]([\d]+)?/.exec(u.replace(/Chrome(?=.*(?:Edg|OPR|SamsungBrowser)\/)/, ""))) ? ({ Edg: "Edge", OPR: "Opera", SamsungBrowser: "Samsung Internet", FxiOS: "Firefox", CriOS: "Chrome", KAKAOTALK: "KakaoTalk" }[m[1]] || m[1]) + (m[2] ? " " + m[2] : "") : (m = /Version\/([\d.]+).*Safari/.exec(u)) ? "Safari " + m[1] : "?";
    var app = false; try { app = window.matchMedia("(display-mode: standalone)").matches || navigator.standalone === true; } catch(e){}
    return (os + ", " + b + (app ? ", from the home screen" : "") + [graphics(ko), window.TPGL && TPGL.chip ? TPGL.chipName(TPGL.chip()) : ""].map(function(x){ return x && ", " + x; }).join("") + (document.documentElement.getAttribute("data-theme") === "dark" ? ", dark" : ", light")).slice(0, 200);
  }
  function screenSize(){ return innerWidth + "x" + innerHeight + " of " + screen.width + "x" + screen.height + " @" + (Math.round(devicePixelRatio * 100) / 100); }

  // ── The picture ──
  var pic = null;   // { img, w, h, boxes: [[x, y, w, h] as parts of 1], url }
  function load(file){
    return new Promise(function(ok, no){
      if (!file || !/^image\//.test(file.type || "image/") || file.size > 4e7) return no();
      var u = URL.createObjectURL(file), i = new Image();
      i.onload = function(){ URL.revokeObjectURL(u); if (i.naturalWidth > 1 && i.naturalHeight > 1) ok(i); else no(); };
      i.onerror = function(){ URL.revokeObjectURL(u); no(); };
      i.src = u;
    });
  }
  function draw(c, w, h, boxes, more){
    c.width = w; c.height = h; var x = c.getContext("2d");
    x.fillStyle = "#fff"; x.fillRect(0, 0, w, h); x.imageSmoothingQuality = "high"; x.drawImage(pic.img, 0, 0, w, h);
    x.fillStyle = "#101418"; boxes.concat(more ? [more] : []).forEach(function(b){ x.fillRect(Math.floor(b[0] * w), Math.floor(b[1] * h), Math.ceil(b[2] * w), Math.ceil(b[3] * h)); });
  }
  /* As sharp as fits: a phone's screen keeps its letters readable at this size. */
  function make(){
    var W = pic.img.naturalWidth, H = pic.img.naturalHeight, k = Math.min(1, 1700 / Math.max(W, H), Math.sqrt(1.7e6 / (W * H))), c = document.createElement("canvas"), url = "";
    for (var i = 0; i < 12; i++, k *= 0.86){
      draw(c, Math.max(1, Math.round(W * k)), Math.max(1, Math.round(H * k)), pic.boxes);
      for (var q = 0.82; q > 0.5; q -= 0.08){ url = c.toDataURL("image/jpeg", q); if (url.length <= SHOT) return url; }
    }
    return url.length <= SHOT ? url : "";
  }

  // ── The form ──
  var st = { open: false, busy: false, msg: "", bad: {}, none: false, cover: false, reading: false, done: "", doneD: "", all: false, ask: "" }, val = null, nameTouched = false, box = null;
  function draft(){ if (val) return val; try { val = JSON.parse(sessionStorage.getItem(DRAFT_KEY) || "null"); } catch(e){} val = val || { name: "", text: "", from: null, page: "" }; return val; }
  function keepDraft(){ try { sessionStorage.setItem(DRAFT_KEY, JSON.stringify(val)); } catch(e){} }
  function dropDraft(){ val = null; pic = null; st.none = false; try { sessionStorage.removeItem(DRAFT_KEY); } catch(e){} }
  function err(k){ return '<p class="field-error" id="rp-' + k + '-e" role="alert">' + (st.bad[k] ? t(st.bad[k]) : "") + "</p>"; }
  function desc(k){ return ' aria-describedby="rp-' + k + '-e"' + (st.bad[k] ? ' aria-invalid="true"' : ""); }
  function form(){
    var d = draft(), mac = /Mac/.test(navigator.platform || ""), desk = false; try { desk = matchMedia("(hover: hover) and (pointer: fine)").matches; } catch(e){}
    var from = d.from === null ? RRG.username() || "" : d.from, page = d.page || (PAGES.indexOf(TPDesk.from()) >= 0 ? TPDesk.from() : "other");
    var along = [raw("version", { v: TPDesk.ver }), device(lang() === "ko"), raw("screen"), raw("language")].concat(TPDesk.errors() ? [raw("errs")] : []).concat(freed() ? [raw("freed")] : []).join(", ");
    return '<form class="rp-form" id="rpForm" novalidate>' +
      '<div class="field"><label for="rpName">' + t("name") + '</label><input type="text" id="rpName" maxlength="' + MAX.name + '" autocomplete="off" placeholder="' + t("namePh") + '" value="' + escapeHTML(d.name) + '"' + desc("name") + ">" + err("name") + "</div>" +
      '<div class="field"><label for="rpText">' + t("text") + '</label><textarea id="rpText" maxlength="' + MAX.text + '" placeholder="' + t("textPh") + '"' + desc("text") + ">" + escapeHTML(d.text) + "</textarea>" + err("text") + "</div>" +
      '<div class="field rp-shot" role="group" aria-labelledby="rpShotL"><span class="rp-l" id="rpShotL">' + t("shot") + '</span><div id="rpShot">' + shotHTML(desk, mac) + "</div>" + err("shot") + "</div>" +
      '<div class="field"><label for="rpWhere">' + t("where") + '</label><select id="rpWhere">' + PAGES.map(function(p){ return '<option value="' + p + '"' + (p === page ? " selected" : "") + ">" + escapeHTML(pageName(p)) + "</option>"; }).join("") + "</select></div>" +
      '<div class="field"><label for="rpFrom">' + t("from") + '</label><input type="text" id="rpFrom" maxlength="' + MAX.from + '" autocomplete="off" value="' + escapeHTML(from) + '"><p class="note">' + t("fromNote") + "</p></div>" +
      '<p class="note rp-along">' + t("along", { list: along }) + "</p>" +
      '<p class="field-error" id="rpMsg" role="alert">' + (st.msg ? t(st.msg) : "") + "</p>" +
      '<div class="btn-row"><button type="submit" class="primary" id="rpSend"' + (st.busy ? " disabled" : "") + ">" + t(st.busy ? "sending" : "send") + '</button><button type="button" data-rp="cancel">' + t("cancel") + "</button></div></form>";
  }
  function shotHTML(desk, mac){
    if (st.reading) return '<p class="note">' + t("making") + "</p>";
    if (pic) return '<div class="rp-pic' + (st.cover ? " is-cover" : "") + '"><canvas id="rpCanvas" role="img" tabindex="' + (st.cover ? 0 : -1) + '" aria-label="' + t("alt") + '"></canvas></div>' +
      (st.cover ? '<p class="note" role="status">' + t("coverHow") + "</p>" : "") + '<div class="btn-row">' +
      (st.cover ? '<button type="button" class="primary" data-rp="done">' + t("done") + '</button><button type="button" data-rp="undo"' + (pic.boxes.length ? "" : " disabled") + ">" + t("undo") + "</button>"
        : '<button type="button" data-rp="cover">' + t("cover") + '</button><button type="button" data-rp="remove">' + t("remove") + "</button>") + "</div>";
    return '<div class="rp-pick"><button type="button" data-rp="pick"' + (st.none ? " disabled" : "") + ">" + RRG.ic("plus") + t("pick") + "</button>" + (desk && !st.none ? '<span class="note">' + t(mac ? "pasteMac" : "paste") + "</span>" : "") + "</div>" +
      '<label class="rp-none"><input type="checkbox" id="rpNone"' + (st.none ? " checked" : "") + "> <span>" + t("none") + "</span></label>";
  }
  function listHTML(){
    var m = TPDesk.mine(), ids = Object.keys(m).sort(function(a, b){ return (m[b].t || 0) - (m[a].t || 0); }), w = (read(WAIT_KEY) || []).filter(function(r){ return RRG.user && r.who === RRG.user.uid; });
    if (!ids.length && !w.length) return "";
    var show = st.all ? ids : ids.slice(0, 3), day = function(ms){ try { return new Date(ms).toLocaleDateString(lang() === "ko" ? "ko-KR" : "en-AU", { day: "numeric", month: "short" }); } catch(e){ return ""; } };
    return '<div class="rp-mine"><h3>' + t("yours") + "</h3><ul>" + w.map(function(r){ return '<li><div class="rp-li"><b>' + escapeHTML(r.item.name) + '</b><span class="rp-st">' + t("waits") + "</span></div></li>"; }).join("") + show.map(function(id){
      var r = m[id], ask = st.ask === id;
      return '<li><div class="rp-li"><b>' + escapeHTML(r.name || "") + '</b><span class="rp-st is-' + escapeHTML(r.st) + '">' + t(S["st_" + r.st] ? "st_" + r.st : "st_new") + '</span><span class="rp-day">' + escapeHTML(day(r.t)) + "</span></div>" + (r.text ? '<p class="rp-say">' + escapeHTML(r.text) + "</p>" : "") +
        (ask ? '<div class="rp-ask" role="group"><span>' + t("delQ") + '</span><button type="button" class="small danger" data-rp-del="' + id + '">' + t("del") + '</button><button type="button" class="small" data-rp="keep">' + t("keep") + "</button></div>"
          : '<button type="button" class="rp-x" data-rp-ask="' + id + '" aria-label="' + t("del") + ": " + escapeHTML(r.name || "") + '">' + RRG.ic("trash") + "</button>") + "</li>";
    }).join("") + "</ul>" + (ids.length > 3 && !st.all ? '<button type="button" class="small rp-all" data-rp="all">' + t("all", { n: ids.length }) + "</button>" : "") + "</div>";
  }
  // Who is signed in isn't known in the first moment: nothing is said until it is, so nobody with an account reads "Sign in" (v2.446.0).
  var drawn = "", late = false; setTimeout(function(){ late = true; render(); }, 6000);
  function render(force){
    if (!box) return;
    var html;
    if (!RRG.user) html = !RRG._authResolved && !late ? "" : '<p class="note u-flat">' + t("guest") + '</p><div class="btn-row"><button type="button" class="primary" data-rp="signin">' + t("signin") + "</button></div>";
    else html = (st.open ? form() : (st.done ? '<div class="rp-ok" role="status"><span class="rp-tick">' + RRG.ic("check") + "</span><div><b>" + t(st.done) + "</b><p>" + t(st.doneD) + "</p></div></div>" : "") +
      '<div class="btn-row"><button type="button" class="' + (st.done ? "" : "primary") + '" data-rp="open">' + t(st.done ? "more" : "open") + "</button></div>") + listHTML();
    if (html === drawn && !force) return;
    var a = document.activeElement, id = a && box.contains(a) ? a.id : "", sel = id && a.setSelectionRange && a.type !== "checkbox" ? [a.selectionStart, a.selectionEnd] : null;
    drawn = html; box.innerHTML = html;
    if (id && $(id)){ $(id).focus({ preventScroll: true }); if (sel) try { $(id).setSelectionRange(sel[0], sel[1]); } catch(e){} }
    if (st.open && pic) paint();
  }
  function paint(more){ var c = $("rpCanvas"); if (!c || !pic) return; var k = Math.min(1, 1100 / Math.max(pic.img.naturalWidth, pic.img.naturalHeight)); draw(c, Math.round(pic.img.naturalWidth * k), Math.round(pic.img.naturalHeight * k), pic.boxes, more); }
  function take(){ if (!$("rpName")) return; var d = draft(); d.name = $("rpName").value; d.text = $("rpText").value; if (nameTouched || d.from !== null) d.from = $("rpFrom").value; d.page = $("rpWhere").value; keepDraft(); }
  function gotFile(f){
    take(); st.reading = true; st.bad.shot = ""; render();
    load(f).then(function(i){ pic = { img: i, boxes: [] }; st.none = false; st.cover = false; }, function(){ st.bad.shot = "bad"; }).then(function(){ st.reading = false; render(true); });
  }
  function pick(){ var i = document.createElement("input"); i.type = "file"; i.accept = "image/*"; i.id = "rpFile"; i.hidden = true; i.addEventListener("change", function(){ var f = i.files && i.files[0]; i.remove(); if (f) gotFile(f); }); var old = $("rpFile"); if (old) old.remove(); document.body.appendChild(i); i.click(); }

  // ── Covering a part ── a drag paints a box; with keys: Enter puts one in the middle, arrows move it, Shift + arrows make it larger or smaller
  var from = null;
  function at(ev, c){ var r = c.getBoundingClientRect(); return [Math.min(1, Math.max(0, (ev.clientX - r.left) / r.width)), Math.min(1, Math.max(0, (ev.clientY - r.top) / r.height))]; }
  function span(a, b){ return [Math.min(a[0], b[0]), Math.min(a[1], b[1]), Math.abs(a[0] - b[0]), Math.abs(a[1] - b[1])]; }
  function covering(){
    box.addEventListener("pointerdown", function(ev){ if (ev.target.id !== "rpCanvas" || !st.cover) return; ev.preventDefault(); from = at(ev, ev.target); try { ev.target.setPointerCapture(ev.pointerId); } catch(e){} });
    box.addEventListener("pointermove", function(ev){ if (from && ev.target.id === "rpCanvas") paint(span(from, at(ev, ev.target))); });
    var end = function(ev){ if (!from) return; var b = ev.type === "pointerup" ? span(from, at(ev, $("rpCanvas"))) : null; from = null; if (b && b[2] > 0.012 && b[3] > 0.004) pic.boxes.push(b); undoState(); paint(); };
    box.addEventListener("pointerup", end); box.addEventListener("pointercancel", end);
    box.addEventListener("keydown", function(ev){
      if (ev.target.id !== "rpCanvas" || !st.cover) return;
      var l = pic.boxes[pic.boxes.length - 1], d = { ArrowLeft: [-.02, 0], ArrowRight: [.02, 0], ArrowUp: [0, -.02], ArrowDown: [0, .02] }[ev.key];
      if (ev.key === "Enter" || ev.key === " ") pic.boxes.push([.3, .45, .4, .1]);
      else if (d && l){ var i = ev.shiftKey ? 2 : 0; l[i] = Math.min(1, Math.max(ev.shiftKey ? .02 : 0, l[i] + d[0])); l[i + 1] = Math.min(1, Math.max(ev.shiftKey ? .02 : 0, l[i + 1] + d[1])); }
      else return;
      ev.preventDefault(); undoState(); paint();
    });
  }
  function undoState(){ var u = box.querySelector('[data-rp="undo"]'); if (u) u.disabled = !pic.boxes.length; }

  // ── Sending ──
  var ID = "ABCDEFGHJKLMNPQRSTUVWXYZabcdefghijkmnopqrstuvwxyz23456789";
  function newId(){ var a = new Uint8Array(20); crypto.getRandomValues(a); return Array.prototype.map.call(a, function(n){ return ID[n % ID.length]; }).join(""); }
  function wait(ms){ return new Promise(function(r){ setTimeout(r, ms); }); }
  /* true, or why not: "shut", "dayMe", "dayAll", "away" (no line), "failed" */
  async function send(r){
    var db = RRG._db, uid = RRG.user && RRG.user.uid, base = db.ref("reports"), NOW = firebase.database.ServerValue.TIMESTAMP, DAY = 864e5;
    if (!uid || uid !== r.who) return "failed";
    var get = function(p){ return Promise.race([base.child(p).once("value").then(function(s){ return s.val(); }), wait(12000).then(function(){ throw { away: true }; })]); };
    for (var i = 0; i < 7; i++){
      var got;
      try { got = await Promise.all([get("shut"), get("count"), get("quota/" + uid)]); }
      catch(e){ return e && e.away || navigator.onLine === false ? "away" : "failed"; }
      if (got[0]) return "shut";
      var now = RRG.serverNow(), all = step(got[1], now, DAY, 120), me = step(got[2], now, DAY, 5), n = got[1] || { made: 0, all: 0 };
      if (!me) return "dayMe";
      if (!all || n.all >= 400) return "dayAll";
      var item = Object.assign({ uid: uid, t: NOW, st: "new", shot: !!r.shot }, r.item), up = {};
      if (item.from && item.from === RRG.username()) item.real = true;
      up["items/" + r.id] = item; up["mine/" + uid + "/" + r.id] = { name: item.name, t: NOW, st: "new" }; if (r.shot) up["shots/" + r.id] = r.shot;
      up.count = { id: r.id, made: n.made + 1, all: n.all + 1, at: all.at || NOW, n: all.n }; up["quota/" + uid] = { id: r.id, at: me.at || NOW, n: me.n };
      try { await Promise.race([base.update(up), wait(30000).then(function(){ throw { away: true }; })]); return true; }
      catch(e){
        // Perhaps it did arrive, and only the answer was lost.
        try { if (await get("mine/" + uid + "/" + r.id)) return true; } catch(x){ return "away"; }
        if (e && e.away) return "away";
      }
      await wait(80 + Math.random() * 400 * (i + 1));    // somebody else's report was counted in the same moment
    }
    return "failed";
  }
  async function submit(){
    take();
    var d = draft(), name = d.name.replace(/\s+/g, " ").trim(), text = d.text.trim(), who = $("rpFrom").value.replace(/\s+/g, " ").trim();
    st.bad = { name: name ? "" : "nameNo", text: text ? "" : "textNo", shot: pic || st.none ? "" : st.bad.shot || "shotNo" }; st.msg = "";
    var first = st.bad.name ? "rpName" : st.bad.text ? "rpText" : "";
    if (first || st.bad.shot){ render(); var go = first ? $(first) : box.querySelector('[data-rp="pick"]'); if (go){ go.focus({ preventScroll: true }); (go.closest(".field") || go).scrollIntoView({ block: "center", behavior: "smooth" }); } return; }
    st.busy = true; st.cover = false; render(); await wait(30);
    var item = { name: name.slice(0, MAX.name), text: text.slice(0, MAX.text), page: d.page, ver: TPDesk.ver, lang: lang(), dev: device(), scr: screenSize().slice(0, 60) }, errs = [freed(), TPDesk.errors()].filter(Boolean).join("\n").slice(0, 600);
    if (who) item.from = who.slice(0, MAX.from); if (errs) item.err = errs;
    var r = { id: newId(), who: RRG.user.uid, at: Date.now(), item: item, shot: pic ? make() : "" }, how = pic && !r.shot ? "failed" : navigator.onLine === false ? "away" : await send(r);
    if (how === "away"){
      var w = read(WAIT_KEY) || [];
      if (w.length >= MOST_WAIT || !write(WAIT_KEY, w.concat([r]))) how = w.length >= MOST_WAIT ? "laterFull" : "failed"; else how = "later";
    }
    st.busy = false;
    if (how === true || how === "later"){
      dropDraft(); st.open = false; st.done = how === true ? "thanks" : "later"; st.doneD = how === true ? "thanksD" : "laterD"; st.bad = {};
      if (window.TPSfx) TPSfx.play("confirm");
      TPGlide.around(box, function(){ render(true); }); var o = box.querySelector(".rp-ok"); if (o) o.scrollIntoView({ block: "center", behavior: "smooth" });
      if (how === true) TPDesk.own(true);
    } else { st.msg = how; render(); $("rpMsg").scrollIntoView({ block: "center", behavior: "smooth" }); }
  }
  /* From desk.js: what waited for a line. One after the other, by one tab only. */
  var going = false;
  async function flush(){
    if (going || !RRG.user) return; going = true;
    var run = async function(){
      for (var i = 0; i < MOST_WAIT + 1; i++){
        var w = (read(WAIT_KEY) || []).filter(function(r){ return r && Date.now() - r.at < WEEK; }), r = RRG.user && w.filter(function(x){ return x.who === RRG.user.uid; })[0]; write(WAIT_KEY, w);
        if (!r) return;
        var how = await send(r); if (how !== true && how !== "failed") return;     // tomorrow, or when there is a line again
        write(WAIT_KEY, (read(WAIT_KEY) || []).filter(function(x){ return x.id !== r.id; })); await TPDesk.own(true); render();
      }
    };
    try { if (navigator.locks) await navigator.locks.request("tp-report", { ifAvailable: true }, function(l){ return l ? run() : null; }); else await run(); } catch(e){}
    going = false;
  }
  /* The sender takes a report back, or an admin deletes one: all of it goes. */
  async function erase(id, uid){
    var base = RRG._db.ref("reports");
    for (var i = 0; i < 7; i++){
      try {
        var c = (await base.child("count").once("value")).val(); if (!c) return false;
        var up = {}; up["items/" + id] = null; up["shots/" + id] = null; up["mine/" + uid + "/" + id] = null; up.count = Object.assign({}, c, { id: id, all: c.all - 1 });
        await base.update(up); return true;
      } catch(e){ if (navigator.onLine === false) return false; await wait(80 + Math.random() * 300 * (i + 1)); }
    }
    return false;
  }

  function press(ev){
    var b = ev.target.closest && ev.target.closest("[data-rp], [data-rp-ask], [data-rp-del]"); if (!b || !box.contains(b)) return;
    var w = b.getAttribute("data-rp"), del = b.getAttribute("data-rp-del");
    if (b.hasAttribute("data-rp-ask")){ st.ask = b.getAttribute("data-rp-ask"); return render(); }
    if (del){ b.disabled = true; erase(del, RRG.user.uid).then(function(ok){ st.ask = ""; if (ok) TPDesk.own(true).then(function(){ render(true); }); else render(true); }); return; }
    if (w === "signin"){ try { sessionStorage.setItem("tp_to_report", String(Date.now())); } catch(e){} RRG.goSignIn(); return; }
    if (w === "open"){ st.open = true; st.done = ""; st.msg = ""; st.bad = {}; render(); $("rpName").focus({ preventScroll: true }); return; }
    if (w === "keep") st.ask = ""; else if (w === "all") st.all = true;
    if (st.open) take();
    if (w === "cancel"){ st.open = false; st.cover = false; dropDraft(); }
    else if (w === "pick") return pick();
    else if (w === "remove"){ pic = null; }
    else if (w === "cover") st.cover = true;
    else if (w === "done") st.cover = false;
    else if (w === "undo"){ pic.boxes.pop(); undoState(); return paint(); }
    render();
    if (w === "cover" && $("rpCanvas")) $("rpCanvas").focus({ preventScroll: true });
    if (w === "cancel") box.querySelector('[data-rp="open"]').focus({ preventScroll: true });
  }
  function mount(el){
    box = el; covering();
    box.addEventListener("click", press);
    box.addEventListener("submit", function(ev){ ev.preventDefault(); if (!st.busy) submit(); });
    box.addEventListener("input", function(ev){ if (ev.target.id === "rpFrom") nameTouched = true; take();
      var k = { rpName: "name", rpText: "text" }[ev.target.id]; if (k && st.bad[k] && ev.target.value.trim()){ st.bad[k] = ""; $("rp-" + k + "-e").textContent = ""; ev.target.removeAttribute("aria-invalid"); } });
    box.addEventListener("change", function(ev){ if (ev.target.id !== "rpNone") return; take(); st.none = ev.target.checked; st.bad.shot = ""; render(); });
    document.addEventListener("paste", function(ev){ if (!st.open || st.busy) return; var f = Array.prototype.filter.call((ev.clipboardData || {}).files || [], function(x){ return /^image\//.test(x.type); })[0]; if (f){ ev.preventDefault(); gotFile(f); } });
    ["dragover", "drop"].forEach(function(n){ box.addEventListener(n, function(ev){ if (!st.open || !ev.dataTransfer || Array.prototype.indexOf.call(ev.dataTransfer.types, "Files") < 0) return; ev.preventDefault(); if (n === "drop" && ev.dataTransfer.files[0]) gotFile(ev.dataTransfer.files[0]); }); });
    document.addEventListener("tp-desk-change", function(){ if (!st.open) render(); });
    document.addEventListener("tp-lang-change", function(){ if (st.open) take(); render(true); });
    render();
  }
  root.TPReport = { mount: mount, render: function(){ if (!st.open || !RRG.user) render(); }, flush: flush, erase: erase, core: root.TPReportCore };
})(typeof window !== "undefined" ? window : globalThis);
