#!/usr/bin/env sh
# Usage: sh scripts/optimize-model.sh path/to/scene.gltf|model.glb
# Keeps mesh/material names intact (no join/flatten/simplify): src/scene/car.js classifies by name.
set -e
npx gltf-transform optimize "$1" public/models/812.glb \
  --compress draco --texture-compress webp --texture-size 2048 \
  --join false --flatten false --simplify false --instance false
npx gltf-transform inspect public/models/812.glb --format md | head -40
ls -lh public/models/812.glb
