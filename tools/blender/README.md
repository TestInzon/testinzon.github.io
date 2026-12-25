# The cars and the other vehicles, built in Blender

They are made by script, so a change is a line here and not a lost file.

- `carkit.py`: the workshop. Shapes, moulded bodies, seams, lamps, wheels, and how much sky each corner sees.
- `cars.py`: the ten characters' own cars. `rides.py`: motorbike, hang glider, skateboard, hoverboard.
- `out.py`: writes `vehicles3d/NAME.v3d.gz` and the lighter `NAME-lite` that the race uses. The plain `.v3d` beside each is for
  browsers that can't unsqueeze.

To change one: `pip install bpy` (Blender without its window), edit, then

    python tools/blender/cars.py wommy            # two quick pictures in /tmp
    python tools/blender/out.py vehicles3d wommy  # the files

raise `version` in `models3d.js`, and run `node tests/check-v23900.js`. Everything is given as the game uses it: x forwards, y up,
z across, one unit is a metre. A driver's back reaches to x = -0.71, so nothing above the rim of the cockpit stands before that.

# The ten faces

`faces/` draws the profile faces: one file for each character (its shape, eyes, mouth and colours, measured on its original
picture), `animal.py` and `kit.py` for what all ten share (head, lids, fur, light), `wear.py` for the accessories.

Each accessory is a picture of its own that lies over the bare face, so any set that fits together works without a picture
for every combination. Its colours are worked out from a black and a grey version, and the eye colours are small pictures on top.

    python tools/blender/faces/quick.py roo look.png bushhat            # half a minute, to look at
    python tools/blender/faces/layers.py roo lay/roo --size 768 --samples 40   # every layer, about five minutes
    python tools/blender/faces/assemble.py roo lay/roo new              # the files for avatars/
    python tools/blender/faces/show.py kangaroo sheet.png new           # all of them on one sheet
    python tools/blender/faces/compare.py beside.png . new kangaroo     # today's beside the new one, also at small sizes

Then copy `new/avatars` over `avatars`, run `tools/heads.py` and `tools/looks.py`, and raise the `?v=` numbers of the heads.
