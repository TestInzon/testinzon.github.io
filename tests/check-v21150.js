// check-v21150 — the tighter database rules, and what a guest is told when a
// network has used up its new guest ids for the hour (v2.115.0).
// The rules file is a copy of what is published in Firebase: change one, change
// both. Fails if a place opens up to everybody again.
// node tests/check-v21150.js
const fs = require("fs"), path = require("path"), root = path.join(__dirname, "..");
const read = f => fs.readFileSync(path.join(root, f), "utf8");
let pass = 0, fail = 0;
const check = (n, ok) => { ok ? pass++ : (fail++, console.log("FAIL  " + n)); };
const R = JSON.parse(read("database.rules.json")).rules, app = read("app-common.js");
const open = []; (function walk(o, p) { Object.keys(o).forEach(k => { if (k === ".read" || k === ".write") { if (o[k] === true || !/^auth != null/.test(o[k])) open.push(p + k); } else if (typeof o[k] === "object") walk(o[k], p + k + "/"); }); })(R, "");
check("nothing is open to somebody without an id, but one user name at a time: " + open.join(", "), open.join() === "usernames/$name/.read");
check("no list can be read whole", ["usernames", "friendCodes", "presence", "users", "rooms"].every(k => !R[k][".read"]) && !R[".read"] && !R[".write"]);
check("the unused sign-in hand-over place stays out of the rules", !R.linkHandoffs);
// v2.181.0: the busy times. The file here says OWNER_ID; the real id stands in Firebase only, never in this public repository.
const T = R.tally || {}, marks = T.marks || {};
check("the busy times are read by the owner alone, and the id isn't in this file", marks[".read"] === "auth != null && auth.uid === 'OWNER_ID'" && !/auth\.uid === '(?!OWNER_ID')/.test(JSON.stringify(R)));
check("a mark holds a number and a time, nothing about who, and nobody changes one", Object.keys(marks.$id || {}).sort().join() === "$other,.validate,.write,m,t,w" && marks.$id.$other[".validate"] === false && /!data\.exists\(\)/.test(marks.$id[".write"]));
check("old private messages are closed", !R.dms && !R.users.$uid.dmIndex);
check("a guest id can't write an account, a user name, a friend code or presence", [R.users.$uid, R.usernames.$name, R.friendCodes.$code, R.presence.$uid].every(n => /sign_in_provider !== 'anonymous'/.test(n[".write"])));
check("a room is changed by the people in it", /data\.child\('players'\)\.child\(auth\.uid\)\.exists\(\)/.test(R.rooms.$roomCode[".write"]));
check("both limits Firebase can answer with are noticed", /guestLimit = \/too-many\|quota\//.test(app) && /"sd\.guestLimit":\s*\{ en: "[^"]+mobile data[^"]+", ko: "[^"]+모바일 데이터[^"]+" \}/.test(app));
["stamp.html", "fast-victorious.html"].forEach(f => check(f + ": create and join say why", !/RRG\.t\("sd\.(createFailed|joinFailed)"\)/.test(read(f)) && (read(f).match(/RRG\.seatFail\("sd\./g) || []).length === 3));
check("impostor.html: create and join say why, and a refusal isn't called a taken code", (read("impostor.html").match(/RRG\.seatFail\(/g) || []).length === 2 && /err \? RRG\.seatFail\("sd\.createFailed"\) : RRG\.t\("imp\.codeTaken"\)/.test(read("impostor.html")));
console.log((fail ? "FAILED" : "OK") + " check-v21150: " + pass + " passed, " + fail + " failed"); process.exit(fail ? 1 : 0);
