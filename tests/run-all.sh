#!/bin/sh
# Runs every check suite; exits non-zero if any fails, so a push can be
# chained after it (v2.50.0 lesson: a suite failed but the push went on).
cd "$(dirname "$0")/.." || exit 1
fail=0
for f in tests/check-v2*.js; do
  out=$(node "$f" 2>&1) || { fail=1; echo "$out" | grep -v "^PASS" | head -20; }
  echo "$out" | tail -1
done
[ $fail -eq 0 ] && echo "ALL PASS" || echo "SOME FAILED"
exit $fail
