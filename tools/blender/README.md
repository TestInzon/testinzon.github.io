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

# Impostor's places

`places/` builds a place as one spot of a whole world: the spot itself, the streets out of it, the land and the mountains.
The light of the night and of the day is worked out here and written into the points, so a phone only mixes the two.

- `world.py`: the workshop. Shapes, parts by direction, the light, and the file (`places3d/NAME.w3d.gz`, the plain `.w3d` for
  browsers that can't unsqueeze). A piece marked `opt` is only for strong devices, `lo` stands in its place on a phone.
- `village.py`: the village square. `props.py`: its table, stools, supper, bell, mill sails and owl, and the passers-by.

To change one, edit it, then

    python tools/blender/places/village.py places3d 24    # a quick look, two minutes
    python tools/blender/places/village.py places3d 96    # the real one, seven minutes
    python tools/blender/places/props.py places3d 96      # props and folk

raise `VER` in `impostor-3d/world.js`, and run `node tests/check-v24120-places.js`: it says what to write down, and finds holes in the
world, black corners, too much to draw, and passers-by who walk through a wall or into each other.

# The Mountain and the hall

`mountain/` builds the world of Stamp the Word's opening and ending films and writes it to `places3d/mountain/`. Nothing there
is lit by the phone: Blender works out all light and shade and stores it in the points and pictures, so a place can be rich
and still quick to draw.

- `land.py` with `rain.c`: the ground out to the horizon. Drops of rain carve it, then the river gets its bed and seven falls.
- `grow.py`: eight kinds of trees, grown leaf by leaf, each made into one small picture. `light.py` plants 94,000 of them and
  photographs the ground from above in the sun. `sky.py`, `skin.py`: clouds, grass and rock.
- `temple.py`: the hall from outside, with the spring and the doors. `life.py`: the trunk of the tree with the twelve fruits.
  `room.py`: the hall inside, one for wide and one for tall screens; its plain walls and floor are pictures. `desk.py`: desk,
  stamp and pencil. `stone.py`: what these share. `pack.py`: writes the files.

To build it all (about 40 minutes on four cores): `pip install bpy pillow numpy scipy`, fetch these free files (CC0) from
polyhaven.com into `poly/`: `hdri/kloofendal_48d_partly_cloudy_puresky_4k.hdr`, `tex/cliff_side_Diffuse_1k.jpg` and
`tex/rock_face_03_Diffuse_1k.jpg`, and run in that folder

    POLY=poly sh PATH/tools/blender/mountain/all.sh PATH

To look at one part first: `python room.py wide look`, `python temple.py look`, `python desk.py look`. The view through the hall's
windows (`view.webp`) is a picture of the finished world, taken from the top. Afterwards raise `version` in `place-kit.js` and run
`node tests/check-v2-mountain.js`: it plays both films, measures every hand on desk, stamp and paper, and adds up what a phone has
to fetch. The five still pictures in `assets/stamp-film/` come from the film itself (`marked` and `cheer` from the ending); when a
character changes, they are drawn again and `PV` in `stamp-cine.js` goes up.

# The library of "What's that verse again?"

`library/library.py` builds one white hall in morning light, for the picture behind the page and for its podium, with `light.py`
beside it for the light that Blender stores in every corner (`pip install bpy pillow numpy`):

    python tools/blender/library/library.py look out.png page 1600 900 64     # a picture; cameras: page, tall, open, party, sky
    python tools/blender/library/library.py bake places3d 64                  # places3d/library.w3 and .w3.gz

`page` became `assets/backdrops/bg-where.webp`. The podium's flights stand in `podium3d-library.js`. After a change: `node tests/light.mjs`.

# After every new bake of the village

The bake (`places/square.py`) lays a map of where feet may go. It shuts a little more than what stands there, and an owner's walk ended at a wall
nobody could see. So after every bake: `python3 tools/blender/places/trees.py` (needs no Blender) writes
where the trees stand, for of a tree only the trunk stops anybody; then `node tests/unseen.mjs write` opens whatever is shut with nothing drawn in the way, `node tests/unseen.mjs`
must then say 0 places, and `node tests/stuck.mjs` that nobody gets stuck in what is new.
**Every model by itself, before it is placed** (the owner, 29 Dec 2026, on a house one looked through under its gable: "How can we prevent? Bc not only one
with modelling issue"): `bash places/check.sh` (half a minute; `PY=` a python with bpy) builds each model of the village and says where one looks at the back of
a face, what touches nothing, what flickers and what is thinner than a wire; `node tools/model-sheet.mjs /tmp/village.models /tmp/sheets [name]` draws each from
eight sides, from above and from close by, every open spot in bright pink. Run it before every bake: a mended model costs seconds, a new bake twelve minutes.
Everything else the site draws (vehicles, boats, fish, what is worn, who sells) is caught out of the page itself: `node tests/things.mjs`.
`node tests/village-whole.mjs` (no browser, a minute; also from roofs and from the air) says whether anything floats, whether a post or a rail of the fence hangs free, whether the ground
has a hole and whether something is black at night. What a file can't say is for the eyes: `node tools/village-tour.mjs OUTDIR day 10 high` takes pictures
from a player's eyes, every ten metres over all the ground, in four directions, as sheets; `night`, `low`, `PART=0/3` to share the work.
