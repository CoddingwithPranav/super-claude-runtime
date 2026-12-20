"""Z3 · the six lines (Kokoro, local). Dev is am_michael, low and close; Priya is af_bella, muffled through a steel door."""
import io, json, urllib.request, wave
import numpy as np
from scipy import signal
SR = 48000
LINES = [('l1', "Don't open the door.", 'am_michael', .85), ('l2', 'No matter who knocks.', 'am_michael', .85),
         ('l3', 'The night the lights went out... the whole city went quiet.', 'am_michael', .88),
         ('l4', 'I made it to the roof. I bolted the door.', 'am_michael', .88),
         ('l5', "Dev... please. It's me.", 'af_bella', .78), ('l6', 'She always let me win.', 'am_michael', .82),
         ('l7', 'By morning... the door was open.', 'am_michael', .8)]
def kokoro(text, voice, speed):
    b = json.dumps({"model": "kokoro", "input": text, "voice": voice, "response_format": "wav", "speed": speed}).encode()
    data = urllib.request.urlopen(urllib.request.Request("http://localhost:8880/v1/audio/speech", b, {"Content-Type": "application/json"}), timeout=300).read()
    with wave.open(io.BytesIO(data)) as w: sr, pcm = w.getframerate(), np.frombuffer(w.readframes(w.getnframes()), np.int16) / 32768
    return signal.resample_poly(pcm, SR, sr)
for name, text, voice, sp in LINES:
    x = kokoro(text, voice, sp); nz = np.where(np.abs(x) > .01)[0]; x = x[max(0, nz[0] - 800): nz[-1] + 2400]
    if name == 'l5': x = signal.sosfilt(signal.butter(4, [180, 2600], 'band', fs=SR, output='sos'), x)   # through the door
    x = x / np.abs(x).max() * .9
    with wave.open(f'{name}.wav', 'wb') as w: w.setnchannels(1); w.setsampwidth(2); w.setframerate(SR); w.writeframes((x * 32767).astype(np.int16).tobytes())
    print(name, round(len(x) / SR, 2), text)
