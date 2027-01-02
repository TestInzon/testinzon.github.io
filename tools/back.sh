#!/bin/bash
# tools/back.sh [version]: brings an earlier version back for players, as a new version on top. Without a number: the one before today's.
# Nothing is deleted and the history stays as it is. For the moment when something is broken for everybody (30 Dec 2026: 13 Overworld didn't open for twelve minutes).
#   bash tools/back.sh             the version before          bash tools/back.sh 2.939.0      that one          DRY=1 bash tools/back.sh ...   everything but the push
# On the branch live it does so for live (only13.pages.dev: whoever sends it up there has to be told), anywhere else for main. ON=live or ON=main says it outright.
# Works in any repository that holds the site (Test, and Live once it is there). Takes about half a minute, then GitHub needs one to two more to put it up.
set -e; cd "$(git rev-parse --show-toplevel)"; [ -z "$(git status --porcelain --untracked-files=no)" ] || { echo "STOP: there are changes here that aren't committed"; exit 1; }
[ -n "$ON" ] || { [ "$(git branch --show-current)" = live ] && ON=live || ON=main; }; git fetch -q origin "$ON"; H=$(git rev-parse "${FROM:-origin/$ON}"); at(){ git show "$1:release.js" | sed -n 's/.*at: "?v=\([0-9.]*\)".*/\1/p'; }
NOW=$(at "$H"); WANT=$1; TO=""; for c in $(git rev-list --first-parent -400 "$H"); do V=$(at "$c" 2>/dev/null || true); [ -n "$V" ] || continue; if { [ -z "$WANT" ] && [ "$V" != "$NOW" ]; } || { [ -n "$WANT" ] && [ "$V" = "$WANT" ]; }; then TO=$c; break; fi; done
[ -n "$TO" ] || { echo "STOP: no version ${WANT:-before $NOW} among the last 400"; exit 1; }; OLD=$(at "$TO"); NEW=$(echo "$NOW" | awk -F. '{print $1"."$2+1".0"}')
echo "now $NOW, going back to $OLD, as $NEW"; HERE=$PWD; T=$(mktemp -d); trap 'cd "$HERE"; git worktree remove --force "$T/w" 2>/dev/null; rm -rf "$T"' EXIT
git worktree add -q --detach "$T/w" "$H"; W="$T/w"
( cd "$W"; git rm -rq --cached . ; git read-tree "$TO"; git checkout-index -afq; git clean -fdq
  # today's stay: what opens the site before a push, the tools, the rules and the history of versions. The other checks belong to the version that comes back
  git checkout -q "$H" -- tests/opens.mjs tests/village-kit.mjs tests/pretend-room.mjs tools docs CHANGELOG.md
  git grep -lI "?v=$OLD" -- ':!tests' ':!tools' ':!docs' | xargs sed -i "s/?v=${OLD//./\\.}/?v=$NEW/g"
  N=$NEW O=$OLD W0=$NOW python3 - <<'P'
import os
p='CHANGELOG.md'; s=open(p,encoding='utf8').read(); i=s.index('\n## '); e=os.environ
open(p,'w',encoding='utf8').write(s[:i]+f"\n## ⏪ [{e['N']}] — {os.popen('date +%Y-%m-%d').read().strip()} — Back to version {e['O']}\n\n- The site is what it was in {e['O']}. What came in between, up to {e['W0']}, comes back once it is mended.\n- No Firebase change.\n"+s[i:])
P
  node tools/files.js | tail -1; git add -A
  git commit -q --no-verify -m "⏪ Back to version $OLD while something is mended (v$NEW)" -m "Why: version $NOW doesn't work for players." -m "What changed
- The site is what it was in $OLD; the tools and the changelog stay today's. The way forward again: git revert this commit, with the mended part." -m "Checked: git opens every page before this goes up (tools/hooks/pre-push)." -m "Co-Authored-By: Claude Opus 5.6 <noreply@anthropic.com>" )
C=$(git -C "$W" rev-parse HEAD); if [ -n "$DRY" ]; then printf "refs/heads/$ON %s refs/heads/$ON %s\n" "$C" "$H" | bash tools/hooks/pre-push && echo "DRY: would go up as $C"; else git push origin "$C:refs/heads/$ON" && echo "pushed to $ON. $([ $ON = main ] && echo "On the site in one to two minutes" || echo "Once it is sent to only13.pages.dev"): release.js says $NEW"; fi
