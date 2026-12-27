# The homes of My house

Each is a room of its own, made by script: `rooms/<avatar>.py`. `kit.py` is the workshop (stuffs with a grain, shapes, leaves,
walls, the nesting box the three birds share), `make.py` takes a quick picture as the game's camera sees it, `bake.py` paints the
room's light into one picture and writes the files for `homes3d/`.

    pip install bpy pillow numpy scipy      # Blender without its window
    python textures.py                      # once: the grains
    python make.py koala look 640 640 car   # 15 seconds, to look at (car, ride or close)
    python sunk.py koala                    # must say fine: no thin drawing (a clock's hands, a radar's lines) sinks into what it lies on
    python near.py koala 2.4 1.7 -2.5 1.2   # one corner enlarged: x y z and how wide
    python make.py koala bake 2048 20       # 3 minutes: out/koala.webp, koala.room, koala.room.gz
    python refill.py koala                  # the picture again, clean along every edge
    python slim.py out/koala.room           # a sixth smaller
    python fold.py koala                    # must say 0 or close to it: faces painted over each other show as streaks

Then copy the three files to `homes3d/`, raise `version` in `homes3d.js`, make the pictures in `assets/house/` anew, and run
`node tests/check-v24300.js`.

What lies round a home, right to every edge of every window, is a second file, painted on its own:

    NOLAND=1 python yards.py koala bake     # the same without painting land and sky anew (half the time)
    python yards.py koala bake              # four files: what stands outside, its picture, the ground's, and land and sky all round
    python yards.py tiles                   # the four small pictures the ground is made of close by
    node tests/outside.mjs koala            # ten windows, five vehicles: no empty spot, no flat colour, nothing black

`yard_homes.py` says what each home has round it. A cloth laid on the ground must face up, or it is painted black.

Rules: x to the right, y up, z towards whoever looks in; the back wall stands at z = -2.62 and `deeper()` moves it and what is
beside it .35 further back. The plate (2 m round, at 1.12, -.35) and the character (-1.5, .95) need their place free, and the door a
way out more than 2 m wide (cars are 1.9 to 2.05 m across, Lumi's canoes 2.65). The eye goes to the right of the door, above the vehicle: its one great piece stands there. `behind=2` keeps a wall whole behind what stands before it. `pivot` and `move` in
what `make()` returns are for the one thing that moves (spin, turn, sway, ring, giggle, hop, steam).

**One great piece a home** (the owner, 26 Dec 2026: "Allow only 1 major signature piece on the room for each avatar's garage"). Everything
else is sold in the shop (`../furnish/from_homes.py`). What keeps an empty room friendly belongs to the house: panels and rails
(`skirting`), round windows (`win` in `birdhouse`), lamps. Nothing on a wall stands out more than 3 cm, or no picture can hang there.
A room is looked at from everywhere (`around()` in `bake.py`), so a lamp's cord must end below the roof.

| Home | The animal | Its one great piece |
|---|---|---|
| Koda | sleeps twenty hours | the hammock in the tree house |
| Sunny | proud of the crest | the mirror table, in a nesting box |
| Kiki | laughs all day | the comedy stage, with red curtains |
| Maggie | loves what shines | the silver spoon, hung like an old master |
| Paddy | dives | the diving suit, on a board of its own |
| Lumi | lives very long | the teapot, and tea is always on |
| Finn | finds lunch by sonar | the sonar desk with a table laid |
| Wommy | digs all night | the plan for three garages |
| Roo | boxes | the punch bag |
| Wally | never walks where it can hop | the trampoline, with a ball that cannot stop either |
