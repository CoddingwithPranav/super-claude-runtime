"""Style frame 1 (key art): golden dusk over Mumbai, the last minutes of light. Dev on a rooftop edge, small against a
huge painted city: the moss-keeper composition (a tiny figure, a vast layered world, haze between every plane)."""
from paint import *
from cast import dev_back

def keyart():
    _ = []
    sky_i, sky_d = lin([(0, '#3a4a78'), (.35, '#b07a8a'), (.6, '#f2a272'), (.78, '#ffd9a0'), (1, '#ffe9c2')])
    sun_i, sun_d = rad([(0, '#fff6dc', 1), (.25, '#ffd79a', .85), (1, '#ffb070', 0)])
    o = f'<defs>{defs_common()}{sky_d}{sun_d}</defs><rect width="{W}" height="{H}" fill="url(#{sky_i})"/>'
    o += f'<circle cx="700" cy="930" r="520" fill="url(#{sun_i})"/><circle cx="700" cy="930" r="78" fill="#fff4d8"/>'
    # high clouds, lit from below by the sunset
    o += cloud(230, 360, 520, 140, '#e9a6a0', '#ffd6b8', '#a87890', 1) + cloud(820, 250, 460, 120, '#e3a0a6', '#ffd2b4', '#9c7290', 2)
    o += cloud(560, 620, 640, 150, '#f4b8a0', '#ffe4c4', '#c0889a', 3) + cloud(120, 760, 380, 100, '#f6c2a2', '#fff0d0', '#c8909c', 4)
    o += shafts(700, 930, 7, 1300, '#fff0c8', .32, 5, 1.4)
    o += crows(380, 520, 9, 6, '#3a2a3a')
    # depth planes: far (hazy peach) → mid (mauve) → near (dark violet), haze between each
    o += skyline(1120, 11, '#c49a9a', None, .8) + haze(950, 1250, '#ffd2b0', .55)
    o += skyline(1260, 13, '#8a6a84', '#ffd88a', 1.0, dome=True) + haze(1100, 1400, '#f2b49c', .45)
    o += skyline(1420, 17, '#4a3a5a', '#ffcf7a', 1.25) + haze(1300, 1500, '#c88a8e', .35)
    o += cables(1330, 21, '#2a2234', 5, 90)
    # the rooftop: parapet, water tank, a satellite dish, laundry line
    o += f'<path d="{poly(wob([(-50, 1560), (W + 50, 1500), (W + 50, H + 50), (-50, H + 50)], 31, 2))}" fill="#2b2236"/>'
    o += f'<path d="{poly(wob([(-50, 1540), (W + 50, 1480), (W + 50, 1520), (-50, 1585)], 32, 2))}" fill="#4a3a52"/>'
    o += f'<rect x="760" y="1290" width="200" height="190" rx="22" fill="#2f2840"/><rect x="760" y="1290" width="60" height="190" rx="10" fill="#4e405e"/><ellipse cx="860" cy="1290" rx="100" ry="20" fill="#3c3250"/>'
    o += '<path d="M60,1380 Q260,1430 470,1370" fill="none" stroke="#2a2234" stroke-width="3"/>' + ''.join(f'<rect x="{x}" y="{1395 + (x % 3) * 6}" width="40" height="{60 + (x % 4) * 10}" fill="{c}"/>' for x, c in [(120, '#c0505a'), (190, '#e8d2b0'), (260, '#5a78a0'), (330, '#e0b050')])
    o += dev_back(330, 1560, .62)
    o += grain(.3)
    return o

if __name__ == '__main__':
    svg = f'<svg xmlns="http://www.w3.org/2000/svg" width="{W}" height="{H}" viewBox="0 0 {W} {H}">{keyart()}</svg>'
    open('out/keyart.svg', 'w').write(svg); print('out/keyart.svg', len(svg))
