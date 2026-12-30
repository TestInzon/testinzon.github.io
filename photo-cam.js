/* photo-cam.js — v2.707.0 · Photos: the camera, and the picture in your hands just after
   The owner, 28 Dec 2026 (on a call): "a moment in time captured in code. So you can zoom into it. And move around. In that memory"; "make like a
   notification saying like this … this 3D moment is saved only on your device. But you can choose to save the picture itself to your device"; "Let's call
   them photos."
   Fetched when somebody first wants it (TPGarage.photos, garage-room.js), together with photo-core.js and photo-store.js. The 3D of it: photo3d.js.

     const c = TPCamera.open({ view, h3, what, close })     over a room that can be looked round in (look-around.js)
        what()   { id, name, look, me, place }: who lives in it, and what a recipe says of the place besides the 3D (photo3d.js, garage)
        c.close()   c.back()  one step back: from the picture to the camera, from the camera out; true: it had something to close
     TPCamera.framed(picture, words, at)    a promise of the picture as one gives it away: a white frame, the place and the day (a Blob)
     TPCamera.save(blob, at)   .share(blob, at)   .shares(blob)      to this device's own photos, or on to somebody
     TPCamera.note(kept, flat) the line on where a photo is kept, true for this browser (photo-store.js, lasts)
     TPCamera.took(o)          the sheet with the picture and what one can do with it, for others who take photos too (visit-live.js) */
(function(){
"use strict";
var W = {
  close: ["Close", "닫기"], shoot: ["Take the photo", "사진 찍기"], pose: ["Strike a pose", "포즈 잡기"], photos: ["My photos", "내 사진"],
  into: ["Step inside", "들어가 보기"], save: ["Save the picture", "사진 저장"], share: ["Share", "공유"],
  plain: ["This photo is kept only on this device.", "이 사진은 이 기기에만 보관돼요."],
  note: ["This 3D photo is kept only on this device.", "이 3D 사진은 이 기기에만 보관돼요."], usual: ["Clearing the browser's data deletes it. Keep a copy in Photos.", "브라우저 데이터를 지우면 함께 지워져요. ‘사진’에서 따로 보관해 두세요."],
  week: ["Safari may delete it after a week without a visit here. Keep a copy in Photos.", "일주일 동안 들르지 않으면 Safari가 지울 수 있어요. ‘사진’에서 따로 보관해 두세요."],
  lost: ["This photo couldn't be kept here.", "이 사진을 여기에 보관하지 못했어요."], lost2: ["This browser has no room for it, or keeps nothing. You can still save the picture.", "브라우저에 자리가 없거나 아무것도 저장하지 않는 상태예요. 그림은 저장할 수 있어요."],
  how: ["Turn the view until it's right, then press the round button.", "마음에 드는 각도로 돌린 다음 둥근 버튼을 누르세요."], failed: ["That didn't work. Please try again.", "잘 되지 않았어요. 다시 시도해 주세요."]
};
var POSES = ["hsStar", "wave", "hsHero", "cheer", "hsModel", "hsMuscles", "hsDisco", "ready"], WIDE = 1600, VER = (function(){ try { return (/\?v=[\d.]+/.exec(document.currentScript.src) || [""])[0]; } catch(e){ return ""; } })();
function ko(){ return RRG.langPref() === "ko"; }
function w(k){ return W[k][ko() ? 1 : 0]; }
function esc(s){ return escapeHTML(String(s == null ? "" : s)); }
function calm(){ return !!(window.matchMedia && matchMedia("(prefers-reduced-motion: reduce)").matches); }
function sound(k){ if (window.TPSfx) TPSfx.play(k); }
function btn(a, ic, words, cls, bare){ return '<button type="button" data-pc="' + a + '" class="' + (cls || "") + '"' + (bare ? ' aria-label="' + esc(words) + '" title="' + esc(words) + '"' : "") + ">" + (ic ? RRG.ic(ic) : "") + (bare ? "" : "<span>" + esc(words) + "</span>") + "</button>"; }

/* ---------- the picture as one gives it away ---------- */
function framed(pic, words, at){
  var c = document.createElement("canvas"), r = pic.height / pic.width, W0 = r > 1.15 ? 1080 : 1440, h = Math.round(W0 * r), M = 44, B = 150, x = c.getContext("2d"); c.width = W0 + M * 2; c.height = h + M + B;
  x.fillStyle = "#fff"; x.fillRect(0, 0, c.width, c.height); x.imageSmoothingQuality = "high"; x.drawImage(pic, M, M, W0, h);
  var y = M + h + B / 2 + 4, F = " Lexend, 'Noto Sans KR', sans-serif", day = "13 Pages · " + new Date(at).toLocaleDateString(ko() ? "ko" : "en", { year: "numeric", month: "short", day: "numeric" }); x.textBaseline = "middle"; x.fillStyle = "#5B6B7B"; x.font = "400 34px" + F; x.textAlign = "right"; x.fillText(day, c.width - M - 4, y);
  var room = W0 - x.measureText(day).width - 48, z = 44; x.fillStyle = "#101418"; x.textAlign = "left"; do { x.font = "600 " + z + "px" + F; } while (x.measureText(words).width > room && --z > 24); x.fillText(words, M + 4, y, room);
  return new Promise(function(ok, no){ c.toBlob(function(b){ if (b) ok(b); else no(new Error("picture")); }, "image/jpeg", .92); });
}
function named(b, at){ var d = new Date(at), z = function(n){ return (n < 10 ? "0" : "") + n; }; return new File([b], "13 Pages " + d.getFullYear() + "-" + z(d.getMonth() + 1) + "-" + z(d.getDate()) + " " + z(d.getHours()) + z(d.getMinutes()) + ".jpg", { type: "image/jpeg" }); }
function shares(f){ try { return !!(navigator.canShare && navigator.canShare({ files: [f instanceof File ? f : named(f, Date.now())] })); } catch(e){ return false; } }
function give(f){ return navigator.share({ files: [f] }).catch(function(e){ if (e && e.name !== "AbortError") RRG.toast(w("failed")); }); }
function apple(){ return /iP(hone|ad|od)/.test(navigator.userAgent) || navigator.maxTouchPoints > 1 && /Mac/.test(navigator.platform || ""); }
/* On an iPhone a download lands among the files; into Photos goes what the share sheet's "Save Image" gets */
function save(b, at){ var f = b instanceof File ? b : named(b, at); if (apple() && shares(f)) return give(f); var a = document.createElement("a"), u = URL.createObjectURL(f); a.href = u; a.download = f.name; document.body.appendChild(a); a.click(); a.remove(); setTimeout(function(){ URL.revokeObjectURL(u); }, 60000); return Promise.resolve(); }
function share(b, at){ return give(b instanceof File ? b : named(b, at)); }

/* ---------- the sheet with the picture ---------- */
function note(kept, flat){ return '<div class="pc-note' + (kept === "no" ? " bad" : "") + '">' + RRG.ic(kept === "no" ? "warn" : "phone") + "<p><b>" + esc(w(kept === "no" ? "lost" : flat ? "plain" : "note")) + "</b>" + esc(w(kept === "no" ? "lost2" : kept === "week" ? "week" : "usual")) + "</p></div>"; }
/* o: { at: an element, pic: a canvas or an image, words, when, kept: a promise of { id, lasts } or null, into(id), again(), close() }: gives { end } */
function took(o){
  var e = document.createElement("div"), url = "", blob = null, id = "", dead = false; e.className = "pc-took"; e.innerHTML = '<div class="pc-veil" data-pc="shut"></div><div class="pc-sheet" role="dialog" aria-label="' + esc(o.words) + '"><div class="pc-pic"><img alt=""></div><div class="pc-line"><h2>' + esc(o.words) + "</h2><p>" + esc(TPPhoto.when(o.when, ko())) + "</p></div>" + btn("into", "cube", o.intoSay || w("into"), "primary pc-into") + '<div class="pc-two">' + btn("save", "download", w("save")) + btn("share", "share", w("share")) + '</div><div class="pc-where" role="status"></div>' + btn("shut", "x", w("close"), "pc-x", true) + "</div>";
  o.at.appendChild(e); var img = e.querySelector("img"), into = e.querySelector(".pc-into"), sh = e.querySelector('[data-pc="share"]'); into.disabled = true; sh.hidden = !shares(new File([new Blob([new Uint8Array(9)])], "a.jpg", { type: "image/jpeg" }));
  img.width = o.pic.width; img.height = o.pic.height; e.style.setProperty("--r", o.pic.width / o.pic.height); if (o.pic.toBlob) o.pic.toBlob(function(b){ if (!dead && b){ url = URL.createObjectURL(b); img.src = url; } }, "image/jpeg", .9); else img.src = o.pic.src;
  framed(o.pic, o.words, o.when).then(function(b){ blob = b; }).catch(function(){});
  o.kept.then(function(k){ if (dead) return; if (k){ id = k.id; into.disabled = false; } else into.hidden = true; e.querySelector(".pc-where").innerHTML = note(k ? k.lasts : "no"); });
  requestAnimationFrame(function(){ requestAnimationFrame(function(){ e.classList.add("on"); }); }); var f = e.querySelector(".pc-into"); f.focus({ preventScroll: true });
  function end(){ if (dead) return; dead = true; e.classList.remove("on"); setTimeout(function(){ e.remove(); if (url) URL.revokeObjectURL(url); }, calm() ? 0 : 240); if (o.close) o.close(); }
  e.addEventListener("click", function(x){ var b = x.target.closest("[data-pc]"), a = b && b.getAttribute("data-pc"); if (!a) return; x.stopPropagation(); if (a === "shut") end(); if (a === "into" && id) o.into(id); if (blob && a === "save"){ sound("tap"); save(blob, o.when); } if (blob && a === "share") share(blob, o.when); });
  return { end: end, el: e };
}
/* keep it, and say how long this browser keeps it */
function keep(raw, names, pic){ return new Promise(function(ok, no){ pic.toBlob(function(b){ if (b) ok(b); else no(new Error("picture")); }, "image/jpeg", .9); }).then(function(b){ return TPPhotos.add(raw, names, b); }).then(function(o){ return TPPhotos.lasts().then(function(l){ return { id: o.id, lasts: l }; }); }).catch(function(e){ console.warn("photo", e); return null; }); }
function step(id){ rrgGo("photos.html#" + id, true); }

/* ---------- the camera ---------- */
/* what will be in the picture: upright on a phone, wide on a computer, always in the middle of the window */
function part(W0, H0){ var low = H0 < 520, m = low ? 14 : 120, a = W0 < H0 * .85 ? 3 / 4 : 4 / 3, side = low ? 116 : 12, wd = Math.min(W0 - side * 2, (H0 - m * 2) * a), h = wd / a; return { x: (W0 - wd) / 2, y: (H0 - h) / 2, w: wd, h: h, H: H0 }; }
function open(o){
  var v = o.view, el = document.createElement("div"), M = null, R = null, H = o.h3(), P = null, dead = false, busy = false, sheet = null, pose = -1, glass = null; el.className = "pc";
  el.innerHTML = '<div class="pc-box"><i></i><i></i><i></i><i></i></div><p class="pc-how" role="status">' + esc(w("how")) + '</p><div class="pc-bar">' + btn("pose", "star", w("pose"), "pc-side", true) + '<button type="button" class="pc-shoot" data-pc="shoot" aria-label="' + esc(w("shoot")) + '" title="' + esc(w("shoot")) + '"><i></i></button>' + btn("photos", "picture", w("photos"), "pc-side pc-last", true) + "</div>" + btn("close", "x", w("close"), "pc-close") + '<div class="pc-flash" aria-hidden="true"></div>'; v.appendChild(el);
  var box = el.querySelector(".pc-box"), bPose = el.querySelector('[data-pc="pose"]'), last = el.querySelector(".pc-last"), how = el.querySelector(".pc-how"), url = "";
  function lay(){ P = part(v.clientWidth, v.clientHeight); box.style.cssText = "left:" + P.x + "px;top:" + P.y + "px;width:" + P.w + "px;height:" + P.h + "px"; }
  function stands(){ bPose.hidden = !(H && H.wander.stands); }
  function thumb(){ TPPhotos.list().then(function(L){ if (dead) return; if (url) URL.revokeObjectURL(url); url = L.length ? URL.createObjectURL(L[0].small) : ""; last.innerHTML = url ? '<img alt="" src="' + url + '">' : RRG.ic("picture"); }).catch(function(){}); }
  function people(){ var s = H.stage(), i = o.what(); return s.who && s.who.root.visible ? [{ w: s.who, a: i.id, look: s.want && s.want.look || i.look, name: i.name, me: i.me, own: 1 }] : []; }
  function roots(){ var s = H.stage(); return s.who ? [s.who.root] : []; }
  lay(); stands(); thumb(); TPSfx.preload(["shutter"]); window.addEventListener("resize", lay); var tick = setInterval(stands, 400), hide = setTimeout(function(){ how.classList.add("off"); }, 5200);
  /* it begins with whoever is here in the middle of the picture, from the side one was looking from */
  (function(){ var r = H.stage(), q = r.who; if (!q || !q.root.visible) return; var m = q.root.matrixWorld.elements, g = H.wander.at, t = Math.tan(r.C.fov * Math.PI / 360) * P.h / P.H, ride = H.wander.stands ? 1 : 1.14, d = ride * Math.max(3.2 / 2 / t, 3.7 / 2 / (t * P.w / P.h)), y = g ? g.yaw : 0, u = .12, at = [m[12] + .35, m[13] + (ride > 1 ? .92 : 1.12), m[14]]; H.wander.from([at[0] + Math.sin(y) * Math.cos(u) * d, at[1] + Math.sin(u) * d, at[2] + Math.cos(y) * Math.cos(u) * d], at, !calm()); })();
  import("./photo3d.js" + VER).then(function(m){ if (dead) return; M = m; R = m.recorder(people); R.start(); if (!H.stage().lite){ glass = m.softer(H.stage().R, roots); H.glass(glass); } el.classList.add("ready"); }).catch(function(e){ console.warn("photo", e); if (!dead){ RRG.toast(w("failed")); close(); } });
  el.querySelector(".pc-shoot").focus({ preventScroll: true });
  function shoot(){
    if (!M || busy || sheet || !H) return; busy = true; lay(); how.classList.add("off");
    M.aim(H, P).then(function(cam){
      var i = o.what(), t = R.take(), at = Date.now(), pic = M.photo(H, P, H.stage().lite ? 1200 : WIDE, roots), raw = Object.assign({ v: 1, id: TPPhoto.id(), at: at }, M.garage(H, i.place), { cam: cam, n: t.n, who: t.who }); if (!pic) throw new Error("no picture");
      sound("shutter"); el.classList.add("flash"); setTimeout(function(){ el.classList.remove("flash"); }, 60); if (H.rest) H.rest(true); var kept = keep(raw, t.names, pic);
      setTimeout(function(){ busy = false; if (dead) return; sheet = took({ at: el, pic: pic, words: TPPhoto.called(raw, ko()), when: at, kept: kept, into: step, close: function(){ sheet = null; el.classList.remove("shows"); if (H.rest && !dead) H.rest(false); thumb(); el.querySelector(".pc-shoot").focus({ preventScroll: true }); } }); el.classList.add("shows"); }, calm() ? 120 : 420);
    }).catch(function(e){ busy = false; if (H.rest) H.rest(false); console.warn("photo", e); RRG.toast(w("failed")); });
  }
  function another(){ pose = (pose + 1) % POSES.length; H.wander.pose(POSES[pose]); sound("tap"); }
  function close(){ if (dead) return; dead = true; clearInterval(tick); clearTimeout(hide); window.removeEventListener("resize", lay); if (R) R.stop(); if (glass){ H.glass(null); glass.end(); } if (H){ if (pose >= 0) H.wander.pose(""); if (H.rest) H.rest(false); } if (sheet) sheet.end(); if (url) URL.revokeObjectURL(url); el.remove(); o.close(); }
  el.addEventListener("click", function(e){ var b = e.target.closest("[data-pc]"), a = b && b.getAttribute("data-pc"); if (a === "shoot") shoot(); if (a === "pose") another(); if (a === "close") close(); if (a === "photos"){ sound("tap"); rrgGo("photos.html", true); } });
  return { close: close, back: function(){ if (sheet) sheet.end(); else close(); }, shoot: shoot, on: function(){ return !dead; }, el: el };
}
window.TPCamera = { open: open, framed: framed, save: save, share: share, shares: shares, note: note, took: took, keep: keep, step: step, part: part, W: W };
})();
