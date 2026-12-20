#!/usr/bin/env bash
# Render a film folder end to end:  render.sh <film dir under skill-reels/stykanimate/films> [preview]
#   film.py -> work/film.json ; cues_music.py + cues_sfx.py -> stems (sfx engine, in the box) ; mix.py -> master.wav
#   styk export --cpu (in the box) -> frames/ ; ffmpeg -> out/<name>.mp4 (1440x2560, 30 fps, -14 LUFS)
# `preview` renders 540x960 into prev/ and a contact sheet only (about 1 min for 75 s).
set -euo pipefail
SK="$(cd "$(dirname "$0")" && pwd)"; SR=~/Documents/Learning/skill-reels; NAME="$1"; F="$SR/stykanimate/films/$NAME"
cd "$F"; mkdir -p work out
UV="uv run -q --no-project --with pillow==11.3.0 --with numpy==2.3.4 python"
$UV film.py
N=$(python3 -c "import json;print(json.load(open('work/timeline.json'))['frames']-1)")
if [ "${2:-}" = preview ]; then
  rm -rf prev && mkdir prev
  CPUS=12 MEM=10g "$SR/box.sh" "stykanimate/films/$NAME" ../../bin/styk export work/film.json "0-$N" prev --cpu --size 540x960
  $UV "$SK/sheet.py" prev work/sheet.png; echo "preview sheet: $F/work/sheet.png"; exit 0
fi
for c in cues_music cues_sfx; do
  "$SR/box.sh" repos/claude-motion python3 -m sfx "../../stykanimate/films/$NAME/$c.py"
done
$UV "$SK/mix.py" .
rm -rf frames && mkdir frames
CPUS=15 MEM=10g "$SR/box.sh" "stykanimate/films/$NAME" ../../bin/styk export work/film.json "0-$N" frames --cpu --size 1440x2560
ffmpeg -y -loglevel error -framerate 30 -i frames/frame-%06d.png -i work/master.wav -c:v libx264 -preset slow -crf 22 \
  -pix_fmt yuv420p -c:a aac -b:a 192k -shortest -movflags +faststart "out/$NAME.mp4"
$UV "$SK/sheet.py" frames work/sheet.png
echo "done: $F/out/$NAME.mp4"
