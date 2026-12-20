#!/usr/bin/env bash
# Master + mix → final/the-moss-keeper.mp4 (encoded like the reference) and final/index.html (self-playing page).
set -euo pipefail
cd "$(dirname "$0")"
mkdir -p final
GRADE='eq=contrast=1.15:saturation=1.3:gamma=0.92:brightness=-0.015'   # final contrast/saturation, matched to the reference by eye
X264=(-c:v libx264 -preset slow -tune animation -b:v 3400k -maxrate 7000k -bufsize 10000k -g 48 -keyint_min 4 -pix_fmt yuv420p)
ffmpeg -y -loglevel error -i renders/film-master.mp4 -vf "$GRADE" "${X264[@]}" -pass 1 -passlogfile renders/x264pass -an -f null /dev/null
ffmpeg -y -loglevel error -i renders/film-master.mp4 -i audio/mix.wav -vf "$GRADE" "${X264[@]}" -pass 2 -passlogfile renders/x264pass \
  -c:a aac -b:a 160k -ar 44100 -map 0:v -map 1:a -shortest -movflags +faststart final/the-moss-keeper.mp4
ffmpeg -y -loglevel error -ss 3.5 -i final/the-moss-keeper.mp4 -frames:v 1 -q:v 3 final/poster.jpg
python3 player.py
ls -la final
