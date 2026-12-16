#!/bin/sh
# Empties the macOS GPU shader caches (Metal's per-process caches), so each real-perf pass starts as a first visit on this
# machine would: without it a pass run after another inherits the shaders that one compiled.
# Usage: tools/perf/gpu-cache.sh   (prints what it removed; does nothing off macOS)
# a browser left running by a pass that timed out would hold the caches and block the next launch
pkill -f ms-playwright 2>/dev/null
d=$(getconf DARWIN_USER_CACHE_DIR 2>/dev/null) || exit 0
[ -d "$d" ] || exit 0
find "$d" -maxdepth 4 -type d \( -name 'com.apple.metal' -o -name 'com.apple.metalfe' -o -name 'com.apple.gpuarchiver' \) 2>/dev/null |
  while read -r m; do du -sh "$m" 2>/dev/null; rm -rf "$m"; done
exit 0
