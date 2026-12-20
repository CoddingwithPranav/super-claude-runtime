#!/usr/bin/env bash
set -e
N=~/Documents/Learning/night-runner
cd $N/refs/lemo-opuscar
node core/render/video.mjs $N/short/puppet --fps 30 --workers 2 --size 1080x1920 --out $N/short/puppet/out/picture.mp4
cd $N/short/remotion
cp ../puppet/out/picture.mp4 public/picture.mp4 && cp ../v/bm_george/soundtrack.wav public/soundtrack.wav
npx remotion render src/index.ts Overlay out/C.mp4 --codec h264 --crf 18 --browser-executable=/usr/bin/chromium --concurrency=2 --overwrite
ffmpeg -loglevel error -y -i out/C.mp4 -c:v libx264 -preset slow -crf 20 -maxrate 12M -bufsize 24M -c:a aac -b:a 192k -movflags +faststart $N/final/2min/C-shadow-puppets-bm_george.mp4
echo DONE
