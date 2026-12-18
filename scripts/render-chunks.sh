#!/bin/bash
# Render the full 60 fps film in eight frame-aligned chunks, then concat and encode the master.
# Usage: bash scripts/render-chunks.sh
set -e
cd "$(dirname "$0")/.."
TMP="${TMPDIR:-/tmp}/ice-render-$$"
mkdir -p "$TMP"
FFMPEG="node_modules/ffmpeg-static/ffmpeg"
CHUNKS=("0 19.5" "19.5 39" "39 58.5" "58.5 78" "78 97.5" "97.5 117" "117 136.5" "136.5 155.922")
for i in "${!CHUNKS[@]}"; do
  set -- ${CHUNKS[$i]}
  N=$((i + 1))
  echo "Chunk $N: $1s to $2s"
  node scripts/render-story.mjs --from "$1" --to "$2" --noaudio --fps 60 --crf 18 --preset veryfast --out "$TMP/chunk$N.mp4"
  echo "file '$TMP/chunk$N.mp4'" >> "$TMP/list.txt"
done
echo "Concat and encode master at 60 fps, crf 26 preset medium, with audio"
"$FFMPEG" -y -loglevel warning -f concat -safe 0 -i "$TMP/list.txt" -i public/ice-in-my-veins.mp3 \
  -c:v libx264 -preset medium -crf 26 -pix_fmt yuv420p -profile:v high -g 120 \
  -c:a aac -b:a 192k -ar 48000 -ac 2 -shortest -movflags +faststart ice-in-my-veins-lyric-video.mp4
echo "Done: ice-in-my-veins-lyric-video.mp4"
rm -rf "$TMP"
