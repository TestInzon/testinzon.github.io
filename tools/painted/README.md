# tools/painted

Things in the painted, stylised look (13pages/style-check.md), made in code without Blender.

- `farm.py`: Harvest's woolshed, silo, wind pump, hay, scarecrow, fence, cart, gate, sunflower, pumpkin and hen. `python3 farm.py NAME out.json [0-2]` makes one of them in one fineness.
- `pack.py OUT`: all of them in three finenesses, packed into `OUT/farm.gz` (strong devices) and `OUT/farm-s.gz` (weak ones); copy both to `places3d/beyond/`. `painted3d.js` reads them, `world-farm.js` sets them into the land where `tools/world/harvestland.py` says.
- `village.py`: the village's well, four stalls, hay cart, bushes, log and the pieces of the fence. `pack.py OUT village` packs them into `village-things.gz` and `village-things-s.gz`, copy both to `places3d/`; `village-painted.js` draws them where `tools/blender/places/trees.py` wrote them into the head of `places3d/square.w3d`. Trees, benches, lamps and boulders come from `trees.py` and `road.py`, the same ones as in the land.
- `chunky.py`, `parts.py`, `iron.py`: the workshop's timbers, boards, roofs and corrugated iron, shared with the village's houses. `paint.py` paints the one picture of brush strokes (`places3d/strokes.webp`).
- `rays.py` and `shim/` stand in for Blender's own ray casting: they need `pip install numpy scipy trimesh embreex pillow`; the 13 on the fountain (solid() in tools/blender/places/logo13.py) also `triangle shapely`.
