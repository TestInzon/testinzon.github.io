# tools/painted

Things in the painted, stylised look (13pages/style-check.md), made in code without Blender.

- `farm.py`: Harvest's woolshed, silo, wind pump, hay, scarecrow, fence, cart, gate, sunflower, pumpkin and hen. `python3 farm.py NAME out.json [0-2]` makes one of them in one fineness.
- `pack.py OUT`: all of them in three finenesses, packed into `OUT/farm.gz` (strong devices) and `OUT/farm-s.gz` (weak ones); copy both to `places3d/beyond/`. `painted3d.js` reads them, `world-farm.js` sets them into the land where `tools/world/harvestland.py` says.
- `village.py`: the village's well, four stalls, hay cart, bushes, log and the pieces of the fence. `pack.py OUT village` packs them into `village-things.gz` and `village-things-s.gz`, copy both to `places3d/`; `village-painted.js` draws them where `tools/blender/places/trees.py` wrote them into the head of `places3d/square.w3d`. Trees, benches, lamps and boulders come from `trees.py` and `road.py`, the same ones as in the land.
- `chunky.py`, `parts.py`, `iron.py`: the workshop's timbers, boards, roofs and corrugated iron, shared with the village's houses. `paint.py` paints the one picture of brush strokes (`places3d/strokes.webp`).
- `rays.py` and `shim/` stand in for Blender's own ray casting: they need `pip install numpy scipy trimesh embreex pillow`; the 13 on the fountain (solid() in tools/blender/places/logo13.py) also `triangle shapely`.

## Doors and signs of the activities (30 Dec 2026)
`leafdoor()`, `gateshow()`, `barndoor()` and the six `sign…()` in village.py; where each one hangs: `FITS` in tools/blender/places/square.py (`fit_()` puts it on its house). village-painted.js draws them as one piece (`FIT`), fine within 13 m.
A small shape with a meaning never goes into the baked houses: their light file grinds it down. In here `lathe`, `sweep` and `tube` take fewer points from afar: give round things as many as `hoop()` does. `node tests/check-v2-doors.js` lays the fine and the plain model over each other; `node tests/things.mjs painted` looks for loose parts (what hangs on a house has `"wall"` in tests/models-allow.json).

## The village's houses (30 Dec 2026)
Five Australian kinds, our own designs: `homes.py` draws `queenslander()`, `federation()`, `terrace()` (and one of them alone, `townhouse`), `beach()` and `homestead()`, each in four finenesses (`FINE` 0 to 3: the same house with fewer points, never another one). `homeplan.py` says in numbers where one walks, where the door and the bell are, what smokes, and which other colours a house may wear.
- After a change: `python3 pack.py OUT homes [kind ...]`, copy `OUT/home*.gz` to `places3d/`. `homes.gz` (1 to 3) is for everybody, `home-KIND.gz` (0) only for strong devices near one.
- Where they stand: `tools/blender/places/square.py` (`home()`, `fits()`, `lookless()`: no two neighbours alike), then the bake, `even.py`, `tools/lighten.mjs`, `paths.py`, `paths_round.py`, `apron.py`, `path_ends.py` (a garden path runs out into its road; `node tests/check-v2-path-ends.js`), `stones_apart.py`, `tools/settle.mjs`, `trees.py`, `node tests/unseen.mjs write`, `node tools/tops.mjs`.
- `village-houses.js` draws all of them as one thing. Colours by slot: 1 walls, 2 roof, 3 door and shutters, 4 rails and lace; a colour is kept by its light and shade, so paint in tones of one colour.
- Checks: `node tests/check-v2-houses.js`, `node tests/things.mjs homes`, then ground-under, village-whole, unseen, reach and village-light.

## The houses one can walk into (30 Dec 2026)
The Queenslander, the beach boxes and the homestead have one room each. `homeplan.py`, `ROOM`, says everything in numbers, in the house's own metres: `box` the walls, `y` and `top` floor and ceiling, `door`, `out` how far before the wall its doorway counts, `ramp`, `solid` what stands in it, `seats` (x, z, height, turned, and where one steps up from), `read` / `look` / `play` what one does there. `rooms.py` draws it, seen from inside only, and its front door, which swings.
- After a change: `python3 pack.py OUT rooms`, copy `OUT/room-*.gz` to `places3d/`; when numbers changed, `homes.gz` needs them too (`pack.py OUT homes`, its head carries the plan). `check-v2-rooms.js` says when the two differ.
- `room-core.js`: where one walks in there, the same sums for everybody. A room is there for whoever stands in it or in its doorway; from outside the house is one block up to its roof (`side`).
- `village-rooms.js`: fetched within 22 metres, one room drawn at a time. While one is inside, the house gives way above its floor, and so do the walls the eye is behind. `indoors.js`: seats, the Book, the telescope, the piano, and who answers a knock at all other doors.
- A new room: `ROOM` in `homeplan.py`, a function in `rooms.py`, `room` in the house's plan, nothing else. Off in one step: `S.ROOMS = false` in `square.js`.
- Checks: `node tests/check-v2-rooms.js` (a way out of every corner, nobody through a wall), `node tests/rooms.mjs` (tried like a player), `node tests/two-faces.mjs rooms`.
- After `pack.py OUT race`: `python3 far.py OUT/circuit.gz OUT/circuit-s.gz`. It puts the plain far tyres (122 faces instead of 461, same colours and shade) into the two packed files; `check-v2-circuit.js` says when that was forgotten.
