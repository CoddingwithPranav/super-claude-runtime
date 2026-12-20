#!/bin/sh
# sheet.sh out.png a.png b.png ... → 2-column contact sheet at half size
out=$1; shift
n=$#; args=""; f=""; i=0
for p in "$@"; do args="$args -i $p"; f="$f[$i]scale=960:540[s$i];"; i=$((i+1)); done
rows=""; r=0; i=0
while [ $i -lt $n ]; do
  if [ $((i+1)) -lt $n ]; then f="$f[s$i][s$((i+1))]hstack[r$r];"; else f="$f[s$i]pad=1920:540[r$r];"; fi
  rows="$rows[r$r]"; r=$((r+1)); i=$((i+2))
done
if [ $r -gt 1 ]; then f="$f${rows}vstack=inputs=$r"; else f="${f%;}"; f="$f;[r0]null"; fi
ffmpeg -v error -y $args -filter_complex "$f" "$out"
