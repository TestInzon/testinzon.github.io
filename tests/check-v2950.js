// check-v2950 — the original five characters stay off the site (v2.95.0).
// The owner, 24 Dec 2026: no approval to use the Eagle, Pink Tiger, Blue Lion,
// Chick and Sheep. No page used them, but their pictures and the old
// Impostor cover could still be opened by address.
// v2.99.0: the wolf card wore the sheep's horns and shirt; a new one replaced it.
// Fails if: one of the seven files comes back, under any name; a page, script
// or style points at one; one of the five rejoins the cast; an old pick
// shows anything but one of the ten; or avatars/, assets/covers/ or assets/cards/ holds a
// picture the site doesn't use (how these six stayed behind).
// node tests/check-v2950.js
const fs = require("fs"), path = require("path"), vm = require("vm"), crypto = require("crypto");
const root = path.join(__dirname, "..");
let pass = 0, fail = 0;
function check(n, ok){ if (ok) pass++; else { fail++; console.log("FAIL  " + n); } }
const files = [];
(function walk(dir){
  for (const e of fs.readdirSync(path.join(root, dir), { withFileTypes: true })){
    if (e.name === ".git" || e.name === "node_modules") continue;
    const p = dir ? dir + "/" + e.name : e.name;
    if (e.isDirectory()) walk(p); else files.push(p);
  }
})("");
const FIVE = ["chick", "eagle", "lion", "sheep", "tiger"];
// Keyed on the drawing itself, not the whole file: copies that pass through
// our shared folder gain a label in the file, and a whole-file match missed
// them. A redrawn or re-saved copy still gets past this; the last check
// catches one left lying in the two picture folders.
const GONE = {
  "8ee87046b31c6a5345fb5ede502994341c62175cc79db0f82cb1a3f1d155deb0": "chick",
  "7c11a9b7700bda670407c367671d86123046b18ca9f42361de635dc16c5a21b9": "eagle",
  "cb7b024aebbe6456396109a2d56835a8372d79e32688f65356f3ab0c014a2c65": "lion",
  "cfdb3b3bc8ec3b343c54c3c934ebbe7c03f7df185a32901783c4d6ead48d3319": "sheep",
  "44b47283fc2e72d8105c6d08bd745d4fcfb259be73d5e672553e1e22e77faf10": "tiger",
  "d6c535daf017054119cdefd06674566eefa6ab75ae54f117734196eade7b0261": "the old Impostor cover",
  "dad18600e78216a0a9af03426713961eb81157a812bfb9242d3af4ebedd5576c": "the old wolf card, in the sheep's horns and shirt"
};
function drawing(b){
  const parts = [];
  if (b.length > 8 && b.readUInt32BE(0) === 0x89504e47){
    for (let i = 8; i + 8 <= b.length; i += 12 + b.readUInt32BE(i))
      if (b.toString("latin1", i + 4, i + 8) === "IDAT") parts.push(b.subarray(i + 8, i + 8 + b.readUInt32BE(i)));
  } else if (b.length > 4 && b.readUInt16BE(0) === 0xffd8){
    let i = 2;
    while (i + 4 <= b.length && b[i + 1] !== 0xda) i += 2 + b.readUInt16BE(i + 2);
    parts.push(b.subarray(i));
  }
  if (b.length > 12 && b.toString("latin1", 8, 12) === "WEBP")
    for (let i = 12; i + 8 <= b.length; i += 8 + b.readUInt32LE(i + 4) + (b.readUInt32LE(i + 4) & 1))
      if (/^VP8[ L]$/.test(b.toString("latin1", i, i + 4))) parts.push(b.subarray(i + 8, i + 8 + b.readUInt32LE(i + 4)));
  return crypto.createHash("sha256").update(Buffer.concat(parts)).digest("hex");
}
const picture = /\.(png|jpe?g|webp|avif|gif|svg|ico)$/i;
const pics = files.filter(f => picture.test(f));
check("the pictures are found", pics.length > 60);
for (const f of pics){
  const base = path.basename(f).toLowerCase();
  const same = GONE[drawing(fs.readFileSync(path.join(root, f)))];
  if (same) check(f + " is " + same, false);
  if (/^(chick|eagle|lion|sheep|tiger)\b/.test(base) || /impostor-jojo/.test(base)) check(f + " carries an original character's name", false);
}
check("none of the seven files is back", fail === 0);

const code = files.filter(f => /\.(html|js|css|json|svg)$/.test(f) && !f.startsWith("tests/"));
const named = /(?:^|[\/"'(=])(?:chick|eagle|lion|sheep|tiger)\.(?:png|jpe?g|webp|svg)|cover-impostor-jojo/i;
const pointing = code.filter(f => named.test(fs.readFileSync(path.join(root, f), "utf8")));
check("no page, script or style points at them" + (pointing.length ? ": " + pointing.join(", ") : ""), code.length > 40 && !pointing.length);

// The cast, read by running the registry itself.
const app = fs.readFileSync(path.join(root, "app-common.js"), "utf8");
const a = app.indexOf("const DEFAULT_AVATAR_ID"), b = app.indexOf("function avatarPresenceHTML", a);
const ctx = vm.createContext({ window: {}, escapeHTML: String, avatarName: av => av.name });
vm.runInContext(app.slice(a, b) + "\nthis.T = { AVATARS, avatarHTML };", ctx);
const cast = ctx.T.AVATARS;
check("the cast is ten, with none of the five", cast.length === 10 && !cast.some(c => FIVE.includes(c.id)));
FIVE.forEach(id => check("an old pick of " + id + " shows Finn", /src="avatars\/dolphin\.webp(?:\?v=\d+)?"/.test(ctx.T.avatarHTML({ avatarId: id }))));

// Nothing left lying in the folders they were left in.
const inUse = new Set(cast.map(c => c.src.split("?")[0]));
for (const m of app.matchAll(/\bcover(?:En)?: "([^"]+)"/g)) inUse.add(m[1]);
for (const c of cast) inUse.add(c.src.split("?")[0].replace(/\.webp$/, ".png"));   // v2.316.0: the PNG each was made from stays beside it (check-v22080.js)
const imp = fs.readFileSync(path.join(root, "impostor-cine.js"), "utf8");
for (const m of imp.matchAll(/const IMP_CARD_(?:FRONT|BACK) = "([^"]+)"/g)) inUse.add(m[1]);
// v2.279.0: what characters wear from My house; shells.js names each one, check-v22790.js finds each one
for (const [id, cols] of Object.entries(require(path.join(root, "shells.js")) && globalThis.TPShellsCore.COLS)) for (const c of [""].concat(cols.map(c => "-" + c))) for (const e of [""].concat(globalThis.TPShellsCore.EYES.map(e => "-" + e))) if (c || e) inUse.add("avatars/looks/" + id + c + e + ".webp");
for (const [id, cols] of Object.entries(globalThis.TPShellsCore.COLS)) for (const n of [id].concat(cols.map(c => id + "-" + c), globalThis.TPShellsCore.EYES.map(e => id + "-e-" + e))) inUse.add("avatars/big/" + n + ".webp");   // the face close by (character.js)
for (const f of globalThis.TPShellsCore.wearFiles()) inUse.add(f);   // v2.359.0: the accessories, small and for the close look
const spare = files.filter(f => /^(avatars|assets\/(covers|cards))\//.test(f) && !inUse.has(f));
check("avatars/, assets/covers/ and assets/cards/ hold only what the site uses" + (spare.length ? ": " + spare.join(", ") : ""), !spare.length);
check("every one in use is there", [...inUse].every(f => files.includes(f)));
console.log("check-v2950: " + pass + "/" + (pass + fail));
process.exit(fail ? 1 : 0);
