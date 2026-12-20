"""M · the best-of cut. One narration (am_michael, Version E's), and for every spoken beat the matching beat from
the version that does it best. Every version locks its pictures to its own copy of the same line, so a beat maps
cue-to-cue: the source span [cue k, cue k+1) in that version's timeline is retimed (setpts) onto the same span of
M's timeline. Dev's face only comes from the versions where Dev is the hero (E, H, K); B (Maya) and D (Pip) give
the beats with no hero on screen. Writes out/picture.mp4 (1080x1920, 30 fps, silent).
Usage: python3 cut.py"""
import json, os, subprocess

Z = os.path.dirname(os.path.abspath(__file__)) + '/..'
SRC = {   # version → (picture, timeline)
    'E': ('e3d/out/picture.mp4', 'v/am_michael/timeline.json'),
    'B': ('cel/out/picture.mp4', 'v/af_bella/timeline.json'),
    'D': ('pip/out/picture.mp4', 'v/bm_fable/timeline.json'),
    'H': ('hf/out/picture.mp4', 'v/am_fenrir/timeline.json'),
    'K': ('mc/out/picture.mp4', 'v/bm_george/timeline.json'),
}
M_TL = 'v/am_michael/timeline.json'
# one letter per beat: beat k of a chapter spans [cue k, cue k+1) (the first from the chapter start, the last to its end)
PLAN = {
    'hook':  ['K', 'H', 'E'],                  # the door (papercut) · the door (silhouette, knocks) · his face
    'city':  ['E', 'B', 'K', 'H', 'B'],        # day one · the city goes dark (cel crane) · phone dies · emptied street · the dead from the alley
    'noise': ['H', 'E', 'B', 'K'],             # rule one · sound · the car alarm · hundreds turn (paper heads flip)
    'chase': ['E', 'H', 'K', 'E'],             # he ran · head-on in the fog · paper chase · over the shoulder
    'climb': ['E', 'K', 'B', 'B', 'D', 'H', 'K'],  # rule two · can't climb · the leap · the grab · kicked free · the roof · safe
    'night': ['K', 'B', 'D', 'H', 'K'],        # 3 AM · rain · the street full · a knock · the door
    'voice': ['H', 'K', 'E'],                  # a voice · his sister's voice · please, let me in
    'twist': ['K', 'H', 'E'],                  # bitten (the sister with the bow) · whatever you hear · don't open the door
}

def spans(tl, ch):
    c = next(x for x in tl['chapters'] if x['name'] == ch)
    starts = [c['start']] + [q['start'] for q in c['cues'][1:]]
    ends = starts[1:] + [c['start'] + c['duration']]
    return list(zip(starts, ends))

def main():
    os.chdir(Z)
    M = json.load(open(M_TL))
    have = {k: os.path.exists(p) for k, (p, _) in SRC.items()}
    fallback = [k for k in 'EKHBD' if have[k]]
    inputs, chains, segs = [], [], 0
    idx = {}
    for ch, letters in PLAN.items():
        mspans = spans(M, ch)
        for k, (ms, me) in enumerate(mspans):
            v = letters[min(k, len(letters) - 1)]
            if not have[v]: v = fallback[0]
            pic, tlp = SRC[v]
            sspans = spans(json.load(open(tlp)), ch)
            ss, se = sspans[min(k, len(sspans) - 1)]
            if v not in idx: idx[v] = len(inputs) // 2; inputs += ['-i', pic]
            speed = (se - ss) / (me - ms)
            chains.append(f"[{idx[v]}:v]trim=start={ss:.3f}:end={se:.3f},setpts=(PTS-STARTPTS)/{speed:.5f},scale=1080:1920:flags=lanczos,fps=30,setsar=1,format=yuv420p,trim=duration={me - ms:.3f}[s{segs}]")
            print(f'{ch:6s} beat {k}  M {ms:6.2f}-{me:6.2f}  ← {v} {ss:6.2f}-{se:6.2f}  x{speed:.3f}')
            segs += 1
    fc = ';'.join(chains) + ';' + ''.join(f'[s{i}]' for i in range(segs)) + f'concat=n={segs}:v=1:a=0[v]'
    os.makedirs('combined/out', exist_ok=True)
    subprocess.run(['ffmpeg', '-y', '-v', 'error', *inputs, '-filter_complex', fc, '-map', '[v]', '-t', str(M['duration']), '-c:v', 'libx264', '-preset', 'medium', '-crf', '18', '-pix_fmt', 'yuv420p', 'combined/out/picture.mp4'], check=True)
    print('wrote combined/out/picture.mp4', segs, 'beats')

main()
