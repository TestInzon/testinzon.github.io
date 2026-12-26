# all.sh : land, light, files (about 20 minutes on four cores). Run it in an empty working folder:  sh PATH/all.sh PATH_TO_REPO
set -e; R=$(cd "$1" && pwd); B=$R/tools/blender/mountain; P="python -W ignore"; mkdir -p out game
[ -f $B/rain.so ] || gcc -O3 -march=native -ffast-math -shared -fPIC -o $B/rain.so $B/rain.c -lm
$P $B/land.py; $P $B/grow.py 512 64; $P $B/light.py 40 2048; $P $B/sky.py; $P $B/skin.py; $P $B/pack.py game
$P $B/life.py 64; $P $B/desk.py 96; $P $B/desk.py lite; $P $B/temple.py 128; $P $B/temple.py lite
for m in wide tall; do $P $B/room.py $m 96 walls $([ $m = wide ] && echo floor); $P $B/room.py $m 64 lite; done
cp game/*.gz game/*.webp $R/places3d/mountain/   # then raise version in place-kit.js
