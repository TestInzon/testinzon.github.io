# Koda's rounder head, in one grey

A step on the finished model. Only points and shades move, so his bones, his face and the order of the points stay.
It starts from the Koda of v2.704.0 (`git show 36dc8bf6:characters3d/koda.glb`, both sizes, his paint and his five colours, put in `OLD/characters3d/`):

    python tools/blender/koda/koda.py OLD NEW            # the dome .14 lower and rounder, the ears .03 with it; the dark ring the hat had left comes out of all six colours
    python tools/blender/koda/skin.py . 1.61 "[-.1,-.06,-.02,.02,.06,.1,.14,.17,.195]" write   # measures the skin under the bucket hat for characters3d-own.js

Then `"tall": 1.955` goes into the extras of both models: a vehicle goes by the old height, so he sits in it, and holds it, as before.

What is fitted to his head, and so changes with it: the bucket hat in `characters3d-own.js`, `HEAD` in `tools/blender/wear/pieces.py` (crown, beanie, blossom, sign), and the
still pictures in `assets/house`, `assets/tracks`, `assets/stamp-film`, `assets/stickers`. Then `node tests/clip.mjs`.
