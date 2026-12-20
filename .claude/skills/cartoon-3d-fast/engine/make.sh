#!/usr/bin/env bash
# cartoon-3d-fast: one command from script.txt + shots.json to a finished, captioned, -14 LUFS vertical Short.
#   ./make.sh shorts/<slug>            (run from loo-fast/; STAGES="voice cues stills render score mix encode qa" to pick)
# The short folder holds script.txt and shots.json (the only per-film files). Outputs: out/result.mp4, out/sheet.jpg,
# out/stills-sheet.jpg, out/qa/ (short_qa report + sheets), out/timings.json (wall seconds per stage).
# Env: VOICE (af_heart, the Night Channel voice) SPEED (1.1) CAPTIONS (1) FORCE_VOICE (0) CONC (2).
set -euo pipefail
cd "$(dirname "$0")"; ROOT=$PWD; SR=$(cd .. && pwd)
D=${1:?usage: ./make.sh shorts/<slug>}; D=${D%/}
PY=${PY:-$SR/.venv/bin/python}
STAGES=${STAGES:-"voice cues stills render score mix encode qa"}
VOICE=${VOICE:-af_heart}; SPEED=${SPEED:-1.1}; CONC=${CONC:-2}
mkdir -p "$D/work" "$D/out"
T="$D/out/timings.json"; [ -f "$T" ] || echo '{}' > "$T"
box() { GPU=1 "$SR/box.sh" loo-fast sh -c "DIR=$D CHROMIUM=/sr/bin/chrome-gpu $*"; }
stage() { local name=$1; shift; [[ " $STAGES " == *" $name "* ]] || return 0
  echo "== $name"; local t0=$(date +%s.%N); "$@"; local dt=$(python3 -c "import time;print(round(time.time()-$t0,1))")
  python3 -c "import json,sys;p='$T';d=json.load(open(p));d['$name']=$dt;d['total']=round(sum(v for k,v in d.items() if k!='total'),1);json.dump(d,open(p,'w'),indent=1)"
  echo "   $name: ${dt}s"; }

voice() { cd "$D"; cp script.txt work/script.txt
  if ls voice.* >/dev/null 2>&1; then python3 "$ROOT/tools/align.py" voice.*            # the operator's own recording
  elif [ "${FORCE_VOICE:-0}" = 1 ] || [ ! -f work/phrases.json ] || [ script.txt -nt work/phrases.json ]; then
    docker start homelab-dev-kokoro-1 >/dev/null; python3 "$ROOT/tools/voice.py" --voice "$VOICE" --speed "$SPEED" | tail -3
  else echo "   phrases.json is newer than script.txt - kept"; fi; cd "$ROOT"; }
cues() { box node render.mjs --cues | grep -v 404; }
stills() { rm -rf "$D/stills"; box node render.mjs --stills --out "$D/stills" | grep -v 404 | tail -1
  ffmpeg -v error -y -pattern_type glob -i "$D/stills/*.jpg" -vf "scale=270:480,tile=10x4:padding=4" -frames:v 1 "$D/out/stills-sheet.jpg"
  echo "   LOOK AT $D/out/stills-sheet.jpg (two stills per shot, in order)"; }
render() { rm -rf "$D/frames"; box node render.mjs --out "$D/frames" --conc "$CONC" | grep -v 404 | tail -2; }
score() { (cd "$D" && "$PY" "$ROOT/tools/score.py"); }
mix() { (cd "$D" && "$PY" "$ROOT/tools/mix_voice.py" - -); }
encode() { (cd "$D" && python3 "$ROOT/tools/captions.py"
  VF="format=yuv420p"; [ "${CAPTIONS:-1}" = 1 ] && VF="ass=work/captions.ass:fontsdir=$ROOT/fonts,format=yuv420p"
  ffmpeg -loglevel error -y -framerate 30 -i frames/f%04d.jpg -i work/master_v2.wav -vf "$VF" -c:v libx264 -preset medium -crf 18 \
    -c:a aac -b:a 192k -ar 48000 -shortest -movflags +faststart out/result.mp4
  ffprobe -v error -show_entries format=duration:stream=width,height,r_frame_rate -of csv=p=0 out/result.mp4); }
qa() { (cd "$D"
  ffmpeg -hide_banner -nostats -i out/result.mp4 -af ebur128=peak=true -f null - 2>&1 | awk '/Integrated loudness/{f=1} f&&/I:/{print "   integrated:", $2, "LUFS"} f&&/Peak:/{print "   true peak:", $2, "dBFS"; exit}'
  ffmpeg -hide_banner -nostats -i out/result.mp4 -vf "freezedetect=n=0.0005:d=0.6,blackdetect=d=0.2:pix_th=0.06" -an -f null - 2>&1 | grep -E "freeze_start|black_start" || echo "   pass: no freezes, no black"
  "$SR/../../super-claude/tools/media/run" sheet out/result.mp4 out/sheet.jpg 4 >/dev/null
  "$PY" "$SR/cartoon-short/scripts/short_qa.py" out/result.mp4 out/qa > out/qa.log 2>&1 && tail -5 out/qa.log || { echo "   short_qa failed:"; tail -5 out/qa.log; }); }

for s in voice cues stills render score mix encode qa; do stage $s $s; done
echo "== done: $D/out/result.mp4"; cat "$T"
