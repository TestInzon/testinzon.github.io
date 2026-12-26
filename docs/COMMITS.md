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

## Before a push

- `git config commit.template .gitmessage` once in a new copy: the parts then stand ready in the editor.
- `node tests/check-commits.js` looks at the commits that aren't on GitHub yet, and `sh tests/run-all.sh` does the same. `node tests/check-commits.js message.txt` looks at a message before it is a commit.
- `node tools/files.js` after the numbers are raised: it writes files.json, the list by which the site's files stay on people's devices (sw.js). `tests/check-v2-files.js` does it for you while the changes aren't committed yet, and fails when a commit holds an old list.
