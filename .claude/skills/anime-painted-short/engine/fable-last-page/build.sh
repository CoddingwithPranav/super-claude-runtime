#!/usr/bin/env bash
# frames/ + out/score.wav -> out/the-last-page.mp4 -> out/the-last-page.html
set -euo pipefail
cd "$(dirname "$0")"
X="-c:v libx264 -preset slow -tune animation -b:v 3600k -maxrate 7000k -bufsize 12000k -g 48 -pix_fmt yuv420p"
ffmpeg -y -loglevel error -framerate 24 -i frames/%05d.png $X -pass 1 -passlogfile out/x264 -an -f null /dev/null
ffmpeg -y -loglevel error -framerate 24 -i frames/%05d.png -i out/score.wav $X -pass 2 -passlogfile out/x264 \
  -c:a aac -b:a 192k -af "afade=t=out:st=63.2:d=0.8" -shortest -movflags +faststart out/the-last-page.mp4
python3 - <<'PY'
import base64
v = base64.b64encode(open('out/the-last-page.mp4','rb').read()).decode()
open('out/the-last-page.html','w').write(open('player.html').read().replace('__VIDEO__', v))
PY
ls -la out/the-last-page.mp4 out/the-last-page.html
