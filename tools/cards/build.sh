#!/bin/sh
# Rebuilds every trading card layer in src/lib/assets/tcg from the original scans.
# Needs macOS 14 or later (Vision), Python with Pillow and numpy, and Node 22 or later.
# Run from the repo root. Set SDKROOT if swiftc and the default SDK do not match,
# and CHROME to use a specific browser.
set -eu
work=${1:-$(mktemp -d)}
mkdir -p "$work/cut"
python3 tools/cards/crop.py "$work"
swiftc -O tools/cards/lift-subject.swift -o "$work/lift"
"$work/lift" "$work/cut" "$work"/crop/*.png
python3 tools/cards/figures.py "$work/cut" "$work/work"
node --experimental-strip-types --no-warnings tools/cards/render.mjs "$work/work"
python3 tools/cards/pack-assets.py "$work/work"
