/* tests/check-v2-trails.js · dust, sparks, spray and wheel tracks don't flicker (the sums alone, half a second; tests/trails.mjs looks at the pictures)
   The owner, 2 Jan 2027: "some of the dust or something particles behind the vehicles when going around are sometimes flickering". Five things did it, and each is asked here:
   a grain whose last picture had no number for how full it is (every one of them; a chip may draw that as a spot), a puff cut off in a hard line by the ground, a grain that made room for a new one while it was still seen, one that was there from one picture to the next, and notches in a track that rush past. */
const fs = require('fs'), path = require('path'), root = process.env.TP_ROOT || path.join(__dirname, '..'), read = f => fs.readFileSync(path.join(root, f), 'utf8');
let n = 0, bad = 0; const check = (w, ok, x) => { n++; if (!ok) { bad++; console.log('FAIL ' + w + (x === undefined ? '' : ': ' + JSON.stringify(x))); } };
(async () => {
  const src = read('spray.js').replace(/from '\.\/vendor\/[^']+'/, "from '" + require('url').pathToFileURL(path.join(root, 'vendor/three-0.160.0.module.min.js')).href + "'"), T = await import('data:text/javascript;base64,' + Buffer.from(src).toString('base64'));
  const made = []; const S = { add: o => made.push(o) }, D = T.spray(S, 40, (x, y, z, o) => o.set(x, y, z), () => 2), A = made[0].geometry.attributes.a.array, F = made[0].geometry.attributes.f && made[0].geometry.attributes.f.array;
  /* twice as many as there is room for, a second and a half long */ let worst = 0, last = new Float32Array(40), owed = 0, odd = 0; for (let k = 0; k < 90; k++) { owed += 1; while (owed >= 1) { owed--; D.puff(k, 3, 0, 1, 0, 0, .5, .83, 1, '#ffffff', 0); D.puff(-k, 3, 0, 1, 0, 0, .5, .83, 1, '#ffffff', 0); } D.step(1 / 60, 800); for (let i = 0; i < 40; i++) { if (!(A[i] >= 0 && A[i] <= 1)) odd++; worst = Math.max(worst, last[i] - A[i]); last[i] = A[i]; } }
  check('no grain goes while it is still seen, however many there are', worst < .25, +worst.toFixed(2));
  check('every grain is a number, in its last picture too', !odd, odd);
  /* one light that stands at a wheel */ let most = 0, was = 0; const E = T.spray({ add: o => made.push(o) }, 40, (x, y, z, o) => o.set(x, y, z)), B = made[1].geometry.attributes.a.array; E.puff(0, 1, 0, 0, 0, 0, 1, .47, 1, '#ffffff', 0); for (let k = 0; k < 40; k++) { E.step(1 / 60, 800); const a = Math.max(...B); most = Math.max(most, Math.abs(a - was)); was = a; }
  check('a grain comes and goes softly', most < .3, +most.toFixed(2));
  check('a puff knows how high it is over the ground', F && F.some(v => v > .5 && v < 1.5) , F && F.slice(0, 3)); check('and thins out towards it', /high = vg\.z \+/.test(read('spray.js')));
  check('vehicles say where the ground is', /spray\(S, o\.lite \? \d+ : \d+, G\.show, \(x, z\) => level\(G, x, z\)\)/.test(read('ride3d.js')));
  const W = read('world-tracks.js'); check('the notches in a track are not drawn while one rushes past', /\* \(1\. - uGo\)/.test(W) && /uGo\.value = /.test(W)); check('and never finer than the picture', /gW = fwidth\(vU\); bool wheel/.test(W) && /gW\.y \* vL/.test(W) /* asked first of all: tests/check-v24830.js */); check('a piece of track fades before its place is needed', /mod\(uPut/.test(W));
  /* the light of a drift: enough of its grains at any time that one coming or going isn't seen */ const R = read('ride3d.js'), m = R.match(/if \(n && m % 4 < 2\) dust\.puff\([^;]*?\.95 \+ n \* \.25, (\.\d+), (\.\d+),/), few = R.match(/r\.spk = \(r\.spk \|\| 0\) \+ dt \* \(o\.lite \? (\d+)/);
  check('the light of a drift stands, it does not pulse', m && few && few[1] / 2 * m[1] >= 5, m && few && [few[1], m[1]]);
  console.log('check-v2-trails: ' + (bad ? bad + ' of ' + n + ' failed' : n + ' passed')); process.exit(bad ? 1 : 0);
})().catch(e => { console.log('FAIL', e); process.exit(1); });
