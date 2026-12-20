# The score, written in film seconds. The whale's motif is D–A–B (D major pentatonic): it blooms at dawn,
# sings open across the valley, turns minor and restrained in the storm, withdraws to nothing at dusk,
# and comes back warm when the pod answers. Three or four lines at a time; no harp.
# Each part is written to MIDI (1 beat = 1 s) and rendered through sfizz with VSCO 2 CE / Salamander.
import os, subprocess, mido

HERE = os.path.dirname(os.path.abspath(__file__))
BUILD = os.path.join(HERE, 'build')
VS = 'lib/VSCO-2-CE-master/'
END = 102.0

N = {n: i for i, n in enumerate(['C', 'C#', 'D', 'D#', 'E', 'F', 'F#', 'G', 'G#', 'A', 'A#', 'B'])}
def m(name):  # 'D4' → 62
    p, o = name[:-1], int(name[-1])
    return 12 * (o + 1) + N[p]

parts = {}
def note(part, t, dur, name, vel):
    parts.setdefault(part, []).append((t, dur, m(name), vel))
def chord(part, t, dur, names, vel):
    for n in names: note(part, t, dur, n, vel)
def motif(part, t, notes, durs, vels):
    for n, d, v in zip(notes, durs, vels):
        note(part, t, d * 1.04, n, v); t += d
def arp(part, t, names, step, vel, dur=None):
    for i, n in enumerate(names): note(part, t + i * step, dur or step * 3.5, n, vel - (i % 3) * 4)

# ---------------- I. DAWN (0 – 21): silence, a pedal under the swell, the bloom at the breach, then soaring
note('bass', 5.6, 8.0, 'D2', 42); note('bass', 13.2, 8.3, 'D2', 52)
note('timp_roll', 6.2, 2.6, 'D2', 38)
chord('cello', 8.2, 4.6, ['D3', 'A3'], 52)
chord('cello', 12.7, 2.5, ['B2', 'F#3'], 56)
chord('cello', 15.1, 2.5, ['G2', 'D3'], 60)
chord('cello', 17.5, 2.2, ['A2', 'E3'], 58)
chord('cello', 19.6, 3.0, ['D3', 'A3'], 56)
note('viola', 9.4, 3.4, 'F#3', 52); note('viola', 12.7, 2.5, 'D4', 56); note('viola', 15.1, 2.5, 'B3', 60); note('viola', 17.5, 2.2, 'D4', 58); note('viola', 19.6, 3.0, 'F#4', 52)
motif('horn', 10.6, ['D4', 'A4', 'B4'], [1.0, 1.0, 2.8], [82, 90, 96])
motif('horn', 16.2, ['A4', 'F#4'], [0.8, 2.4], [74, 70])
motif('violin', 14.4, ['D5', 'A5', 'B5'], [1.0, 1.0, 3.0], [62, 72, 78])
note('violin', 18.4, 3.6, 'A5', 64)
motif('flute', 18.6, ['D5', 'A5', 'B5'], [0.6, 0.6, 1.9], [56, 62, 66])
for i, base in enumerate([15.2, 17.2, 19.2]):
    arp('piano', base, [['D4', 'A4', 'E5', 'F#5', 'A5', 'D6'], ['G3', 'D4', 'A4', 'B4', 'D5', 'A5'], ['D4', 'A4', 'E5', 'F#5', 'A5', 'B5']][i], 0.24, 48)

# ---------------- II. MORNING (21 – 40): open and lyrical; a light figure for the fin; swallowed by the cloud
note('piano', 21.0, 3.0, 'D2', 44); note('piano', 21.0, 3.0, 'A2', 40)
for k, base in enumerate([21.2, 23.2, 25.2, 27.2]):
    arp('piano', base, [['F#4', 'A4', 'D5', 'A4'], ['G4', 'B4', 'D5', 'B4'], ['F#4', 'A4', 'E5', 'A4'], ['E4', 'A4', 'D5', 'A4']][k], 0.48, 46, 1.6)
note('piano', 25.0, 2.5, 'G2', 40); note('piano', 27.0, 2.0, 'A2', 40)
note('cello', 21.0, 7.0, 'D3', 48)
motif('flute', 22.4, ['D5', 'A5', 'B5', 'A5', 'F#5', 'E5'], [1.0, 1.0, 1.8, 0.7, 0.7, 1.6], [58, 64, 68, 60, 58, 56])
for i in range(8):
    note('vln_pizz', 28.3 + i * 0.62, 0.4, ['D4', 'A4', 'B4', 'A4'][i % 4], 58 - (i % 2) * 6)
note('clarinet', 28.5, 2.2, 'F#4', 52); note('clarinet', 30.7, 2.3, 'E4', 50)
note('cello', 28.0, 5.2, 'G2', 46)
note('violin', 33.0, 6.5, 'F#5', 46); note('viola', 33.0, 6.5, 'B3', 44); note('cello', 33.0, 7.0, 'G2', 44)
motif('horn', 35.4, ['D4', 'A4'], [1.2, 2.8], [52, 48])

# ---------------- III. STORM (40 – 58): tense and restrained; a minor shadow of the motif; release into the sun
note('bass_trem', 40.0, 6.2, 'B1', 52); note('bass_trem', 46.0, 5.6, 'B1', 58)
note('cello_trem', 40.6, 5.6, 'B2', 48); note('cello_trem', 46.0, 5.6, 'F#3', 54)
motif('horn', 41.8, ['B3', 'F#4', 'G4'], [1.0, 1.0, 2.2], [58, 62, 64])
note('timp', 45.75, 1.5, 'B2', 92); note('timp', 48.7, 1.5, 'F#2', 96)
motif('clarinet', 46.8, ['F#3', 'G3', 'F#3'], [1.1, 1.6, 2.0], [50, 54, 48])
note('timp_roll', 50.0, 2.3, 'D3', 70)
motif('horn', 52.3, ['D4', 'A4', 'B4'], [1.0, 1.0, 3.0], [96, 102, 106])
chord('violin', 52.3, 3.6, ['D5', 'A5'], 80); note('violin', 55.9, 2.4, 'B5', 70)
note('cello', 52.3, 5.4, 'D3', 72); note('bass', 52.3, 5.4, 'D2', 70)
for i, n in enumerate(['A5', 'B5', 'D6', 'E6']): note('glock', 55.6 + i * 0.3, 1.2, n, 48)
note('flute', 55.8, 2.2, 'A5', 56)

# ---------------- IV. DUSK (58 – 75.6): withdrawn to nothing
note('solo_violin', 58.0, 3.4, 'A5', 42)
note('cello', 58.0, 2.8, 'D2', 38)

# ---------------- V. NIGHT (75.6 – 100.1): alone; the song; the answer, warm; together
motif('piano', 76.8, ['D4', 'A4', 'B4'], [1.8, 1.8, 3.4], [44, 42, 40])
note('violin_q', 85.3, 2.9, 'D6', 34)
note('cello', 88.4, 6.4, 'D3', 66); note('bass', 88.4, 6.4, 'D2', 62)
chord('viola', 89.8, 4.9, ['A3', 'D4'], 52)
motif('horn', 90.2, ['D4', 'A4', 'B4'], [1.0, 1.0, 2.6], [70, 76, 82])
for i, n in enumerate(['A5', 'B5', 'D6', 'E6']): note('flute', 92.8 + i * 0.17, 0.3, n, 60)
note('flute', 93.5, 1.3, 'D6', 58)
note('bass', 94.6, 5.6, 'D2', 72); chord('cello', 94.6, 5.6, ['D3', 'A3'], 76); note('viola', 94.6, 5.6, 'F#4', 70)
motif('violin', 94.8, ['D5', 'A5', 'B5', 'A5'], [1.0, 1.0, 1.7, 1.9], [78, 86, 92, 76])
motif('horn', 95.2, ['A3', 'D4'], [1.4, 3.6], [62, 66])
arp('piano', 97.0, ['D3', 'A3', 'E4', 'F#4', 'A4', 'D5'], 0.3, 46, 3.0)
note('piano', 99.0, 1.2, 'D2', 40)

SFZ = {
    'bass': VS + 'ContrabassSusVB.sfz', 'bass_trem': VS + 'ContrabassTrem.sfz', 'cello': VS + 'CelloEnsSusVib.sfz', 'cello_trem': VS + 'CelloEnsTrem.sfz',
    'viola': VS + 'ViolaEnsSusVib.sfz', 'violin': VS + 'ViolinEnsSusVib.sfz', 'violin_q': VS + 'ViolinEnsSusVib-Quiet.sfz', 'vln_pizz': VS + 'ViolinEnsPizz.sfz',
    'solo_violin': VS + 'SViolinVib-Quiet.sfz', 'horn': VS + 'FHornSus.sfz', 'flute': VS + 'FluteSusVib.sfz', 'clarinet': VS + 'ClarinetSus.sfz',
    'timp': VS + 'Timpani.sfz', 'timp_roll': VS + 'TimpaniRolls.sfz', 'glock': VS + 'Glockenspiel.sfz',
    'piano': 'lib/SalamanderGrandPiano-master/Salamander Grand Piano V3.sfz',
}

def write_midi(name, notes):
    mf = mido.MidiFile(ticks_per_beat=960); tr = mido.MidiTrack(); mf.tracks.append(tr)
    tr.append(mido.MetaMessage('set_tempo', tempo=1000000))
    ev = []
    for t, d, n, v in notes:
        ev.append((t, 1, n, v)); ev.append((t + d, 0, n, 0))
    ev.sort(key=lambda e: (e[0], e[1]))
    now = 0
    for t, on, n, v in ev:
        tick = int(round(t * 960)); dt = tick - now; now = tick
        tr.append(mido.Message('note_on' if on else 'note_off', note=n, velocity=v, time=dt))
    tr.append(mido.MetaMessage('end_of_track', time=int(END * 960) - now))
    path = os.path.join(BUILD, f'{name}.mid'); mf.save(path)
    return path

if __name__ == '__main__':
    os.makedirs(BUILD, exist_ok=True)
    for name, notes in parts.items():
        write_midi(name, notes)
        cmd = ['docker', 'run', '--rm', '-u', f'{os.getuid()}:{os.getgid()}', '-v', f'{HERE}:/work', 'sky-sfizz:1.2.3',
               '--sfz', SFZ[name], '--midi', f'build/{name}.mid', '--wav', f'build/{name}.wav', '-s', '48000', '--use-eot']
        r = subprocess.run(cmd, capture_output=True, text=True)
        print(name, len(notes), 'notes', 'ok' if r.returncode == 0 else r.stderr[-300:])
