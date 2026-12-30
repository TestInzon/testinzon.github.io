/* met.js · v2.987.0 · who in the world still waits for a first word: the one list of the villagers whom one hasn't met yet
   ─────────────────────────────────────────────────────────────────
   The owner, 30 Dec 2026, about the coach: "should also have notification if user never spoke to them before". A villager carries a golden mark over the head until the
   first talk (guide3d.js, coach3d.js), and the round map shows the same. Never more than a mark: nothing opens by itself, nothing sounds from afar.

     TPMet.add({ id, at: [x, z], name(), waits() })     a villager says that they stand there; waits(): true while their mark is to be seen
     TPMet.drop(id)                                     they are gone
     TPMet.told()                                       something has changed: a first talk, another avatar, the account's own word from another device
     TPMet.all()    [{ id, name, at, waits }]           for whoever draws them: name in the language of now, waits true or false
     TPMet.on(fn)   fn() after every change; answers with what ends it
   What is remembered stays with each villager, in the account's settings (a guest's on the device): "worldGuideMet" and "worldPostieMet" are true after the first talk,
   "worldCoachMet" is the list of the avatars the coach has already spoken about. */
(function(root){
"use strict";
var L = new Map(), F = new Set();
function told(){ F.forEach(function(f){ try { f(); } catch(e){ console.warn("met", e); } }); }
var api = { add: function(e){ L.set(e.id, e); told(); }, drop: function(id){ if (L.delete(id)) told(); }, told: told, on: function(f){ F.add(f); return function(){ F.delete(f); }; },
  all: function(){ return Array.from(L.values()).map(function(e){ return { id: e.id, name: e.name(), at: e.at, waits: !!e.waits() }; }); } };
if (typeof module !== "undefined" && module.exports) module.exports = api; root.TPMet = api;
})(typeof window !== "undefined" ? window : globalThis);
