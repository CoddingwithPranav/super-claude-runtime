#!/usr/bin/env bash
cd ~/Documents/Learning/night-runner/refs/lemo-opuscar
node core/render/video.mjs ~/Documents/Learning/night-runner/short/puppet --fps 30 --workers 2 --size 1080x1920 --out ~/Documents/Learning/night-runner/short/puppet/out/picture.mp4 > ~/Documents/Learning/night-runner/short/puppet/render.log 2>&1
echo "exit $?" >> ~/Documents/Learning/night-runner/short/puppet/render.log
