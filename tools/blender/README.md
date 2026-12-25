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
