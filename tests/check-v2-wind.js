/* tests/check-v2-wind.js · nothing in a shader multiplies the page's age by something that changes
   The owner, 2 Jan 2027, at the harbour: "Flags like here sometimes wave too fast (fix elsewhere it is happening)".
   uT is how long the page has been open. sin(uT * (4. + gust)) looks right for a minute; after ten the gust, by changing a little, pushes six hundred seconds back and forth, and the cloth races. The circuit's flags had it
   on 30 December, the harbour's were written the same evening with the same fault: a rule in the notes was not enough, so this reads every shader there is.
   Right: uT * 4. + gust * 1.5 (added, not multiplied), or a way added up step by step (uWay in world-weather.js). For cloth there is one recipe, CLOTH in land-light.js. tests/wind.mjs measures it in the picture.
     node tests/check-v2-wind.js */
const fs = require('fs'), path = require('path'), root = process.env.TP_ROOT || path.join(__dirname, '..');
/* what stands beside the time and stays the same for good: the number each flame, star or bird was given at its birth. file: [what stands there, ...] */
const SAME = {
  'race-world.js': ['run'] /* how fast one water runs, set when it is made */, 'reef3d.js': ['aFish.y', '(.22 + .05 * id)'] /* each fish, each jelly */, 'under3d.js': ['aFish.y'],
  'rest3d.js': ['(6. + 3. * h)', '(.30 + .22 * h)', '(k < 2.5 ? .15 : .11)', '(1. + .3 * fract(s * 5.3))', '(.95 + .75 * h)'] /* each flame, spark and wisp */, 'square3d.js': ['(9. + 3. * h(i + 3.))'] /* each torch */, 'two-mill3d.js': ['${o.life.toFixed(2)}'],
  'world-water.js': ['${f(FAST)}', '(1. + min(fall, .3) * 0.)'] /* a brook runs as fast as it runs */
};
const files = ['', 'impostor-3d', 'race-tracks'].flatMap(d => fs.readdirSync(path.join(root, d || '.')).filter(f => f.endsWith('.js') && !/^(translations|files|sw)/.test(f)).map(f => d ? d + '/' + f : f));
const open = '([{', shut = ')]}', stop = /[-+,;=?:<>&|]/, number = s => /^[\s().,\d*\/+-]*$/.test(s.replace(/\bvec[234]\b/g, '')) && /\d/.test(s);
/* the product a place belongs to: from the last plus, minus, comma or open bracket to the next one */
function product(s, a, b) {
  let d = 0, i = a - 1, j = b; for (; i >= 0; i--) { const c = s[i]; if (shut.includes(c)) d++; else if (open.includes(c)) { if (!d) break; d--; } else if (!d && (stop.test(c) || c === '\n' || c === '`' || c === "'")) break; }
  for (d = 0; j < s.length; j++) { const c = s[j]; if (open.includes(c)) d++; else if (shut.includes(c)) { if (!d) break; d--; } else if (!d && (stop.test(c) || c === '\n' || c === '`' || c === "'")) break; }
  return [i + 1, j];
}
/* the brackets round a place, if nothing but sums lie between: [behind the opening one, the closing one] */
function group(s, a, b) { let d = 0, i = a - 1, j = b; for (; i >= 0; i--) { const c = s[i]; if (shut.includes(c)) d++; else if (open.includes(c)) { if (!d) break; d--; } else if (!d && /[;=?:`'\n]/.test(c)) return null; } for (d = 0; j < s.length; j++) { const c = s[j]; if (open.includes(c)) d++; else if (shut.includes(c)) { if (!d) break; d--; } else if (!d && /[;=?:`'\n]/.test(c)) return null; } return s[i] === '(' && s[j] === ')' ? [i + 1, j] : null; }
const factors = s => { const F = []; let d = 0, k = ''; for (const c of s) { if (open.includes(c)) d++; if (shut.includes(c)) d--; if (!d && (c === '*' || c === '/')) { F.push(k); k = ''; } else k += c; } F.push(k); return F.map(f => f.trim()); };
const found = [], look = (name, s) => { for (const m of s.matchAll(/(?<![\w.$])(uT|sT|uTime)(?![\w.:])(?!\s*=)/g)) { let a = m.index, b = a + m[0].length; for (let n = 0; n < 8; n++) { const [x, y] = product(s, a, b); let at = x; for (const f of factors(s.slice(x, y))) { const from = s.indexOf(f, at); at = from + f.length; if (from <= a && at >= b) continue; if (!f || number(f)) continue; found.push([name, f.replace(/\s+/g, ' '), s.slice(0, a).split('\n').length]); }
      const G = group(s, a, b); if (!G) break; const before = s.slice(Math.max(0, G[0] - 24), G[0] - 1).match(/([A-Za-z_]\w*)\s*$/); if (before && !/^(vec[234]|return)$/.test(before[1])) break; /* inside sin, fract, a call: what comes out is no longer the time */ a = before && before[1] !== 'return' ? G[0] - 1 - before[0].length : G[0] - 1; b = G[1] + 1; } } };
let bad = 0, n = 0; const check = (w, ok, x) => { n++; if (!ok) { bad++; console.log('FAIL ' + w + (x ? ': ' + JSON.stringify(x) : '')); } };
/* it finds what it is for */
for (const [s, want] of [['a = x - uT * (4.2 + 1.6 * g_) + w.x', 1], ['sin(uT * 5.6 + g_ * 1.5)', 0], ['sin(k * uT)', 1], ['(uT + 3.) * uSky.z', 1], ['p - vec2(uT * .1, uT) * vRun', 2], ['q - uT * vec2(.05, .12)', 0], ['amp * sin(uT * 2.)', 0]]) { found.length = 0; look('', s); check('it reads "' + s + '"', found.length === want, found); }
found.length = 0; for (const f of files) look(f, fs.readFileSync(path.join(root, f), 'utf8'));
if (process.argv[2] === 'list') { for (const x of found) console.log(x.join(' | ')); process.exit(0); }
const wrong = found.filter(([f, w]) => !(SAME[f] || []).includes(w)); check("the time stands beside plain numbers only. Add what changes to the wave, or add the way up step by step; cloth: CLOTH in land-light.js. Something given once and for all: say so in SAME", !wrong.length, wrong);
for (const f in SAME) for (const w of SAME[f]) check('SAME names only what is still there (' + f + ', ' + w + ')', found.some(x => x[0] === f && x[1] === w));
/* one recipe for cloth, so that no place has to find out again how fast it waves */
const own = files.filter(f => f !== 'land-light.js' && f !== 'world-farm.js' && /float gust\(/.test(fs.readFileSync(path.join(root, f), 'utf8'))); check('flags and pennants take their wind from CLOTH in land-light.js', !own.length, own);
console.log('check-v2-wind: ' + (bad ? bad + ' of ' + n + ' failed' : n + ' passed, ' + files.length + ' scripts read')); process.exit(bad ? 1 : 0);
