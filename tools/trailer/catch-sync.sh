#!/usr/bin/env bash
# Film c8_catch until its name card pops on frame 108 (beat 4, where the score answers). The fight is the game's real
# simulation, so the landing can wander by a frame or two between takes: film, measure, keep the take that lands.
#   usage: catch-sync.sh <out-work-dir>
set -u
REPO="$(cd "$(dirname "$0")/../.." && pwd)"
WORK="${1:-${TRAILER_DIR:-.trailer}/work/sync}"; mkdir -p "$WORK"
SHOT="$REPO/tools/trailer/shots/c8_catch.ts"
cd "$REPO" || exit 1
onset() {   # first frame whose card region is paper-bright
  ffmpeg -v error -i "$1" -vf "crop=160:90:740:380,signalstats,metadata=print:key=lavfi.signalstats.YAVG:file=-" -an -f null - 2>/dev/null \
    | awk -F'[:= ]+' '/^frame:/{n=$2} /YAVG/{split($0,a,"="); if (a[2]+0 > 200 && n >= 60) {print n; exit}}'
}
best=""; bestd=99
for frames in 220 219 221 218 222 217 220 219 221 218 223 216; do
  sec=$(awk -v f=$frames 'BEGIN{printf "%.4f", f/60}')
  sed -i -E "s|^const AHEAD = [0-9.]+;.*$|const AHEAD = ${sec};   // ${frames} frames|" "$SHOT"
  npx tsx tools/trailer/render.ts --final --shot c8_catch --work "$WORK" > "$WORK.log" 2>&1
  f=$(ls "$WORK"/cuts/*_c8_catch.mkv 2>/dev/null | head -1)
  o=$(onset "$f")
  echo "AHEAD ${frames} frames -> card on frame ${o:-none}"
  [ -z "${o:-}" ] && continue
  d=$(( o > 108 ? o - 108 : 108 - o ))
  if [ "$d" -lt "$bestd" ]; then bestd=$d; best=$frames; cp -f "$f" "$WORK/best_c8_catch.mkv"; cp -f "${f%.mkv}.json" "$WORK/best_c8_catch.json"; echo "$frames $o" > "$WORK/best.txt"; fi
  [ "$d" -eq 0 ] && break
done
sec=$(awk -v f=$best 'BEGIN{printf "%.4f", f/60}')
sed -i -E "s|^const AHEAD = [0-9.]+;.*$|const AHEAD = ${sec};   // ${best} frames|" "$SHOT"
echo "kept AHEAD ${best} frames, card off by ${bestd} frame(s): $WORK/best_c8_catch.mkv"
