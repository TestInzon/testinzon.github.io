// check-v2465 — Fast & Victorious judges only finished words while you type
// (v2.46.5, the owner: "while the user is typing a word don't consider that word a
// wrong word because they haven't finished typing it yet").
// node tests/check-v2465.js
const fs = require("fs"), path = require("path"), vm = require("vm");
const root = path.join(__dirname, "..");
const src = fs.readFileSync(path.join(root, "fast-victorious.html"), "utf8");
let pass = 0, fail = 0;
function check(n, ok){ if (ok) pass++; else { fail++; console.log("FAIL  " + n); } }
function fn(name){ const i = src.indexOf("function " + name + "("); if (i < 0) throw new Error(name);
  let d = 0, j = src.indexOf("{", i); for (; j < src.length; j++){ if (src[j] === "{") d++; else if (src[j] === "}" && --d === 0) break; } return src.slice(i, j + 1); }
const body = n => fn(n);
check("live counter grades the settled text", /const text = sdSettledText\(\$\("typeInput"\)\.value\);/.test(body("sdLiveGrade")));
check("race marker / progress write grade the settled text", /tokeniseWords\(sdSettledText\(inp\.value\)\)/.test(body("sdLocalAttempted")));
check("hand-in (auto-submit) still grades the whole box", !/sdSettledText/.test(body("mpAutoSubmit")) && /tokeniseWords\(text \|\| ""\)/.test(body("mpAutoSubmit")));
check("Finish still grades the whole box", /gradeFromText\(\$\("typeInput"\)\.value\)/.test(src));
// Behaviour with the game's own grader
const ctx = {}; vm.createContext(ctx);
vm.runInContext([fn("normWord"), fn("tokeniseWords"), fn("lev"), fn("isMisspelt"), fn("alignWords"), fn("gradeRecitation"), fn("sdSettledText")].join("\n"), ctx);
const passage = ctx.tokeniseWords("Write, therefore, what you have seen");
const live = t => { const g = ctx.gradeRecitation(passage, ctx.tokeniseWords(ctx.sdSettledText(t)), "type"); return { c: g.correct, w: (g.wrong || 0) + (g.misspelt || 0) }; };
let r = live("Write therefore wh");
check("half-typed word is not counted wrong", r.c === 2 && r.w === 0);
r = live("Write therefore what");
check("a word stays unjudged until a space follows it", r.c === 2 && r.w === 0);
r = live("Write therefore what ");
check("after the space it counts", r.c === 3 && r.w === 0);
r = live("Write therefore wat ");
check("a finished misspelling still counts against you", r.w === 1);
r = live("Write therefore\nwhat\n");
check("a line break finishes a word too", r.c === 3);
check("a half-typed dashed word waits whole", ctx.sdSettledText("Write saw—th") === "Write ");
check("empty box stays empty", ctx.sdSettledText("") === "" && ctx.sdSettledText(undefined) === "");
console.log("check-v2465: " + pass + "/" + (pass + fail));
process.exit(fail ? 1 : 0);
