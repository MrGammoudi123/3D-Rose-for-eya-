#!/bin/sh
# Resumable film render in 10-second segments:  sh scripts/render-segments.sh <workdir>
# Re-running skips finished segments. Env: FFMPEG, RES (default 720)
set -e
W=${1:-/tmp/film}; mkdir -p "$W"; FF=${FFMPEG:-ffmpeg}; RES=${RES:-720}
S="$(dirname "$0")/export-film.mjs"
: > "$W/list.txt"
for from in 0 10 20 30 40 50 60 70 80; do
  seg="$W/seg$from.mp4"
  if [ ! -f "$seg.done" ]; then
    node "$S" "$seg" --res=$RES --video-only --from=$from --to=$((from+10))
    touch "$seg.done"
  fi
  echo "file 'seg$from.mp4'" >> "$W/list.txt"
done
node "$S" "$W/sound.mp4" --audio-only
$FF -v error -y -f concat -safe 0 -i "$W/list.txt" -i "$W/sound.wav" -c:v copy -af loudnorm=I=-17:TP=-1.5:LRA=11 -ar 44100 -c:a aac -b:a 192k -shortest -movflags +faststart "$W/eya-garden-vertical.mp4"
echo FILM-DONE
