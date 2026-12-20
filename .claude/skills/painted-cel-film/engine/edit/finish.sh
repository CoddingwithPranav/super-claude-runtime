#!/usr/bin/env bash
# Z3 finish: lines.json from the film's LINES and the voice clips' lengths → Remotion renders the captions on
# transparency → ffmpeg lays picture + captions + score together, with a light filmic grade, into final/2min/.
set -e; cd "$(dirname "$0")"; N="$(cd ../../.. && pwd)"
../../../manim/.venv/bin/python - <<'PY'
import json, re, wave
src = open('../film.js').read(); body = re.search(r'export const LINES = \[(.*?)\];', src, re.S).group(1)
L = [dict(t=float(t), who=w, text=a or b) for t, w, a, b in re.findall(r"\{ t: ([\d.]+), who: '(\w+)', text: (?:\"(.*?)\"|'(.*?)') \}", body)]
for k, l in enumerate(L):
    with wave.open(f'../audio/l{k + 1}.wav') as w: l['d'] = round(w.getnframes() / w.getframerate(), 2)
json.dump(L, open('src/lines.json', 'w'), indent=1); print(len(L), 'lines')
PY
npx remotion render src/index.ts Z3Captions out/captions.mov --codec prores --prores-profile 4444 --pixel-format yuva444p10le --image-format png \
  --browser-executable=${BROWSER:-/usr/bin/chromium} --concurrency=${CONC:-4} --overwrite
mkdir -p "$N/final/2min"
ffmpeg -loglevel error -y -i ../out/picture.mp4 -i out/captions.mov -i ../audio/soundtrack.wav \
  -filter_complex "[0:v]fps=30,format=yuv420p,curves=all='0/0.03 0.5/0.49 1/0.97',eq=saturation=1.06[p];[p][1:v]overlay=0:0:format=auto,format=yuv420p[v]" \
  -map "[v]" -map 2:a -c:v libx264 -preset slow -crf 18 -maxrate 14M -bufsize 28M -c:a aac -b:a 256k -shortest -movflags +faststart "$N/final/2min/Z3-zero-night-film.mp4"
echo "FINISHED Z3"
