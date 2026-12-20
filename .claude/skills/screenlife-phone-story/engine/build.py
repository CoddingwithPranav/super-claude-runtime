"""Version I — ZERO NIGHT as screen-life: the whole night on Dev's phone (HyperFrames: timed HTML clips + one GSAP
timeline). Times come from the narration (TIMELINE env, default ../v/am_onyx/timeline.json); the other versions'
pictures play inside the phone as news video, a camera viewfinder, CCTV and a doorbell cam (assets/clips/*.mp4).
Writes index.html. Usage: python3 build.py"""
import json, os

TL = json.load(open(os.environ.get('TIMELINE', '../v/am_onyx/timeline.json')))
CH = {c['name']: c for c in TL['chapters']}
cue = lambda ch, w: next(q['start'] for q in CH[ch]['cues'] if w in q['text'])
END = TL['duration']
CLIPS = {k: os.path.exists(f'assets/clips/{k}.mp4') for k in 'BDEHK'}
def pick(*keys):
    for k in keys:
        if CLIPS.get(k): return k
    return None

scenes, tweens = [], []
def scene(sid, s, e, html):
    scenes.append(f'<div id="{sid}" class="clip scene" data-start="{s:.3f}" data-duration="{e - s:.3f}" data-track-index="1">{html}</div>')
def tw(js): tweens.append(js)
def video(vid, src, s, e, media_start, style):
    if not src: return f'<div id="{vid}" class="novideo" style="{style}"></div>'
    return f'<video id="{vid}" class="clip" src="assets/clips/{src}.mp4" muted playsinline data-start="{s:.3f}" data-duration="{e - s:.3f}" data-media-start="{media_start:.3f}" data-track-index="2" style="{style}"></video>'
status = lambda clock, batt=62, svc='5G', red=False: f'''<div class="status"><span class="clock">{clock}</span><span class="right"><span class="svc">{svc}</span><span class="batt{' red' if red else ''}"><i style="width:{batt}%"></i></span></span></div>'''

# ---------------- 1 · hook: 3:00 AM, an emergency alert, his sister's messages ----------------
H0, H1 = 0, CH['city']['start']
c_no = cue('hook', 'No matter'); c_ny = cue('hook', 'Not yet')
scene('s-hook', H0, H1, status('3:00', 9, 'No Service', True) + f'''
  <div class="wall"></div>
  <div class="lock"><div class="date">Night 1 · Rain</div><div class="big">3:00</div></div>
  <div id="alert" class="alert"><div class="atitle">⚠ EMERGENCY ALERT</div><div class="abody">Mumbai Disaster Management:<br><b>Stay inside. Do not open any door.</b></div></div>
  <div class="stack">
    <div id="n1" class="notif"><b>Priya 💛</b><span>now</span><p>Dev?? open up</p></div>
    <div id="n2" class="notif"><b>Priya 💛</b><span>now</span><p>please. it's so cold out here</p></div>
    <div id="n3" class="notif"><b>Priya 💛</b><span>now</span><p>I can hear you breathing</p></div>
  </div>
  <div id="dim" class="dim"></div>''')
tw(f"tl.fromTo('#alert', {{y: -420, opacity: 0}}, {{y: 0, opacity: 1, duration: .35, ease: 'back.out(1.6)'}}, {0.15:.2f});")
tw(f"tl.to('#alert', {{y: -60, scale: .92, opacity: .9, duration: .4, ease: 'power2.inOut'}}, {c_no - .1:.2f});")
for i in range(3): tw(f"tl.fromTo('#n{i + 1}', {{y: 80, opacity: 0, scale: .9}}, {{y: 0, opacity: 1, scale: 1, duration: .32, ease: 'back.out(1.8)'}}, {c_no + .2 + i * .7:.2f});")
tw(f"tl.fromTo('#dim', {{opacity: 0}}, {{opacity: .55, duration: .6}}, {c_ny:.2f});")

# ---------------- 2 · city: rewind to 6:47 PM, the blackout, the battery, the camera ----------------
C0 = CH['city']['start']; c_ph = cue('city', 'Phones died'); c_em = cue('city', 'emptied'); c_gr = cue('city', 'groaning'); N0 = CH['noise']['start']
scene('s-news', C0, c_ph, status('6:47', 34) + f'''
  <div id="rewind" class="rewind">⟲ 8 hours earlier</div>
  <div class="app news"><div class="apphead">News</div>
    <div class="card"><div class="tag live">● LIVE</div>{video('v-news', pick('B', 'E', 'H'), C0 + .8, c_ph, 9.7, 'width:100%;height:560px;object-fit:cover;border-radius:22px')}
      <h2>Power cut across Mumbai. Crowds “acting strange” near Dadar.</h2><p>Residents told to stay indoors. Mobile networks failing.</p></div></div>''')
tw(f"tl.fromTo('#rewind', {{opacity: 1, scale: 1.2}}, {{opacity: 0, scale: 1, duration: .8, ease: 'power3.out'}}, {C0 + .1:.2f});")
tw(f"tl.fromTo('#s-news .card', {{y: 140, opacity: 0}}, {{y: 0, opacity: 1, duration: .5, ease: 'power3.out'}}, {C0 + .7:.2f});")
scene('s-dead', c_ph, c_em, status('7:02', 1, 'No Service', True) + '''<div class="lowbatt"><div class="b1">1%</div><div class="b2">Battery critically low</div></div><div id="blackout" class="blackout"></div>''')
tw(f"tl.fromTo('#blackout', {{opacity: 0}}, {{opacity: 1, duration: .05, repeat: 5, yoyo: true, ease: 'steps(1)'}}, {c_ph + .9:.2f}); tl.set('#blackout', {{opacity: 1}}, {c_ph + 1.5:.2f});")
scene('s-cam', c_em, N0, f'''<div class="viewfinder">{video('v-cam1', pick('H', 'B', 'E'), c_em, c_gr, 16.0, 'width:100%;height:100%;object-fit:cover')}{video('v-cam2', pick('H', 'B', 'E'), c_gr, N0, 19.5, 'width:100%;height:100%;object-fit:cover;position:absolute;inset:0')}
  <div class="rec"><i></i>REC</div><div class="vf-time" id="vft">00:00:03</div><div class="corners"></div><div class="vf-bottom">PHOTO · <b>VIDEO</b> · NIGHT</div></div>''')

# ---------------- 3 · noise: rule one in Notes; the alarm on CCTV; hundreds turn ----------------
c_r1 = cue('noise', 'Rule one'); c_al = cue('noise', 'car alarm'); c_hu = cue('noise', 'Hundreds'); K0 = CH['chase']['start']
scene('s-rule1', N0, c_al, status('7:09', 1, 'No Service', True) + '''<div class="notes"><div class="nhead">Notes</div><div class="ntitle">HOW TO LIVE</div><div class="nline" id="r1">1. They hunt by <u>sound</u>.</div></div>''')
tw(f"tl.fromTo('#r1', {{clipPath: 'inset(0 100% 0 0)'}}, {{clipPath: 'inset(0 0% 0 0)', duration: 1.2, ease: 'steps(22)'}}, {c_r1 + .3:.2f});")
cams = [video(f'v-cc{i}', k, c_al, c_hu, m, 'width:100%;height:100%;object-fit:cover;filter:grayscale(1) contrast(1.3)') for i, (k, m) in enumerate([(pick('B'), 30.5), (pick('E'), 30.2), (pick('H'), 30.4), (pick('D', 'E'), 30.0)])]
scene('s-cctv', c_al, c_hu, '<div class="cctv"><div class="ghead">CCTV · LINKING ROAD · 4 CAMS</div><div class="grid">' + ''.join(f'<div class="cell">{v}<span>CAM 0{i + 1}</span></div>' for i, v in enumerate(cams)) + '</div><div class="alarm" id="alarm">🔊 CAR ALARM · 112 dB</div></div>')
tw(f"tl.fromTo('#alarm', {{opacity: 0}}, {{opacity: 1, duration: .12, repeat: 15, yoyo: true, ease: 'steps(1)'}}, {c_al + .1:.2f});")
scene('s-motion', c_hu, K0, f'''<div class="cctv one">{video('v-turn', pick('E', 'B', 'H'), c_hu, K0, 33.4, 'width:100%;height:100%;object-fit:cover;filter:grayscale(.6) contrast(1.2)')}<div class="motion" id="motion">MOTION · <b id="cnt">214</b> TARGETS</div><div class="boxes" id="boxes"></div></div>''')
tw(f"tl.fromTo('#motion', {{scale: 1.4, opacity: 0}}, {{scale: 1, opacity: 1, duration: .3, ease: 'back.out(2)'}}, {c_hu + .4:.2f});")

# ---------------- 4 · chase: the map — a blue dot, a red swarm ----------------
K1 = CH['climb']['start']
dots = ''.join(f'<i class="zd" id="z{i}" style="left:{(i * 61) % 900 + 60}px;top:{(i * 137) % 1500 + 200}px"></i>' for i in range(46))
roads = ''.join(f'<div class="road h" style="top:{y}px"></div>' for y in (260, 520, 760, 1010, 1280, 1500)) + ''.join(f'<div class="road v" style="left:{x}px"></div>' for x in (140, 380, 610, 860))
scene('s-map', K0, K1, status('7:16', 1, 'GPS', True) + f'''<div class="map">{roads}{dots}<i class="me" id="me"></i><div class="hr"><b id="bpm">182</b> BPM · RUN 2.4 km</div>
  <div class="pip">{video('v-run', pick('E', 'K', 'B'), K0, K1, 40.8, 'width:100%;height:100%;object-fit:cover')}</div></div>''')
path = [(380, 1500), (380, 1010), (610, 1010), (610, 760), (860, 760), (860, 520), (610, 520), (610, 260)]
seg_t = (K1 - K0 - .6) / (len(path) - 1)
tw(f"tl.set('#me', {{x: {path[0][0]}, y: {path[0][1]}}}, {K0:.2f});")
for i in range(1, len(path)): tw(f"tl.to('#me', {{x: {path[i][0]}, y: {path[i][1]}, duration: {seg_t:.2f}, ease: 'none'}}, {K0 + .3 + (i - 1) * seg_t:.2f});")
for i in range(46):
    tw(f"tl.to('#z{i}', {{x: {(path[min(len(path) - 1, i % 7)][0] - ((i * 61) % 900 + 60)) * .5:.0f}, y: {(path[min(len(path) - 1, i % 7)][1] - ((i * 137) % 1500 + 200)) * .5:.0f}, duration: {K1 - K0:.2f}, ease: 'sine.inOut'}}, {K0:.2f});")

# ---------------- 5 · climb: rule two, the ladder, “Find My: Rooftop” ----------------
c_r2 = cue('climb', 'Rule two'); c_lp = cue('climb', 'leapt'); c_rf = cue('climb', 'The roof'); G0 = CH['night']['start']
scene('s-rule2', K1, c_lp, status('7:21', 1, 'No Service', True) + '''<div class="notes"><div class="nhead">Notes</div><div class="ntitle">HOW TO LIVE</div><div class="nline">1. They hunt by <u>sound</u>.</div><div class="nline" id="r2">2. They <u>can't climb</u>.</div></div>''')
tw(f"tl.fromTo('#r2', {{clipPath: 'inset(0 100% 0 0)'}}, {{clipPath: 'inset(0 0% 0 0)', duration: 1.1, ease: 'steps(18)'}}, {c_r2 + .3:.2f});")
scene('s-climb', c_lp, c_rf, f'''<div class="viewfinder">{video('v-climb', pick('E', 'K', 'B'), c_lp, c_rf, 63.0, 'width:100%;height:100%;object-fit:cover')}<div class="rec"><i></i>REC</div><div class="corners"></div></div>''')
scene('s-find', c_rf, G0, status('7:24', 1, 'No Service', True) + '''<div class="find"><div class="pin">📍</div><div class="fname">Dev</div><div class="faddr">Rooftop · 7th floor · Bandra West</div><div class="safe" id="safe">✓ Safe</div></div>''')
tw(f"tl.fromTo('#safe', {{scale: .4, opacity: 0}}, {{scale: 1, opacity: 1, duration: .4, ease: 'back.out(2.2)'}}, {cue('climb', 'Safe'):.2f});")

# ---------------- 6 · night: 3 AM, rain; the street below; the doorbell cam ----------------
c_fu = cue('night', 'street was full'); c_kn = cue('night', 'a knock'); V0 = CH['voice']['start']
scene('s-3am', G0, c_fu, status('3:00', 1, 'No Service', True) + '''<div class="wall rain"></div><div class="lock"><div class="date">Night 1</div><div class="big">3:00</div><div class="weather">🌧 Rain · 22° · Wind 31 km/h</div></div>''')
scene('s-down', c_fu, c_kn, f'''<div class="viewfinder">{video('v-down', pick('H', 'E', 'B'), c_fu, c_kn, 84.5, 'width:100%;height:100%;object-fit:cover')}<div class="rec"><i></i>REC</div><div class="corners"></div></div>''')
scene('s-bell', c_kn, V0, f'''<div class="bell"><div class="bhead">SmartLock · Rooftop door</div><div class="fisheye">{video('v-bell', pick('H', 'K', 'B'), c_kn, V0, 88.0, 'width:100%;height:100%;object-fit:cover;filter:grayscale(1) contrast(1.4) brightness(1.1)')}</div>
  <div class="kn" id="kn">KNOCK DETECTED</div><div class="locked">🔒 Locked</div></div>''')
tw(f"tl.fromTo('#kn', {{opacity: 0, scale: 1.3}}, {{opacity: 1, scale: 1, duration: .2, ease: 'back.out(2)'}}, {c_kn + .5:.2f});")

# ---------------- 7 · voice: a voice note from Priya ----------------
c_pl = cue('voice', 'please'); T0 = CH['twist']['start']
bars = ''.join(f'<i style="height:{20 + (i * 37) % 90}px"></i>' for i in range(34))
scene('s-voice', V0, T0, status('3:01', 1, 'No Service', True) + f'''<div class="chat"><div class="chead">Priya 💛</div><div class="sub">online</div>
  <div class="bubble in" id="vn"><span class="play">▶</span><div class="wave" id="wave">{bars}</div><span class="dur">0:03</span></div>
  <div class="bubble in tr" id="trs">“Dev, please, let me in.”</div><div class="typing" id="typing">Priya is typing<span>…</span></div></div>''')
tw(f"tl.fromTo('#vn', {{x: -200, opacity: 0}}, {{x: 0, opacity: 1, duration: .4, ease: 'back.out(1.5)'}}, {V0 + .4:.2f});")
tw(f"tl.fromTo('#wave i', {{scaleY: .3}}, {{scaleY: 1, duration: .18, stagger: {{each: .05, repeat: 3, yoyo: true}}, ease: 'sine.inOut'}}, {c_pl - .4:.2f});")
tw(f"tl.fromTo('#trs', {{opacity: 0, y: 30}}, {{opacity: 1, y: 0, duration: .4}}, {c_pl + .2:.2f});")
tw(f"tl.fromTo('#typing', {{opacity: 0}}, {{opacity: 1, duration: .3}}, {c_pl + 2.4:.2f});")

# ---------------- 8 · twist: scroll up to 9:14 AM — Mom's message; the lock starts to slide ----------------
c_bt = cue('twist', 'bitten'); c_do = cue('twist', "don't open")
scene('s-mom', T0, c_bt + 2.6, status('3:01', 1, 'No Service', True) + '''<div class="chat"><div class="chead">Mom</div><div class="sub">last seen 9:16 AM</div><div class="stamp">TODAY 9:14 AM</div>
  <div class="bubble in" id="m1">Priya was bitten at the market this morning 😭</div><div class="bubble in" id="m2">The hospital sent her away</div><div class="bubble in" id="m3">Where are you?? Don't let anyone in</div></div>''')
for i in range(3): tw(f"tl.fromTo('#m{i + 1}', {{y: 60, opacity: 0}}, {{y: 0, opacity: 1, duration: .35, ease: 'power3.out'}}, {T0 + .3 + i * .5:.2f});")
tw(f"tl.fromTo('#m1', {{backgroundColor: '#2b2d36'}}, {{backgroundColor: '#7a1820', duration: .5}}, {c_bt + .3:.2f});")
scene('s-unlock', c_bt + 2.6, END, f'''<div class="bell"><div class="bhead">SmartLock · Rooftop door</div><div class="fisheye">{video('v-bell2', pick('H', 'K', 'B'), c_bt + 2.6, END, 110.5, 'width:100%;height:100%;object-fit:cover;filter:grayscale(1) contrast(1.4)')}</div>
  <div class="slider"><div class="knob" id="knob">🔓</div><span>slide to unlock</span></div></div><div id="final" class="alert full"><div class="atitle">⚠ EMERGENCY ALERT</div><div class="abody"><b>Do not open any door.</b></div></div><div id="fade" class="blackout"></div>''')
tw(f"tl.fromTo('#knob', {{x: 0}}, {{x: 560, duration: 1.8, ease: 'power1.inOut'}}, {c_do - 1.9:.2f});")
tw(f"tl.fromTo('#final', {{opacity: 0, scale: 1.1}}, {{opacity: 1, scale: 1, duration: .15}}, {c_do + .05:.2f});")
tw(f"tl.fromTo('#fade', {{opacity: 0}}, {{opacity: 1, duration: .3}}, {c_do + 1.6:.2f});")

CSS = open('style.css').read()
html = f'''<!doctype html>
<html lang="en"><head><meta charset="UTF-8" /><meta name="viewport" content="width=1080, height=1920" />
<!-- ZERO NIGHT · screen-life cut — generated by build.py from the narration timeline; edit build.py, not this file -->
<script src="assets/gsap.min.js"></script><style>{CSS}</style></head>
<body><div id="root" data-composition-id="main" data-start="0" data-duration="{END}" data-width="1080" data-height="1920">
<div id="bg" class="clip" data-start="0" data-duration="{END}" data-track-index="0"></div>
{chr(10).join(scenes)}
</div>
<script>
const tl = gsap.timeline({{ paused: true }});
{chr(10).join(tweens)}
window.__timelines["main"] = tl;
tl.seek(0);
</script></body></html>'''
open('index.html', 'w').write(html)
print('scenes', len(scenes), 'tweens', len(tweens), 'clips', CLIPS)
