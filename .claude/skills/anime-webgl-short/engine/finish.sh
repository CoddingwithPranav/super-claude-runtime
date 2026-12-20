#!/bin/sh
# frames/%05d.png (48 fps) + audio/build/mix.wav → out/sky-whale.mp4, and a 2-second contact sheet for review
set -e
cd "$(dirname "$0")"
mkdir -p out
ffmpeg -v error -y -framerate 48 -i frames/%05d.png -i audio/build/mix.wav \
  -map 0:v -map 1:a -c:v libx264 -preset slow -crf 14 -tune animation -pix_fmt yuv420p -profile:v high -g 96 \
  -c:a aac -b:a 320k -ar 48000 -movflags +faststart out/sky-whale.mp4
ffmpeg -v error -y -i out/sky-whale.mp4 -vf "fps=0.5,scale=384:216,tile=5x10" -frames:v 1 out/contact-2s.png
ffprobe -v error -show_entries stream=codec_name,width,height,r_frame_rate,nb_frames:format=duration -of compact out/sky-whale.mp4
