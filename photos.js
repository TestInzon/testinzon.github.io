/* photos.js — v2.707.0 · Photos: the album, stepping back into one, and keeping them
   The owner, 28 Dec 2026 (on a call): "allow them to obviously go back to these photo"; "you can zoom into it. And move around. In that memory"; "the angle
   it was taken at is also stored"; "allow them to export their memories … as a file"; "they can select a folder on their device, to automatically export to,
   and automatically import from".
     photos.html          the album               photos.html#ID    that photo, from the angle it was taken: its picture first, and out of the picture the room
   What a photo is: photo-core.js. Where it is kept: photo-store.js. The camera, saving and sharing a picture: photo-cam.js. The 3D: photo3d.js.
   A device without 3D shows the picture. */
(function(){
"use strict";
if (!document.getElementById("phMain")) return;
var W = {
  n1: ["1 photo, only on this device", "사진 1장, 이 기기에만 있어요"], n: ["{n} photos, only on this device", "사진 {n}장, 이 기기에만 있어요"], take: ["Take a photo", "사진 찍기"], safe: ["Keep them safe", "안전하게 보관하기"],
  none: ["No photos yet", "아직 사진이 없어요"], noneP: ["Take one in your garage. Later you can step back into that very moment, from the angle you took it.", "차고에서 한 장 찍어 보세요. 나중에 그 순간으로, 찍은 각도 그대로 다시 들어갈 수 있어요."], first: ["Take my first photo", "첫 사진 찍기"],
  // without 3D nothing can be taken: no button that leads nowhere (28 Dec 2026, seen on Test)
  noneLow: ["Photos are taken in 3D, and Graphics is on Ultra low. Choose another level to take one.", "사진은 3D로 찍어요. 지금은 그래픽이 ‘매우 낮음’이에요. 다른 단계로 바꾸면 찍을 수 있어요."], toGfx: ["Open Settings", "설정 열기"], noneNo: ["Photos are taken in 3D, which this browser can't show. Photos from a file open here as pictures.", "사진은 3D로 찍는데, 이 브라우저에서는 3D가 보이지 않아요. 파일로 가진 사진은 여기서 그림으로 볼 수 있어요."], have: ["I have photos in a file", "파일로 가진 사진이 있어요"],
  with_: ["with {who}", "{who}와 함께"], and: [" and ", ", "], close: ["Close", "닫기"], play: ["Play", "재생"], playing: ["Playing", "재생 중"], angle: ["First angle", "처음 각도"], keep: ["Save", "저장"], del: ["Delete", "삭제"], bring: ["Bring a friend", "친구 데려오기"],
  saveH: ["Save this photo", "이 사진 저장하기"], flat: ["Save the picture", "사진 저장"], flatP: ["For your photos and chats", "사진첩과 채팅에 쓸 수 있는 평범한 사진"], deep: ["Save the 3D photo", "3D 사진 저장"], deepP: ["A small file you can bring back here on any device", "다른 기기에서도 여기로 가져올 수 있는 작은 파일"], share: ["Share the picture", "사진 공유"], shareP: ["Send it to somebody", "누군가에게 보내기"],
  delH: ["Delete this photo?", "이 사진을 삭제할까요?"], delP: ["It's only on this device. A file you saved elsewhere stays.", "이 기기에만 있는 사진이에요. 다른 곳에 저장한 파일은 그대로 남아요."], cancel: ["Cancel", "취소"], deleted: ["Photo deleted", "사진을 삭제했어요"], gone: ["That photo isn't on this device.", "그 사진은 이 기기에 없어요."],
  redrawn: ["This place has been redrawn since, so a few things may stand differently.", "그 뒤로 이곳을 새로 그려서, 몇 가지는 다르게 보일 수 있어요."],
  how: ["Drag to look around, pinch to come closer.", "끌어서 둘러보고, 두 손가락으로 가까이 가세요."], howMouse: ["Drag to look around, scroll to come closer.", "끌어서 둘러보고, 스크롤로 가까이 가세요."], no3d: ["This device shows the photo as a picture.", "이 기기에서는 평범한 사진으로 보여요."], slow: ["Going back to that moment…", "그 순간으로 돌아가는 중…"],
  safeH: ["Keep your photos", "사진 보관하기"], folder: ["A folder that fills itself", "저절로 채워지는 폴더"], folderP: ["New photos go in by themselves, and photos found there come in. On a computer it can be your Google Drive folder.", "새 사진은 저절로 들어가고, 폴더에 있는 사진은 저절로 들어와요. 컴퓨터에서는 구글 드라이브 폴더도 고를 수 있어요."],
  pick: ["Choose a folder", "폴더 고르기"], other: ["Choose another folder", "다른 폴더 고르기"], stop: ["Stop using this folder", "이 폴더 그만 쓰기"], fresh: ["Up to date", "최신 상태"], wake: ["Allow again", "다시 허용하기"], asks: ["The browser asks again before it opens this folder.", "브라우저가 이 폴더를 열기 전에 다시 물어봐요."], lost: ["This folder isn't there any more.", "이 폴더를 찾을 수 없어요."], unwritten: ["Nothing could be written into this folder.", "이 폴더에 쓰지 못했어요."], works: ["Checking the folder…", "폴더를 확인하는 중…"],
  nofolder: ["This browser can't keep a folder filled. Chrome, Edge and Samsung Internet can.", "이 브라우저는 폴더를 저절로 채울 수 없어요. 크롬, 엣지, 삼성 인터넷에서 돼요."], file: ["As a file", "파일로"], fileP: ["For Google Drive or another device. The pictures in it open anywhere.", "구글 드라이브나 다른 기기에 옮길 수 있어요. 안의 사진은 어디서나 열려요."], out: ["Export all", "모두 내보내기"], in_: ["Import", "가져오기"], packing: ["Packing…", "묶는 중…"],
  got1: ["1 photo came in.", "사진 1장을 가져왔어요."], got: ["{n} photos came in.", "사진 {n}장을 가져왔어요."], had1: ["1 was here already.", "1장은 이미 있었어요."], had: ["{n} were here already.", "{n}장은 이미 있었어요."], bad1: ["1 file isn't a 3D photo from 13 Pages. Chats often drop the 3D part.", "파일 1개는 13 Pages의 3D 사진이 아니에요. 채팅으로 보내면 3D 정보가 빠질 때가 많아요."], bad: ["{n} files aren't 3D photos from 13 Pages. Chats often drop the 3D part.", "파일 {n}개는 13 Pages의 3D 사진이 아니에요. 채팅으로 보내면 3D 정보가 빠질 때가 많아요."],
  full: ["There's no room left on this device.", "이 기기에 자리가 없어요."], failed: ["That didn't work. Please try again.", "잘 되지 않았어요. 다시 시도해 주세요."], nostore: ["This browser keeps nothing just now, so photos can't stay. A private window does that.", "지금 이 브라우저는 아무것도 저장하지 않아서 사진을 보관할 수 없어요. 시크릿 창일 때 그래요."]
};
var $ = function(s, at){ return (at || document).querySelector(s); }, VER = (function(){ try { return (/\?v=[\d.]+/.exec(document.currentScript.src) || [""])[0]; } catch(e){ return ""; } })();
var L = null, urls = {}, V = null, S = null, main = $("#phMain"), F = { on: false }, said = "", busy = "", html = "", broken = false, C = window.TPCamera, P = window.TPPhoto;
function ko(){ return RRG.langPref() === "ko"; }
function w(k, p){ var s = W[k][ko() ? 1 : 0]; return p ? s.replace(/\{(\w+)\}/g, function(m, x){ return p[x] == null ? "" : p[x]; }) : s; }
function esc(s){ return escapeHTML(String(s == null ? "" : s)); }
function calm(){ return !!(window.matchMedia && matchMedia("(prefers-reduced-motion: reduce)").matches); }
function sound(k){ if (window.TPSfx) TPSfx.play(k); }
function low(){ return !!(window.TPGL && TPGL.flat && TPGL.flat()); }      // Ultra low, picked in Settings
function flat(){ return !(window.TPGL && TPGL.can()) || !!(TPGL.flat && TPGL.flat()); }
function btn(a, ic, words, cls){ return '<button type="button" data-ph="' + a + '"' + (cls ? ' class="' + cls + '"' : "") + ">" + (ic ? RRG.ic(ic) : "") + "<span>" + esc(words) + "</span></button>"; }
function has(L0, id){ return (L0 || []).filter(function(o){ return o.id === id; })[0] || null; }
/* who was with me: friends by their names where this device knows them, else by their character's */
function mates(o){ return o.r.who.map(function(q, i){ return q.me ? "" : o.names[i] || P.WHO[q.a][ko() ? 1 : 0]; }).filter(Boolean); }
function withWho(o){ var m = mates(o); if (!m.length) return ""; var s = m.length > 3 ? m.slice(0, 2).concat(ko() ? "다른 " + (m.length - 2) + "명" : (m.length - 2) + " others") : m; if (ko()){ var last = s[s.length - 1], c = last.charCodeAt(last.length - 1), end = c >= 44032 && c <= 55203 ? (c - 44032) % 28 : 0; return s.join(", ") + (c >= 44032 && c <= 55203 ? (end ? "과 함께" : "와 함께") : "님과 함께"); } return w("with_", { who: s.length > 1 ? s.slice(0, -1).join(", ") + w("and") + s[s.length - 1] : s[0] }); }
function pic(o){ return urls[o.id] || (urls[o.id] = URL.createObjectURL(o.small)); }
function home(){ var i = RRG.identity(), a = avatarById(i.avatarId); return "assets/house/" + (a ? a.id : DEFAULT_AVATAR_ID) + ".webp"; }

/* ---------- the album ---------- */
function paint(){
  if (!L) return; var h;
  if (!L.length) h = '<section class="ph-none"><img src="' + home() + '" alt="" width="520" height="380"><h2>' + esc(w("none")) + "</h2><p>" + esc(w(broken ? "nostore" : !flat() ? "noneP" : low() ? "noneLow" : "noneNo")) + '</p>' + (!flat() ? btn("take", "picture", w("first"), "primary") : low() ? btn("gfx", "gear", w("toGfx"), "primary") : "") + btn("safe", "folder", w("have"), flat() && !low() ? "primary" : "ph-quiet") + "</section>";
  else h = '<div class="ph-head"><p>' + esc(L.length > 1 ? w("n", { n: L.length }) : w("n1")) + '</p><div>' + btn("safe", "folder", w("safe")) + '' + (flat() ? "" : btn("take", "picture", w("take"), "primary")) + '</div></div><div class="ph-grid">' + L.map(function(o){ var m = withWho(o); return '<a class="ph-card" href="#' + o.id + '"><span class="ph-pic"><img src="' + pic(o) + '" alt="" loading="lazy" decoding="async">' + (P.flat(o.r) ? "" : RRG.ic("cube")) + "</span><b>" + esc(P.called(o.r, ko())) + "</b><small>" + (m ? "<span>" + esc(m) + "</span> " : "") + esc(P.when(o.at, ko(), true)) + "</small></a>"; }).join("") + "</div>";
  if (h !== html){ html = h; main.innerHTML = h; } main.classList.remove("hidden"); $("#phLoading").classList.add("hidden");
}
function load(){ return TPPhotos.list().then(function(x){ L = x; broken = false; }, function(e){ console.warn("photos", e); L = []; broken = true; }).then(function(){ var now = {}; L.forEach(function(o){ now[o.id] = 1; }); Object.keys(urls).forEach(function(k){ if (!now[k]){ URL.revokeObjectURL(urls[k]); delete urls[k]; } }); paint(); sheet(); route(); }); }

/* ---------- a sheet over the page or over a photo ---------- */
function sheet(kind, o){
  if (kind !== undefined){ if (S) S.el.remove(); S = kind ? { kind: kind, o: o, from: document.activeElement } : (S && S.from && S.from.isConnected && S.from.focus({ preventScroll: true }), null); if (S){ S.el = document.createElement("div"); S.el.className = "ph-over"; document.body.appendChild(S.el); var el = S.el; requestAnimationFrame(function(){ requestAnimationFrame(function(){ el.classList.add("on"); }); }); S.el.addEventListener("click", pressed); } document.documentElement.classList.toggle("ph-lock", !!S || !!V); }
  if (!S) return; var h = "", t = w({ save: "saveH", del: "delH", safe: "safeH" }[S.kind]);
  function row(a, ic, k, p){ return '<button type="button" class="ph-row" data-ph="' + a + '">' + RRG.ic(ic) + "<span><b>" + esc(w(k)) + "</b>" + esc(w(p)) + "</span></button>"; }
  if (S.kind === "save") h = row("flat", "download", "flat", "flatP") + (P.flat(S.o.r) ? "" : row("deep", "cube", "deep", "deepP")) + (C.shares(new File([new Blob([new Uint8Array(9)])], "a.jpg", { type: "image/jpeg" })) ? row("share", "share", "share", "shareP") : "");
  if (S.kind === "del") h = "<p>" + esc(w("delP")) + '</p><div class="ph-two">' + btn("shut", "", w("cancel")) + btn("sure", "trash", w("del"), "danger") + "</div>";
  if (S.kind === "safe"){
    var can = TPPhotos.folder.can();
    h = '<section class="ph-box"><h3>' + RRG.ic("folder") + esc(w("folder")) + "</h3>" + (can ? "<p>" + esc(w("folderP")) + "</p>" + (F.on ? '<div class="ph-fold' + (F.ask || F.fail ? " asks" : "") + '"><b>' + esc(F.name) + "</b>" + (busy === "folder" ? "<i>" + esc(w("works")) + "</i>" : F.ask ? btn("wake", "", w("wake"), "small") : F.fail ? "" : "<i>" + RRG.ic("check") + esc(w("fresh")) + "</i>") + "</div>" + (F.ask || F.fail ? '<p class="ph-warn">' + esc(w(F.ask ? "asks" : F.fail === "gone" ? "lost" : "unwritten")) + "</p>" : "") + '<div class="ph-ways">' + btn("pick", "", w("other"), "ob-textbtn") + btn("forget", "", w("stop"), "ob-textbtn") + "</div>" : btn("pick", "folder", w("pick"), "primary wide")) : "<p>" + esc(w("nofolder")) + "</p>") + "</section>" +
      '<section class="ph-box"><h3>' + RRG.ic("save") + esc(w("file")) + "</h3><p>" + esc(w("fileP")) + '</p><div class="ph-two">' + (L && L.length ? btn("out", "share", w(busy === "out" ? "packing" : "out")) : "") + btn("in", "download", w("in_")) + "</div></section>" + '<p class="ph-said" role="status">' + esc(said) + "</p>";
  }
  h = '<div class="ph-veil" data-ph="shut"></div><div class="ph-sheet" role="dialog" aria-modal="true" aria-label="' + esc(t) + '"><h2>' + esc(t) + '</h2><button type="button" class="ph-x" data-ph="shut" aria-label="' + esc(w("close")) + '">' + RRG.ic("x") + "</button>" + h + "</div>";
  if (S.h === h) return; var first = !S.h, at = document.activeElement && S.el.contains(document.activeElement) && document.activeElement.getAttribute("data-ph"); S.h = h; S.el.innerHTML = h; var f = first ? $("." + (S.kind === "del" ? "ph-two button" : "ph-x"), S.el) : at && $('[data-ph="' + at + '"]', S.el); if (f) f.focus({ preventScroll: true });
}
function count(s){ var o = [], one = function(n, k){ if (n) o.push(n === 1 ? w(k + "1") : w(k, { n: n })); }; one(s.added, "got"); one(s.had, "had"); one(s.bad, "bad"); return o.join(" "); }
function folder(){ return TPPhotos.folder.state().then(function(x){ F = x; sheet(); }, function(){}); }
function work(k, p){ busy = k; said = ""; sheet(); return p.then(function(x){ busy = ""; return folder().then(function(){ sheet(); return x; }); }, function(e){ busy = ""; if (!e || e.name !== "AbortError"){ console.warn("photos", e); said = w(/quota/i.test(e && e.name || "") ? "full" : "failed"); } return folder().then(function(){ sheet(); }); }); }
function choose(){ var i = document.createElement("input"); i.type = "file"; i.multiple = true; i.accept = ".jpg,.jpeg,.zip,image/jpeg,application/zip"; i.style.display = "none"; i.className = "ph-files"; document.body.appendChild(i); i.addEventListener("change", function(){ var f = [].slice.call(i.files); i.remove(); if (f.length) work("in", TPPhotos.bring(f)).then(function(s){ if (s){ said = count(s); if (s.added) sound("confirm"); sheet(); } }); }); i.addEventListener("cancel", function(){ i.remove(); }); i.click(); }
function pressed(e){
  var b = e.target.closest("[data-ph]"), a = b && b.getAttribute("data-ph"), o = S && S.o || V && V.o; if (!a) return;
  if (a === "take"){ sound("tap"); return void rrgGo("house.html#photo", true); } if (a === "gfx"){ sound("tap"); return void rrgGo("settings.html#gfxSeg", true); } if (a === "shut") return sheet(""); if (a === "safe"){ said = ""; sheet("safe"); return void folder(); }
  if (a === "flat" || a === "share"){ sheet(""); var p = new Image(); p.onload = function(){ C.framed(p, P.called(o.r, ko()), o.at).then(function(x){ return a === "flat" ? C.save(x, o.at) : C.share(x, o.at); }).catch(function(){ RRG.toast(w("failed")); }); URL.revokeObjectURL(p.src); }; p.src = URL.createObjectURL(o.pic); }
  if (a === "deep"){ sheet(""); TPPhotos.file(o).then(function(f){ return C.save(f, o.at); }).catch(function(){ RRG.toast(w("failed")); }); }
  if (a === "sure"){ sheet(""); var id = o.id; leave(); TPPhotos.remove(id).then(function(){ sound("leave"); RRG.toast(w("deleted")); }, function(){ RRG.toast(w("failed")); }); }
  if (a === "pick") work("folder", TPPhotos.folder.pick()); if (a === "wake") work("folder", TPPhotos.folder.wake()); if (a === "forget") work("folder", TPPhotos.folder.forget()); if (a === "in") choose();
  if (a === "out" && !busy) work("out", TPPhotos.all(L).then(function(f){ return C.save(f, Date.now()); }));
}

/* ---------- back into it ---------- */
function route(){ var id = location.hash.slice(1), o = L && /^[a-z2-7]{12}$/.test(id) ? has(L, id) : null; if (V && (!o || V.o.id !== o.id)) shut(); if (o && !V) into(o); else if (!o && id && L && /^[a-z2-7]{12}$/.test(id)){ RRG.toast(w("gone")); history.replaceState(null, "", location.pathname + location.search); } }
function leave(){ if (V && V.came && (!window.TPStep || TPStep.before("photos"))) history.back(); else { history.replaceState(null, "", location.pathname + location.search); route(); } }
function into(o){
  var el = document.createElement("div"), T = V = { o: o, el: el, came: T_.album, t: performance.now() }, m = withWho(o), u = URL.createObjectURL(o.pic); T.url = u; el.className = "pv"; el.setAttribute("role", "dialog"); el.setAttribute("aria-modal", "true"); el.setAttribute("aria-label", P.called(o.r, ko()));
  el.innerHTML = '<div class="pv-soft" style="background-image:url(' + u + ')"></div><canvas class="pv-3d" tabindex="0" aria-label="' + esc(P.called(o.r, ko())) + '"></canvas><img class="pv-flat" src="' + u + '" alt="' + esc(P.called(o.r, ko()) + (m ? " " + m : "")) + '"><div class="pv-top"></div><p class="pv-how" role="status"></p><div class="pv-dock" role="toolbar"></div>';
  document.body.appendChild(el); document.documentElement.classList.add("ph-lock", "ph-in"); ["#topbar", "#sidebar", "header", "#phMain"].forEach(function(s){ var e = $(s); if (e) e.inert = true; }); el.addEventListener("click", function(e){ var b = e.target.closest("[data-pv]"), a = b && b.getAttribute("data-pv"); if (a) act(a); }); dock();
  requestAnimationFrame(function(){ requestAnimationFrame(function(){ el.classList.add("on"); }); }); $(".pv-out", el).focus({ preventScroll: true });
  if (P.flat(o.r)){ T.flat = true; dock(); return; } if (flat()){ T.flat = true; dock(); line(w("no3d")); return; }
  var wait = setTimeout(function(){ if (V === T) line(w("slow"), true); }, 900); import("./photo3d.js" + VER).then(function(x){ return V === T ? x.moment($("canvas", el), o.r, { calm: calm(), lite: Math.min(innerWidth, innerHeight) < 700 && (navigator.hardwareConcurrency || 4) <= 4, size: function(){ return [el.clientWidth, el.clientHeight]; } }) : null; }).then(function(M){
    clearTimeout(wait); if (!M) return; if (V !== T) return M.end(); T.M = M; M.start(); line(""); dock(); setTimeout(function(){ if (V !== T) return; el.classList.add("deep"); setTimeout(function(){ if (V === T) if (calm()) M.light(1); else play(); }, 1000); if (M.old) line(w("redrawn")); else hint(); }, Math.max(0, 700 - (performance.now() - T.t)));
  }).catch(function(e){ clearTimeout(wait); console.warn("photo", e); if (V === T){ T.flat = true; dock(); line(w("no3d")); } });
}
function hint(){ var k = "tp_photo_how", n = 0; try { n = +localStorage.getItem(k) || 0; localStorage.setItem(k, n + 1); } catch(e){} if (n < 3) line(w(matchMedia("(pointer: coarse)").matches ? "how" : "howMouse")); }
/* the three seconds before it, up to the very moment; then it stands still again, in a soft gold */
function play(){ var T = V; if (!T || !T.M || T.M.playing) return; T.M.light(0); T.M.play(function(){ if (V !== T) return; T.M.light(1); if (T.again) sound("shutter"); T.again = true; dock(); }); dock(); }
function dock(){
  var T = V; if (!T) return; var o = T.o, m = withWho(o), h = '<button type="button" class="pv-pill pv-out" data-pv="close">' + RRG.ic("x") + "<span>" + esc(w("close")) + '</span></button><p class="pv-pill pv-day"><b>' + esc(P.called(o.r, ko())) + "</b><span>" + esc(P.when(o.at, ko(), true) + (m ? (ko() ? ", " : ", ") + m : "")) + "</span></p>", t = $(".pv-top", T.el), d = $(".pv-dock", T.el), b = function(a, ic, k, cls, off){ return '<button type="button" data-pv="' + a + '" class="' + (cls || "") + '"' + (off ? ' aria-disabled="true"' : "") + ">" + RRG.ic(ic) + "<span>" + esc(w(k)) + "</span></button>"; };
  if (t._h !== h){ t._h = h; t.innerHTML = h; } var on = T.M && T.M.playing;
  h = (T.flat ? "" : b("play", "play", on ? "playing" : "play", on ? "on" : "", !T.M) + b("first", "restart", "angle", "", !T.M)) + b("save", "download", "keep") + b("del", "trash", "del") + (!T.flat && RRG.user && window.TPDoor && TPDoor.ON && Object.keys(RRG.friends || {}).length ? b("bring", "users", "bring", "pv-go") : ""); if (d._h !== h){ d._h = h; d.innerHTML = h; }
}
function line(s, stay){ if (!V) return; var e = $(".pv-how", V.el); clearTimeout(V.lineT); e.classList.toggle("on", !!s); if (s) e.textContent = s; if (s && !stay) V.lineT = setTimeout(function(){ e.classList.remove("on"); }, 5000); }
function act(a){ if (a === "close"){ sound("tap"); return leave(); } if (a === "save") return sheet("save", V.o); if (a === "del") return sheet("del", V.o); if (a === "bring"){ sound("tap"); try { sessionStorage.setItem("tp_photo_with", V.o.id); } catch(e){} return void rrgGo("house.html", true); } if (!V.M) return; if (a === "play"){ sound("tap"); play(); } if (a === "first"){ sound("tap"); V.M.first(); } }
function shut(){ var T = V; if (!T) return; V = null; sheet(""); clearTimeout(T.lineT); T.el.classList.remove("on"); ["#topbar", "#sidebar", "header", "#phMain"].forEach(function(s){ var e = $(s); if (e) e.inert = false; }); document.documentElement.classList.remove("ph-lock", "ph-in"); setTimeout(function(){ T.el.remove(); if (T.M) T.M.end(); URL.revokeObjectURL(T.url); }, calm() ? 0 : 260); var c = $('.ph-card[href="#' + T.o.id + '"]'); if (c) c.focus({ preventScroll: true }); }

var T_ = { album: false };
main.addEventListener("click", function(e){ if (e.target.closest(".ph-card")){ T_.album = true; sound("tap"); } pressed(e); });
window.addEventListener("hashchange", route); window.addEventListener("resize", function(){ if (V && V.M) V.M.size(); });
document.addEventListener("keydown", function(e){
  if (e.key === "Escape"){ if (S) sheet(""); else if (V) leave(); else return; e.preventDefault(); e.stopPropagation(); return; } if (e.altKey || e.ctrlKey || e.metaKey) return;
  if (S && e.key === "Tab"){ var q = [].filter.call(S.el.querySelectorAll("button"), function(b){ return b.offsetParent; }), i = q.indexOf(document.activeElement), n = i + (e.shiftKey ? -1 : 1); if (i < 0 || n < 0 || n >= q.length){ e.preventDefault(); if (q.length) q[n < 0 ? q.length - 1 : 0].focus(); } return; }
  if (!V || S || !V.M) return; var M = V.M, k = e.key; if (k === "ArrowLeft") M.turn(-.1, 0); else if (k === "ArrowRight") M.turn(.1, 0); else if (k === "ArrowUp") M.turn(0, .07); else if (k === "ArrowDown") M.turn(0, -.07); else if (k === "+" || k === "=") M.zoom(.86); else if (k === "-" || k === "_") M.zoom(1.16); else return; e.preventDefault();
}, true);
/* who is here is known: whose photos these are too */
var going = "", began = false;
function begin(){ var u = RRG.user ? RRG.user.uid : RRG.ready ? "guest" : ""; if (!u || u === going) return; going = u; load().then(function(){ if (!began){ began = true; TPPhotos.on(load); if (TPPhotos.folder.can()) TPPhotos.folder.sync(); } }); }
renderShell(); RRG.applyI18n(document);
document.addEventListener("tp-gfx", paint);
document.addEventListener("tp-lang-change", function(){ RRG.applyI18n(document); renderShell(); html = ""; paint(); sheet(); dock(); });
RRG.init(); RRG.onChange(function(){ renderShell(); begin(); dock(); }); begin();
window.TPAlbum = { state: function(){ return { L: L, V: V, S: S, F: F }; }, play: play };
})();
