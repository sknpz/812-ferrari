#!/usr/bin/env sh
# Usage: sh scripts/optimize-model.sh path/to/downloaded.glb
set -e
npx gltf-transform optimize "$1" public/models/812.glb --compress draco --texture-compress webp --texture-size 2048
npx gltf-transform inspect public/models/812.glb
ls -lh public/models/812.glb
