# Wally, a wallaby: a tenth shorter than Roo, with Roo's head

Three steps on the finished model. Only points, bones and numbers move, so his paint and every colour in `characters3d/skin/` keep fitting.
They start from the taller Wally of v2.690.0 (`git show 81a91066:characters3d/wally.glb`, both sizes, put in `OLD/characters3d/` with `roo.glb`):

    python tools/blender/wally/head.py OLD A                     # his head on Roo's shape: eyes level with the forehead, the mouth ends above the chin
    python tools/blender/wally/warp.py A-as-site B .20 .115 .13  # .20 shorter (mostly shin and belly), hips and thighs wider, shins a little thicker
    python tools/blender/wally/extra.py B '{"tall":1.772,"sitDrop":0.15,"sitLeg":1.066,"head":{"w":0.318,"front":0.365,"back":-0.18,"top":1.572},"face":[0,1.25,0.36]}'

What was fitted to him, and so changes with his height: `tools/blender/wear/pieces_wally.py` (`H`), `pieces.py`, `pieces_body.py`; `characters3d-own.js` (the wattle),
`characters3d-more.js` (`wallyN`, `wallyH`), `vehicles3d.js` (`BAR`, `FRAME`, `STEER`), `characters3d.js` (`CLAP`), `stamp-cine3d.js` (`SIT`), `room-map.js` (`REACH`),
`impostor-3d/wardrobe.js` (the hem), and the still pictures in `assets/house`, `assets/tracks`, `assets/stamp-film`. Then `node tests/clip.mjs`.
