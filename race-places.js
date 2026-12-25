/* race-places.js: the sound of the place a race runs through (v2.261.0, the owner, 25 Dec 2026:
   "in the maps it must be immersive"). One quiet loop per map, under the music: the crowd,
   the surf, a train, a stream. It is a sound effect, not music: it follows the effects
   switch and volume, and it is the same whichever track a player picked.
   Only the map in use is fetched (about 200 KB).
     RacePlaces.now({ map, part })  every time something may have changed; null = silence
        map   RaceTrack.now().id, a file in race-tracks/; an id without a sound gets the circuit's, as
              the picture does
        part  count · race · last (the last stretch: calmer, the race has the floor) · film ·
              look (the moving picture where the track is picked) · fly (the flight before the race)
     RacePlaces.ready(map)          fetch it ahead (the lobby, once the map is known)
     RacePlaces.has(map), ids       which maps have a sound
   Files: assets/sfx/rp-<id>.mp3, 28 s, no seam; drawn by tools/race-places.py.
   A new map: draw it there, name it here. On the Mountain there is no animal, by the
   owner's own word; tests/check-v22610.js looks. */
(function(){
  "use strict";
  var SEC = 28;
  /* how loud each one stands beside the others; the files are all about as loud on paper,
     but a hum is heard less than a gull */
  var MAPS = { circuit: 1.3, mountain: 1, outback: .9, beach: .95, harvest: 1, city: 1.4, blossom: .95 };
  var PART = { count: .2, race: .32, last: .2, film: .14, look: .16, fly: .3 };
  function has(id){ return Object.prototype.hasOwnProperty.call(MAPS, id); }
  function pick(id){ return has(id) ? id : "circuit"; }
  var here = "";
  /* the place before stays open in memory too, the others make room (about 11 MB each) */
  function move(id){ if (id === here) return; if (TPSfx.letGo) TPSfx.letGo(Object.keys(MAPS).filter(function(m){ return m !== id && m !== here; }).map(function(m){ return "rp-" + m; })); here = id; }
  function now(w){
    if (!window.TPSfx || !TPSfx.amb) return;
    var k = w && PART[w.part];
    if (!k){ TPSfx.amb(null, 0); return; }
    var id = pick(w.map); move(id); TPSfx.amb("rp-" + id, +(k * MAPS[id]).toFixed(3), SEC);
  }
  function ready(map){ if (window.TPSfx && TPSfx.preloadClips) TPSfx.preloadClips(["rp-" + pick(map)]); }
  window.RacePlaces = { now: now, ready: ready, has: has, ids: Object.keys(MAPS) };
})();
