// limits.js — every outside service 13 Pages leans on, what it allows, and
// what a full church night needs of it. Read by check-v21220.js, which fails
// when a page uses a service or a counted Firebase call that is not in here,
// when a night needs more than a limit allows and nothing is done about it,
// or when an entry was last read too long ago.
//
// Adding a service, a new kind of email or a new sign-in? Add it here first:
// read the provider's OWN page, write the figure, the page and the day you
// read it, then try what a person sees when it is used up. Test and Live
// share one Firebase project, so they share its limits too.
"use strict";
// The crowd the figures are held against. Nobody knows the real one yet: a guess.
const crowd = { atOnce: 100, inOneHour: 100, inOneDay: 300, roundsEach: 20, nightsInMonth: 8, bigRooms: 1 };   // bigRooms: rooms of thirty an evening, on top
// The day 13 Pages is announced in church (January 3, 2027): everybody opens it
// and signs up in the same few minutes, at worst all on the church's Wi-Fi.
// A guess on the high side. Where it goes past a limit, "beyond" says what a
// person can still do; check-v21530.js fails when that is missing.
const launch = { atOnce: 300, inOneHour: 300, inOneDay: 1000, roundsEach: 10, nightsInMonth: 1, bigRooms: 1 };
const R = "2026-12-25";
// What one person downloads from GitHub Pages, MB, packed as it is sent (tests/evening.mjs, Dec 28, 2026, v2.637.0). first: an evening with nothing on the
// device: signing up, Home, a match of each game with 3D and music, a study activity, My house. 23.5 on a phone, 28.8 on a computer. again: a later
// evening, at most: 3.0 for tracks and scenes not seen before (a second phone evening) and 3.1 for a day of releases (the middle of 71 releases in 30 hours).
// all: "Download everything" in Settings (v2.667.0: 197 with the skin colours, 13 of them; node tools/files.js size). most: a first evening may grow to this before check-v2-evening.js asks for a look.
// Jan 2, 2027, v2.1025.0: 13 Overworld and the way round its places belong to the evening now. That is 13.6 MB more on a computer and 10 on a phone; all of it is fetched once.
const evening = { first: 45.2, again: 6.1, all: 250, most: 50 };
const AUTH = "https://firebase.google.com/docs/auth/limits";
const RTDB = "https://firebase.google.com/docs/database/usage/limits";
const PLAN = "https://firebase.google.com/pricing";
const PAGES = "https://docs.github.com/en/pages/getting-started-with-github-pages/github-pages-limits";
// need: what the crowd above uses. seen: the words (string-table keys) a person
// gets when it is used up; or quiet: why nobody needs to be told. plan: what we
// do where the need comes near the limit. calls: the Firebase calls it counts.
const limits = [
  { id: "places", what: "Database connections open at once", max: 100, need: c => c.atOnce, source: PLAN, read: R,
    says: "So many people are here!", plan: "Whoever comes after them signs up and plays alone, 13 Universe and Impostor with bots included, is told so once, and is in by themselves as soon as there is room (soon.js). Guests on Home, Origin or alone in a game hold none. When all are taken, whoever has been away 15 minutes makes room (conn.js). The paid plan allows 200,000.",
    beyond: "Signing up takes no place, and everything of an account's own goes by plain web request while the site is full (plain.js, v2.153.0): 1,000 pretend people signed up in 50 seconds on a private copy. Only rooms wait." },
  { id: "download", what: "Database downloads, GB a month (then the database is off until the next month)", max: 10,
    // Measured Dec 25, 2026, with ten players in Fast & Victorious: 0.057 MB in each page for a lobby and a round, 0.087 with what travels around it.
    // v2.131.0, seeing each other live (live.js), measured the same day in a full room, seven people pointing a third of the time: a round
    // goes from 24.0 to 25.4 KB in 30 s (Stamp 30.5 to 33.5), so 10% more at most; a lobby adds 24 KB a minute, two minutes for every five rounds.
    // v2.182.0, counting the places taken (tally.js): 4.5 KB for each page opened with 99 others there, measured; ten pages each.
    // v2.652.0, rooms of up to thirty (big-room.js), measured Dec 28, 2026: a round for the whole room, 30 people in five teams, is 4.8 MB in Fast & Victorious
    // (0.54 with ten) and 3.7 MB in Stamp the Word (0.73 with ten, 2.0 with twenty); it was 8.8 before it was made leaner. A department evening is 12 rounds.
    // Dec 28, 2026, "What's that verse again?" with up to thirty: a round of five verses brings each page 17 KB with ten people, 34 with twenty (somebody leaving, a lost line,
    // a late one), 48 with thirty (1.4 MB for all thirty together); up, 2 KB each. All below the 0.087 MB reckoned here for each page and round.
    need: c => c.inOneDay * c.nightsInMonth * c.roundsEach * (0.087 * 1.1 + 0.024 * 2 / 5) / 1000 + c.inOneDay * c.nightsInMonth * 10 * 0.0045 / 1000 + c.nightsInMonth * c.bigRooms * 12 * 4.8 / 1000, source: PLAN, read: R, says: "Playing together is closed until early next month" },
  { id: "stored", what: "Database size, GB", max: 1, need: c => c.inOneDay * 0.0001, source: PLAN, read: R, quiet: "Rooms are cleared after a day; an account is a few KB (0.1 MB allowed for here)." },
  { id: "writes", what: "Database writes a second", max: 1000, need: c => c.atOnce / 10 * 6, source: RTDB, read: R, quiet: "Slowed down for a moment, not refused. A ten-player room writes 4 to 6 a second, a room of thirty 15 to 20 (36 in the second a round closes)." },
  { id: "new-ids", what: "New accounts and new guests an hour from one network address", max: 100, need: c => c.inOneHour, source: AUTH, read: R,
    calls: ["signInAnonymously", "createUserWithEmailAndPassword"], seen: ["sd.guestLimit", "pw.errManyNew"], plan: "The owner, Dec 25, 2026: leave it, people come on their own mobile data. A phone company can put many phones behind one address, so the words work both ways round.",
    beyond: "Switch between Wi-Fi and mobile data, or start as a guest: a guest alone needs no new id, and becomes an account later." },
  { id: "google", what: "Google sign-ins an hour from one network address (createAuthURI)", max: 120, need: c => c.inOneHour, source: AUTH, read: R,
    calls: ["signInWithPopup", "signInWithRedirect", "reauthenticateWithPopup"], seen: ["google.limit"], plan: "Email and password work beside it, and a guest needs neither.",
    beyond: "The same as for new accounts. Inside KakaoTalk and other apps Google never works, and the page says so." },
  { id: "confirm", what: "Emails confirming an address a day", max: 1000, need: c => c.inOneDay * 0.1, source: AUTH, read: R,
    calls: ["sendEmailVerification"], seen: ["pw.errManyConfirm"], beyond: "Only sent when somebody asks for it on Account, and nothing waits for it. Signing up sends none." },
  { id: "reset", what: "Emails to set a new password a day", max: 150, need: c => c.inOneDay * 0.1, source: AUTH, read: R, calls: ["sendPasswordResetEmail"], seen: ["pw.errManyMail"] },
  { id: "tries", what: "Sign-in tries (Firebase gives no figure: it pauses an address after many wrong ones)", max: null, source: AUTH, read: R, calls: ["signInWithEmailAndPassword"], seen: ["pw.errManyTries"] },
  { id: "traffic", what: "GitHub Pages traffic, GB a month (a soft limit)", max: 100, need: c => c.inOneDay * (evening.first + evening.again * (c.nightsInMonth - 1)) / 1000, source: PAGES, read: R,
    quiet: "Beyond it GitHub may not serve the site, or writes to the owner. Everybody new counted as if on a computer; tests/evening.mjs measures it again." },
  { id: "size", what: "GitHub Pages site size, GB", max: 1, need: () => 0.35, source: PAGES, read: R, quiet: "Ours was 0.34 GB on Dec 30, 2026; check-v2-evening.js counts it at every release." },
  { id: "builds", what: "GitHub Pages releases an hour (a soft limit)", max: 10, need: () => 4, source: PAGES, read: R, quiet: "Only we notice: a release may come late. Dec 25, 2026 had nine in 80 minutes; in the launch hour, make as few as possible." },
  { id: "goatcounter", what: "GoatCounter visits a second from one address with the same browser (free, \"reasonable public usage\")", max: 4, need: () => 1, source: "https://www.goatcounter.com/help/pixel", read: R,
    quiet: "Only the owner's figures: past it a visit goes uncounted, the page goes on. The figure is from GoatCounter's own code (v2.7.0). It also takes two people behind one address with the same browser for one visitor." },
  // here.js, for each person in a day: a new line for each page on an iPhone (30 allowed for; elsewhere one line serves for all pages), and "1" once a minute
  // for three hours, twenty of which count as one request. The same account's figures page and its counter use a little of it too.
  { id: "counter", what: "Requests a day to the owner's counter of who is here (Cloudflare, free plan)", max: 100000, need: c => c.inOneDay * (30 + 180 / 20), source: "https://developers.cloudflare.com/durable-objects/platform/pricing/", read: "2026-12-28",
    quiet: "Only the owner's figure: past it nobody is counted until midnight UTC, and the pages go on. The counter itself stops at 2,000 people at once." },
  { id: "fonts", what: "Google Fonts (no figure found; their FAQ page would not open for us)", max: null, source: "https://fonts.google.com/faq", read: R, quiet: "Without them the pages use the phone's own letters." },
  { id: "sdk", what: "Firebase's own scripts from Google (no figure found)", max: null, source: "https://firebase.google.com/docs/web/alt-setup", read: R, quiet: "Kept by the browser after the first visit." }
];
// Every outside address a page may talk to, and the entries that cover it.
const hosts = {
  "firebaseio.com": ["places", "download", "stored", "writes"], "identitytoolkit.googleapis.com": ["new-ids", "confirm", "reset", "tries"],
  "securetoken.googleapis.com": ["new-ids"], "www.googleapis.com": ["google"], "apis.google.com": ["google"], "thirteen-pages-project.firebaseapp.com": ["google"],
  "www.gstatic.com": ["sdk"], "fonts.googleapis.com": ["fonts"], "fonts.gstatic.com": ["fonts"],
  "goatcounter.com": ["goatcounter"]
};
{ const at = require("../tools/here.js").now(); if (at) hosts[at.slice(6)] = ["counter"]; }
module.exports = { crowd, launch, limits, hosts, evening };
if (require.main === module) limits.forEach(l => console.log((l.max === null ? "   -" : (l.need(crowd) / l.max * 100).toFixed(0).padStart(4) + "%") + "  " + l.what + (l.max === null ? "" : ": " + +l.need(crowd).toFixed(2) + " of " + l.max)));
