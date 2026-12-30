// race-many.js · into how many pieces each verse of Revelation is cut for a race at the circuit: one figure a verse, written into circuit-race-core.js (MANY).
// From the word counts of all three Bible versions, so a race has the same arches in every one of them. Run after a Bible text has changed: node tools/race-many.js [write]
"use strict";
const fs = require("fs"), path = require("path"), root = path.join(__dirname, ".."), f = path.join(root, "circuit-race-core.js"), g = {};
for (const t of ["translations-niv2011.js", "translations-niv1984.js", "translations-korean.js"]) new Function("window", fs.readFileSync(path.join(root, t), "utf8"))(g);
const C = require("../circuit-race-core.js"), W = {}; for (const v in g.__TRANS_PARTS) for (const ch of g.__TRANS_PARTS[v]) for (const [no, text] of ch.verses) { const k = (ch.chapter || ch.ch) + ":" + no; (W[k] = W[k] || []).push(C.words(text).length); }
let s = ""; C.COUNT.forEach((n, c) => { for (let v = 1; v <= n; v++) { const w = W[c + 1 + ":" + v]; s += C.measure(Math.min(...w), Math.max(...w)); } });
module.exports = s; if (require.main === module) { if (process.argv[2] === "write") fs.writeFileSync(f, fs.readFileSync(f, "utf8").replace(/var MANY = "[^"]*"/, 'var MANY = "' + s + '"')); console.log(s.length, "verses,", s.replace(/0/g, "").length, "can be raced"); }
