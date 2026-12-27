/* name-words.js (tool) · writes name-words.js, the one rule for a person's name, out of app-common.js
   for Origin, which loads no app-common.js: node tools/name-words.js
   tests/check-v2-study-room.js fails when the two are no longer the same. */
"use strict";
const fs = require("fs"), path = require("path"), dir = path.join(__dirname, "..");
module.exports = function build(){
  const src = fs.readFileSync(path.join(dir, "app-common.js"), "utf8"), from = src.indexOf("const PROFANITY_BLOCKLIST = ["), to = src.indexOf("function validateUsername(raw){");
  if (from < 0 || to < from) throw new Error("app-common.js: the name rule isn't where it was");
  const code = src.slice(from, to).split("\n").filter(function(l){ return !/^\s*\/\//.test(l); }).join("\n").replace(/\n{2,}/g, "\n").trim();
  return "/* name-words.js · written by tools/name-words.js out of app-common.js: change it there, then run the tool.\n" +
    "   Fetched only when somebody without a name joins friends on Origin (study-room.js). */\n(function(){\n\"use strict\";\n" + code +
    "\nwindow.TPNames = { tidy: tidyUsername, wrong: function(name){\n" +
    "  return !name ? \"val.choose\" : name.length < 2 ? \"val.min\" : name.length > 20 ? \"val.max\" : !usernameCharsOk(name) ? \"val.chars\" : containsProfanity(name) ? \"val.notAllowed\" : \"\"; } };\n})();\n";
};
if (require.main === module){ fs.writeFileSync(path.join(dir, "name-words.js"), module.exports()); console.log("name-words.js written"); }
