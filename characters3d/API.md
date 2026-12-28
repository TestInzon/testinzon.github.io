# The ten 3D characters: how to use them
One module for every game: `characters3d.js`. Files live in `characters3d/` (`<id>.glb.gz` + `<id>.webp`, and a `-lite` pair for slow phones and small views).
Owner of bodies, faces, movement: thread "Refine the ten 3D characters". Owner of outfits, places, camera: "Give Impostor 3D camera direction".

```js
import { loadCharacter, REACTIONS } from './characters3d.js?v=…';
const c = await loadCharacter('wombat' /* avatar id or character id */, { detail: 'full' | 'light', seed: playerId, calm: reducedMotion, shadows: false });
scene.add(c.root);            // feet on y = 0, faces +z, character's own left is +x, about 2 units tall (c.height)
c.update(dt, now);            // every frame; now = the shared clock in seconds, so all devices show the same moment
c.react('accused');           // a moment from the ONE shared list REACTIONS (use this first)
c.express('worried', { hold: 2, strength: 1, instant: false });
c.pose('sit' | 'stand' | 'talk' | 'point' | 'wave' | 'cheer' | 'jump' | 'think' | 'pray' | 'present' | 'shrug' | 'droop' | 'drive', { hold, instant });
c.talk(true);                 // mouth moves while speaking
c.lookAt(new Vector3(...));   // world point; null = straight ahead. Head and eyes follow
c.dispose();
```
Faces: smile happy excited laughing surprised curious prayerful (the sheets' six + calm) worried determined cheering sad thinking focused proud oops.
  Paddy and Koda smile with an open bill or mouth, as on their sheets: a character can have its own version of a face (expr in its own file).

## Clothes
Use these three, so nothing breaks when a model changes:
1. `c.garment(keep, offset, material)`: the body's own surface pushed outwards. `keep(x, y, z, bone)` gets each point standing with arms out (units above); return true where there is cloth. It bends with the body. Best for coats, vests, shirts, sleeves (`bone` is `armL`, `foreL`, …), trousers.
2. `c.wear(object3D, socket)`: things that sit on the body and move with it. Sockets: `hat` (top of head), `face` (between the eyes, for glasses), `neck`, `chest`, `back`, `waist`, `handL`, `handR`. Socket axes: x left, y up, z forward.
3. `c.info.head` = `{ w, front, back, top }` (half-width, front z, back z, top y) and `c.info.neckR` = `[half-width, half-depth]` to size hats and collars. `characters3d/fit.json` has the same, plus the torso outline by height: `[y, halfWidth, front z, back z]`.
   `c.info.tall` (Wally and Koda): the height a vehicle goes by, when it is not the top of the head. Everybody sits at the same height in a car; Wally is a wallaby, so he stays shorter there, too, and Koda keeps his size from before his head became rounder.
Bones, same names in all ten: root hips chest neck head jaw armL/R foreL/R handL/R legL/R footL/R, plus earL/R, tail1, tail2, crest, fingers and wing feathers where the animal has them. Finn has no legs; Finn, Sunny, Kiki and Maggie have no fingers.
## What each always wears
Wommy's leaf, Lumi's hibiscus and Sunny's scarf are part of their models. The other seven pieces come from `characters3d-own.js`, put on by `loadCharacter` by itself, so every game has them: Koda's bucket hat, Paddy's goggles, Roo's headband, Maggie's beret (spot `head`), Wally's wattle (`ear`), Kiki's bow tie, Finn's neckerchief (`neck`). Clothes on the same spot: `c.stepAside(['head', 'neck'])` hides the piece, `c.stepAside([])` brings it back; Impostor's wardrobe does this by itself. Shape or colour changed? Raise the `?v=` where characters3d.js imports it. Model changed? Measure the skin again (13pages/characters3d/own-build/).
## Fur
Wommy, Koda, Paddy, Wally and Roo have a coat of short fur (`characters3d-fur.js`) on the full models: the skin is drawn a few more times with only the hair tips left, so nothing extra is fetched. It lies flat under everything put on with `c.wear`, `c.garment` or worn from My house, by itself. The light models go without; a device that draws slowly gets thinner fur, then none. `{ fur: false }` leaves it off.

Keep free: Wommy's leaf (left ear), Lumi's hibiscus (left of head) and shell, Sunny's crest and scarf, Kiki's crest.

## Fairness and the impostor
Nothing in `characters3d.js` can be told who the impostor is. Send only moments everybody in the room can already see. Do not pick a face, pose, blink, look or timing from a role. `tests/check-v21360.js` fails if role words appear in the module or in the list.
Expressions never change timing: 'light' and 'full' run the same clock.
