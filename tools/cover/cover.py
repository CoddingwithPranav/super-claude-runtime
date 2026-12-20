import os, json, random, math
R=os.path.expanduser('~/Documents/Learning/supre-claude'); SK=f'{R}/.claude/skills'
import sys
idx=[{"name":n,"examples":0} for n in sys.argv[1:]] or json.load(open(f"{R}/skills.json"))
S='stroke="#fff" stroke-width="9" fill="none" stroke-linecap="round" stroke-linejoin="round"'
Y='stroke="#ffd200" stroke-width="9" fill="none" stroke-linecap="round" stroke-linejoin="round"'
P={ # pictograms in a 200x200 box
'clock':f'<circle cx="100" cy="100" r="78" {S}/><path d="M100 50v52l34 22" {Y}/>',
'target':f'<circle cx="100" cy="100" r="78" {S}/><circle cx="100" cy="100" r="48" {S}/><circle cx="100" cy="100" r="16" fill="#ffd200"/><path d="M150 50l-40 40M150 50h-22M150 50v22" {Y}/>',
'book':f'<path d="M30 50q35-18 70 0v110q-35-18-70 0zM170 50q-35-18-70 0v110q35-18 70 0z" {S}/><path d="M48 80h34M48 104h34M118 80h34" {Y}/>',
'wrench':f'<path d="M140 30a40 40 0 0 0-46 52L36 140a14 14 0 0 0 20 20l58-58a40 40 0 0 0 52-46l-24 24-22-6-6-22z" {S}/><path d="M150 150l20 20" {Y}/>',
'plus':f'<rect x="30" y="30" width="140" height="140" rx="6" {S}/><path d="M100 62v76M62 100h76" {Y}/>',
'compass':f'<circle cx="100" cy="100" r="78" {S}/><path d="M128 72l-18 46-46 18 18-46z" {Y}/><circle cx="100" cy="100" r="6" fill="#fff"/>',
'gate':f'<path d="M30 160V70l70-38 70 38v90" {S}/><path d="M70 160v-56h60v56" {S}/><path d="M86 132h28" {Y}/>',
'play':f'<rect x="20" y="44" width="160" height="112" rx="26" {S}/><path d="M84 74v52l44-26z" fill="#ffd200"/>',
'image':f'<rect x="24" y="36" width="152" height="128" rx="6" {S}/><path d="M24 140l46-46 40 40 24-24 42 42" {S}/><circle cx="136" cy="72" r="14" fill="#ffd200"/>',
'film':f'<rect x="28" y="40" width="144" height="120" rx="6" {S}/><path d="M28 70h144M28 130h144M60 40v30M100 40v30M140 40v30M60 130v30M100 130v30M140 130v30" {S}/><path d="M88 86v28l24-14z" fill="#ffd200"/>',
'note':f'<path d="M78 150V50l80-18v100" {S}/><circle cx="58" cy="150" r="22" {S}/><circle cx="138" cy="132" r="22" {S}/><path d="M78 76l80-18" {Y}/>',
'search':f'<circle cx="86" cy="86" r="54" {S}/><path d="M126 126l46 46" {Y}/>',
'chart':f'<path d="M30 30v140h140" {S}/><path d="M56 138l34-40 28 22 44-60" {Y}/><circle cx="162" cy="60" r="8" fill="#ffd200"/>',
'tower':f'<path d="M100 92l-42 80M100 92l42 80M70 148h60" {S}/><circle cx="100" cy="80" r="12" fill="#ffd200"/><path d="M64 44a50 50 0 0 0 0 72M136 44a50 50 0 0 1 0 72M44 26a78 78 0 0 0 0 108M156 26a78 78 0 0 1 0 108" {S}/>',
'eye':f'<path d="M20 100q80-90 160 0q-80 90-160 0z" {S}/><circle cx="100" cy="100" r="26" fill="#ffd200"/>',
'wave':f'<path d="M20 100h20l14-46 22 92 22-120 22 140 20-90 14 24h26" {Y}/>',
'layers':f'<path d="M100 30l74 36-74 36-74-36z" {S}/><path d="M26 102l74 36 74-36M26 138l74 36 74-36" {S}/><path d="M100 30l74 36-74 36" {Y}/>',
'atoms':''.join(f'<circle cx="{100+60*math.cos(a)}" cy="{100+60*math.sin(a)}" r="{8+6*(i%3)}" fill="{"#ffd200" if i%4==0 else "#fff"}"/>' for i,a in enumerate([k*2*math.pi/11 for k in range(11)]))+f'<circle cx="100" cy="100" r="18" fill="#fff"/>',
'blob':f'<path d="M60 150q-40-10-30-50t40-60q30-20 60 0t40 50q10 40-20 60t-90 0z" {S}/><circle cx="82" cy="94" r="9" fill="#fff"/><circle cx="122" cy="94" r="9" fill="#fff"/><path d="M84 126q18 14 36 0" {Y}/>',
'story':f'<path d="M24 46h70q6 0 6 8v110q0-8-8-8H24zM176 46h-70q-6 0-6 8v110q0-8 8-8h68z" {S}/><path d="M118 70l20 30 18-14" {Y}/><circle cx="58" cy="82" r="14" fill="#ffd200"/>',
'prompt':f'<rect x="20" y="40" width="160" height="120" rx="6" {S}/><path d="M46 80l26 20-26 20M86 124h44" {Y}/>',
'terminal':f'<rect x="20" y="40" width="160" height="120" rx="6" {S}/><path d="M46 78l26 22-26 22" {Y}/><path d="M86 122h48" {S}/>',
'film3d':f'<path d="M40 70l60-30 60 30v70l-60 30-60-30z" {S}/><path d="M40 70l60 30 60-30M100 100v70" {S}/><path d="M86 112v26l22-13z" fill="#ffd200"/>',
}
MAP={'scheduler':'clock','goal-intake':'target','memory-keeper':'book','skill-improve':'wrench','skill-new':'plus','browser-explore':'compass',
'gateway-ops':'gate','gateway-dev':'terminal','gateway-youtube':'play','gateway-facebook':'tower','gateway-image':'image','gateway-video':'film',
'gateway-music':'note','gateway-research':'search','find-skills':'search','analytics-review':'chart','channel-ops':'tower','claude-motion-web-sims':'atoms',
'claymation-explainer-director':'blob','omni-storybook-director':'story','prompt-to-video-skill':'prompt','hyperframes-registry':'layers','media-use':'image',
'cartoon-3d-long':'film3d','impeccable':'eye','claude-motion-review-loop':'eye','claude-motion-sound-design':'wave','hyperframes-cli':'terminal'}
TAG={'scheduler':'Wakes Claude on time','goal-intake':'From a wish to a plan','memory-keeper':'What it learned, kept true','skill-improve':'Better after every miss',
'skill-new':'Any idea becomes a skill','browser-explore':'Sees any signed-in page','gateway-ops':'Accounts, health, sign-in','gateway-dev':'Changes its own gateway',
'gateway-youtube':'Upload · analytics · comments','gateway-facebook':'Reels · posts · insights','gateway-image':'Sheets, stills, thumbnails',
'gateway-video':'Flow · Omni 1.2 · TikTok Ads','gateway-music':'Original tracks','gateway-research':'Deep research · watch a video','find-skills':'Search the skill world',
'analytics-review':'Numbers into decisions','channel-ops':'A channel that learns','claude-motion-web-sims':'Simulations to film','claymation-explainer-director':'Clay explainers for Flow',
'omni-storybook-director':'Storybooks for Omni','prompt-to-video-skill':'A prompt becomes a pipeline','hyperframes-registry':'450 ready-made blocks','media-use':'Fetch and prepare media',
'cartoon-3d-long':'Long cartoon stories, 16:9','impeccable':'Design with a point of view'}
def cover(name,kind):
    rnd=random.Random(name); w,h=800,500
    lines=[]
    for i in range(7):  # transit-map route lines, seeded per skill
        y=rnd.randint(40,h-40); x=0; d=f'M0 {y}'
        while x<w:
            x+=rnd.randint(60,160); y=max(30,min(h-30,y+rnd.choice([-1,0,1])*rnd.randint(30,90))); d+=f' L{x} {y}'
        col='#ffd200' if i==0 else '#2c2c29'; lw=10 if i==0 else 6
        lines.append(f'<path d="{d}" stroke="{col}" stroke-width="{lw}" fill="none" stroke-linejoin="round" opacity="{0.9 if i==0 else 1}"/>')
    title=name.replace('-',' '); sub=TAG.get(name,'')
    fs=46 if len(title)<22 else 38
    return f'''<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 {w} {h}" width="{w}" height="{h}">
<rect width="{w}" height="{h}" fill="#151514"/>{''.join(lines)}
<rect x="300" y="44" width="200" height="200" fill="#111"/><g transform="translate(300 44)">{P[kind]}</g>
<rect x="0" y="{h-150}" width="{w}" height="150" fill="#ffd200"/>
<text x="40" y="{h-86}" font-family="Hind, Segoe UI, sans-serif" font-weight="700" font-size="{fs}" fill="#111">{title}</text>
<text x="40" y="{h-42}" font-family="Hind, Segoe UI, sans-serif" font-size="26" fill="#111">{sub}</text>
<path d="M{w-90} {h-90}h40M{w-66} {h-110}l20 20-20 20" stroke="#111" stroke-width="7" fill="none" stroke-linecap="round" stroke-linejoin="round"/>
</svg>'''
done=[]
for s in idx:
    if s['examples']: continue
    kind=MAP.get(s['name'],'prompt')
    open(f"{SK}/{s['name']}/cover.svg",'w').write(cover(s['name'],kind)); done.append(s['name'])
print(len(done),done)
