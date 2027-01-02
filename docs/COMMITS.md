# How a commit is written (the owner, 25 Dec 2026)

"each commit should detail well what was changed. easily understandable by human"

Written for somebody who doesn't code and reads it on GitHub months later.

## Shape

    ✨ Bots ride their own vehicles in all three games (v2.314.0)

    💡 Why
    Every bot drove the same car, so a race full of bots looked like copies.

    🔧 What changed
    - Each bot in a room gets a vehicle that no other bot there has: car,
      skateboard, hoverboard, motorcycle or hang glider.
    - Some bots have another eye colour.
    - A bot keeps its look for the whole match, the same on every screen.

    🔒 What stays the same
    - Vehicles don't make anyone faster.

    ✅ Checked
    - Ten players in Korean and English on the private copy.
    - ⚠️ Not yet on a real phone.

    📁 Files: shells.js, fast-victorious.html, stamp.html, impostor.html
    🧪 Check: tests/check-v22790.js

## Emojis (the owner, 25 Dec 2026: "use emojis to help present the changes")

The first line opens with one that says the kind of change, always the same for the same kind:

| | |
|---|---|
| ✨ | something new |
| 🐛 | a fault fixed |
| 🎨 | looks, layout, movement |
| 🐨 | characters, pictures, 3D |
| 🔊 | sound, music, voices |
| ⚡ | faster or lighter |
| 🌏 | words and Korean |
| 🛡️ | safety and privacy |
| 🧪 | checks only, nothing a player sees |
| 📝 | notes only |
| 🗑️ | something taken out |
| ⏪ | an earlier version brought back |

The parts keep theirs: 💡 Why, 🔧 What changed, 🔒 What stays the same, ✅ Checked, ⚠️ not tried, 📁 Files. No others inside the lines: they mark, they don't decorate.

## Rules

1. First line: what a player notices, in plain words, with the version in brackets. About 70 characters. No file names, no "misc", "fix" or "update" alone.
2. Then an empty line, and short parts under these names: Why, What changed, What stays the same (only if someone may wonder), Checked. A small fix needs only Why and What changed, a line each.
3. One change to a line, starting with "- ", as a whole sentence. Say where on the site: "On the lobby page...".
4. File, check and function names stand only in the last lines.
5. Say honestly what was not tried, such as a real phone.
6. One thing per commit. Two unrelated changes are two commits.
7. English, wrapped at about 72 letters. Write "the owner", never a name or an email. The words that must not stand on the site must not stand here either.
8. The attribution line stays last.
9. CHANGELOG.md goes on as before; the commit is the short version of the same thing.
10. Changed a rule, a number, a time or a button's name in a game, in reviews, shells or badges? Then the handbook says it in the same commit: numbers follow with `node tools/handbook.js`, words stand in handbook-book.js (English and Korean) and tips.js, and `node tools/handbook.js read <part>` notes that the part was read again. `tests/check-v2-handbook.js` fails until that is done.

Commits already on GitHub stay as they are: rewriting them would break every copy. CHANGELOG.md explains them.

## Two branches (since 2 January 2027)

- `live` is what only13.pages.dev gets, `main` is what testinzon.github.io shows.
- **Until Sunday 3 January 2027, 12 PM in Sydney, every fix is joined and pushed on `live`, never on `main`.** At noon main gets exactly what live has, as a new commit on top.
- `git remote set-branches --add origin live && git fetch origin && git switch live` first, in every copy (one made from a single branch doesn't know `live` otherwise): the hook that looks at a push comes from the files that are checked out, and an older one lets a push to live through unseen.
- `tools/hooks/pre-push` looks at both branches alike and stops a push to main until then.

## Before a push

- `git config commit.template .gitmessage` once in a new copy: the parts then stand ready in the editor.
- `node tests/check-commits.js` looks at the commits that aren't on GitHub yet, and `sh tests/run-all.sh` does the same. `node tests/check-commits.js message.txt` looks at a message before it is a commit.
- `node tools/files.js` after the numbers are raised: it writes files.json, the list by which the site's files stay on people's devices (sw.js). `tests/check-v2-files.js` does it for you while the changes aren't committed yet, and fails when a commit holds an old list.

## Before the push (the owner's rule: every mistake gets a check that prevents its whole kind)

On 28 December 2026 three uploads within an hour carried a half joined file: v2.732.0 (`square.js`), v2.736.0 (`square.js`, `square-water.js`: the village
didn't open on Test for eight minutes) and v2.741.0 (`CHANGELOG.md`). Each time the joining script had written "conflicts [...]" and the checks "FAIL",
and the push script went on all the same.

1. Join today's branch first: `live` until Sunday 3 January 2027, 12 PM in Sydney, `main` from then on (`live` then only for what goes to only13.pages.dev). "conflicts" must be `[]`. If not, join by hand, and look for `<<<<<<<` in every file you touched.
2. Raise the numbers and run `node tools/files.js`. It also switches on `tools/hooks/pre-push` in your clone.
3. From then on **git itself** looks at the very commit you push, whatever script pushes it, and stops the push:
   - `tests/check-v2-loads.js` (two seconds): merge marks, a missing file, a name nobody defines, the same name twice, `?v=` numbers, changelog or `files.json` that don't fit.
   - `tests/opens.mjs` (about 20 seconds, only when anything but tests, docs or tools has changed): opens 13 Overworld by day and by night, Home, My house, the
     games, the study and the account pages in a real browser, starts every module by itself, and asks the chip about every program it was given.
4. "NOT PUSHED": mend it. Don't go round it with `--no-verify`. A browser's own name that the check doesn't know goes into `KNOWN` in `check-v2-loads.js`.
   **A browser for the last check**, if it says there is none: `mkdir -p /home/claude/rig && cd /home/claude/rig`, then `npm install puppeteer-core @sparticuz/chromium`.
   The long ones (costumes, seats, how everybody moves) are remembered: once they have passed, they run again only when one of the files they depend on has changed, so joining
   somebody else's release in between costs half a minute, not eight. Which files those are stands in `of_()` in the hook. A new long check gets its own list there; when in doubt, a file belongs on it.
   Whatever asks whether the joined version opens and loads is always asked again.
5. A script of yours that pushes must end on the first failure (`set -e`, `|| exit 1`). A check that only prints is no check.
6. **Lesson of 30 December 2026.** v2.940.0 (Koda's nap, `land-light.js`) went out with every quick check green, and for twelve minutes 13 Overworld was only a
   picture for everybody. One file made a piece of 3D out of the words of another and stopped with `throw` if a word was missing. Somebody else had changed those
   words in v2.925.0. It was tried before joining, not after. git joined the two without a word, because the lines were different ones, and the hook only read the files.
   So: never build on another file's words without a check that says so; never stop a page over such a thing (leave the extra out, `console.warn`); what counts is
   the joined commit, and that is what git opens now.
7. Several pushes close together cancel each other's upload to Test. Open `release.js` on Test until it says your number or a later one.
8. **Something is broken for players? Go back first, look for the cause afterwards:** `bash tools/back.sh` puts the version before on top as a new one
   (`bash tools/back.sh 2.939.0` that one), opens it in a browser and pushes it. Nothing is deleted, the broken version stays in the history.
