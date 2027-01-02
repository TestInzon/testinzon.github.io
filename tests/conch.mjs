// tests/conch.mjs: the Musical Conch and the other windows of 13 Universe stand still until something changes, and every press counts.   node tests/conch.mjs [hook]
// The owner, 2 January 2027: "Musical Conch menu also froze in my friend's device, when pressing a different song", "and even when pressing any buttons in there", "not just for my friends laptop but also
// on my very fast m1 mac". From v2.1060.0 to v2.1154.0 the whole screen was drawn anew in every picture for everybody on foot, and the Conch, with the song's time in its words, was built again each time:
// a finger went down on one button and came up on another. A check that clicks within a millisecond never saw it, so here a press lasts as long as a finger's.
import { village } from "./village-kit.mjs";
const hook = process.argv[2] === "hook", K = await village({}); if (!K){ console.log("conch: no browser here"); process.exit(hook ? 3 : 0); }
const Z = n => new Promise(r => setTimeout(r, n)), bad = [], must = (ok, what) => { if (!ok) bad.push(what); }; let pass = 0;
const p = await K.open([1280, 720, 1], "en", { gfx: "low", blind: 1 });
await p.evaluate(async () => { await V.outside(); await V.more(); rrgPrefSet(TPSongs.KEY, TPMusic.SONGS.map(s => s.song)); }); await Z(3000); await p.mouse.click(640, 300); await Z(2500);
/* how often is the screen drawn while nothing happens, and how often is an open window built anew? */
const still = (name, card) => p.evaluate(async card => { const X = TPSquare.X, W = n => new Promise(r => setTimeout(r, n)); if (card) X.open(card); await W(1300); let n = 0, pics = 0, on = true; const o = new MutationObserver(l => { n += l.filter(m => m.target.classList.contains("ws-float") || m.target.classList.contains("ws-over")).length; }); o.observe(document.querySelector(".sq"), { childList: true, subtree: true }); const f = () => { pics++; if (on) requestAnimationFrame(f); }; f(); const was = X.paints; await W(1500); on = false; o.disconnect(); const r = [X.paints - was, n, pics]; if (card){ X.shut(); await W(700); } return r; }, card).then(([paints, built, pics]) => { if (process.env.SAY) console.log(name.padEnd(22), paints, "times drawn,", built, "built anew, in", pics, "pictures"); must(paints <= 4, name + ": the screen is drawn " + paints + " times in " + pics + " pictures while nothing happens"); must(built <= 1, name + ": its window is built anew " + built + " times while nothing happens"); pass += 2; });
await still("nothing open", ""); for (const c of ["bag", "songs", "set", "map"]) await still(c, c);
/* presses as long as a finger's, in the Conch, while a song plays */
await p.evaluate(() => TPSquare.X.open("songs")); await Z(1300);
const says = () => p.evaluate(() => { const c = document.querySelector(".wso"), on = c.querySelector(".wso-album .on"); return [c.querySelector(".wso-words b").textContent, musicPrefEnabled(), on && on.dataset.id, TPMusic.choice("world")].join(" | "); });
for (const [what, s] of [["next", '[data-so="next"]'], ["pause", '[data-so="play"]'], ["play", '[data-so="play"]'], ["back", '[data-so="prev"]'], ["another song", '.wso-album [data-id]:not(.on)'], ["by place", '[data-so="own"]']]){
  const b = await p.evaluate(s => { const r = document.querySelector(s).getBoundingClientRect(); return [r.x + r.width / 2, r.y + r.height / 2]; }, s), was = await says(); await p.mouse.move(...b); await p.mouse.down(); await Z(110); await p.mouse.up(); await Z(250); const is = await says(); if (process.env.SAY) console.log(what.padEnd(22), was, "→", is); must(was !== is, "pressed for a tenth of a second, and nothing happens: " + what); pass++; await Z(500);
}
if (p.errs.length) bad.push("the page: " + p.errs.join(" | ")); await K.end();
if (bad.length){ console.log("✗ conch:\n  " + bad.join("\n  ")); process.exit(1); } console.log("✓ conch: " + pass + " right, the windows stand still and every press counts"); process.exit(0);
