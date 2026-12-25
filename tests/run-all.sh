#!/bin/sh
# Runs every check suite; exits non-zero if any fails, so a push can be
# chained after it (v2.50.0 lesson: a suite failed but the push went on).
cd "$(dirname "$0")/.." || exit 1
fail=0
for f in tests/check-v2*.js; do
  out=$(node "$f" 2>&1) || { fail=1; echo "$out" | grep -v "^PASS" | head -20; }
  echo "$out" | tail -1
done
# every sign in its button, measured as painted (needs a browser; says NOT RUN without one)
node tests/center.mjs --all 2>&1 || fail=1
# Edit mode on Profile, held still at every moment (needs a browser too)
node tests/glide.mjs 2>&1 || fail=1
# nothing within a page changes at once: presses everything a guest can reach (needs a browser too)
node tests/swaps.mjs 2>&1 || fail=1
# whatever can be pressed answers a finger, in its own shape (needs a browser too)
node tests/press.mjs 2>&1 || fail=1
# a game opens whole, never half built (needs a browser too)
node tests/opening.mjs 2>&1 || fail=1
# cards that stay in place, pages that fade (needs a browser too)
node tests/moves.mjs 2>&1 || fail=1
# each recorded hit against what lands on screen (needs a browser too)
node tests/beats.mjs 2>&1 || fail=1
# the impostor's page against everybody else's, as painted (needs a browser too)
node tests/hidden.mjs 2>&1 || fail=1
# the podium and "We are one!" clear of every button, on small screens (needs a browser too)
node tests/ending.mjs 2>&1 || fail=1
[ $fail -eq 0 ] && echo "ALL PASS" || echo "SOME FAILED"
exit $fail
