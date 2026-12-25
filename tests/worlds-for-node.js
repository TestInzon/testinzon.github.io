// The worlds of the race tracks (race-world.js) outside a browser: their files come from the folder, pictures count as loaded.
"use strict";
const fs = require("fs"), path = require("path"), dir = path.join(__dirname, "..", "assets", "worlds");
module.exports = g => {
  g.TPWorldFile = name => new Promise((ok, no) => fs.readFile(path.join(dir, name), (e, b) => e ? no(e) : ok(b.buffer.slice(b.byteOffset, b.byteOffset + b.length))));
  g.document.createElementNS = () => { const h = {}; return { style: {}, width: 1, height: 1, addEventListener(e, f){ h[e] = f; }, removeEventListener(){}, set src(s){ const f = path.join(dir, path.basename(String(s).split("?")[0])); setImmediate(() => (fs.existsSync(f) ? h.load : h.error).call(this)); } }; };
};
