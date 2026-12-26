#!/bin/sh
# Runs every check suite; exits non-zero if any fails, so a push can be
# chained after it (v2.50.0 lesson: a suite failed but the push went on).
# They run side by side, so a release takes minutes less and doesn't lose its place to the next one.
# What fails in company runs once more alone, on a quiet computer: only what fails there too counts, so a busy moment isn't taken for a fault.
cd "$(dirname "$0")/.." || exit 1
fail=0; side=$(mktemp -d)
one(){ n=$(basename "$2"); "$@" > "$side/$n.out" 2>&1; echo $? > "$side/$n.code"; }
# the commits that aren't on GitHub yet say what changed, in words a person understands (docs/COMMITS.md)
node tests/check-commits.js || fail=1
# the suites that only read files, four at a time
ls tests/check-v2*.js | xargs -P4 -I{} sh -c 'n=$(basename {}); node {} > "$0/$n.out" 2>&1; echo $? > "$0/$n.code"' "$side"
for f in tests/check-v2*.js; do
  n=$(basename "$f"); [ "$(cat "$side/$n.code")" = 0 ] || { fail=1; grep -v "^PASS" "$side/$n.out" | head -20; }
  tail -1 "$side/$n.out"
done
# The ones that need a browser (they say NOT RUN without one), three at a time: a fourth keeps the computer too busy to time anything.
# First where things are and how they look:
# every sign in its button, measured as painted
( one node tests/center.mjs --all ) &
# what can be pressed never looks switched off, and the switched off all look the same; the impostor's page against everybody else's
( one node tests/pressable.mjs; one node tests/hidden.mjs ) &
# the podium and "We are one!" clear of every button, on small screens; whatever can be pressed answers a finger, in its own shape;
# the bell and its list, and all that can stand beside the pill, at every width
( one node tests/ending.mjs; one node tests/press.mjs; one node tests/bell.mjs ) &
wait
# Then what moves:
# nothing within a page changes at once: presses everything a guest can reach
( one node tests/swaps.mjs ) &
# Edit mode on Profile, held still at every moment; a game opens whole, never half built; cards that stay in place, pages that fade
( one node tests/glide.mjs; one node tests/opening.mjs; one node tests/moves.mjs ) &
# what lands, lands once, however often the room changes; each recorded hit against what lands on screen; the quick change of character, its close look, the taps into Edit mode
# the words of a verse, the words to tap and the box to type in stay where they are, through a whole round
( one node tests/still.mjs; one node tests/lands.mjs; one node tests/beats.mjs; one node tests/character.mjs ) &
wait
# Last, whole matches with the 3D on: a count or a round downloads nothing that wasn't there before;
# pasted and spoken words stay out of a race, typed ones never do
( one node tests/ahead.mjs ) &
# and matches alone with bots, which never reach Firebase
( one node tests/typed.mjs; one node tests/alone.mjs; one node tests/hint.mjs ) &
# every vehicle on every track, as everybody sees it, and fair
( one node tests/vehicles.mjs ) &
wait
for n in swaps center ending pressable hidden press bell lands glide opening moves still beats character ahead typed vehicles; do
  if [ "$(cat "$side/$n.mjs.code")" = 0 ]; then tail -1 "$side/$n.mjs.out"; continue; fi
  cat "$side/$n.mjs.out"; echo "$n once more, alone:"
  if [ $n = center ]; then node tests/center.mjs --all 2>&1 || fail=1; else node "tests/$n.mjs" 2>&1 || fail=1; fi
done
ran=$(ls "$side"/*.mjs.code | wc -l); [ "$ran" -eq 17 ] || { fail=1; echo "only $ran of the 17 browser checks ran"; }
rm -r "$side"
[ $fail -eq 0 ] && echo "ALL PASS" || echo "SOME FAILED"
exit $fail
