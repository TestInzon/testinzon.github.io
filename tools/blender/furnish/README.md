# The things for the garage

Eighteen things to buy in My house, shaped and lit like the homes (`../homes/`), each as one small file with its light painted in.

- `things.py`: the shapes. `garage_bits.py`: the little table, the lights, the bunting, and the parts that move (goldfish, singing fish).
- `shop.py`: sets a thing where it will stand, paints its light, and writes `out/<thing>.thing`, `.thing.gz` and `.webp`.
- `kit.py`, `bake.py`, `make.py`: the homes' own, with the few lines a single thing needs.

Run `python shop.py all 24` in a folder that also holds the rest of `../homes/` (about 13 s a thing on four cores; needs `bpy`,
`numpy`, `pillow`). Copy `out/` to `/furnish/`, raise `version` in `furnish3d.js`, and run `node tests/check-v2*-furnish.js`.
Prices and places: `THINGS` in `shells.js`. Where a home puts them elsewhere: `HOMES` in `furnish3d.js`.
