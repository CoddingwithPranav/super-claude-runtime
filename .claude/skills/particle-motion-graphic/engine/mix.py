"""P's 15 s score: a low drone that swells, a cinematic whoosh on every morph, sparkle as each shape settles, a riser
into a bass hit on the title, all from HyperFrames' sfx library (CREDITS.md there). Writes out/score.wav."""
import subprocess
HF = '../../refs/hyperframes/skills/media-use/audio/assets/sfx/'
EV = [('whoosh-cinematic', .2, .8), ('sparkle', 1.7, .45), ('whoosh-cinematic', 3.7, .7), ('sparkle', 4.7, .35),
      ('whoosh', 6.5, .7), ('impact-bass-2', 7.4, .5), ('whoosh-cinematic', 9.0, .75), ('glitch-1', 9.9, .35),
      ('riser', 9.6, .7), ('impact-bass-1', 12.3, 1.0), ('sparkle', 13.1, .5)]
ins, fl = [], []
# drone: two detuned sines + filtered noise, swelling to the title, out with the fade
ins += ['-f', 'lavfi', '-t', '15', '-i', 'sine=f=55:r=48000', '-f', 'lavfi', '-t', '15', '-i', 'sine=f=82.6:r=48000', '-f', 'lavfi', '-t', '15', '-i', 'anoisesrc=c=brown:r=48000:a=0.3']
fl.append("[0][1][2]amix=inputs=3:weights='1 .6 .25',lowpass=f=900,volume='0.25+0.35*t/12':eval=frame,afade=t=in:d=1.2,afade=t=out:st=14.2:d=0.8,aformat=channel_layouts=stereo[drone]")
for i, (n, t, v) in enumerate(EV):
    ins += ['-i', f'{HF}{n}.mp3']; k = i + 3
    fl.append(f'[{k}]adelay={int(t * 1000)}|{int(t * 1000)},volume={v},aformat=channel_layouts=stereo[e{i}]')
fl.append('[drone]' + ''.join(f'[e{i}]' for i in range(len(EV))) + f'amix=inputs={len(EV) + 1}:normalize=0,atrim=0:15,loudnorm=I=-14:TP=-1.2[a]')
subprocess.run(['ffmpeg', '-y', '-v', 'error', *ins, '-filter_complex', ';'.join(fl), '-map', '[a]', '-ar', '48000', 'out/score.wav'], check=True)
print('out/score.wav')
