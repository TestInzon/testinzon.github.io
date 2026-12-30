/* over-race.js · the circuit's page while a lobby of Fast & Victorious races on it (fv-overworld.js opens square.html?race=lobby in a frame)
   ─────────────────────────────────────────────────────────────────
   Stands before conn.js, so that this page knows from its first moment what it is: it takes no connection of its own (account and results go by plain request, plain.js), and it meets nobody of 13 Overworld.
   Whoever races is in the lobby's room, and the lobby's page brings what they say. The race itself is the circuit's own, called from outside (circuit-race.js, "FROM OUTSIDE"; TPSquare.raceWith).
   TPLobbyRace is undefined on every other page, and there nothing of this runs.

     TPLobbyRace.who             me, as the lobby has me: { name, avatarId, look }
     TPLobbyRace.race()          square.js stands: into the race with everybody
     TPLobbyRace.said(k), fail() how far this page has come (0 to 1), and that it can't show the circuit */
(function(root){
"use strict";
var L = null; try { if (/[?&]race=lobby\b/.test(location.search) && root.parent !== root && root.parent.TPOverRace) L = root.parent.TPOverRace.child(root); } catch(e){}
if (!L) return; document.documentElement.classList.add("lobby-race"); var live = true, tries = 0;
function race(){
  root.TPSquare.raceWith({ call: L.call, me: L.id, tr: L.tr, link: { say: function(x){ if (live) L.say(x); }, on: function(f){ L.on(function(all){ if (live) f(all); }); return function(){ L.on(null); }; } }, home: function(r){ if (live) L.home(r); }, over: function(r){ if (live) L.back(r.why); } })
    .then(function(ok){ if (!live) return; if (!ok) return /* a slow device or line isn't one without 3D: it gets a second helping of time, and is never written down as unable */ !tries++ && !root.TPSquare.none ? race() : L.fail(!root.TPSquare.none); if (L.solo && root.TPCircuitRace) root.TPCircuitRace.W.lobby = root.TPCircuitRace.W.done; L.there(); }, function(e){ console.warn("lobby race", e); if (live) L.fail(true); });
}
/* a file that didn't come (the line was gone for a moment): everything stands but the race. Then the page is fetched anew */
setTimeout(function look(){ var S = root.TPSquare; if (!live) return; if (S && S.wide) return S.wide.then(function(){ setTimeout(function(){ if (live && !S.race) L.anew(); }, 12000); }, function(){}); setTimeout(look, 1000); }, 1000);
root.TPSlowWait = function(){ return true; };      // no question about graphics over the verse (slow.js): its answer is for Classic, this race stays 3D
root.TPLobbyRace = { get who(){ return L.who; }, now: function(){ return L.now(); }, said: function(k){ if (live) L.said(k); }, fail: function(){ if (live) L.fail(); }, race: race, back: function(){ L.back("left"); }, quiet: function(){ live = false; } /* from here on not a word goes out; the picture stands until the lobby has faded in over it */, end: function(){ live = false; try { root.TPSquare.state().V.end(); } catch(e){} /* gives the picture's memory back at once, for the next race */ } };
["pointerdown", "pointermove", "keydown", "wheel"].forEach(function(n){ root.addEventListener(n, function(){ if (live) L.awake(); }, { passive: true, capture: true }); });      // somebody is there: the lobby must not take them for gone
})(window);
