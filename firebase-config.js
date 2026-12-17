// Firebase configuration for the 13 Pages Project hub + 13 Pages Showdown.
//
// Project: thirteen-pages-project (free Spark plan), created 16 Dec 2026
// under the owner's test Google account ([owner's email]), project name
// "13 Pages Project", project number 103761977063. Migrated from
// the-13-pages-project (kept intact as a fallback, as is the original
// revelation-reciting-game project) so that Firebase's built-in sign-in
// emails read "Sign in to thirteen-pages-project" and sign off
// "Your thirteen-pages-project team" — the wording the owner asked for.
// Realtime Database:
// https://thirteen-pages-project-default-rtdb.firebaseio.com (us-central1),
// with the rules from database.rules.json published 16 Dec 2026.
//
// These values are public web-app identifiers, not passwords, but the
// database security rules decide who can read and write.
window.FIREBASE_CONFIG = {
  apiKey: "AIzaSyD_fPo_Wf8QESt4524S4-eq5jvDh-LNSnM",
  authDomain: "thirteen-pages-project.firebaseapp.com",
  databaseURL: "https://thirteen-pages-project-default-rtdb.firebaseio.com",
  projectId: "thirteen-pages-project",
  storageBucket: "thirteen-pages-project.firebasestorage.app",
  messagingSenderId: "103761977063",
  appId: "1:103761977063:web:5a6e32ca23cef592194c42"
};

// Optional visitor analytics (GoatCounter).
//
// This game's OWN GoatCounter site code, added to the owner's GoatCounter account
// on 15 Dec 2026 as a second, separate site. Do NOT replace this with the
// 13 Pages code: this game's statistics must stay separate from the live
// 13 Pages dashboard. Dashboard:
// https://revelation-reciting-game.goatcounter.com/
window.GOATCOUNTER_CODE = "revelation-reciting-game";
