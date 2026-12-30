/* world-feel.js · how each place of 13 Overworld feels: what its ground does, what lives there, which weather comes, what hangs in its light
   ─────────────────────────────────────────────────────────────────
   The owner, 30 Dec 2026: "The 15 biomes should also have civilians walking around and the immersion tactics implemented there."
     const F = feels(map)          F.at(x, z) → { id, ground, life, sky, air }      F.weigh(x, z) the same, softly blended numbers at a border: { butterflies, fireflies, rain, snow, wind, …}
   A place says it in its own land file (tools/world/<place>land.py: head['feel']); what it leaves out it has from HAS below, and what stands neither there nor here is ALL, a mild meadow.
     ground   { sand: { keep: seconds, deep: 0 to 1 }, … }     how long and how clearly it keeps a print (world-tracks.js)
     life     butterflies, fireflies: 0 to 1                    none on the Mountain: there white birds and snow, nothing else (the owner)
     sky      rain, snow, wind: 0 to 1                          never a storm, never slower, no way hidden
     air      what drifts in the light: null, 'dust', 'spray', 'snow', 'petals', 'pollen' */
const ALL = { life: { butterflies: .6, fireflies: .6 }, sky: { rain: 1, snow: 0, wind: .5 }, air: null, ground: {} };
export const HAS = {
  village: { life: { butterflies: .55, fireflies: .45 }, sky: { rain: 1, wind: .4 } },
  harvest: { life: { butterflies: 1, fireflies: .7 }, sky: { rain: .8, wind: .75 }, air: 'pollen' },
  circuit: { life: { butterflies: .35, fireflies: .3 }, sky: { rain: .5, wind: .8 }, ground: { road: null } },
  beach: { life: { butterflies: .25, fireflies: .1 }, sky: { rain: .5, wind: .9 }, air: 'spray', ground: { sand: { keep: 40, deep: 1 } } },
  outback: { life: { butterflies: .3, fireflies: .2 }, sky: { rain: .1, wind: .7 }, air: 'dust', ground: { sand: { keep: 60, deep: 1 }, road: { keep: 30, deep: .6 } } },
  camp: { life: { butterflies: .7, fireflies: 1 }, sky: { rain: .8, wind: .35 } },
  bridge: { life: { butterflies: .1, fireflies: 0 }, sky: { rain: .7, wind: .8 }, air: 'spray' },
  city: { life: { butterflies: 0, fireflies: .1 }, sky: { rain: 1, wind: .3 } },
  study: { life: { butterflies: .1, fireflies: .1 }, sky: { rain: 1, wind: .3 } },
  train: { life: { butterflies: .3, fireflies: .5 }, sky: { rain: .5, wind: .6 } },
  lodge: { life: { butterflies: 0, fireflies: 0 }, sky: { rain: 0, snow: 1, wind: .4 }, air: 'snow', ground: { snow: { keep: 70, deep: 1 } } },
  blossom: { life: { butterflies: 1, fireflies: .6 }, sky: { rain: .5, wind: .6 }, air: 'petals' },
  library: { life: { butterflies: .5, fireflies: .4 }, sky: { rain: .8, wind: .35 } },
  lake: { life: { butterflies: .7, fireflies: 1 }, sky: { rain: .8, wind: .45 } },
  mountain: { life: { butterflies: 0, fireflies: 0 }, sky: { rain: 0, snow: .7, wind: .5 }, air: 'snow', ground: { snow: { keep: 60, deep: 1 } } }
};
const both = (a, b) => { const o = { ...a }; for (const k in b || {}) o[k] = b[k] && typeof b[k] === 'object' && !Array.isArray(b[k]) && a[k] && typeof a[k] === 'object' ? both(a[k], b[k]) : b[k]; return o; };
export function feels(map) {
  const made = new Map(), of = (id, said) => { let f = made.get(id); if (!f || f.said !== said) made.set(id, f = Object.assign(both(both(ALL, HAS[id]), said), { id, said })); return f; };
  const F = {
    /* the names of the places on the first land (homeland): its head says where the lake and the Mountain are */
    at(x, z, y = null) { const L = map.land; if (map.home ? map.home(x, z) : !L) return of('village', L && L.w && L.w.feel && L.w.feel.village); if (!L) return of('meadow');
      for (const l of L.joined || []) { const w = l.w || {}, b = w.box; if (w.name && b && x > b[0] && x < b[2] && z > b[1] && z < b[3]) return of(w.name, w.feel); }
      const w = L.w || {}, M = w.mountain, K = w.lake, said = w.feel || {}; if (M && Math.hypot(x - M.x, z - M.z) < M.foot && (y ?? map.height(x, z)) > 46) return of('mountain', said.mountain); if (K && Math.hypot(x - K.x, z - K.z) < K.r + 45) return of('lake', said.lake); return of('meadow', said.meadow); } };
  return F;
}
