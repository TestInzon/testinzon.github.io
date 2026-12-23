/* nav-groups.js — v2.45.0 · the menu's Study and Games groups
   ─────────────────────────────────────────────────────────────
   The owner, 23 Dec 2026: Origin, Fast & Victorious and Stamp the Word
   appear inside Study and Games, "when hovering over it … with a
   nice animation coming out … for phone maybe they appear after
   clicking on it", and Settings sits at the same level as Home and
   Friends. Loaded by every live page, Origin included (Origin does
   not load app-common.js), so the hub and Origin share one engine.

   Behaviour (common practice for disclosure menus):
   - the group holding the current page starts open;
   - a real hover (fine pointer) opens a group after a 150ms intent
     pause, and it closes 300ms after the pointer leaves — unless it
     was opened by a click/tap or holds the current page;
   - click / tap / Enter / Space on the group head toggles it and
     keeps it ("pins" it) until toggled again;
   - a closed group's links are inert (out of the tab order);
   - aria-expanded mirrors the state; motion is CSS only and is off
     under prefers-reduced-motion (nav-groups.css). */
(function(){
  "use strict";
  var HOVER_OPEN_MS = 150, HOVER_CLOSE_MS = 300;
  var canHover = window.matchMedia && window.matchMedia("(hover: hover) and (pointer: fine)").matches;
  var pinned = {};
  try { pinned = JSON.parse(window.sessionStorage.getItem("tpNavPinned") || "{}") || {}; } catch(e){ pinned = {}; }
  function savePins(){ try { window.sessionStorage.setItem("tpNavPinned", JSON.stringify(pinned)); } catch(e){} }

  function setOpen(g, open){
    g.classList.toggle("is-open", open);
    var head = g.querySelector(".sb-group-head");
    var items = g.querySelector(".sb-group-items");
    if (head) head.setAttribute("aria-expanded", open ? "true" : "false");
    if (items){ if (open) items.removeAttribute("inert"); else items.setAttribute("inert", ""); }
  }
  function holdsCurrent(g){ return !!g.querySelector(".sb-item.active, .sb-item[aria-current='page']"); }
  function shouldStayOpen(g){ var k = g.getAttribute("data-group"); return holdsCurrent(g) || pinned[k] === true; }

  // Bring every group on the page to its resting state — run at load
  // and whenever the hub re-renders its sidebar.
  function sync(root){
    var groups = (root || document).querySelectorAll(".sb-group");
    for (var i = 0; i < groups.length; i++){
      var g = groups[i], k = g.getAttribute("data-group");
      if (pinned[k] === false && !holdsCurrent(g)) { setOpen(g, false); continue; }
      setOpen(g, shouldStayOpen(g));
      g.classList.add("is-ready");
    }
  }

  document.addEventListener("click", function(ev){
    var head = ev.target && ev.target.closest ? ev.target.closest(".sb-group-head") : null;
    if (!head) return;
    var g = head.closest(".sb-group"), k = g.getAttribute("data-group");
    var open = !g.classList.contains("is-open") || g._hoverOpened === true;
    g._hoverOpened = false;
    pinned[k] = open; savePins();
    setOpen(g, open);
  });

  if (canHover){
    document.addEventListener("mouseover", function(ev){
      var g = ev.target && ev.target.closest ? ev.target.closest(".sb-group") : null;
      if (!g) return;
      clearTimeout(g._closeT);
      if (g.classList.contains("is-open")) return;
      clearTimeout(g._openT);
      g._openT = setTimeout(function(){ g._hoverOpened = true; setOpen(g, true); }, HOVER_OPEN_MS);
    });
    document.addEventListener("mouseout", function(ev){
      var g = ev.target && ev.target.closest ? ev.target.closest(".sb-group") : null;
      if (!g || (ev.relatedTarget && g.contains(ev.relatedTarget))) return;
      clearTimeout(g._openT);
      if (!g._hoverOpened || shouldStayOpen(g)) return;
      g._closeT = setTimeout(function(){ g._hoverOpened = false; setOpen(g, false); }, HOVER_CLOSE_MS);
    });
  }

  function boot(){
    sync(document);
    var mount = document.getElementById("sidebar");
    if (mount && window.MutationObserver){
      new MutationObserver(function(){ sync(mount); }).observe(mount, { childList: true });
    }
  }
  if (document.readyState === "loading") document.addEventListener("DOMContentLoaded", boot); else boot();
  window.tpNavGroupsSync = sync;
})();
