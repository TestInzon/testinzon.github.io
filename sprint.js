/* sprint.js · faster on foot (the owner, 28 Dec 2026: "Is there a sprint feature? If for desktop maybe toggling shift can sprint").
   A short tap on Shift switches it on or off; held, it lasts as long as it is held. The stick sprints at its edge. It ends by itself for whoever stands still.
     const R = TPSprint({ changed(on) })      R.on       is somebody sprinting
     R.key(e, down)     every key that goes down or up; what isn't Shift only says that Shift was held for something else, such as Shift and Tab
     R.stick(d)         how far the thumb is from the middle, 1 at the ring's edge; answers whether that sprints
     R.run()          they came down running: it goes on until they stand still
     R.moving(yes)      asked again and again: is there any step at all      R.stop()   at once: sat down, went to talk, left the window */
(function(root){
  "use strict";
  var TAP = 260, READY = 4000, REST = 700;
  root.TPSprint = function(o){
    o = o || {}; var clock = o.clock || function(){ return Date.now(); }, held = false, kept = false, edge = false, at = 0, other = false, since = 0, went = false, was = false;
    function told(){ var n = held || kept || edge; if (n !== was){ was = n; if (o.changed) o.changed(n); } }
    return {
      get on(){ return was; }, get kept(){ return kept; },
      key: function(e, down){
        if (e.key !== "Shift" && !/^Shift/.test(e.code || "")){ if (down && held && !/^(Key[WASD]|Arrow|Space)/.test(e.code || "")) other = true; return; }
        if (down){ if (e.repeat || held) return; held = true; other = false; at = clock(); }
        else { if (!held) return; held = false; var tap = !other && clock() - at < TAP; kept = tap ? !kept : false; since = clock(); went = false; }
        told();
      },
      stick: function(d){ edge = d >= (edge ? .86 : 1); told(); return edge; },
      moving: function(yes){ var t = clock(); if (yes){ since = t; went = true; } else if (kept && t - since > (went ? REST : READY)){ kept = false; told(); } },
      run: function(){ if (held || edge) return; kept = true; since = clock(); went = true; told(); },
      stop: function(){ held = kept = edge = false; told(); }
    };
  };
  if (typeof module === "object" && module.exports) module.exports = root.TPSprint;
})(typeof window !== "undefined" ? window : globalThis);
