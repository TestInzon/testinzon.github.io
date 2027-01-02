/* 13 Pages: the ten 3D characters.
   One file for every game, so a character looks and moves the same everywhere.
   The caller owns the scene, the lights, the camera and the clothes.
   See characters3d/API.md for how to use it.

   This file is never told who the impostor is, and must stay that way:
   it takes only public moments (REACTIONS below), a player's id and the clock. */
import * as THREE from './vendor/three-0.160.0.module.min.js';
import { putOn, dyeOf, needs, cutAhead, marked, hang } from './characters3d-own.js?v=37';
import { Coat, HAIR } from './characters3d-fur.js?v=10';

/* How much room somebody takes up, asked once for each, so that nobody is drawn who is out of the picture. three.js moves every one of their thousands of points by its bones for it, a stop of
   a tenth of a second for everybody who came (2 Jan 2027). Every ninth point and a hand's breadth more round it says the same */
{ const mid = new THREE.Vector3(), v = new THREE.Vector3(), box = new THREE.Box3(); THREE.SkinnedMesh.prototype.computeBoundingSphere = function () {
  const P = this.geometry.attributes.position, n = P.count, d = n > 900 ? 9 : 1, L = []; if (this.boundingSphere === null) this.boundingSphere = new THREE.Sphere(); box.makeEmpty();
  for (let i = 0; i < n; i += d) { this.getVertexPosition(i, v); L.push(v.x, v.y, v.z); box.expandByPoint(v); } box.getCenter(mid); let r = 0; for (let i = 0; i < L.length; i += 3) r = Math.max(r, (L[i] - mid.x) ** 2 + (L[i + 1] - mid.y) ** 2 + (L[i + 2] - mid.z) ** 2);
  this.boundingSphere.center.copy(mid); this.boundingSphere.radius = Math.sqrt(r) * (d > 1 ? 1.12 : 1); }; }

export const CHARACTER_IDS = ['finn', 'wommy', 'lumi', 'koki', 'koda', 'paddy', 'kiki', 'roo', 'wally', 'maggie'];
/* the site's avatar ids */
export const AVATAR_TO_CHARACTER = { dolphin: 'finn', wombat: 'wommy', turtle: 'lumi', cockatoo: 'koki', koala: 'koda', platypus: 'paddy', kookaburra: 'kiki', kangaroo: 'roo', wallaby: 'wally', magpie: 'maggie' };

const HP = Math.PI / 2, TAU = Math.PI * 2;
const clamp = (x, a, b) => Math.min(b, Math.max(a, x)), _sq = new THREE.Quaternion(), _sz = new THREE.Vector3(0, 0, 1);
const mix = (a, b, t) => a + (b - a) * t;
/* how much of a look is left for something at the angle a from straight ahead: all of it to the sides, nothing behind, and no step anywhere (.02 rad more is never a jump) */
const ahead = a => { const u = clamp((2.9 - Math.abs(a)) / .75, 0, 1); return u * u * (3 - 2 * u); };
/* o[n] goes to `to` like a head on a neck: off gently, there gently, the same at any number of pictures a second */
const eased = (o, n, to, dt) => { const w = 9, v = 'v' + n, d = (o[n] || 0) - to, s = ((o[v] || 0) + w * d) * dt, q = Math.exp(-w * dt); o[v] = ((o[v] || 0) - w * s) * q; o[n] = to + (d + s) * q; };
/* the angle to somebody, for a body that turns after them: whoever goes round behind is followed on the same side until they are well past the back, never left and right in turn */
export const follow = (a, was) => Math.abs(a) > 2.5 && was && a * was < 0 ? Math.sign(was) * Math.PI : a;
const V = (x, y, z) => new THREE.Vector3(x, y, z);

/* ---------- faces ----------
   lid: 0 open, 1 closed. low: lower lid pushed up. arc: shape of the closed eye (+ calm, - laughing).
   up/tilt: eyebrow height and angle (+ tilt worried, - tilt determined). upR/tiltR: extra on the right brow only.
   gx/gy: where the eyes look. curve: smile. open: mouth. wide: mouth width. o: round mouth. skew: crooked mouth.
   jaw: beak or bill opening. spark: extra light in the eyes. hx/hy/hz: head nod, turn, tilt. */
const FACE0 = { lid: 0, low: 0, arc: .3, shift: 0, teeth: 0, up: 0, tilt: 0, upR: 0, tiltR: 0, gx: 0, gy: 0, big: 0, curve: 1, open: 0, wide: 1, o: 0, skew: 0, jaw: 0, spark: 0, blush: 1, hx: 0, hy: 0, hz: 0 };
export const EXPRESSIONS = {
  /* the calm face on the front view of every sheet */
  smile: { teeth: 1 },
  /* the six on the sheets */
  happy: { curve: .8, open: .8, wide: .84, jaw: .5, up: .35, teeth: 1 },
  excited: { curve: .8, open: 1, wide: .86, jaw: .85, up: .6, big: .05, spark: 1, teeth: 1 },
  laughing: { lid: 1, arc: -.42, shift: -.12, curve: .85, open: 1, wide: .9, jaw: .9, up: .45, hx: -.05, teeth: 1 },
  surprised: { up: .75, o: 1, jaw: .55, big: .07, curve: .2, wide: .6 },
  curious: { up: .25, tilt: -.05, upR: -.65, tiltR: -.35, gx: .45, gy: .75, curve: -.45, wide: .38, skew: .22, hz: .13, hx: -.05 },
  prayerful: { lid: 1, arc: .42, shift: -.28, up: .12, curve: .85, wide: .66, hx: .10 },
  /* more that the games need, in the same style */
  worried: { up: .30, tilt: .62, curve: -.45, wide: .55, gy: -.10, big: .02, hx: .04, blush: .8 },
  determined: { up: -.10, tilt: -.22, curve: .85, wide: .8, low: .12, hx: .03 },
  cheering: { up: .30, tilt: -.12, teeth: 1, curve: .8, open: 1, wide: .85, jaw: .85 },
  sad: { up: .15, tilt: .70, curve: -.7, wide: .6, lid: .22, gy: -.45, hx: .16, blush: .7 },
  thinking: { up: .15, upR: .3, gx: -.45, gy: .5, curve: .1, wide: .5, hz: -.08, hx: -.06 },
  focused: { up: .05, tilt: -.05, lid: .06, low: .08, curve: .6, wide: .75 },
  proud: { lid: 1, arc: -.38, shift: -.12, teeth: 1, curve: 1.15, wide: 1, up: .3, hx: -.10 },
  /* lips at the water, eyes half shut; and swallowing it, eyes shut and content */
  drinking: { lid: .45, low: .12, up: .15, curve: .3, wide: .42, o: .5 }, swallow: { lid: 1, arc: -.36, shift: -.12, curve: .7, wide: .55, up: .3 },
  oops: { lid: 0, up: .45, tilt: .5, curve: -.15, wide: .75, low: .18, gx: .35, skew: .15 }
};

/* ---------- body ----------
   Arm directions are for the character's left arm (x outwards, y up, z forwards); the right arm mirrors them.
   a: upper arm, f: forearm, palm: turn of the hand, curl: fingers closed 0..1, point: only the first finger straight.
   thumb: where the thumb points while the hand is held up (up and in unless a pose says otherwise): a thumb that
   hangs under a closed hand reads as a thumbs down, and nobody in these games does that (check-v22760).
   clap: both palms meet in front of the chest, again and again. fan: how far wings open. leg: legs swung forward (radians). y: body height change. lean/turn/roll: whole body. */
const HANG = { a: null, f: null, palm: 0, curl: .12, thumb: [-.6, .8, -.1] }; // null: hanging just as the sheet draws it
/* arms at rest are easy, never at attention: a little away from the body and a little forward, the fingers loose (Koda and Lumi hang so as drawn) */
const IDLE = { wommy: { a: [.64, -.77, -.01], f: [.57, -.81, .15], curl: .3 },
  wally: { a: [.34, -.90, .10], f: [-.16, -.62, .77], curl: .35 },
  quokka: { a: [.30, -.66, .72], f: [-.44, .14, .95], curl: .45 } }; for (const k of ['possum', 'bilby', 'numbat', 'quoll', 'glider']) IDLE[k] = IDLE.quokka; // a wallaby carries its short arms in front of the chest, the paws hanging
const P0 = { L: HANG, R: HANG, point: 0, fan: 0, legL: 0, legR: 0, knee: 0, y: 0, lean: 0, turn: 0, roll: 0, chest: 0, sit: 0, tail: 0, clap: 0 };
export const POSES = {
  stand: {},
  sit: { sit: 1, L: { a: [.25, -.9, .35], f: [-.15, -.55, .8], curl: .25 }, R: { a: [.25, -.9, .35], f: [-.15, -.55, .8], curl: .25 } },
  throne: { sit: 1, chest: -.04, L: { a: [.70, -.71, .10], f: [.30, -.42, .86], curl: .45 }, R: { a: [.70, -.71, .10], f: [.30, -.42, .86], curl: .45 } }, // on the throne, a hand on each arm (throne3d.js)
  talk: { L: { a: [.45, -.85, .25], f: [.35, -.05, .95], palm: 1.2, curl: .1, thumb: [.3, 1, 0] }, R: { a: [.40, -.90, .12], f: [.12, -.72, .68], curl: .2 }, fan: .2, anim: 'talk' },
  wave: { R: { a: [.92, .05, .22], f: [.50, .85, .16], palm: 0, curl: 0 }, fan: 1, only: 'R', anim: 'wave' },
  point: { L: { a: [.86, -.28, .42], f: [.90, .10, .42], curl: 1 }, R: { a: [.45, -.72, .52], f: [-.55, -.10, .83], curl: .1 }, point: 1, fan: .8, only: 'L', anim: 'point' },
  present: { L: { a: [.85, -.35, .35], f: [.85, .12, .35], palm: 1.5, curl: 0, thumb: [0, 1, -.35] }, R: { a: [.35, -.85, .35], f: [-.7, -.2, .7], curl: .1 }, fan: .8, only: 'L' },
  cheer: { L: { a: [.7, -.4, .35], f: [.12, .95, .3], curl: 1 }, R: { a: [.7, -.4, .35], f: [.12, .95, .3], curl: 1 }, fan: .9, up: 1, anim: 'cheer' },
  jump: { L: { a: [.75, .6, .15], f: [.6, .8, .1], curl: 0 }, R: { a: [.75, .6, .15], f: [.6, .8, .1], curl: 0 }, fan: 1, legL: .5, legR: -.35, anim: 'jump' },
  think: { L: { a: [.42, -.52, .74], f: [-.40, .72, .56], curl: .7 }, R: { a: [.45, -.70, .55], f: [-.72, -.02, .70], curl: .3 }, fan: 0 },
  pray: { L: { a: [.45, -.55, .71], f: [-.66, .42, .62], palm: 0, curl: .1 }, R: { a: [.45, -.55, .71], f: [-.66, .42, .62], palm: 0, curl: .1 }, fan: 0 },
  clap: { L: { a: [.45, -.55, .71], f: [-.60, .30, .74], curl: 0 }, R: { a: [.45, -.55, .71], f: [-.60, .30, .74], curl: 0 }, fan: 0, clap: 1, anim: 'clap' },
  drive: { L: { a: [.25, -.55, .8], f: [-.1, -.05, 1], curl: .6 }, R: { a: [.25, -.55, .8], f: [-.1, -.05, 1], curl: .6 }, sit: 1, fan: .25 },
  /* on a hang glider: flat out, both hands on the bar; on a board: sideways, arms out */
  fly: { L: { a: [.34, .10, .94], f: [.06, .30, .95], curl: .8 }, R: { a: [.34, .10, .94], f: [.06, .30, .95], curl: .8 }, fan: .25 },
  /* a bird in the air by itself: wings spread, all its feathers open (ride3d.js, beats) */
  soar: { L: { a: [.98, .06, .10], f: [.97, .10, .12], curl: 0 }, R: { a: [.98, .06, .10], f: [.97, .10, .12], curl: 0 }, fan: 1 },
  board: { L: { a: [.93, -.22, .28], f: [.86, .30, .40], curl: .1 }, R: { a: [.93, -.30, .20], f: [.90, .12, .40], curl: .1 }, fan: .8, knee: .9, chest: .22 },
  /* two on one board (ride-two.js): the arm between them stays low, so nobody's hand is in the other */
  boardA: { L: { a: [.56, -.82, .02], f: [.52, -.70, .48], curl: .2 }, R: { a: [.93, -.30, .20], f: [.90, .12, .40], curl: .1 }, fan: .3, knee: .9, chest: .22 },
  boardB: { L: { a: [.93, -.22, .28], f: [.86, .30, .40], curl: .1 }, R: { a: [.60, -.74, .06], f: [.58, -.52, .56], curl: .2 }, fan: .3, knee: .9, chest: .22 },
  shrug: { L: { a: [.6, -.75, .2], f: [.8, .25, .5], palm: 1.4, curl: 0, thumb: [0, 1, -.45] }, R: { a: [.6, -.75, .2], f: [.8, .25, .5], palm: 1.4, curl: 0, thumb: [0, 1, -.45] }, fan: .5 },
  /* drinking, for whoever has no paws to lay on the rim (together-moves.js, drink): wings folded back out of the water, flippers wide */
  drinkBeak: { L: { a: [.50, -.80, -.34], f: [.34, -.90, -.26], curl: 0 }, R: { a: [.50, -.80, -.34], f: [.34, -.90, -.26], curl: 0 }, fan: .1 },
  drinkFin: { L: { a: [.86, -.42, -.10], f: [.90, -.30, .10], curl: 0 }, R: { a: [.86, -.42, -.10], f: [.90, -.30, .10], curl: 0 }, fan: 0 },
  droop: { L: { a: [.30, -1, .14], f: [.12, -1, .18] }, R: { a: [.30, -1, .14], f: [.12, -1, .18] }, chest: .14, fan: 0 }
};

/* wings and fins reach differently from arms */
const UP = { a: [.72, .70, .12], f: [.66, .75, .12], curl: 0 }, OUT = { a: [.96, .10, .28], f: [.94, .16, .30], curl: 0 }, FRONT = { a: [.42, -.62, .66], f: [-.50, .45, .74], curl: 0 };
export const KIND_POSES = {
  wings: { throne: { L: { a: [.55, -.80, .05], f: [.22, -.86, .40], curl: .2 }, R: { a: [.55, -.80, .05], f: [.22, -.86, .40], curl: .2 } }, wave: { R: UP }, cheer: { L: UP, R: UP }, jump: { L: UP, R: UP }, point: { L: { a: [.70, -.05, .71], f: [.60, .05, .80] }, R: HANG }, present: { L: OUT, R: HANG }, talk: { L: { a: [.75, -.55, .35], f: [.78, -.35, .5] }, R: HANG }, think: { L: { a: [.40, -.66, .64], f: [-.45, .30, .84] }, R: HANG, fan: 0 }, pray: { L: FRONT, R: FRONT, fan: 0 }, clap: { L: FRONT, R: FRONT, fan: 0 }, shrug: { L: { a: [.85, -.40, .35], f: [.9, -.1, .4] }, R: { a: [.85, -.40, .35], f: [.9, -.1, .4] }, fan: .7 }, sit: { sit: 1, L: HANG, R: HANG }, drive: { sit: 1, L: { a: [.30, -.40, .85], f: [-.1, -.05, 1] }, R: { a: [.30, -.40, .85], f: [-.1, -.05, 1] }, fan: .2 }, droop: { L: HANG, R: HANG } },
  fins: { clap: { L: { a: [.50, -.60, .62], f: [-.55, .10, .83] }, R: { a: [.50, -.60, .62], f: [-.55, .10, .83] } }, think: { L: { a: [.55, -.45, .70], f: [-.35, .45, .82] }, R: HANG }, pray: { L: { a: [.50, -.60, .62], f: [-.55, .10, .83] }, R: { a: [.50, -.60, .62], f: [-.55, .10, .83] } }, sit: { sit: 1, L: HANG, R: HANG }, droop: { L: HANG, R: HANG } }
};

/* wings clap in their own way: flat sides facing, tips together in front, below the face, the lighter feathers in sight */
const beat = palm => { const q = { a: [.05, -.30, .95], f: [-.85, .02, .52], palm, curl: 0 }; return { clap: { L: q, R: q, fan: 0 } }; };
export const OWN_POSES = { koki: beat(.9), kiki: beat(-1.2), maggie: beat(.95), /* a kangaroo's hind legs leave the ground as one */ roo: { jump: { legL: .5, legR: .5 } }, wally: { jump: { legL: .5, legR: .5 }, droop: { L: { a: [.36, -.92, .16], f: [.02, -.86, .52] }, R: { a: [.36, -.92, .16], f: [.02, -.86, .52] } } } }; // Wally's paws hang in front of his broad thighs, not in them

/* where the wrists are when the palms meet, from the body's own middle: half a hand's thickness to the side, up, ahead (and how much wider than the others they open) */
const CLAP = { wommy: [.066, .94, .48], lumi: [.066, .95, .48], koda: [.052, .90, .46], paddy: [.112, .97, .54], roo: [.050, .95, .42], wally: [.043, .72, .42], finn: [.054, .87, .42], koki: [.135, .46, .38, 1.3], kiki: [.185, .84, .69, 2.4], maggie: [.42, .70, .66, 1.3] };
const TIPS = { finn: [-.75, .45, .50] }; // which way a fin points then

/* ---------- which moment shows which face ----------
   The one shared list. Games send the public moment; every game shows the same face for it.
   Only moments that everybody in the room can already see belong here. */
export const REACTIONS = {
  idle: { face: 'smile' },
  join: { face: 'happy', pose: 'wave', hold: 2.2 },
  ready: { face: 'determined', hold: 1.6 },
  countdown: { face: 'focused' },
  go: { face: 'excited', hold: 1.4 },
  typing: { face: 'focused' },
  wordRight: { face: 'happy', hold: .7 },
  wordWrong: { face: 'oops', hold: 1.1 },
  streak: { face: 'excited', hold: 1.6 },
  streakLost: { face: 'surprised', hold: 1.2 },
  overtake: { face: 'excited', hold: 1.4 },
  overtaken: { face: 'surprised', hold: 1.2, then: 'determined', thenHold: 1.6 },
  fallingBehind: { face: 'worried', hold: 1.8 },
  lastTenSeconds: { face: 'determined' },
  finish: { face: 'cheering', pose: 'cheer', hold: 2.6 },
  win: { face: 'laughing', pose: 'cheer' },
  lose: { face: 'smile', pose: 'stand' },
  verseSealed: { face: 'proud', hold: 2 },
  achievement: { face: 'excited', pose: 'jump', hold: 2.2 },
  reading: { face: 'focused' },
  thinking: { face: 'thinking', pose: 'think' },
  praying: { face: 'prayerful', pose: 'pray' },
  chat: { face: 'happy', hold: 1.2 },
  laugh: { face: 'laughing', hold: 1.8 },
  /* Impostor: only what the whole room sees */
  writingClue: { face: 'thinking' },
  clueShown: { face: 'curious', hold: 2 },
  speaking: { face: 'happy', pose: 'talk' },
  listening: { face: 'curious' },
  castVote: { face: 'determined', pose: 'point', hold: 2 },
  accused: { face: 'worried', hold: 2.6 },
  mostVotes: { face: 'worried', pose: 'shrug' },
  cleared: { face: 'happy', hold: 2 },
  reveal: { face: 'surprised', hold: 2 },
  night: { face: 'prayerful' }, // everybody's eyes are closed, with no exception
  morning: { face: 'smile' },
  silenced: { face: 'oops', pose: 'shrug', hold: 2.4 },
  votedOut: { face: 'sad', pose: 'droop' },
  away: { face: 'smile', pose: 'stand' }
};

/* ---------- files ---------- */
const BASE = new URL('./characters3d/', import.meta.url).href;
const version = '?v=15'; // raise this number whenever a file in characters3d/ changes
/* files are stored squeezed (.glb.gz); a browser that can't unsqueeze them takes the plain one */
const SQUEEZED = typeof DecompressionStream === 'function';
function bytes(key) {
  const plain = () => fetch(BASE + key + '.glb' + version).then(r => { if (!r.ok) throw new Error('character file missing: ' + key); return r.arrayBuffer(); });
  if (!SQUEEZED) return plain();
  return fetch(BASE + key + '.glb.gz' + version).then(async r => {
    if (!r.ok) throw 0; const b = await r.arrayBuffer(), h = new Uint8Array(b, 0, 4);
    return h[0] === 0x67 && h[1] === 0x6c ? b : new Response(new Blob([b]).stream().pipeThrough(new DecompressionStream('gzip'))).arrayBuffer();
  }).catch(plain);
}
/* only brings the files into the browser's own store, without making anything
   from them: safe while somebody types. The podium asks for its larger models so. */
/* the same for what people wear: looks as they stand beside a seat */
export const bring = (looks, light) => Promise.all((looks || []).filter(Boolean).flatMap(l => { const m = /^s-([a-z]+)-/.exec(l.skin || ''), id = m && AVATAR_TO_CHARACTER[m[1]], s = id && skinOf(id, l); return [needs(l, light), s ? fetch(skinFile(id, s, light)).then(r => r.blob()) : null]; })).then(() => true, () => false);
export function prefetch(id, light) {
  const key = (CHARACTER_IDS.includes(id) ? id : AVATAR_TO_CHARACTER[id] || 'finn') + (light ? '-lite' : ''), get = u => fetch(BASE + key + u + version).then(r => r.arrayBuffer());
  return Promise.all([get(SQUEEZED ? '.glb.gz' : '.glb'), get('.webp')]).then(() => true, () => false);
}
/* v2.667.0: another skin colour (shells.js, SKINS; look.skin 's-koala-frost'): the same figure with another picture, fetched only when somebody has chosen it.
   What isn't in the picture: the brows, the line of the mouth, and the lashes, which on a dark skin turn light as the eye closes (shut) */
const SKINS = {
  finn: { mist: { brow: '#7a92bd' }, deep: { brow: '#a9c6f2', shut: '#b9d2f6' }, river: { brow: '#8d4a68' }, panda: { brow: '#b9c6dc', shut: '#c3cfe2' }, sunset: { brow: '#7a2f74' } },
  wommy: { sand: { brow: '#94683f' }, burrow: { brow: '#c9a48c', line: '#1d0f0c', shut: '#d3ae96' }, opal: { brow: '#4a5fae' }, berry: { brow: '#232867' }, melon: { brow: '#17492a' } },
  lumi: { glass: { brow: '#5b7d74' }, kelp: { brow: '#c9e6a0', shut: '#d3ecae' }, stars: { brow: '#b6d2fb', shut: '#c6dcfc' }, paint: { brow: '#ffe27a', shut: '#ffe27a' }, coral: { brow: '#5b2f96' } },
  koki: { snow: { brow: '#77788a' }, midnight: { brow: '#d5d2e2', shut: '#dddae8' }, galah: { brow: '#7c2f48' }, camp: { brow: '#5c1710' }, sherbet: { brow: '#5a5a8c' } },
  koda: { frost: { brow: '#8d95a8' }, storm: { brow: '#c6cee0', shut: '#ccd4e4' }, gum: { brow: '#41603a' }, candy: { brow: '#9a4f8c' }, mango: { brow: '#9c4418' } },
  paddy: { stone: { brow: '#66717e' }, pool: { brow: '#c2b0a8', shut: '#cbb9b0' }, glow: { brow: '#a9f7e6', shut: '#a9f7e6' }, koi: { brow: '#5a4a4c' }, rasp: { brow: '#5a0f30' } },
  kiki: { honey: { brow: '#b08f6c' }, wood: { brow: '#e6cdb8', lash: '#0d0a09', shut: '#ecd6c4' }, wing: { brow: '#8f7352' }, maple: { brow: '#d9d4d0', shut: '#e4e0dc' }, grape: { brow: '#7a55ac' } },
  roo: { moon: { brow: '#a98d74' }, dusk: { brow: '#e0b094', line: '#1f1210', shut: '#dab69c' }, flyer: { brow: '#3c5478' }, mint: { brow: '#4f2b1d' }, bolt: { brow: '#1f1760' } },
  wally: { wheat: { brow: '#a37a3e' }, ember: { brow: '#e0a27c', line: '#1b1012', shut: '#f0b48e' }, climb: { brow: '#54463f' }, jaca: { brow: '#46306e' }, spr: { brow: '#9c4468' } },
  maggie: { first: { brow: '#7f889c' }, ink: { brow: '#bfeae0', shut: '#d2f2ea' }, kka: { brow: '#b4c6ea', shut: '#c9d6f2' }, jumper: { brow: '#26407f' }, plum: { brow: '#8f2d5c' } } };
export function skinOf(id, look) { const m = /^s-([a-z]+)-([a-z]+)$/.exec(look && look.skin || ''); return m && AVATAR_TO_CHARACTER[m[1]] === id && SKINS[id][m[2]] ? m[2] : ''; }
const skins = new Map();
function skinFile(id, skin, light) { return BASE + 'skin/' + id + '-' + skin + (light ? '-lite' : '') + '.webp' + version; }
function fetchSkin(id, skin, light) {
  const key = skinFile(id, skin, light); let e = skins.get(key);
  if (!e) { e = { users: 0, key }; e.ready = new THREE.TextureLoader().loadAsync(key).then(t => { t.flipY = false; t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 4; return e.tex = t; }); e.ready.catch(() => skins.delete(key)); skins.set(key, e); }
  return e;
}
const cache = new Map();
const TYPES = { 5120: Int8Array, 5121: Uint8Array, 5122: Int16Array, 5123: Uint16Array, 5125: Uint32Array, 5126: Float32Array };
function parse(buf) {
  const dv = new DataView(buf), jl = dv.getUint32(12, true), g = JSON.parse(new TextDecoder().decode(new Uint8Array(buf, 20, jl))), bin = 28 + jl;
  const attr = i => {
    const a = g.accessors[i], b = g.bufferViews[a.bufferView], T = TYPES[a.componentType], n = { SCALAR: 1, VEC2: 2, VEC3: 3, VEC4: 4, MAT4: 16 }[a.type], st = b.byteStride ? b.byteStride / T.BYTES_PER_ELEMENT : n;
    const arr = new T(buf, bin + b.byteOffset, a.count * st);
    return st === n ? new THREE.BufferAttribute(arr, n, !!a.normalized) : new THREE.InterleavedBufferAttribute(new THREE.InterleavedBuffer(arr, st), n, 0, !!a.normalized);
  };
  const p = g.meshes[0].primitives[0], geo = new THREE.BufferGeometry();
  for (const [k, n] of [['POSITION', 'position'], ['NORMAL', 'normal'], ['TEXCOORD_0', 'uv'], ['JOINTS_0', 'skinIndex'], ['WEIGHTS_0', 'skinWeight'], ['_MASK', 'cmask']]) geo.setAttribute(n, attr(p.attributes[k]));
  geo.setIndex(attr(p.indices));
  const im = attr(g.skins[0].inverseBindMatrices).array, inv = g.skins[0].joints.map((_, i) => new THREE.Matrix4().fromArray(im, i * 16));
  geo.boundingSphere = new THREE.Sphere(V(0, .45, 0), .85); // stored positions are 1/2.2 of real size
  const nodes = g.nodes, joints = g.skins[0].joints; knees(nodes, joints, inv); shins(geo, joints.map(j => nodes[j].name), n => at0(nodes, joints, n)); return { geo, inv, nodes, joints, info: g.extras };
}
/* knees (the owner, 29 Dec 2026: "When using skateboard or hoverboard, knees have to be bent"). The models have one bone from the hip to the ankle, so a leg could only grow shorter. Each leg gets a second
   one here, from its middle down (leg2L, leg2R), and what is cloth or fur on the lower half follows it. While it isn't turned nothing looks any different */
function at0(nodes, joints, name) { const v = [0, 0, 0]; let i = joints.find(j => nodes[j].name === name); if (i === undefined) return null; while (i !== undefined) { nodes[i].translation.forEach((x, k) => { v[k] += x; }); const c = i; i = joints.find(j => (nodes[j].children || []).includes(c)); } return v; }
function knees(nodes, joints, inv) {
  for (const s of ['L', 'R']) { const l = joints.findIndex(j => nodes[j].name === 'leg' + s), f = joints.find(j => nodes[j].name === 'foot' + s); if (l < 0 || f === undefined) continue; const h = nodes[f].translation.map(x => x / 2);
    nodes.push({ name: 'leg2' + s, translation: h, children: [] }); (nodes[joints[l]].children = nodes[joints[l]].children || []).push(nodes.length - 1); joints.push(nodes.length - 1); inv.push(new THREE.Matrix4().makeTranslation(-h[0], -h[1], -h[2]).multiply(inv[l])); }
}
const halved = new WeakSet();
/* names: the bones in their order; at(name): where a bone rests. Works for the body and for whatever is worn on it */
function shins(g, names, at) {
  const I0 = g.attributes.skinIndex, W0 = g.attributes.skinWeight; if (!I0 || halved.has(W0)) return g; const N = I0.count, I = new Uint8Array(N * 4), W = new Float32Array(N * 4), P = g.attributes.position; let any = false; for (let i = 0; i < N; i++) for (let k = 0; k < 4; k++) { I[i * 4 + k] = I0.getComponent(i, k); W[i * 4 + k] = W0.getComponent(i, k); }
  for (const s of ['L', 'R']) { const l = names.indexOf('leg' + s), n = names.indexOf('leg2' + s); if (n < 0) continue; const a = at('leg' + s), b = at('foot' + s), d = b.map((x, k) => x - a[k]), q = d.reduce((v, x) => v + x * x, 0);
    for (let i = 0; i < N; i++) { let k = -1; for (let j = 0; j < 4; j++) if (I[i * 4 + j] === l && W[i * 4 + j] > .004) k = j; if (k < 0) continue; const t = THREE.MathUtils.smoothstep(((P.getX(i) * 2.2 - a[0]) * d[0] + (P.getY(i) * 2.2 - a[1]) * d[1] + (P.getZ(i) * 2.2 - a[2]) * d[2]) / q, .12, .88); if (t < .004) continue; any = true; const w = W[i * 4 + k]; if (t > .996) { I[i * 4 + k] = n; continue; }
      let m = -1; for (let j = 0; j < 4; j++) if (j !== k && (m < 0 || W[i * 4 + j] < W[i * 4 + m])) m = j; const lost = W[i * 4 + m]; if (lost > Math.min(t, 1 - t) * w) { if (t > .5) I[i * 4 + k] = n; continue; } /* all four places are taken by more */ const sum = w + lost; W[i * 4 + k] = sum * (1 - t); W[i * 4 + m] = sum * t; I[i * 4 + m] = n; } }
  if (!any) { halved.add(W0); return g; } g.setAttribute('skinIndex', new THREE.BufferAttribute(I, 4)); g.setAttribute('skinWeight', new THREE.BufferAttribute(W, 4)); halved.add(g.attributes.skinWeight); return g;
}
function fetchModel(id, light) {
  const key = id + (light ? '-lite' : '');
  let e = cache.get(key);
  if (!e) {
    e = { users: 0 };
    e.ready = Promise.all([
      bytes(key).then(parse),
      new THREE.TextureLoader().loadAsync(BASE + key + '.webp' + version)
    ]).then(([m, tex]) => {
      tex.flipY = false; tex.colorSpace = THREE.SRGBColorSpace; tex.anisotropy = 4; e.tex = tex; e.geo = m.geo;
      return Object.assign(m, { tex });
    });
    e.ready.catch(() => cache.delete(key));
    cache.set(key, e);
  }
  return e;
}

/* ---------- look: skin, eyes, brows and mouth in one material ---------- */
const FACE_GLSL = /* glsl */`
uniform vec4 uEye, uIris, uGlint, uLidL, uLidR, uBrow, uBrowL, uBrowR, uMouth, uMouthB, uMouthC;
uniform vec3 uGaze, uIrisC, uIrisLow, uTeeth, uLash, uShut, uBrowC, uLine, uInner, uTongue, uRim;
uniform float uFaceZ, uHasMouth, uSpark, uPhil; uniform vec4 uDye, uDyeH; uniform vec4 uPress[4];
varying vec3 vRest; varying vec4 vMask; varying float vPiece;
float cGloss = 0.;
/* how wide one dot of the screen is on the face: asked once, before any if. A chip may answer anything to fwidth() where four
   neighbouring dots don't take the same way through an if: dotted lines on foreheads (seen Dec 26) */
float gDot = 1.;
float aa(float d) { return clamp(.5 - d / gDot, 0., 1.); }
/* the piece that is part of the skin (leaf, flower, scarf) in another colour: its light and dark stay.
   uDyeH: its hue, how far around it, the least colour it has, how bright it is */
vec3 dyed(vec3 c) {
  if (uDye.w < .5) return c;
  if (uDye.w > 1.5) return mix(c, min(uDye.rgb * dot(c, vec3(.3, .55, .15)) / uDyeH.w, vec3(1.)), step(.5, vPiece));      /* on another skin the piece is known by its shape, not by its hue: a green leaf on a melon */
  float hi = max(c.r, max(c.g, c.b)), lo = min(c.r, min(c.g, c.b)), d = hi - lo + 1e-5, s = d / (hi + 1e-5);
  float h = hi == c.r ? (c.g - c.b) / d : hi == c.g ? 2. + (c.b - c.r) / d : 4. + (c.r - c.g) / d; h = abs(mod(h - uDyeH.x + 3., 6.) - 3.);
  float k = smoothstep(uDyeH.y, uDyeH.y * .7, h) * smoothstep(uDyeH.z, uDyeH.z + .12, s);
  return mix(c, min(uDye.rgb * dot(c, vec3(.3, .55, .15)) / uDyeH.w, vec3(1.)), k);
}
/* the soft shade on fur where something small is pressed into it: a flower at the root of an ear (press in characters3d-own.js) */
vec3 pressed(vec3 c) { float k = 0.; for (int i = 0; i < 4; i++) if (uPress[i].w > 0.) k = max(k, exp(-max(length(vRest - uPress[i].xyz) - uPress[i].w, 0.) * 15.)); return c * mix(vec3(1.), vec3(.36, .27, .24), k); }
vec3 drawFace(vec3 base) {
  gDot = max(.6 * (fwidth(vRest.x) + fwidth(vRest.y)), 1e-5);
  if (vMask.r < .5 || vRest.z < uFaceZ) return base;
  vec3 c = base; float sg = vRest.x < 0. ? -1. : 1.;
  vec2 p = vec2(abs(vRest.x), vRest.y);
  /* eye */
  vec2 q = p - uEye.xy, e = q / (uEye.zw * (1. + uGaze.z)); float r = length(e), y = e.y;
  vec4 L = sg > 0. ? uLidL : uLidR;
  if (r < 1.5) {
    float cv = L.z * (e.x * e.x * 1.1 - .45) + L.w;
    float yu = mix(1.25, cv, L.x), yl = mix(-1.25, max(cv, -.9), max(L.y * .55, smoothstep(.72, 1., L.x)));
    float er = (uEye.z + uEye.w) * .5, in_ = aa((r - 1.) * er) * aa((y - yu) * er) * aa((yl - y) * er);
    float shut = smoothstep(.8, 1., L.x);
    /* white, iris, pupil, glints */
    vec3 w = mix(vec3(1., .985, .975), vec3(.66, .61, .62), smoothstep(.45, 1.05, y + .25 * r) * .40) * mix(1., .90, smoothstep(.76, 1., r));
    vec2 ic = vec2(uIris.y + uGaze.x * sg, uIris.z + uGaze.y), i = (q - ic) / vec2(1., uGlint.w); float ir = length(i) / uIris.x;
    vec3 k = mix(uIrisC, uIrisLow, smoothstep(.15, -1., i.y / uIris.x)); k = mix(k, uIrisC * .22, smoothstep(.86, 1., ir));
    k = mix(k, vec3(.004), 1. - smoothstep(uIris.w - .10, uIris.w + .04, ir));
    w = mix(w, k, aa((ir - 1.) * uIris.x));
    float g = aa(length(i - vec2(-uGlint.x, uGlint.y)) - uGlint.z * (1. + .25 * uSpark));
    g = max(g, uSpark * .9 * aa(length(i - vec2(uGlint.x * .9 - uGlint.z * .5, -uGlint.y * .95)) - uGlint.z * mix(.26, .52, uSpark)));
    g = max(g, uSpark * aa(length(i - vec2(uGlint.x * .75, uGlint.y * .55)) - uGlint.z * .33));
    w = mix(w, vec3(1.), g);
    /* soft socket shadow on the skin around the eye */
    c *= 1. - .20 * (1. - shut) * smoothstep(1.32, 1., r) * step(1., r);
    /* lids stay in the skin's own colour, a touch darker near the lash */
    float lidShade = (1. - in_) * aa((r - 1.) * er) * L.x * (1. - shut); c *= 1. - .10 * lidShade;
    c = mix(c, w, in_); cGloss = in_;
    /* lashes: a ring that thickens at the top while open, one clean stroke when closed */
    float th = mix(.025, .100, smoothstep(-.35, .75, y + .10 * e.x)) + .05 * smoothstep(.35, 1., e.x) * smoothstep(-.1, .6, y);
    float ring = aa((r - 1. - th) * er) * (1. - aa((r - .985) * er)) * aa((y - yu - .06) * er) * aa((yl - y) * er) * smoothstep(-.75, -.1, y);
    float sl = 2.3 * L.z * e.x, st = (abs(y - yu) / sqrt(1. + sl * sl) - mix(.085, .180, shut) * (1. - .55 * e.x * e.x * step(e.x, 0.))) * er;
    float lid = aa(st) * smoothstep(1.16, 1.04, abs(e.x)) * smoothstep(.03, .12, L.x);
    lid *= mix(aa((r - 1.10) * er), 1., shut);
    if (shut > 0.) { vec2 fl = e - vec2(1.04, L.z * .74 + L.w + .05); fl = vec2(fl.x * .8 + fl.y * .6, -fl.x * .6 + fl.y * .8); lid = max(lid, shut * aa((length(fl / vec2(1.6, .55)) - .10) * er)); }
    c = mix(c, mix(uLash, uShut, shut), max(ring * (1. - shut), lid));
  }
  /* brow */
  vec4 B = sg > 0. ? uBrowL : uBrowR;
  vec2 b = p - uBrow.xy - vec2(0., B.x); float an = B.y, ca = cos(an), sa = sin(an); b = vec2(ca * b.x + sa * b.y, -sa * b.x + ca * b.y);
  float u = b.x / uBrow.z; if (abs(u) < 1.2 && B.w > .0005) {
    float bt = B.w * (1. - .55 * u * u) * mix(1.12, .8, u * .5 + .5) * sqrt(max(0., 1. - pow(abs(u), 5.))), bd = abs(b.y + B.z * u * u) / sqrt(1. + pow(2. * B.z * u / uBrow.z, 2.));
    c = mix(c, uBrowC, aa(max(bd - bt, (abs(u) - 1.) * uBrow.z)));
  }
  /* mouth */
  if (uHasMouth > .5) {
    vec2 m = vec2(vRest.x, vRest.y - uMouth.x); float W = uMouth.y, t = uMouthB.x; u = m.x / W; m.y -= uMouthB.z * W * u;
    float au = min(abs(u), 1.), yu = uMouth.z * u * u - uMouth.w * sin(3.14159 * au), hgt = uMouthB.y * pow(max(0., 1. - u * u), .62), yl = yu - hgt;
    if (abs(u) < 1.35 && m.y < .2 && m.y > -.4) {
      float ins = aa(m.y - yu) * aa(yl - m.y) * aa((abs(u) - 1.) * W) * smoothstep(.004, .012, uMouthB.y);
      float dep = clamp((yu - m.y) / max(hgt, .001), 0., 1.);
      vec3 mc = mix(uInner * .32, uInner, smoothstep(0., .75, dep));
      vec2 tg = vec2(m.x / (W * .60), (m.y - (yl + uMouthB.y * .16)) / (uMouthB.y * .42 + .001));
      float to = aa((length(tg) - 1.) * uMouthB.y * .3); mc = mix(mc, uTongue * (1. - .22 * smoothstep(.12, 0., abs(tg.x)) * step(tg.y, .6)), to);
      if (uTeeth.z > .02) { /* front teeth under the lip, over the chin when the mouth is closed */
        vec2 tq = vec2(abs(m.x) - uTeeth.x * .53, m.y - (-uTeeth.y * .5 * uTeeth.z + .004)); float td = length(max(abs(tq) - vec2(uTeeth.x * .5, uTeeth.y * .5 * uTeeth.z) + .013, 0.)) - .013;
        float tm = aa(td) * aa(m.y - yu); mc = mix(mc, vec3(.95, .91, .86), tm); float out_ = tm * (1. - ins); c = mix(c, vec3(.95, .91, .86), out_); }
      c = mix(c, mc, ins); cGloss = max(cGloss, ins * .35);
      float sl = (2. * uMouth.z * u - uMouth.w * 3.14159 * cos(3.14159 * au) * sign(u)) / W;
      float ln = aa(abs(m.y - yu) / sqrt(1. + sl * sl) - t * (1. - .45 * u * u)) * smoothstep(1.04, .97, abs(u));
      float l2 = aa(abs(m.y - yl) * .75 - t * .55) * smoothstep(1.02, .95, abs(u)) * smoothstep(.004, .02, uMouthB.y);
      if (uPhil > 0.) ln = max(ln, aa(max(abs(m.x) - t * .8, abs(m.y - uPhil * .5) - uPhil * .5)));
      c = mix(c, uLine, max(ln, l2 * .75) * (1. - uMouthB.w));
    }
    if (uMouthB.w > .01) {
      vec2 o = (vec2(vRest.x, vRest.y - uMouth.x) - vec2(0., uMouthC.z)) / (uMouthC.xy * uMouthB.w); float ro = length(o), s = uMouthC.x;
      c = mix(c, uLine, aa((ro - 1.14) * s)); vec3 mc = mix(uInner * .3, uInner * .85, smoothstep(.6, -.9, o.y)); mc = mix(mc, uTongue, aa((length((o - vec2(0., -.72)) / vec2(.72, .5)) - 1.) * s * .5));
      c = mix(c, mc, aa((ro - 1.) * s));
    }
  }
  return c;
}
`;
const col = h => new THREE.Color(h);
/* v2.296.0: an eye colour somebody chose (shells.js, EYES): the top and the light foot of the iris; the pupil, the glints and the white stay */
const IRIS = { brown: ['#3a1802', '#7c4a28'], light: ['#74460f', '#d29a5c'], hazel: ['#5f4e16', '#b5a058'], green: ['#3f6c49', '#90c69a'], blue: ['#336c98', '#88c4f2'], grey: ['#626c77', '#c6cfd8'] };
function makeMaterial(tex, F, opts) {
  const m = new THREE.MeshStandardMaterial({ map: tex, roughness: .72, metalness: 0 });
  const e = F.eye, b = F.brow, k = F.mouth, u = {
    uEye: { value: new THREE.Vector4(e.x, e.y, e.rx, e.ry) }, uIris: { value: new THREE.Vector4(e.ir, e.ix, e.iy, e.pr) }, uGlint: { value: new THREE.Vector4(...e.glint, e.ia || 1) },
    uLidL: { value: new THREE.Vector4() }, uLidR: { value: new THREE.Vector4() }, uGaze: { value: V(0, 0, 0) }, uIrisC: { value: col(e.iris) }, uIrisLow: { value: col(e.irisLow || e.iris) }, uLash: { value: col(e.lash) }, uShut: { value: col(e.lash) },
    uBrow: { value: new THREE.Vector4(b ? b.x : 0, b ? b.y : 0, b ? b.w : 1, 0) }, uBrowL: { value: new THREE.Vector4() }, uBrowR: { value: new THREE.Vector4() }, uBrowC: { value: col(b ? b.col : '#000') },
    uHasMouth: { value: k ? 1 : 0 }, uMouth: { value: new THREE.Vector4() }, uMouthB: { value: new THREE.Vector4() }, uMouthC: { value: new THREE.Vector4(k ? (k.ow || .035) : 1, k ? (k.oh || .046) : 1, k ? (k.oy || -.035) : 0, 0) },
    uLine: { value: col(k ? k.line : '#000') }, uInner: { value: col(k ? k.inner : '#000') }, uTongue: { value: col(k ? k.tongue : '#000') },
    uTeeth: { value: V(0, 0, 0) }, uFaceZ: { value: F.z }, uSpark: { value: 0 }, uPhil: { value: k && k.phil || 0 }, uRim: { value: col(F.rim || '#ffffff') }, uDye: { value: new THREE.Vector4(1, 1, 1, 0) }, uDyeH: { value: new THREE.Vector4(0, 1, 1, 1) }, uPress: { value: [0, 1, 2, 3].map(() => new THREE.Vector4()) }
  };
  m.userData.u = u;
  m.onBeforeCompile = s => {
    Object.assign(s.uniforms, u);
    s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\nattribute vec4 cmask; attribute float cpiece; varying vec3 vRest; varying vec4 vMask; varying float vPiece;').replace('#include <begin_vertex>', '#include <begin_vertex>\nvRest = position * 2.2; vMask = cmask; vPiece = cpiece;');
    s.fragmentShader = s.fragmentShader.replace('#include <common>', '#include <common>\n' + FACE_GLSL)
      .replace('#include <map_fragment>', '#include <map_fragment>\ndiffuseColor.rgb = pressed(drawFace(dyed(diffuseColor.rgb)));')
      .replace('#include <roughnessmap_fragment>', '#include <roughnessmap_fragment>\nroughnessFactor = mix(roughnessFactor, .26, max(vMask.g, cGloss * .2));')
      /* soft edge light and a little glow through the skin, as on the sheets */
      .replace('#include <opaque_fragment>', `{ /* shade on the sheets is warm and full of colour, never grey */
          float dm = max(diffuseColor.r, max(diffuseColor.g, diffuseColor.b)) + .002, li = dot(outgoingLight, vec3(.3, .55, .15)) / (dot(diffuseColor.rgb, vec3(.3, .55, .15)) + .002);
          vec3 wm = pow((diffuseColor.rgb + .002) / dm, vec3(.14 * (1. - smoothstep(.45, 1.15, li)))); outgoingLight *= mix(wm / dot(wm, vec3(.3, .55, .15)), vec3(1.), cGloss);
          float fr = 1. - clamp(dot(normal, normalize(vViewPosition)), 0., 1.);
          outgoingLight += diffuseColor.rgb * (.05 + .05 * diffuseColor.rgb) * (1. - cGloss);
          outgoingLight += diffuseColor.rgb * uRim * (.16 * fr + .60 * fr * fr * fr) * (1. - cGloss) * mix(.55, 1., vMask.b); }
        #include <opaque_fragment>`);
  };
  m.customProgramCacheKey = () => 'tp-character-4';
  return m;
}

/* ---------- one character ---------- */
const hash = (s, n) => { let h = 2166136261 ^ n; for (const ch of String(s)) h = Math.imul(h ^ ch.charCodeAt(0), 16777619); h ^= h >>> 13; h = Math.imul(h, 1540483477); return ((h ^ h >>> 15) >>> 0) / 4294967296; };
const Q = () => new THREE.Quaternion(), qa = Q(), qb = Q(), qc = Q(), qd = Q(), va = V(0, 0, 0), vb = V(0, 0, 0), vc = V(0, 0, 0), vd = V(0, 0, 0), ve = V(0, 0, 0), m1 = new THREE.Matrix4(), m2 = new THREE.Matrix4(), ea = new THREE.Euler();
const dirTo = (from, to, out) => out.setFromUnitVectors(from, va.copy(to).normalize());

const SHRUG = .06;   // how far a shoulder comes forward to a bar
const GIVE = 1.16;   // how much longer an arm may get to reach what it holds: a sixth, no more
/* pyjamas, dungarees and a wetsuit keep their legs and sleeves under a glider's flying jacket; what lies inside the jacket (from its hem up) isn't drawn,
   or a collar comes through it in patches. The same cloth on somebody who walks beside it stays whole: the points are shared, only the list of faces is another */
const tucked = new WeakMap();
function tuck(m, hem) {
  if (!m.isSkinnedMesh) return; const full = m.userData.whole || (m.userData.whole = m.geometry); if (!hem) { m.geometry = full; return; }
  let g = tucked.get(full);
  if (!g) { const P = full.attributes.position, I = full.attributes.skinIndex, W = full.attributes.skinWeight, F = full.index, on = (n, i) => { let k = 0; for (let q = 0; q < 4; q++) if (n[I.getComponent(i, q)]) k += W.getComponent(i, q); return k; }, B = m.skeleton.bones.map(b => b.name), arm = B.map(n => /^(forearm|hand)/.test(n)), keep = [], out = []; let sleeves = false; for (let i = 0; i < P.count && !sleeves; i++) sleeves = on(arm, i) > .2;
    const N = B.map(n => (sleeves ? /^(root|hips|chest|neck|head)$/ : /^(root|hips|chest|neck|head|arm)/).test(n));
    for (let i = 0; i < P.count; i++) keep.push(on(N, i) < .5 || P.getY(i) * 2.2 < hem + .05);
    for (let i = 0; i < F.count; i += 3) { const a = F.getX(i), b = F.getX(i + 1), c = F.getX(i + 2); if (keep[a] || keep[b] || keep[c]) out.push(a, b, c); }
    g = new THREE.BufferGeometry(); for (const k in full.attributes) g.setAttribute(k, full.attributes[k]); g.setIndex(out); g.boundingSphere = full.boundingSphere; tucked.set(full, g); }
  m.geometry = g;
}
/* what was going somewhere and has come to rest doesn't go on any further: by, what carries it on from where it was seen, ends at the latest where it is now. Whoever fell fast went on falling for a
   moment after the ground was there, up to the waist into the grass on a phone with few pictures a second (the owner's recording, 2 Jan 2027; tests/landings.mjs) */
const carry = (from, v, to, out) => { const l2 = v.lengthSq(); if (l2 < 1e-10) return out.copy(from); return out.copy(from).addScaledVector(v, clamp(((to.x - from.x) * v.x + (to.y - from.y) * v.y + (to.z - from.z) * v.z) / l2, 0, 1)); };
const _m = new THREE.Matrix4(), SOFT = ['root', 'hips', 'chest', 'head', 'armL', 'armR', 'foreL', 'foreR', 'legL', 'legR', 'leg2L', 'leg2R', 'footL', 'footR', 'tail1', 'tail2'];
class Character {
  constructor(entry, m, o) {
    this.entry = entry; this.info = m.info; this.id = m.info.id; this.name = m.info.name; this.height = m.info.height; this.seed = o.seed ?? this.id;
    this.calm = !!o.calm; this.light = o.detail === 'light'; // reduced motion
    const bones = m.joints.map(j => { const n = m.nodes[j], b = new THREE.Bone(); b.name = n.name; b.position.fromArray(n.translation); b.userData.rest = b.position.clone(); return b; });
    m.joints.forEach((j, i) => (m.nodes[j].children || []).forEach(c => { const k = m.joints.indexOf(c); if (k >= 0) bones[i].add(bones[k]); }));
    this.bones = Object.fromEntries(bones.map(b => [b.name, b]));
    this.root = new THREE.Group(); this.root.name = this.id; this.root.add(bones[0]);
    this.skin = o.skinned || null; this.material = makeMaterial(this.skin ? this.skin.tex : m.tex, m.info.face, o);
    this.mesh = new THREE.SkinnedMesh(m.geo, this.material); this.mesh.name = this.id + '-body'; this.mesh.castShadow = this.mesh.receiveShadow = !!o.shadows; this.root.add(this.mesh);
    this.skeleton = new THREE.Skeleton(bones, m.inv); this.mesh.bind(this.skeleton, new THREE.Matrix4());
    this.mesh.frustumCulled = o.cull !== false; this.mesh.boundingSphere = m.geo.boundingSphere;      // else three.js measures it with the first picture, every point through its bones (v2.797.0)
    /* arm rest directions */
    this.root.updateMatrixWorld(true);
    const wp = n => this.bones[n].getWorldPosition(V(0, 0, 0));
    this.armRest = {}; for (const s of ['L', 'R']) this.armRest[s] = { a: wp('fore' + s).sub(wp('arm' + s)).normalize(), f: wp('hand' + s).sub(wp('fore' + s)).normalize() };
    const ra = m.info.restArm || 0, dn = v => { const w = v.clone().applyAxisAngle(V(0, 0, 1), -ra); return [w.x, w.y, w.z]; }; const I = this.idle = IDLE[this.id] || {}; this.hang = { a: I.a || dn(this.armRest.L.a), f: I.f || dn(this.armRest.L.f) };
    /* where a thumb points while the arm hangs, square to the hand; wings, fins and mittens without a thumb have none */
    this.armAt = { L: wp('armL'), R: wp('armR') }; this.handAt = { L: wp('handL'), R: wp('handR') };
    this.thumbRest = {}; for (const s of ['L', 'R']) if (this.bones['thumb' + s]) { const f = this.armRest[s].f, t = wp('thumb' + s).sub(wp('fingers' + s).add(wp('index' + s)).multiplyScalar(.5)); this.thumbRest[s] = t.addScaledVector(f, -t.dot(f)).normalize(); }
    this.sockets = {};
    for (const [n, [b, at]] of Object.entries(m.info.sockets || {})) {
      const g = new THREE.Group(); g.name = 'socket-' + n; const bone = this.bones[b]; if (at) g.position.fromArray(at).sub(wp(b)); bone.add(g); this.sockets[n] = g;
    }
    this.face = { ...FACE0 }; this.faceTo = { ...FACE0 }; this.expression = 'smile';
    this.body = this.flat(POSES.stand); this.bodyTo = this.flat(POSES.stand); this.poseName = 'stand'; this.anim = ''; this.animOld = ''; this.animW = 0;
    this.talking = 0; this.talkTo = 0; this.lookTarget = null; this.look = { x: 0, y: 0, k: 0 }; this.after = []; this.poseAt = 0; this.now = 0; this.speed = 9;
    this.express('smile', { instant: true });
    const iris = IRIS[(o.look || {}).eye]; if (iris){ const u = this.material.userData.u; u.uIrisC.value.set(iris[0]); u.uIrisLow.value.set(iris[1]); }
    if (this.skin) { const u = this.material.userData.u, q = SKINS[this.id][this.skin.skin]; if (q.brow) u.uBrowC.value.set(q.brow); if (q.line) u.uLine.value.set(q.line); if (q.lash) u.uLash.value.set(q.lash); if (q.shut || q.lash) u.uShut.value.set(q.shut || q.lash); }
    const dye = dyeOf(this.id, o.look); if (dye && dye.skin){ const u = this.material.userData.u, c = col(dye.hex); u.uDye.value.set(c.r, c.g, c.b, this.skin ? 2 : 1); u.uDyeH.value.set(...dye.skin); if (this.skin) this.mesh.geometry = marked(m.geo, this.id); }
    this.own = putOn(this, o); // what this character always wears, or null when it is part of the model
    this.shadePressed();
    this.coat = o.detail !== 'light' && o.fur !== false && HAIR[this.id] ? new Coat(this) : null; // short fur, where the animal has it
    this.update(0, 0);
  }
  flat(p) {
    const q = { ...P0, ...p }, o = {};
    for (const s of ['L', 'R']) { const h = { ...HANG, curl: this.idle.curl ?? HANG.curl, ...(q[s] || {}) }, skip = q.only && q.only !== s; o['a' + s] = (h.a || this.hang.a).slice(); o['f' + s] = (h.f || this.hang.f).slice(); o['palm' + s] = h.palm; o['thumb' + s] = h.thumb.slice(); o['up' + s] = h.f ? 1 : 0; o['curl' + s] = h.curl; o['fan' + s] = skip ? 0 : q.fan; o['point' + s] = skip ? 0 : q.point; }
    for (const k of ['legL', 'legR', 'knee', 'y', 'lean', 'turn', 'roll', 'chest', 'sit', 'tail', 'clap']) o[k] = q[k];
    return o;
  }
  /* show a face. hold: seconds before going back to the face it had. strength 0..1 */
  express(name, o = {}) {
    if (!EXPRESSIONS[name]) return this;
    const s = o.strength ?? 1, own = (this.info.expr || {})[name] || {}, e = { ...EXPRESSIONS[name], ...own };
    if (o.hold) { const back = this.baseFace || 'smile'; this.after = this.after.filter(a => a.kind !== 'face'); this.after.push({ kind: 'face', at: this.now + o.hold, run: () => o.then ? this.express(o.then, { hold: o.thenHold }) : this.express(back) }); }
    else { this.baseFace = name; this.after = this.after.filter(a => a.kind !== 'face'); }
    this.expression = name;
    for (const k in FACE0) this.faceTo[k] = mix(FACE0[k], e[k] ?? FACE0[k], s);
    if (o.instant) Object.assign(this.face, this.faceTo);
    return this;
  }
  pose(name, o = {}) {
    const p = POSES[name]; if (!p) return this;
    const own = { ...((KIND_POSES[this.info.kind] || {})[name]), ...((OWN_POSES[this.id] || {})[name]), ...((this.info.pose || {})[name]) };
    if (o.hold) { const back = this.basePose || 'stand'; this.after = this.after.filter(a => a.kind !== 'pose'); this.after.push({ kind: 'pose', at: this.now + o.hold, run: () => this.pose(back) }); }
    else { this.basePose = name; this.after = this.after.filter(a => a.kind !== 'pose'); }
    this.poseName = name; this.bodyTo = this.flat(own ? { ...p, ...own } : p); this.anim = p.anim || ''; this.poseAt = this.now; this.speed = o.speed || 9; this.under = null; if (p.clap) this.palms = !!p.palms;
    if (o.instant) this.body = this.flat(own ? { ...p, ...own } : p);
    return this;
  }
  /* only the arms take a pose, over whatever the rest of the body is at: sitting, on a board, walking (feelings3d.js). null: they go back. The next pose() of anybody
     else simply takes over. o.sits: nothing of it may lift the body off its seat */
  gesture(name, o = {}) {
    if (!name) { const u = this.under; if (u) { this.under = null; this.bodyTo = u.to; this.anim = u.anim; this.speed = 9; } return this; }
    const p = POSES[name], u = this.under || { to: this.bodyTo, anim: this.anim }; if (!p) return this;
    const own = { ...((KIND_POSES[this.info.kind] || {})[name]), ...((OWN_POSES[this.id] || {})[name]) }, f = this.flat({ ...p, ...own }), to = { ...u.to };
    for (const s of ['L', 'R']) for (const k of ['a', 'f', 'palm', 'thumb', 'up', 'curl', 'fan', 'point']) to[k + s] = f[k + s]; to.clap = f.clap; if (f.chest && !o.sits) to.chest = f.chest;
    this.bodyTo = to; this.anim = o.sits && p.anim !== 'wave' ? '' : p.anim || ''; this.speed = o.speed || 10; if (f.clap) this.palms = !!p.palms; this.under = { ...u, name }; this.poseAt = this.now; return this;
  }
  /* a public moment from the shared list */
  react(moment) {
    const r = REACTIONS[moment]; if (!r) return this;
    this.express(r.face, { hold: r.hold, then: r.then, thenHold: r.thenHold }); if (r.pose) this.pose(r.pose, { hold: r.hold });
    return this;
  }
  talk(on) { this.talkTo = on ? 1 : 0; return this; }
  /* a note sung (sing3d.js): the head goes back, the beak opens wide, the wings lift, on top of whatever the body does just then; n: how high, 1 to 7. sway(s): rocks along to somebody's song for so long */
  sing(n, flies) { this.song = { t: 0, n, a: flies ? .12 : .95 }; this.express('happy', { hold: .8 }); return this; }
  sway(s) { this.swayed = Math.max(this.swayed || 0, s); return this; }
  song_(now, dt) {
    const B = this.bones, S = this.song, c = this.calm ? .35 : 1; let k = 0; if (S) { S.t += dt; k = Math.min(1, S.t / .05) * (1 - clamp((S.t - .42) / .4, 0, 1)); if (S.t > .85) this.song = null; } this.sung = k; if (k > 0 && B.head) { const e = Math.max(0, 1 - S.t / .22); B.head.rotation.x -= (.52 + S.n * .022 + e * .16 * c) * k; if (B.chest) B.chest.rotation.x -= .10 * k; for (const [s, g] of [['L', 1], ['R', -1]]) { const a = B['arm' + s]; if (a) { _sq.setFromAxisAngle(_sz, g * (S.a + e * .28 * c) * k); a.quaternion.premultiply(_sq); } } }
    if (this.swayed > 0) this.swayed -= dt; this.sways = (this.sways || 0) + ((this.swayed > 0 ? 1 : 0) - (this.sways || 0)) * (1 - Math.exp(-dt * 5)); if (this.sways > .01) { const s = Math.sin(now * 5.6) * this.sways * c; B.root.rotation.z += s * .085; if (B.head) B.head.rotation.z += s * .13; B.root.scale.y *= 1 + Math.abs(s) * .025; }
  }
  /* keen: whoever is looked at is met face to face, head and eyes; without it the head goes most of the way, as in a crowd */
  lookAt(v, keen) { this.lookTarget = v ? v.clone() : null; this.keen = !!keen; return this; }
  wear(obj, socket) { (this.sockets[socket] || this.bones[socket] || this.root).add(obj); if (this.coat) { this.coat.on.push(obj); this.coat.stale = true; } return obj; }
  /* what is worn makes way where a game's clothes sit on the same spot. spots: a list of 'head', 'ear', 'neck', or the very pieces */
  stepAside(spots) { for (const q of [this.own, ...this.acc]) if (q) { q.visible = !spots.includes(q.userData.spot) && !spots.includes(q); if (q.userData.crest) this.bones.crest.scale.setScalar(q.visible ? q.userData.crest : 1); } if (this.coat) this.coat.stale = true; this.shadePressed(); return this; }
  shadePressed() { const L = [this.own, ...this.acc].filter(q => q && q.visible).flatMap(q => q.userData.press || []).slice(0, 4); this.material.userData.u.uPress.value.forEach((v, i) => v.set(...(L[i] || [0, 0, 0, 0]))); }
  /* what is worn on the legs bends at the knee with them (characters3d-wear.js) */
  shins(g) { return shins(g, this.skeleton.bones.map(b => b.name), n => { const v = [0, 0, 0]; for (let b = this.bones[n]; b && b.isBone; b = b.parent) { const r = b.userData.rest; v[0] += r.x; v[1] += r.y; v[2] += r.z; } return v; }); }
  /* down in the knees, k 0 to 1 and more: the soles stay flat where they are, a little further apart than in rest, the hips sink and go back, the knees go out over the toes. again: only the legs once more, after
     somebody has moved the hips themselves (ride3d.js, board) */
  kneel(k, again) {
    const B = this.bones, U = this.stands_ || (this.stands_ = Object.fromEntries(['L', 'R'].map(s => [s, { to: V(0, 0, 0), rest: V(0, 0, 0) }]))); if (!B.leg2L) return this.fluke(k, again);
    if (k < .002 && !again) { if (this.knelt) { this.knelt = false; this.hem(0); B.root.position.z = 0; for (const s of ['L', 'R']) { B['leg2' + s].position.copy(B['leg2' + s].userData.rest); B['leg2' + s].quaternion.identity(); B['foot' + s].position.copy(B['foot' + s].userData.rest); B['foot' + s].quaternion.identity(); } } return; }
    if (!this.knelt || this.hems !== this.acc.length) this.hem(1); this.knelt = true; const len = B.footL.userData.rest.length(), deep = Math.min(k, 1); if (!again) { B.root.position.y -= (len * .22 - Math.max(0, .21 - len) * .95) * k; /* the shortest legs grow a little instead, or a round belly would hide their knees */ B.root.position.z = -(.045 + len * .18) * k; } this.root.updateWorldMatrix(true, false); B.root.updateWorldMatrix(false, true); qa.copy(this.root.getWorldQuaternion(qa));
    for (const [s, g] of [['L', 1], ['R', -1]]) {
      const L = B['leg' + s], K = B['leg2' + s], F = B['foot' + s], r = F.userData.rest, u = U[s], P = L.parent; u.to.copy(this.ankle(s)); u.to.x += g * Math.min(.12, .05 + len * .36) * deep; P.getWorldQuaternion(qb).invert().multiply(qa);      // from the character's own space into the hips'
      const A = P.worldToLocal(this.root.localToWorld(va.copy(u.to))).sub(L.userData.rest), d = Math.max(A.length(), .02), out = vb.set(g * .90, .10, .85).normalize().applyQuaternion(qb), n = vc.copy(A).divideScalar(d); out.addScaledVector(n, -out.dot(n)).normalize();
      const h = Math.max(d / 2 * 1.05 * k, Math.sqrt(Math.max(0, len * len - d * d)) / 2), knee = vd.copy(A).multiplyScalar(.5).addScaledVector(out, h); L.position.copy(L.userData.rest); L.scale.setScalar(1); K.scale.setScalar(1); F.scale.setScalar(1);
      n.copy(r).normalize(); L.quaternion.setFromUnitVectors(n, ve.copy(knee).normalize()); qc.copy(L.quaternion).invert(); K.position.copy(knee).applyQuaternion(qc); K.quaternion.setFromUnitVectors(n, ve.copy(A).sub(knee).normalize()).premultiply(qc);
      F.position.copy(A).applyQuaternion(qc); F.quaternion.copy(qc).multiply(qb).multiply(qd.setFromAxisAngle(ve.set(0, 1, 0), g * .22 * deep));
    }
  }
  /* what hangs open round the legs goes with the hips behind while somebody is down in the knees (characters3d-wear.js, hangs) */
  hem(k) { this.hems = this.acc.length; for (const a of this.acc) a.traverse && a.traverse(m => { if (m.userData.hung) m.geometry = m.userData.hung[k]; }); }
  /* the same for whoever stands on a fluke (Finn): the hips go back and down, the tail bends forward under them like a knee, and the fluke stays flat where it is */
  fluke(k, again) {
    const B = this.bones; if (!B.tail2 || this.info.kind !== 'fins') return; if (k < .002 && !again) { if (this.knelt) { this.knelt = false; B.root.position.z = B.root.position.x = 0; } return; }
    this.knelt = true; if (!again) { B.root.rotation.x += .32 * k; B.tail1.rotation.x -= 1.15 * k; B.chest.rotation.x -= .04 * k; B.head.rotation.x -= .29 * k; }
    qa.identity(); for (let b = B.tail2.parent; b && b.isBone; b = b.parent) qa.premultiply(b.quaternion); B.tail2.quaternion.copy(qa.invert()); B.tail2.updateWorldMatrix(true, false);
    const at = va.set(0, 0, 0); for (let b = B.tail2; b && b.isBone; b = b.parent) at.add(b.userData.rest); B.root.position.add(at.sub(B.root.parent.worldToLocal(vb.setFromMatrixPosition(B.tail2.matrixWorld))));
  }
  /* where an ankle rests, in the character's own space */
  ankle(s) { const u = this.stands_[s]; if (!u.known) { u.known = true; for (let b = this.bones['foot' + s]; b && b.isBone; b = b.parent) u.rest.add(b.userData.rest); } return u.rest; }
  /* a fitted garment: the body's own surface, pushed out by `offset`, wherever keep(x, y, z, bone) is true.
     It bends with the body and needs no fitting. */
  garment(keep, offset, material) {
    const g = this.mesh.geometry, P = g.attributes.position, N = g.attributes.normal, SI = g.attributes.skinIndex, SW = g.attributes.skinWeight, ix = g.index.array, names = this.skeleton.bones.map(b => b.name.replace(/^leg2/, 'leg'));
    const map = new Int32Array(P.count).fill(-1), pos = [], nor = [], uv = [], si = [], sw = [], idx = [], ok = new Uint8Array(P.count), U = g.attributes.uv;
    for (let i = 0; i < P.count; i++) ok[i] = keep(P.getX(i) * 2.2, P.getY(i) * 2.2, P.getZ(i) * 2.2, names[SI.getX(i)]) ? 1 : 0;
    if (this.coat) { this.coat.cloth.push(ok); this.coat.stale = true; }
    const off = typeof offset === 'function' ? offset : () => offset;
    const put = i => { if (map[i] < 0) { map[i] = pos.length / 3; const x = P.getX(i), y = P.getY(i), z = P.getZ(i), d = off(x * 2.2, y * 2.2, z * 2.2) / 2.2, l = Math.hypot(N.getX(i), N.getY(i), N.getZ(i)) || 1, a = N.getX(i) / l, b = N.getY(i) / l, c = N.getZ(i) / l; pos.push(x + a * d, y + b * d, z + c * d); nor.push(a, b, c); uv.push(U.getX(i), U.getY(i)); si.push(SI.getX(i), SI.getY(i), SI.getZ(i), SI.getW(i)); sw.push(SW.getX(i), SW.getY(i), SW.getZ(i), SW.getW(i)); } return map[i]; };
    for (let t = 0; t < ix.length; t += 3) if (ok[ix[t]] && ok[ix[t + 1]] && ok[ix[t + 2]]) idx.push(put(ix[t]), put(ix[t + 1]), put(ix[t + 2]));
    const G = new THREE.BufferGeometry(); G.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); G.setAttribute('normal', new THREE.Float32BufferAttribute(nor, 3)); G.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2));
    G.setAttribute('skinIndex', new THREE.Uint16BufferAttribute(si, 4)); G.setAttribute('skinWeight', new THREE.Float32BufferAttribute(sw, 4)); G.setIndex(idx); G.boundingSphere = g.boundingSphere.clone();
    const m = new THREE.SkinnedMesh(G, material); m.bind(this.skeleton, new THREE.Matrix4()); m.castShadow = this.mesh.castShadow; this.root.add(m); return m;
  }
  /* call once a frame. dt: seconds since the last call. now: a shared clock in seconds, so every device shows the same moment */
  update(dt, now) {
    now = this.now = now ?? this.now + dt;
    for (const a of this.after.slice()) if (now >= a.at) { this.after.splice(this.after.indexOf(a), 1); a.run(); }
    const F = this.face, T = this.faceTo, k = 1 - Math.exp(-dt * 13), kb = 1 - Math.exp(-dt * this.speed);
    for (const n in F) F[n] += (T[n] - F[n]) * (n === 'lid' && T.lid < F.lid ? 1 - (1 - k) ** 2.5 : k);   // eyes open quickly after a laugh: half shut they look cross
    const b = this.body, t = this.bodyTo;
    for (const n in b) if (Array.isArray(b[n])) for (let i = 0; i < 3; i++) b[n][i] += (t[n][i] - b[n][i]) * kb; else b[n] += (t[n] - b[n]) * kb;
    this.talking += (this.talkTo - this.talking) * k;
    if (this.anim) { if (this.animOld !== this.anim) { this.animOld = this.anim; this.animW = 0; } this.animW += (1 - this.animW) * kb; } else this.animW *= 1 - kb;
    this.free_(); if (this.gripT < 9) this.gripT += dt; this.pose_(now, dt); if (this.song || this.swayed > 0 || this.sways > .01 || this.sung) this.song_(now, dt); this.soft_(dt); this.above_(dt); this.face_(now);
    if (this.coat && this.coat.stale) this.coat.fit();
    return this;
  }
  /* nothing about a body jumps from one picture to the next (tests/motion.mjs). A skid, a landing, a vehicle, a move of one's own: each puts something on top of the pose, and the moment one gave way to
     the next, that was gone at once: a head was half a metre elsewhere in the very next picture. So whoever stands on top of all this compares where a joint is with where it was heading. Is that a step,
     it goes on from where it was, and the rest of the way is given to it softly, within a quarter of a second. What moves evenly, however fast, is never touched.
     For whoever lives in 13 Universe (gentle: together3d.js, loadFolk below); a game's own scenes put every picture together themselves, to the centimetre */
  soft_(dt) {
    if (!this.gentle) return; /* the whole body turns round its middle (a roll, a somersault), so that is what goes over softly, and where its foot is comes out of it: both at once, each by itself, swung a body that was upside down into the ground */ const R_ = this.bones.root, mid = this.mid_ ?? (this.mid_ = (() => { let y = 0, b = this.bones.legL; while (b && b !== this.root) { y += b.position.y; b = b.parent; } return this.bones.legL ? Math.max(.3, y * 1.25) : .55; })()), toMid = g => R_.position.addScaledVector(vc.set(0, mid * R_.scale.y, 0).applyQuaternion(R_.quaternion), g); if (!(dt > .002)) { /* the same moment drawn once more, for a photo: as it was */ if (this.soft) for (const m of this.soft) if (m.t < .5) { const b = m.b, e = (1 + 16 * m.t) * Math.exp(-16 * m.t); m.on = true; m.q.copy(b.quaternion); if (m.root) { m.raw.copy(b.position); m.s.copy(b.scale); } if (b === R_) toMid(1); b.quaternion.premultiply(qa.identity().slerp(m.off, e)); if (m.root) { b.position.addScaledVector(m.pf, e); b.scale.addScaledVector(m.sf, e); } if (b === R_) toMid(-1); } return; } const M = this.soft || (this.soft = SOFT.filter(n => this.bones[n]).map(n => ({ b: this.bones[n], root: /^(root|(leg2?|foot|arm|fore|hand)[LR])$/.test(n), q: new THREE.Quaternion(), d: new THREE.Quaternion(), out: new THREE.Quaternion(), off: new THREE.Quaternion(), t: 9, p: V(0, 0, 0), raw: V(0, 0, 0), v: V(0, 0, 0), po: V(0, 0, 0), pf: V(0, 0, 0), s: V(1, 1, 1), so: V(1, 1, 1), sf: V(0, 0, 0), mid: /^(root|hips|chest)$/.test(n), on: false, just: 0 })));
    const r = Math.min(3, dt / (this.softDt || dt)) /* pictures are never evenly spaced: where a joint is heading is counted in time */, fresh = dt > .1 || !this.softly, far = Math.min(.5, .10 + 150 * dt * dt), close = Math.min(.3, .04 + 80 * dt * dt) /* the trunk carries all the rest */, wide = .03 + 25 * dt * dt, anew = this.softPose !== this.poseName /* another pose is a step whatever came before it: right after a small one it was taken for a movement, went on once more and overshot, a villager's head as she sat down (2 Jan 2027) */; this.softPose = this.poseName; this.softly = true; this.softDt = dt;
    for (const m of M) { const b = m.b, q = b.quaternion; m.on = false; if (m.root) m.raw.copy(b.position); if (b === R_) toMid(1);
      if (fresh) { m.q.copy(q); m.d.identity(); m.t = 9; m.out.copy(q); if (m.root) { m.p.copy(b.position); m.po.copy(b.position); m.v.set(0, 0, 0); m.s.copy(b.scale); m.so.copy(b.scale); } if (b === R_) b.position.copy(m.raw); continue; }
      if (r !== 1) { qb.identity().slerp(m.d, r); m.d.copy(qb); m.v.multiplyScalar(r); } _sq.copy(m.d).multiply(m.q); /* the picture after a step says how fast it goes from there on, and is asked less: whatever sets off at full speed would be held back for ever */ let step = m.just < 4 && _sq.angleTo(q) > (anew ? .03 : m.just ? .3 : m.mid ? close : far); if (m.root && m.just < 4) step = step || va.copy(m.p).add(m.v).distanceTo(b.position) > (m.just ? .15 : wide) || vb.copy(m.s).sub(b.scale).length() > (m.just ? .1 : .05);
      if (step) { m.off.copy(m.d).multiply(m.out).multiply(qa.copy(q).invert()); if (m.off.w < 0) m.off.set(-m.off.x, -m.off.y, -m.off.z, -m.off.w); m.t = 0; m.d.identity(); if (m.root) { carry(m.po, m.v, b.position, m.pf).sub(b.position); m.sf.copy(m.so).sub(b.scale); m.v.set(0, 0, 0); } m.just++; }
      else { m.just = 0; m.d.copy(q).multiply(qa.copy(m.q).invert()); if (m.root) m.v.copy(b.position).sub(m.p); }
      m.q.copy(q); if (m.root) { m.p.copy(b.position); m.s.copy(b.scale); }
      if (m.t < .5) { if (!step) m.t += dt; const e = (1 + 16 * m.t) * Math.exp(-16 * m.t); m.on = true; q.premultiply(qa.identity().slerp(m.off, e)); if (m.root) { b.position.addScaledVector(m.pf, e); b.scale.addScaledVector(m.sf, e); } }
      m.out.copy(q); if (m.root) { m.po.copy(b.position); m.so.copy(b.scale); } if (b === R_) toMid(-1); }
  }
  /* and whoever is upside down, or half round, has the ground under them and not in them: the feet are where somebody stands, and a body that turns round them has its head in the grass. clear: how far
     the feet are above the ground just now, in the body's own size, said anew for every picture by whoever moves it (square-move.js); unsaid, nothing is done. Foot, belly and head are taken as balls */
  /* a: forwards, up: and so much higher, y: round like a top */ spins(a, key, up = 0, y = 0) { this.spin_ = { a, key, up, y }; }
  above_(dt) {
    { /* turns that are meant: a somersault, a dive, a roll. What makes moves go over softly took them for a jolt on a phone with few pictures, and held somebody upside down for a quarter of a second. So
         they are laid on afterwards, round the middle of the body, and only where one gives way to another is the rest of it given softly, the short way round */
      const n = this.spin_ || { a: 0, key: '', up: 0, y: 0 }, P = this.spun || (this.spun = { a: 0, off: 0, up: 0, ou: 0, y: 0, oy: 0, t: 9, key: '' }), near = d => Math.atan2(Math.sin(d), Math.cos(d)), e = () => P.t < .5 ? (1 + 16 * P.t) * Math.exp(-16 * P.t) : 0; this.spin_ = null; if (n.key !== P.key) { const k = e(); P.off = near(P.a + P.off * k - n.a); P.oy = near(P.y + P.oy * k - n.y); P.ou = P.up + P.ou * k - n.up; P.t = this.gentle ? 0 : 9; P.key = n.key; } else P.t += dt || 0; P.a = n.a; P.y = n.y; P.up = n.up;
      const k = e(), a = n.a + P.off * k, u = n.up + P.ou * k, y = n.y + P.oy * k; if (Math.abs(a) + Math.abs(u) + Math.abs(y) > 1e-4) { const R = this.bones.root, c = this.height * .46; R.quaternion.premultiply(qa.setFromAxisAngle(va.set(1, 0, 0), a)); R.position.y -= c; R.position.applyQuaternion(qa); R.position.y += c + u; if (y) { R.quaternion.premultiply(qa.setFromAxisAngle(va.set(0, 1, 0), y)); R.position.applyQuaternion(qa); } const m = this.soft && this.soft[0]; if (m) m.on = true; } }
    const c = this.clear; this.clear = undefined; this.grounded = c !== undefined; if (c === undefined) return; const R = this.bones.root, t = this.height, S = R.scale.y, y = h => vc.set(0, h * t * S, 0).applyQuaternion(R.quaternion).y, k = clamp((.94 - y(1) / (t * S)) / .24, 0, 1); if (!k) return;
    let low = 9; for (const [h, r] of [[.20, .20], [.45, .24], [.72, .27]]) low = Math.min(low, R.position.y + y(h) - r * t * S); if (low < -c) { R.position.y -= (low + c) * k; const m = this.soft && this.soft[0]; if (m) m.on = true; }
  }
  /* and nobody is elsewhere, or turned another way, because they stand on something else now: a vehicle, a seat, the ground again. Where they were seen last goes over into where they are. Whoever
     has just put everybody in their place asks for it, right before the picture (square-walk.js) */
  /* carried: on a vehicle, in a boat. What carries them may jump as far as it likes, they go with it: at a race's speed one late picture was taken for a step to the side, and the body stayed behind, a metre and a half out of its seat (seen by the owner, 2 Jan 2027) */
  goesOver(carried = false) {
    const r = this.soft && this.soft[0], R = this.root; if (!r || !R.parent) return; const W = this.world || (this.world = { m: new THREE.Matrix4(), on: null, q: new THREE.Quaternion(), p: V(0, 0, 0), s: 1, t: 9, now: -1, at: V(0, 0, 0), v: V(0, 0, 0) }), dt = this.now - W.now; const again = dt >= 0 && dt < .002; if (again && !this.loose) return; this.loose = false; if (!again) { W.now = this.now; W.t += dt; if (W.dt) W.v.multiplyScalar(Math.min(3, dt / W.dt)); W.dt = dt; }
    const N = r.b.parent; R.updateWorldMatrix(true, false); for (let e = N, L = []; ; e = e.parent) { if (e === R || !e) { while (L.length) { const x = L.pop(); x.updateMatrix(); x.matrixWorld.multiplyMatrices(x.parent.matrixWorld, x.matrix); } break; } L.push(e); }
    /* and so are a step up onto a kerb, a nudge out of a wall, a friend's place set right by the next message: whoever walks ends up half a metre on in one picture, and is seen to get there */ if (!again) { const X = N.matrixWorld.elements; va.set(X[12], X[13], X[14]); vb.copy(W.at).add(W.v).sub(va); if (this.leaps) /* off the ground with both feet is no jolt: softened, a jump began three pictures late on a slow phone */ vb.addScaledVector(vd.set(X[4], X[5], X[6]).normalize(), -vb.dot(vd)); this.leaps = false; const off = vb.length(), moved = !carried && W.known /* after a pause nobody knows how fast they go: the next picture tells */ && W.on === R.parent && !(W.just > 3) && off > (W.just ? .32 /* the picture after a step tells how fast it goes now: hands pulled over a roof's edge were held back picture after picture, and then let go */ : .12) + 40 * dt * dt && off < 1.2; W.just = moved ? (W.just || 0) + 1 : 0; if (moved) { /* on they go meanwhile, as fast as before (they stood still for one picture), but not past where they are now: up and down by itself, a run goes on over a landing */ const M = W.m.elements, f = vc.set(M[12], M[13], M[14]), u = vd.set(X[4], X[5], X[6]).normalize(), k = W.v.dot(u); carry(f, u.multiplyScalar(k), va, f); carry(f, u.negate().add(W.v), va, f); M[12] = f.x; M[13] = f.y; M[14] = f.z; } else { W.v.copy(va).sub(W.at); W.known = true; } if (W.on !== R.parent) { W.v.set(0, 0, 0); W.known = false; } W.at.copy(va);
    if (!(dt > 0 && dt < .1)) { W.t = 9; W.v.set(0, 0, 0); W.known = false; } else if (W.on && (W.on !== R.parent || moved)) { _m.copy(N.matrixWorld).invert().multiply(W.m).decompose(W.p, W.q, va); W.s = va.x; if (this.grounded && W.p.y < -.10) W.p.y = -.10; /* up a kerb one glides, but not through it */ W.t = W.p.length() > 2.5 || !(va.x > .4 && va.x < 2.5) ? 9 : 0; } W.on = R.parent; } W.m.copy(N.matrixWorld);
    if (W.t < .7) { const e = (1 + 13 * W.t) * Math.exp(-13 * W.t), b = r.b, k = mix(1, W.s, e); r.on = true; qa.identity().slerp(W.q, e); b.position.multiplyScalar(k).applyQuaternion(qa).addScaledVector(W.p, e); b.quaternion.premultiply(qa); b.scale.multiplyScalar(k); W.m.multiply(_m.compose(va.copy(W.p).multiplyScalar(e), qa, vb.setScalar(k))); }
  }
  /* simply there from now on, nothing of it goes over from where they were */
  there() { this.world = null; this.softly = false; }
  /* before the next picture everything is again as the poses left it: some of them only add to what is there */
  free_() { this.loose = true; if (this.soft) for (const m of this.soft) if (m.on) { m.on = false; m.b.quaternion.copy(m.q); if (m.root) { m.b.position.copy(m.raw); m.b.scale.copy(m.s); } } }
  /* one page further, the same moment: how it stands and looks just now, and an own copy of them that goes on from there */
  goesOn() { return JSON.parse(JSON.stringify({ face: this.face, body: this.body, look: this.look, anim: this.animOld, w: this.animW })); }
  goOn(s) { for (const n in s.face) if (n in this.face) this.face[n] = s.face[n]; for (const n in s.body) if (n in this.body) this.body[n] = s.body[n]; this.look = { k: 0, ...s.look }; this.anim = ''; this.animOld = s.anim; this.animW = s.w; }
  pose_(now, dt) {
    const B = this.bones, b = this.body, info = this.info, kind = info.kind, s0 = hash(this.seed, 1) * 10, t = now + s0, an = this.animOld, w = this.animW * (this.calm ? .25 : 1), life = this.calm ? .3 : 1, since = now - this.poseAt;
    const br = Math.sin(t * 1.9) * life; // breathing
    let up = 0, hopT = 0, sq = 0, legK = 0, sway = Math.sin(t * .8) * .018 * life, armL = 0, armR = 0, nod = Math.sin(t * .63 + 1) * .02 * life;
    if (an === 'cheer') { const h = Math.abs(Math.sin(t * 5.2)); up = h * .16 * w; sq = (1 - h) * .035 * w; armL = armR = Math.sin(t * 10.4) * .10 * w; sway += Math.sin(t * 5.2) * .05 * w; }
    if (an === 'jump') { const h = Math.abs(Math.sin(t * 3.6)); up = h * .38 * w; sq = Math.max(0, .25 - h) * .24 * w; legK = h * w; armL = armR = -.10 * h * w; }
    if (an === 'talk') { armL = Math.sin(t * 3.1) * .16 * w; armR = Math.sin(t * 2.3 + 1) * .08 * w; nod += Math.sin(t * 3.7) * .035 * w; }
    if (an === 'wave') { armR = Math.sin(t * 7.5) * .30 * w; sway += Math.sin(t * 3.75) * .025 * w; }
    if (an === 'point') armL = Math.sin(Math.min(1, since * 3) * Math.PI) * .12 * w;
    const sit = b.sit, hipY = info.sitDrop ?? .16;
    /* the whole place, not only the height: a leap leans the body back as it goes, and whoever got into a car right out of one sat half a hand too far back in it from then on, through the seat and the boot (the owner's picture of Wally, 2 Jan 2027) */
    B.root.position.set(0, up - sit * hipY + b.y, 0); B.root.rotation.set(b.lean, b.turn, sway * .5 + b.roll, 'YXZ');
    B.root.scale.set(1 + sq * .5, 1 - sq, 1 + sq * .5);
    B.hips.rotation.set(0, 0, -sway * .3);
    B.chest.rotation.set(b.chest + (sit ? .05 * sit : 0), Math.sin(t * .5) * .02 * life, sway * .4); const cs = 1 + br * .008; B.chest.scale.set(cs, 1 + br * .004, cs);
    B.neck.scale.set(1 / cs, 1, 1 / cs);
    /* head: expression, look target, small life. Whatever stands behind is not looked at: the further round it is, the more the head comes back to the front. It used to stay turned as far as it
       goes, to the left or to the right, and for a target exactly behind (the camera, whenever somebody arrives in the world) a rounding error chose the side anew in every picture: the head shook
       (the owner, 1 Jan 2027: "character head twitching soon as character loads"). tests/head-turn.mjs */
    let yaw = 0, pit = 0;
    if (this.lookTarget) { this.root.updateWorldMatrix(true, false); vb.copy(this.lookTarget); this.root.worldToLocal(vb); vb.y -= 1.4; const a = Math.atan2(vb.x, vb.z), at = Math.min(ahead(a), clamp((Math.hypot(vb.x, vb.z) - .1) * 5, 0, 1)); yaw = clamp(a, -1.15, 1.15) * at; pit = at * clamp(-Math.atan2(vb.y, Math.hypot(vb.x, vb.z)), -.5, [this.own, ...this.acc].some(q => q && q.visible && q.userData.spot === 'neck') ? .16 : .5); } // a chin stays off a bow tie
    /* it sets off gently and comes to rest gently, whatever it looks at next, and how closely it looks (keen) changes just as softly */
    const L = this.look; eased(L, 'x', yaw, dt || 0); eased(L, 'y', pit, dt || 0); eased(L, 'k', this.keen ? 1 : 0, dt || 0);
    const e = L.k, hx = this.face.hx * (1 - .5 * e) + nod + L.y * (.75 + .15 * e) - b.chest * .4, hy = this.face.hy * (1 - .7 * e) + L.x * (.72 + .22 * e) + Math.sin(t * .37) * .03 * life, hz = this.face.hz - sway * .5;
    B.head.rotation.set(hx, hy, hz, 'YXZ');
    /* arms */
    for (const s of ['L', 'R']) {
      const g = s === 'L' ? 1 : -1, R = this.armRest[s], a = b['a' + s], f = b['f' + s], wob = s === 'L' ? armL : armR, sit_ = kind === 'wings' ? .0 : 0;
      const cl = this.clapArm(s, g, b.clap, this.palms ? 0 : t);      // palms: they meet and stay together, as in prayer
      const ot = this.outOf(s, g, a, f);
      vb.set(ot[0], ot[1], ot[2]); if (cl) vb.normalize().lerp(cl.a, b.clap); dirTo(R.a, vb, qa); B['arm' + s].quaternion.copy(qa);
      vc.set(ot[3], ot[4], ot[5]).normalize(); if (cl) vc.lerp(cl.f, b.clap).normalize(); qb.setFromUnitVectors(R.f, vc);
      if (wob) { qc.setFromEuler(ea.set(0, 0, wob * g)); if (an === 'cheer' || an === 'jump') B['arm' + s].quaternion.premultiply(qc); qb.premultiply(qc); }
      if (this.thumbRest[s]) this.thumbUp(s, g, qb, b); else if (b['palm' + s]) qb.premultiply(qc.setFromAxisAngle(va.set(f[0] * g, f[1], f[2]).normalize(), b['palm' + s] * g));
      qa.copy(B['arm' + s].quaternion).invert().multiply(qb); B['fore' + s].quaternion.copy(qa);
      if (cl) this.clapHand(s, g, b.clap, qb);
      const held = this.grips && this.grips[s] ? this.gripArm(s, g, this.grips[s]) : this.letGo(s), c = mix(this.keeps === s ? .82 /* something small in the hand: the electric skateboard's remote */ : b['curl' + s], held ? this.grips[s].userData.curl ?? .95 : .95, held), pt = b['point' + s] * (1 - held);
      if (B['fingers' + s]) this.curl(s, c, pt, g);
      if (B['fan1' + s]) this.fan(s, b['fan' + s] * (1 - held) * (this.keeps === s ? .3 : 1), g, t, an, w, held ? mix(1, this.palm(s).fold, held) : 1);
    }
    if (this.acc.some(q => q.userData.under)) { const on = !!this.straps && this.straps.some(m => m.userData.cloth); if (on !== !!this.inside) { this.inside = on; const hem = on ? (this.straps.find(m => m.userData.hem) || { userData: {} }).userData.hem : 0; for (const q of this.acc) if (q.userData.under) { if (q.userData.legs) q.traverse(m => tuck(m, hem)); else q.visible = !on; } if (this.coat) this.coat.stale = true; } }      // under a flying jacket
    for (const q of [this.own, ...this.acc]) if (q && q.userData.spot === 'neck') { const u = q.userData, k = this.straps && this.straps.some(m => m.userData.cloth) ? u.place === 'body' ? 1.34 : 1.17 : 1; if (!u.size) u.size = q.scale.clone(); if (u.over !== k) { u.over = k; q.scale.set(u.size.x * k, u.size.y, u.size.z * k); } } // what goes round a neck lies over a jacket's collar
    /* legs, ears, tail */
    for (const s of ['L', 'R']) { const g = s === 'L' ? 1 : -1, L = B['leg' + s], Ft = B['foot' + s]; if (L) { const lg = -(sit * (info.sitLeg ?? 1.35)) - (s === 'L' ? b.legL : b.legR) - legK * .35; const as = this.astride; /* over a saddle: [how far down again, how far out, how the sole stands] */ L.rotation.set(lg + (as ? as[0] * sit : 0), sit * .22 * g, sit * (as ? as[1] : .10) * g); if (Ft) Ft.rotation.x = sit * (info.sitFoot ?? .1) + (as ? as[2] * sit : 0) + legK * (this.id === 'wally' ? .35 : .5) + (this.id === 'wally' ? Math.min(0, s === 'L' ? b.legL : b.legR) * .7 : 0); } // long feet stay level when he goes down in the knees, and when a leg goes back
      const E = B['ear' + s]; if (E) { const fl = Math.pow(Math.max(0, Math.sin(t * .9 + g * 1.3)), 40) * .22 * life; const k = this.earsHeld ? .3 : 1; /* in a hat's opening they move less */ E.rotation.set((-this.face.up * .10 + this.face.hx * .3) * k, 0, (-this.face.up * .08 + (this.faceTo.tilt > .5 ? -.22 : 0) + fl) * g * k); } }
    if (B.tail1) { const sw = Math.sin(t * 1.4) * (kind === 'fins' ? .02 : .10) * life + (an === 'cheer' ? Math.sin(t * 9) * .2 * w : 0);
      if (kind === 'fins' && this.aside) { B.tail1.rotation.set(this.aside[0], this.aside[1], this.aside[2] + sw); if (B.tail2) B.tail2.rotation.set(this.aside[3], 0, this.aside[4] + sw); } // the tail lies along a seat
      else if (kind === 'fins') { B.tail1.rotation.set(-sit * 1.15 + up * .9, 0, sw); if (B.tail2) B.tail2.rotation.set(-sit * .35 + up * 1.2, 0, sw); }
      else { B.tail1.rotation.set(-sit * (info.sitTail ?? -.35) + up * .3 + (this.aside || 0), sw * (this.aside ? .5 : 1), 0); if (B.tail2) B.tail2.rotation.set(up * .3, sw * 1.3, 0); } }
    if (b.knee > .002 || this.knelt) this.kneel(b.knee);
    if (this.step) this.step();      // somebody who walks for themselves: feet, arms and body on top of all this (walk3d.js)
    if (this.feels) this.feels(now);      // and a feeling on top of whatever they are at (feelings3d.js)
  }
  /* no arm goes into its own body: an elbow or a hand that a pose would put inside comes out to the nearest place on the skin.
     How wide the body is at each height is read from the model once; what the sheet draws close to it stays close */
  girth() {
    const m = this.entry; if (m.girth) return m.girth; const g = this.mesh.geometry, P = g.attributes.position, I = g.attributes.skinIndex, W = g.attributes.skinWeight, N = this.skeleton.bones.map(b => /^(root|hips|chest)$/.test(b.name)), n = 28, t = Array.from({ length: n }, () => [0, -9, 9]);
    for (let i = 0; i < P.count; i++) { let k = 0; for (let q = 1; q < 4; q++) if (W.getComponent(i, q) > W.getComponent(i, k)) k = q; if (!N[I.getComponent(i, k)]) continue; const x = Math.abs(P.getX(i)) * 2.2, z = P.getZ(i) * 2.2, r = t[clamp(Math.floor(P.getY(i) * 2.2 / .05), 0, n - 1)]; r[0] = Math.max(r[0], x); r[1] = Math.max(r[1], z); r[2] = Math.min(r[2], z); }
    return m.girth = t.map((r, i) => r[0] ? r : t.slice(0, i).reverse().find(q => q[0]) || [.01, .01, -.01]);
  }
  /* how far a point (with some air round it) stands from the middle of the body: 1 is on the skin. out: moves it there */
  round(p, air, k, out, hand) {
    const t = this.girth(), h = clamp(p.y / .05 - .5, 0, t.length - 1.001), i = Math.floor(h), u = h - i, A = t[i], B = t[i + 1], w = (mix(A[0], B[0], u) + air) * k, f = mix(A[1], B[1], u) + air, r = mix(A[2], B[2], u) - air, c = (f + r) / 2, d = (f - r) / 2 * k, q = Math.hypot(p.x / w, (p.z - c) / d);
    if (out && q < 1 && p.y < 1.12) { const e = Math.max(q, .12), X = p.x / e, Z = c + (p.z - c) / e, l = Math.abs(p.x) / w, v = hand && p.z > c ? clamp((.92 - l) / .3, 0, 1) : 0; p.z = mix(Z, c + d * Math.sqrt(Math.max(0, 1 - l * l)), v); p.x = mix(X, p.x, v); } // a hand in front comes straight forward, so two hands still meet
    return q;
  }
  outOf(s, g, a, f) {
    const o = this.arms || (this.arms = { L: [0, 0, 0, 0, 0, 0], R: [0, 0, 0, 0, 0, 0] }), r = o[s], S = this.armAt[s], B = this.bones; vb.set(a[0] * g, a[1], a[2]).normalize(); vc.set(f[0] * g, f[1], f[2]); vc.z += Math.max(0, .9 - vc.length()) * 1.8; vc.normalize();      // from down to up a forearm swings round in front, not through the chest
    if (this.info.kind !== 'fins') {
      const l1 = B['fore' + s].userData.rest.length(), l2 = B['hand' + s].userData.rest.length() + .07, E = vd, H = ve;
      const n = this.near || (this.near = {}); if (!n[s]) { E.copy(this.armRest[s].a).set(this.hang.a[0] * g, this.hang.a[1], this.hang.a[2]).normalize().multiplyScalar(l1).add(S); H.set(this.hang.f[0] * g, this.hang.f[1], this.hang.f[2]).normalize().multiplyScalar(l2).add(E); n[s] = [Math.min(1, this.round(E, .07, 1)), Math.min(1, this.round(H, .085, 1))]; }
      E.copy(vb).multiplyScalar(l1).add(S); H.copy(vc).multiplyScalar(l2).add(E); this.round(E, .07, n[s][0], true); vb.copy(E).sub(S).normalize(); E.copy(vb).multiplyScalar(l1).add(S); this.round(H, .085, n[s][1], true, true); vc.copy(H).sub(E).normalize();
    }
    /* wings opened wide would go through whoever stands beside them. narrow (0 to 1): they go up instead of out, as arms do in a crowd */
    if (this.narrow && (this.id === 'maggie' || this.id === 'kiki')) for (const v of [vb, vc]) if (v.x * g > .44 && v.y > -.6) { const x = mix(v.x * g, .44, this.narrow); v.y += (v.x * g - x) * .9 + .15 * this.narrow; v.x = x * g; v.normalize(); }
    r[0] = vb.x; r[1] = vb.y; r[2] = vb.z; r[3] = vc.x; r[4] = vc.y; r[5] = vc.z; return r;
  }
  /* the hands hold something: a wheel, a handlebar, the bar of a glider. g: { L, R }, each an Object3D in the middle of the
     place to hold: its x runs along the bar, its y points from the bar to the back of the hand, userData.r is the bar's
     half thickness. The palm lies on the bar and never in it; the wheel turns, the hands go with it. null lets go */
  rests(on) { if (this.acc) hang(this, on); if (this.coat) this.coat.stale = true; return this; }
  /* every bone back where it was made, whatever a move has done to it: asked by every seat (ride3d.js, race3d.js), and tests/clip-seat.mjs pushes each bone away first to see it come back */
  home() { for (const n in this.bones) { const b = this.bones[n], r = b.isBone && b.userData.rest; if (r && r.isVector3) b.position.copy(r); } this.bones.head.scale.setScalar(1); return this; }
  /* long feathers on the head laid lower for a while (under a glider's wing); hold() stands them up again */
  plumed(k) { const c = this.bones.crest; if (c && !this.plume) { this.plume = c.scale.x; c.scale.multiplyScalar(k); } return this; }
  hold(g) { if (this.plume) { this.bones.crest.scale.setScalar(this.plume); this.plume = 0; } if (g && !this.grips) this.gripT = 0; this.grips = g; this.aside = this.astride = null; hang(this, false); for (const m of this.straps || []) { m.removeFromParent(); m.geometry.dispose(); const i = this.coat ? this.coat.on.indexOf(m) : -1; if (i >= 0) { this.coat.on.splice(i, 1); this.coat.stale = true; } } this.straps = []; return this; }
  /* the body's girth for clothes: read along every edge of the skin, not only at its corners (a light figure has few), and
     wide enough for the places between front and side that stand out of an oval */
  bulk() {
    const G = this.mesh.geometry, P = G.attributes.position, F = G.index, I = G.attributes.skinIndex, W = G.attributes.skinWeight, N = this.skeleton.bones.map(b => /^(root|hips|chest)$/.test(b.name)), t = this.girth().map(r => r.slice()), n = t.length, on = [], C = [];
    for (let i = 0; i < P.count; i++) { let k = 0; for (let q = 1; q < 4; q++) if (W.getComponent(i, q) > W.getComponent(i, k)) k = q; on.push(N[I.getComponent(i, k)]); }
    for (let i = 0; i < F.count; i += 3) for (let q = 0; q < 3; q++) { const a = F.getX(i + q), b = F.getX(i + (q + 1) % 3); if (a > b || !on[a] || !on[b]) continue; const k = Math.max(1, Math.ceil(Math.abs(P.getY(a) - P.getY(b)) * 2.2 / .025)); for (let j = 0; j <= k; j++) C.push([mix(P.getX(a), P.getX(b), j / k) * 2.2, mix(P.getY(a), P.getY(b), j / k) * 2.2, mix(P.getZ(a), P.getZ(b), j / k) * 2.2]); }
    const row = y => t[clamp(Math.floor(y / .05), 0, n - 1)]; for (const [x, y, z] of C) { const r = row(y); r[0] = Math.max(r[0], Math.abs(x)); r[1] = Math.max(r[1], z); r[2] = Math.min(r[2], z); }
    const k = t.map(() => 1); for (const [x, y, z] of C) { const r = row(y), i = t.indexOf(r); k[i] = Math.max(k[i], Math.hypot(x / r[0], (z - (r[1] + r[2]) / 2) / ((r[1] - r[2]) / 2))); }
    return t.map((r, i) => { const q = Math.min(k[i], 1.1), c = (r[1] + r[2]) / 2, d = (r[1] - r[2]) / 2 * q; return [r[0] * q, c + d, c - d]; });
  }
  /* a place on the skin of the body, in the chest's own space: y high, deg from the front, out above the skin */
  skinAt(y, deg, out, to = V(0, 0, 0)) {
    const m = this.entry; if (!m.hangs) { const g = this.bulk(), t = m.hangs = g.map(r => r.slice()); let w = 0; g.forEach((r, i) => { if (i * .05 < 1.1 && r[0] > g[w][0]) w = i; }); for (let i = w - 1; i >= 0; i--) t[i] = [Math.max(t[i][0], t[i + 1][0] * .962), Math.max(t[i][1], t[i + 1][1] * .962), Math.min(t[i][2], t[i + 1][2] * .962)]; } // below the widest place cloth hangs down, it doesn't follow the legs
    const t = m.hangs, q = clamp(y / .05 - .5, 0, t.length - 1.001), k = Math.floor(q), u = q - k, X = mix(t[k][0], t[k + 1][0], u), F = mix(t[k][1], t[k + 1][1], u), R = mix(t[k][2], t[k + 1][2], u), a = deg * Math.PI / 180, z = Math.cos(a), r = this.bones.chest.userData.rest, h = this.bones.hips.userData.rest;
    return to.set(Math.sin(a) * (X + out) - r.x - h.x, y - r.y - h.y, (F + R) / 2 + z * ((F - R) / 2 + out) - r.z - h.z);
  }
  /* cloth round the body (the flying jacket of a glider's pilot): lies on the skin and moves with the chest; the fur is pressed flat under it.
     rows: [height, how far off the skin], from the hem up; from, to: degrees from the front, all round unless said */
  wrap(rows, from = -180, to = 180) {
    const n = Math.max(1, Math.round((to - from) / (this.info.lite ? 12 : 8))), P = [], I = [], w = rows.length, v = V(0, 0, 0);
    for (let i = 0; i <= n; i++) for (const [y, o] of rows) { this.skinAt(y, from + (to - from) * i / n, o, v); P.push(v.x, v.y, v.z); }
    for (let i = 0; i < n; i++) for (let j = 0; j < w - 1; j++) { const a = i * w + j, b = a + w; I.push(a, b, a + 1, b, b + 1, a + 1); }
    const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(P, 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute(new Float32Array(P.length / 3 * 2), 2)); g.setIndex(I); g.computeVertexNormals();
    if (to - from > 359) { const N = g.attributes.normal; for (let j = 0; j < w; j++) { v.fromBufferAttribute(N, j).add(V(N.getX(n * w + j), N.getY(n * w + j), N.getZ(n * w + j))).normalize(); N.setXYZ(j, v.x, v.y, v.z); N.setXYZ(n * w + j, v.x, v.y, v.z); } }
    return g;
  }
  /* puts such a piece on: it goes with the chest until the hands let go */
  strap(m) { m.userData.cloth = true; this.bones.chest.add(m); if (this.coat) { this.coat.on.push(m); this.coat.stale = true; } this.straps.push(m); return m; }
  /* where the bar lies in a hand, read from the model once: how far from the wrist, and how far the palm's skin is from the bone */
  palm(s) {
    const m = this.entry, all = m.palms || (m.palms = {}); const key = s + (this.grips && this.grips.kind || ''); if (all[key]) return all[key]; const g = this.mesh.geometry, P = g.attributes.position, I = g.attributes.skinIndex, W = g.attributes.skinWeight, N = this.skeleton.bones.map(b => /^(hand|fingers|index|thumb|fan\d)/.test(b.name) && b.name.endsWith(s)), f = this.armRest[s].f, H = this.handAt[s], sg = s === 'L' ? 1 : -1;
    const n = V(0, 0, 0).crossVectors(f, V(0, 0, 1)).normalize(); if (n.x * sg > 0) n.negate(); const D = [], v = V(0, 0, 0);
    for (let i = 0; i < P.count; i++) { let k = 0; for (let q = 1; q < 4; q++) if (W.getComponent(i, q) > W.getComponent(i, k)) k = q; if (!N[I.getComponent(i, k)]) continue; v.set(P.getX(i) * 2.2, P.getY(i) * 2.2, P.getZ(i) * 2.2).sub(H); D.push([v.dot(f), v.dot(n)]); }
    const far = D.map(d => d[0]).sort((a, b) => a - b)[Math.floor(D.length * .96)] || .1, at = clamp(far * .52, .03, .11); let skin = 0; for (const d of D) if (Math.abs(d[0] - at) < .03) skin = Math.max(skin, d[1]);
    return all[key] = { n, at, skin: Math.min(skin, .09), i: Array.from({ length: P.count }, (_, i) => i).filter(i => { let k = 0; for (let q = 1; q < 4; q++) if (W.getComponent(i, q) > W.getComponent(i, k)) k = q; return N[I.getComponent(i, k)]; }), n_: 0, fold: clamp(.24 / far, .5, 1) };
  }
  /* one arm, from the shoulder to the bar: the elbow out and down, a little give in both halves when it is just too far.
     Out of reach (a driver turned to the screen) the hand lets go softly */
  gripArm(s, g, bar) {
    const B = this.bones, A = B['arm' + s], F = B['fore' + s], H = B['hand' + s], C = B.chest, p = this.palm(s), t = this.gripAt || (this.gripAt = { b: V(0, 0, 0), y: V(0, 0, 0), n: V(0, 0, 0), f: V(0, 0, 0), w: V(0, 0, 0), e: V(0, 0, 0), h: V(0, 0, 0), a: V(0, 0, 0), was: V(0, 0, 0) });
    if (s === 'L' || !this.grips.L) C.updateWorldMatrix(true, false); bar.updateWorldMatrix(true, false);
    C.worldToLocal(t.b.setFromMatrixPosition(bar.matrixWorld)); C.worldToLocal(t.y.set(0, 1, 0).applyMatrix4(bar.matrixWorld)).sub(t.b); const k1 = t.y.length(), r = (bar.userData.r || .03) * k1; t.y.divideScalar(k1);
    const l1 = F.userData.rest.length(), l2 = H.userData.rest.length(), S0 = A.userData.rest || (A.userData.rest = A.position.clone());
    t.f.copy(t.b).sub(S0); const far = t.f.length(), over = clamp(far - (l1 + l2) - p.at * .8, 0, SHRUG); A.position.copy(S0).addScaledVector(t.f.divideScalar(far), over); let k = 1, a = l1;   // the shoulder comes forward first, as ours do
    /* which way the forearm points and which way the palm lies hang on each other, so it is found by trying. Each picture began anew, and where there are two answers, near one's own shoulder most of all, a hand went to and fro between them:
       in 13 Universe it goes on from the picture before, a fifth of a step at a time */
    const K = this.gentle ? this.gripOn || (this.gripOn = { L: V(0, 0, 0), R: V(0, 0, 0) }) : null, was = K && this.held && this.held[s] && K[s].lengthSq() > .5; if (was) t.f.copy(K[s]);
    for (let i = 0, N = !K ? 4 : was ? 8 : 40; i < N; i++) {
      if (K) t.was.copy(t.f);
      t.n.copy(t.y).negate().addScaledVector(t.f, t.y.dot(t.f)).normalize(); t.w.copy(t.b).addScaledVector(t.n, -(p.skin + r)).addScaledVector(t.f, -p.at).sub(A.position);
      const d = t.w.length(); k = Math.max(1, d / ((l1 + l2) * .985)); const c = Math.min(k, GIVE), m1_ = l1 * c, m2_ = l2 * c, D = Math.min(d, (m1_ + m2_) * .999); a = m1_; const x = clamp((D * D + m1_ * m1_ - m2_ * m2_) / (2 * D), -m1_, m1_), h = Math.sqrt(Math.max(0, m1_ * m1_ - x * x));
      t.a.copy(t.w).divideScalar(d); t.h.set(g * .8, -.6, -.15); t.h.addScaledVector(t.a, -t.h.dot(t.a)).normalize(); t.e.copy(t.a).multiplyScalar(x).addScaledVector(t.h, h); t.f.copy(t.a).multiplyScalar(D).sub(t.e).normalize(); if (K && i < N - 1) { t.f.multiplyScalar(.2).addScaledVector(t.was, .8); if (t.f.lengthSq() < .01) t.f.copy(t.was); t.f.normalize(); }
    }
    if (K) K[s].copy(t.f);
    let w = 1 - clamp((k - 1.36) / .3, 0, 1); const c = Math.min(k, GIVE); if (w <= 0) return this.letGo(s); if (K) { const u = clamp((this.gripT ?? 9) / .32, 0, 1); w *= Math.max(.001, u * u * (3 - 2 * u)); } /* a hand takes a third of a second to take hold: one hops on meanwhile, and the bar goes by from above the head to the chest */
    const R = this.armRest[s]; dirTo(R.a, t.e, qa); m1.makeBasis(R.f, p.n, vc.crossVectors(R.f, p.n)); m2.makeBasis(t.f, t.n, vd.crossVectors(t.f, t.n)); m2.multiply(m1.transpose()); qb.setFromRotationMatrix(m2); qb.premultiply(qc.copy(qa).invert());
    A.quaternion.slerp(qa, w); F.quaternion.slerp(qb, w); H.quaternion.slerp(qc.identity(), w); (this.held || (this.held = {}))[s] = true;
    F.position.copy(F.userData.rest).multiplyScalar(1 + (c - 1) * w); H.position.copy(H.userData.rest).multiplyScalar(1 + (c - 1) * w);
    if (p.n_ < 6 && k <= GIVE) this.settle(s, p, bar, r / k1); return w;
  }
  /* the first times a hand holds a bar: measured on its own skin, fingers bent, how far it still is from the bar or in it, and set right */
  settle(s, p, bar, r) {
    p.n_++; if (p.n_ < 2) return; this.root.updateMatrixWorld(true); bar.updateWorldMatrix(true, false); const v = V(0, 0, 0), M = bar.matrixWorld.clone().invert().multiply(this.mesh.matrixWorld), k = V(0, 0, 0).setFromMatrixColumn(this.bones.chest.matrixWorld, 0).length() / V(0, 0, 0).setFromMatrixColumn(bar.matrixWorld, 0).length(); let d = 9;
    for (const i of p.i) { this.mesh.getVertexPosition(i, v); v.applyMatrix4(M); if (Math.abs(v.x) < .11) d = Math.min(d, Math.hypot(v.y, v.z) - r); }
    if (d < 9) p.skin = clamp(p.skin - (d - .002) / k * .9, -.02, .2);
  }
  letGo(s) { if (this.held && this.held[s]) { const A = this.bones['arm' + s]; if (A.userData.rest) A.position.copy(A.userData.rest); const F = this.bones['fore' + s], H = this.bones['hand' + s]; F.position.copy(F.userData.rest); H.position.copy(H.userData.rest); H.quaternion.identity(); this.held[s] = false; } return 0; }
  /* turn a raised hand about its own length until the thumb points where the pose wants it, never under the hand */
  thumbUp(s, g, q, b) {
    const f = va.copy(this.armRest[s].f).applyQuaternion(q), w = b['up' + s], H = this.bones['hand' + s].quaternion.identity(); if (w < .001) return;
    const now = vb.copy(this.thumbRest[s]).applyQuaternion(q), T = b['thumb' + s], to = vd.set(T[0] * g, T[1], T[2]); to.addScaledVector(f, -to.dot(f)); if (to.lengthSq() < 1e-4) return; to.normalize();
    const turn = Math.atan2(ve.crossVectors(now, to).dot(f), now.dot(to)) * w * .5; // half in the forearm, half in the wrist, so neither is wrung
    q.premultiply(qc.setFromAxisAngle(f, turn)); H.setFromAxisAngle(this.armRest[s].f, turn);
  }
  /* clapping: the wrists go to the middle and apart again; a short arm grows a little for it, as in a cartoon */
  clapArm(s, g, w, t) {
    const B = this.bones, F = B['fore' + s], H = B['hand' + s];
    if (w < .002) { if (this.clapped) { F.position.copy(F.userData.rest); H.position.copy(H.userData.rest); H.quaternion.identity(); if (s === 'R') this.clapped = false; } return null; }
    this.clapped = true; const C = CLAP[this.id], apart = (this.calm ? .3 : Math.pow(Math.abs(Math.sin(t * 7.4)), .8)) * .17 * (C[3] || 1), W = ve.set((C[0] + apart) * g, C[1] - apart * .25 - (this.palms ? .075 : 0) /* in prayer below the chin, not over the mouth */, C[2] - apart * .5).sub(this.armAt[s]);
    const l1 = F.userData.rest.length(), l2 = H.userData.rest.length(), d = W.length(), k = Math.max(1, d / ((l1 + l2) * .94)), a = l1 * k, x = (d * d + a * a - l2 * l2 * k * k) / (2 * d), h = Math.sqrt(Math.max(0, a * a - x * x));
    W.divideScalar(d); const el = vd.set(g * .8, -.6, 0); el.addScaledVector(W, -el.dot(W)).normalize(); const out = this.clapOut || (this.clapOut = { a: V(0, 0, 0), f: V(0, 0, 0) });
    out.a.copy(W).multiplyScalar(x).addScaledVector(el, h); out.f.copy(W).multiplyScalar(d).sub(out.a).normalize(); out.a.normalize();
    F.position.copy(F.userData.rest).multiplyScalar(1 + (k - 1) * w); H.position.copy(H.userData.rest).multiplyScalar(1 + (k - 1) * w); return out;
  }
  /* the hand itself: fingers up, the palm towards the other one, the thumb on the chest's side */
  clapHand(s, g, w, fore) {
    const T = TIPS[this.id]; if (T) { va.copy(this.armRest[s].f).applyQuaternion(fore); vb.set(T[0] * g, T[1], T[2]).normalize(); qa.setFromUnitVectors(va, vb).multiply(fore); this.bones['hand' + s].quaternion.identity().slerp(qc.copy(fore).invert().multiply(qa), w); return; }
    if (!this.thumbRest[s]) return; // a long wing stays in one line with its arm
    const f = vd.set(-.06 * g, .86, .50).normalize(), th = ve.set(0, .5, -.86); th.addScaledVector(f, -th.dot(f)).normalize();
    m1.makeBasis(va.copy(this.armRest[s].f), vb.copy(this.thumbRest[s]), vc.crossVectors(va, vb)); m2.makeBasis(f, th, vc.crossVectors(f, th)); m2.multiply(m1.transpose());
    qa.setFromRotationMatrix(m2); qc.copy(fore).invert().multiply(qa); this.bones['hand' + s].quaternion.slerp(qc, w);
  }
  curl(s, c, pt, g) {
    const B = this.bones, R = this.armRest[s].f, ax = va.set(0, 0, 1).cross(R).normalize(); // across the palm
    /* fingers fold towards the body side of the hand */
    const n = vb.crossVectors(R, V(0, 0, 1)).normalize(), side = n.x * g > 0 ? 1 : -1;
    qc.setFromAxisAngle(V(0, 0, 1), -g * c * 1.75); B['fingers' + s].quaternion.copy(qc);
    qc.setFromAxisAngle(V(0, 0, 1), -g * c * 1.75 * (1 - pt)); B['index' + s].quaternion.copy(qc);
    qc.setFromAxisAngle(V(0, 0, 1), -g * c * .7); B['thumb' + s].quaternion.copy(qc);
    B['fingers' + s].scale.setScalar(1 - .42 * c); B['index' + s].scale.setScalar(1 - .42 * c * (1 - pt) + .18 * pt * c); B['thumb' + s].scale.setScalar(1 - .25 * c);
  }
  fan(s, k, g, t, an, w, fold = 1) {
    const B = this.bones, n = this.info.fans || 5, flap = an === 'wave' || an === 'cheer' || an === 'jump' ? Math.sin(t * 9) * .06 * w : 0;
    for (let i = 1; i <= n; i++) { const b = B['fan' + i + s]; if (!b) continue; const r = b.userData.open || (b.userData.open = (this.info.fanOpen || [])[i - 1] || [0, 0, 0]); b.rotation.set(r[0] * k, r[1] * k * g, (r[2] * k + flap * i / n) * g); b.scale.setScalar(fold); }   // long feathers slide together round a bar
  }
  face_(now) {
    const f = this.face, u = this.material.userData.u, F = this.info.face, e = F.eye, b = F.brow, m = F.mouth;
    /* blinks come from the player's id and the clock, nothing else */
    const slot = Math.floor(now / 3.7), at = slot * 3.7 + hash(this.seed, slot) * 2.9, d = now - at, bl = d > 0 && d < .17 ? Math.sin(d / .17 * Math.PI) : 0, lid = Math.max(f.lid, bl);
    const arc = f.lid > .3 ? f.arc : .38, sh = f.lid > .3 ? f.shift : -.28;
    u.uLidL.value.set(lid, f.low, arc, sh); u.uLidR.value.set(lid, f.low, arc, sh); u.uTeeth.value.set(...(m && m.teeth || [0, 0]), f.teeth);
    const near = this.look.k || 0, gx = clamp(f.gx * .05 * (1 - .8 * near) + this.look.x * (.035 - .027 * near), -.055, .055), gy = clamp(f.gy * .05 - this.look.y * .035, -.05, .05);
    u.uGaze.value.set(gx, gy, f.big); u.uSpark.value = f.spark;
    if (b) { const R = f.up * .055; const T = b.t * (b.auto ? clamp(Math.abs(f.tilt) * 2.2 + Math.abs(f.tiltR) * 2 - .15, 0, 1) : 1); u.uBrowL.value.set(R, b.rot - f.tilt * .75, b.h, T); u.uBrowR.value.set(R + f.upR * .05, b.rot - (f.tilt + f.tiltR) * .75, b.h, T); }
    const tk = this.talking * (.35 + .65 * Math.abs(Math.sin(now * 9.1 + Math.sin(now * 3.3) * 2)));
    if (m) {
      const W = m.w * f.wide, op = Math.max(f.open, tk * .6) * (m.open || .13);
      u.uMouth.value.set(m.y, W, m.curve * f.curve * f.wide, m.cleft * (1 - .55 * clamp(f.open * 1.5, 0, 1)) * clamp(f.wide * 1.3 - .2, .2, 1)); u.uMouthB.value.set(m.t, op, f.skew, f.o * (1 - this.talking));
    }
    const J = this.bones.jaw; if (J) J.rotation.x = Math.max(f.jaw, f.open * .6, f.o * .4, tk * .6, (this.sung || 0) * 1.5) * (this.info.jaw ?? .10);
  }
  dispose() {
    this.hold(null); this.root.removeFromParent(); if (this.coat) this.coat.dispose(); this.material.dispose(); this.skeleton.dispose();
    if (this.skin && --this.skin.users <= 0) { this.skin.tex?.dispose(); if (skins.get(this.skin.key) === this.skin) skins.delete(this.skin.key); }
    if (--this.entry.users <= 0) { this.entry.geo?.dispose(); this.entry.tex?.dispose(); for (const [k, v] of cache) if (v === this.entry) cache.delete(k); }
  }
}
/* o: { detail: 'full' | 'light', seed: player id, calm: reduced motion, shadows: bool,
        look: what the player wears ({ col: 'c-koala-sky', eye: 'hazel' }, shells.js); one that isn't this character's is left out } */
/* somebody of the world who is no player's character, built on the same bones: 'merchants/quokka' (merchants3d.js). tint: another shade of the whole coat */
export async function loadFolk(file, o = {}) { const e = fetchModel(file, o.detail === 'light'); e.users++; try { const c = new Character(e, await e.ready, { ...o, bare: true }); c.gentle = true; if (o.tint) for (const m of [c.material, c.coat && c.coat.material]) if (m) m.color.setRGB(...o.tint); return c; } catch (x) { e.users--; throw x; } }
export async function loadCharacter(id, o = {}) {
  id = AVATAR_TO_CHARACTER[id] || id; if (!CHARACTER_IDS.includes(id)) id = CHARACTER_IDS[0];
  const light = o.detail === 'light', e = fetchModel(id, light), skin = skinOf(id, o.look), s = skin ? fetchSkin(id, skin, light) : null; e.users++; if (s) { s.skin = skin; s.users++; }
  // a skin that doesn't come (no line just now) leaves the usual one: nobody is missing for a colour
  try { const m = await e.ready, [tex] = await Promise.all([s ? s.ready.catch(() => null) : null, needs(o.look, light)]); if (s && !tex) s.users--; await cutAhead(id, o, bare => { e.users++; return new Character(e, m, bare); }); o = { ...o, skinned: tex ? s : null }; return new Character(e, m, o); } catch (x) { e.users--; if (s) s.users--; throw x; }
}
