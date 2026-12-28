# The things for the garage

The things to buy in My house, shaped and lit like the homes (`../homes/`), each as one small file with its light painted in.

- `things.py`: the shapes. `garage_bits.py`: the little table, the lights, the bunting, and the parts that move (goldfish, singing fish).
- `from_homes.py`: the 32 pieces that stood in the characters' own garages, in the shape they had there.
- `shop.py`: sets a thing where it will stand, paints its light, and writes `out/<thing>.thing`, `.thing.gz` and `.webp`.
- `kit.py`, `bake.py`, `make.py`: the homes' own, with the few lines a single thing needs.

Run `python shop.py all 24` in a folder that also holds the rest of `../homes/` (about 13 s a thing on four cores; needs `bpy`,
`numpy`, `pillow`). Copy `out/` to `/furnish/`, raise `version` in `furnish3d.js`, and run `node tests/check-v2*-furnish.js`.
Prices and places: `THINGS` in `shells.js`. Where a home puts them elsewhere: `HOMES` in `furnish3d.js`.

**Whole from every side.** Only what nobody can ever see is left out: `eyes()` looks from all the way round (a wall piece from all of its
front), and an open sheet gets a second face. The first version looked from the usual place only, at things standing still, so the
goldfish had half a body and vanished as it swam round. What turns by itself stands in `TURNS`: its light is painted from four quarters.
Then `node tests/holes.mjs`.

**Somebody stands or sits on it.** A rug is one skin without steps; whatever is sewn on it is as flat as thread. `furnish3d.js`
measures its height by itself and `house3d.js` sets the feet on it. Then `node tests/feet.mjs`.

## The keepsakes (`keepsakes/`)

A small sculpture from each of the fifteen places of the world, given for its quest and never sold (`KEEPS` in `shells.js`).

- `keepsakes.py`, `real_bits.py`: the shapes. Where a place is built already, the sculpture starts from its own models, exported from
  `tools/blender` as arrays (`NPZ` in `real_bits.py`): the hall and its Mountain, the clock tower, the mill, the wheel, the engine, the kart.
- `light.py`: as many sides as the size asks for, and each bit thinned on its own with a measured error, never the whole at once
  (that tore holes). Needs `meshoptimizer`.
- `keepshop.py <place>... 16`: on the little table, painted, into `out/keep<place>.thing`, `.thing.gz` and `.webp`. A part that turns
  (bell, sails, wheel) is poured between `moving(name, pivot)` and `still()`; `turn` in `furnish3d.js` names it.

Another one: a shape in `real_bits.py`, a line in `KEEPS` (`shells.js`), in `THINGS` (`furnish3d.js`) and in `THING` (`things.js`), its
picture in `assets/house/things/`, then `node tests/check-v2-keepsakes.js`. No words in the paint: the plate is written by `furnish3d.js`
in the player's language.
