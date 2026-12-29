#!/bin/bash
# Every model of the village by itself, before it is placed and its light worked out: closed, in one piece, nothing flickering. Half a minute; the bake takes twelve.
#   bash tools/blender/places/check.sh [name]            PY=python that has bpy      pictures from all sides:  node tools/model-sheet.mjs /tmp/village.models /tmp/sheets [name]
cd "$(dirname "$0")/.." && PYTHONPATH=. ${PY:-python3} models.py ${OUT:-/tmp/village.models} "$1" | tail -1 && cd ../.. && node tests/models.mjs ${OUT:-/tmp/village.models}
