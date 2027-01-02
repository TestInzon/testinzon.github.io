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
# nothing goes through anything: what changed since main, with everything players can put together (no browser; about a minute for one part, up to ten for a
# change to every character; nothing when no shape has changed). A touch that is meant: tests/clip-allow.js
( one node tests/clip.mjs ) &
# knees bent on the boards, wheels under their covers, over kerbs, ramps and landings (no browser)
( one node tests/arches.mjs ) &
wait
# The ones that need a browser (they say NOT RUN without one), three at a time: a fourth keeps the computer too busy to time anything.
# First where things are and how they look:
# the harbour: its berths, its boards under one's feet, the ways to the sea, the beach and the lake
( one node tests/harbour.mjs ) &
# no line as if drawn with a ruler in all the water of 13 Universe, by day and by night (five minutes; the other levels: node tests/lines.mjs water medium,high)
( one node tests/lines.mjs water low ) &
# nobody fishes under a roof or through a wall: every spot one can cast from, seen from above (five minutes)
( one node tests/fish-roofs.mjs; one node tests/verse-still.mjs ) &
# the bottles out on the sea: every place reached by boat, right, missed, past the day's ten
( one node tests/bottles.mjs ) &
# Harvest Field: which beds shine, what is shared there
( one node tests/field.mjs; one node tests/bread.mjs play ) &
# every one of the 100 places is taken: one plays alone, is told so once, and is in by oneself once there is room
( one node tests/soon.mjs; TP_FULL=1 one node tests/field.mjs lights ) &
# every sign in its button, measured as painted
( one node tests/center.mjs --all ) &
# what can be pressed never looks switched off, and the switched off all look the same; the impostor's page against everybody else's
( one node tests/pressable.mjs; one node tests/hidden.mjs; one node tests/heard.mjs ) &
# the podium and "We are one!" clear of every button, on small screens; whatever can be pressed answers a finger, in its own shape;
# the bell and its list, and all that can stand beside the pill, at every width; and a friend who waves
( one node tests/ending.mjs; one node tests/press.mjs; one node tests/bell.mjs; one node tests/calls.mjs; one node tests/cheer.mjs ) &
# what a panel holds stays inside it, in a low window too; and a room of thirty in both games, nothing wider than the window
( one node tests/inside.mjs; one node tests/chat-button.mjs; one node tests/big-room.mjs; one node tests/on-top.mjs; one node tests/race-names.mjs; one node tests/names-whole.mjs; one node tests/round-rows.mjs; one node tests/swipe.mjs; one node tests/words-in-sight.mjs ) &
wait
# whole Impostor rounds as somebody who only watches: the page stays where it is, what is asked is on the screen, the reminder comes
one node tests/still-round.mjs
one node tests/guess.mjs
one node tests/card.mjs
# every page opened and loaded again on a slow line: nothing blinks, moves by itself or flashes white
one node tests/loading.mjs
# the villagers of 13 Overworld: every way they take, their talks, their nights
one node tests/folk.mjs
# everything players use is still there, in every moment of all three games (tests/kept.json; taking one off is the owner's decision)
one node tests/kept.mjs
# Then what moves:
# nothing within a page changes at once: presses everything a guest can reach; two of one kind look the same on every page;
# the colour under the mouse comes one way, without a stutter, and nothing moves behind an open window;
# a frame is for the keyboard and for what one types in, it never stays on a box that was ticked
( one node tests/swaps.mjs; one node tests/twitch.mjs; one node tests/alike.mjs; one node tests/family.mjs; one node tests/hover.mjs; one node tests/frames.mjs; one node tests/chat.mjs; one node tests/rows.mjs; one node tests/heads.mjs; one node tests/neat.mjs; one node tests/full-account.mjs; one node tests/roomy.mjs; one node tests/night.mjs ) &
# from Home into the garage and back: one room, one view; what somebody chose for their character, eyes too, arrives whole in every 3D scene; then
# Edit mode on Profile, held still at every moment; a game opens whole, never half built; cards that stay in place, pages that fade
( one node tests/smooth.mjs; one node tests/look.mjs; one node tests/outside.mjs; one node tests/look-round.mjs; one node tests/walk.mjs; one node tests/aim.mjs; one node tests/songs.mjs; one node tests/arrive-over.mjs; one node tests/conch.mjs; one node tests/way-out.mjs; one node tests/spot.mjs; one node tests/at-once.mjs; one node tests/bag-graphics.mjs; one node tests/village-light.mjs; one node tests/race-light.mjs; one node tests/race-question.mjs; one node tests/quiet.mjs; one node tests/flight.mjs; one node tests/flight.mjs; one node tests/glide.mjs; one node tests/opening.mjs; one node tests/moves.mjs; one node tests/flights.mjs ) &
# what lands, lands once, however often the room changes; each recorded hit against what lands on screen; the quick change of character, its close look, the taps into Edit mode
# the words of a verse, the words to tap and the box to type in stay where they are, through a whole round; and a day's reviews on small screens
( one node tests/still.mjs; one node tests/review-day.mjs; one node tests/review-five.mjs; one node tests/plan-say.mjs; one node tests/lands.mjs; one node tests/beats.mjs; one node tests/character.mjs; one node tests/ring3d.mjs ) &
wait
# Last, whole matches with the 3D on: a count or a round downloads nothing that wasn't there before;
# pasted and spoken words stay out of a race, typed ones never do
# and who runs a room: handed over, shared, and the whole game closed, in all three games, and the same from any other page by the menu on Return to Session; and one person with the room open on two pages; and a lobby nobody is active in
( one node tests/pals.mjs; one node tests/do-together.mjs mill fire both quiet; one node tests/do-together.mjs crate; one node tests/askers.mjs; one node tests/ahead.mjs; one node tests/host-menu.mjs; one node tests/session-menu.mjs; one node tests/two-pages.mjs; one node tests/fly-two.mjs; one node tests/line-room.mjs; one node tests/button-words.mjs; one node tests/quiet.mjs; one node tests/swap-ride.mjs; one node tests/moving.mjs; one node tests/wind.mjs; one node tests/trails.mjs; one node tests/opens.mjs; one node tests/comes-back.mjs; one node tests/world-opening.mjs; one node tests/icon-edge.mjs; one node tests/labels.mjs; one node tests/spam.mjs; one node tests/camera.mjs; one node tests/sing.mjs; one node tests/shell.mjs; one node tests/sense.mjs marks.mjs; one node tests/world-screen.mjs; one node tests/hint-by.mjs; one node tests/bag-door.mjs; one node tests/steps.mjs; one node tests/world-settings.mjs; one node tests/world-map.mjs; one node tests/crowd.mjs; one node tests/called.mjs; one node tests/own-body.mjs; one node tests/sky.mjs; one node tests/ways.mjs; one node tests/bench.mjs; one node tests/feel.mjs; one node tests/stuck.mjs; one node tests/along.mjs; one node tests/unseen.mjs; one node tests/felt.mjs; one node tests/through.mjs; one node tests/one-spot.mjs; one node tests/head-turn.mjs all; one node tests/boat-seats.mjs; one node tests/move.mjs; one node tests/reach.mjs; one node tests/village-whole.mjs; one node tests/things.mjs; one node tests/two-faces.mjs; one node tests/shimmer.mjs; one node tests/scenes.mjs; one node tests/seam.mjs; one node tests/hard-lines.mjs; one node tests/window-calm.mjs; one node tests/seen.mjs; one node tests/shore.mjs; one node tests/finds.mjs; one node tests/fount.mjs; one node tests/near-all.mjs; one node tests/journeys.mjs; one node tests/states.mjs; one node tests/stands.mjs; one node tests/float.mjs; one node tests/tree.mjs; one node tests/jobs.mjs; one node tests/jobs-week.mjs; one node tests/first-minute.mjs; one node tests/verse-source.mjs; one node tests/fish-hands.mjs; one node tests/fish-again.mjs; one node tests/dive.mjs; one node tests/boats-left.mjs; one node tests/one-app.mjs; one node tests/study.mjs ) &   # and the site as one app; and friends studying Origin together
# back to the lobby while a 3D scene is still being made: the page stays alive, and every tap reaches its button;
# and matches alone with bots, which never reach Firebase; and what friends leave on the walls of all ten garages
( one node tests/typed.mjs; one node tests/where.mjs; one node tests/world-verse.mjs; one node tests/world-hall.mjs; one node tests/door-recite.mjs; one node tests/hall-inside.mjs; one node tests/rooms.mjs; one node tests/shows.mjs low; one node tests/wardrobe-world.mjs; one node tests/visit.mjs; one node tests/photos.mjs; one node tests/universe.mjs; one node tests/photo-visit.mjs; one node tests/own-lists.mjs; one node tests/alone.mjs; one node tests/race-choice.mjs; one node tests/ghost.mjs; one node tests/way-back.mjs; one node tests/hint.mjs; one node tests/glide-press.mjs; one node tests/stickers.mjs; one node tests/scrollers.mjs; one node tests/speaker.mjs; one node tests/frozen.mjs ) &
# every vehicle on every track, as everybody sees it, and fair; the moving preview of a track, after every way to switch to it
# the big timer: there, whole, right and clear of every button in each moment with a time limit
( one node tests/timer.mjs; one node tests/previews.mjs; one node tests/vehicles.mjs; one node tests/handbook.mjs ) &   # and the handbook from every place that offers it, and the tips in the openings
# the files that stay on the device: a release while pages stand open, a slow line, a full device, and the switch that takes it all off again
( one node tests/files.mjs; one node tests/smooth-check.mjs; one node tests/origin-light.mjs; one node tests/origin-glide.mjs; one node tests/light.mjs; one node tests/blur.mjs ) &   # and the smoothness check a player starts in Settings; and Origin, which makes its chapters one by one; and what is farther away in the 3D films is softer
# every face in the light, in every show of something new in My house (alone: it draws a lot)
wait
one node tests/freeze.mjs   # alone: 13 Universe and the pages never stand still on a slow laptop
( one node tests/stops.mjs; one node tests/garage-press.mjs; one node tests/house-light.mjs; one node tests/slow.mjs ) &   # and Impostor never holds the page while its table is made, nor does the garage at any press; the notice of a slow device covers nothing, and Ultra low draws no 3D
( one node tests/ending-goes.mjs ) &   # Impostor's ending always goes on: on a slow chip, one that hangs, one that is taken away, and without 3D
( one node tests/furnish-fit.mjs ) &
# a garage arranged by whoever lives there: nothing stands in anything, whatever an account says, with mouse, finger and keys
( one node tests/arrange.mjs ) &
# nothing has a side one sees through, every foot stands on what lies there, and what a character always wears has its colour
( one node tests/holes.mjs; one node tests/ground-under.mjs; one node tests/fly-any.mjs; one node tests/free.mjs; one node tests/away.mjs; one node tests/net.mjs; one node tests/feet.mjs; one node tests/own-colour.mjs; one node tests/shadows.mjs; one node tests/ground-life.mjs; one node tests/weather.mjs ) &
# every 3D picture has the shape of the box it stands in, through a whole round
( one node tests/shape.mjs; one node tests/places.mjs; one node tests/comings.mjs; one node tests/goes.mjs; one node tests/words.mjs; one node tests/people.mjs ) &   # and the place one votes for runs, however the votes go; whoever comes or is removed, the lobby keeps all its parts
wait
# every page uses the whole window, and the garage is in view the whole time, whoever stands in it clear of the panel
( one node tests/whole-screen.mjs; one node tests/home-room.mjs; one node tests/name-once.mjs ) &   # and 13 Pages stands there once, large or in the bar
wait
# and how all ten move in 13 Universe, between the pictures: every limb, through everything they can do there
( one node tests/motion.mjs all; one node tests/seated.mjs ) &
( one node tests/steady.mjs ) &
wait
# and nobody comes down into the ground, however few pictures their phone shows (two pages at once by itself)
( one node tests/landings.mjs all ) &
wait
# every one started above is told about, and a new one needs nothing here (two had been left out of a list kept by hand)
want=$(grep '^( one' tests/run-all.sh | grep -o 'one node tests/[a-z0-9-]*' | sed 's/.*\///' | sort -u)
for n in $want; do
  if [ "$(cat "$side/$n.mjs.code" 2>/dev/null)" = 0 ]; then tail -1 "$side/$n.mjs.out"; continue; fi
  cat "$side/$n.mjs.out"; echo "$n once more, alone:"
  if [ $n = center ]; then node tests/center.mjs --all 2>&1 || fail=1; else node "tests/$n.mjs" 2>&1 || fail=1; fi
done
ran=$(ls "$side"/*.mjs.code | wc -l); [ "$ran" -eq "$(echo $want | wc -w)" ] || { fail=1; echo "only $ran of the $(echo $want | wc -w) browser checks ran"; }
rm -r "$side"
[ $fail -eq 0 ] && echo "ALL PASS" || echo "SOME FAILED"
exit $fail
