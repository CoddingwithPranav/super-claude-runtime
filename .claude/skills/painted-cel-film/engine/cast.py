"""Z3 · the cast, one model sheet. Dev: lean, twenties, messy black hair, brown skin, a red hoodie, dark jeans, white
sneakers, a grey backpack with a yellow strap. Cel-shaded: a base colour, a shadow shape on the side away from the
key light, a warm rim on the side toward it. Every drawing is in a local frame (feet at 0,0, ~600 units tall) and
placed with transform="translate(x,y) scale(s)"."""
import math
from paint import wob, path, poly

SKIN, SKIN_S = '#9a6446', '#6e4230'
HOOD, HOOD_S, HOOD_R = '#c6402c', '#8c2a20', '#ffb27a'
JEANS, JEANS_S = '#2b3350', '#1b2036'
HAIR = '#16110f'
PACK, PACK_S, STRAP = '#4a5160', '#30353f', '#e3b13a'
SHOE, SHOE_S = '#ece8e0', '#b9b2a6'

def P(pts, fill, seed=1, amp=1.2, extra=''):
    return f'<path d="{path(wob(pts, seed, amp, 22))}" fill="{fill}" {extra}/>'

def dev_back(x, y, s, rim=HOOD_R, breathe=0.0):
    """Dev from behind, three-quarter, standing at an edge looking out (key art, the roof)."""
    b = breathe * 3
    g = ''
    # legs + shoes
    g += P([(-58, -270), (-8, -270), (-14, -20), (-50, -18)], JEANS, 11) + P([(6, -270), (56, -270), (52, -18), (16, -20)], JEANS, 12)
    g += P([(-26, -270), (-8, -270), (-14, -20), (-28, -20)], JEANS_S, 13)
    g += P([(-62, -24), (-8, -26), (-4, 4), (-66, 6)], SHOE, 14) + P([(12, -24), (60, -24), (64, 6), (8, 6)], SHOE, 15)
    g += P([(-62, -6), (-4, -6), (-4, 4), (-66, 6)], SHOE_S, 16) + P([(10, -6), (64, -6), (64, 6), (8, 6)], SHOE_S, 17)
    # torso (hoodie) with shadow side and rim
    torso = [(-92, -500 + b), (92, -500 + b), (104, -380), (88, -250), (-88, -250), (-104, -380)]
    g += P(torso, HOOD, 21) + P([(10, -500 + b), (92, -500 + b), (104, -380), (88, -250), (20, -250)], HOOD_S, 22)
    g += P([(-104, -380), (-92, -500 + b), (-82, -500 + b), (-94, -380), (-80, -255), (-88, -250)], HOOD_R, 23, extra='opacity=".8"')
    g += P([(-86, -262), (86, -262), (88, -244), (-88, -244)], HOOD_S, 24)   # ribbed hem
    # arms hanging, hands
    g += P([(-104, -470), (-78, -470), (-82, -300), (-110, -302)], HOOD, 31) + P([(-110, -302), (-82, -300), (-86, -268), (-110, -268)], HOOD_S, 32)
    g += P([(-108, -270), (-84, -270), (-88, -238), (-106, -236)], SKIN, 33)
    g += P([(80, -470), (106, -470), (112, -302), (84, -300)], HOOD_S, 34) + P([(86, -270), (108, -270), (106, -236), (88, -238)], SKIN_S, 35)
    # backpack + yellow strap
    g += P([(-62, -480 + b), (64, -480 + b), (70, -320), (58, -296), (-56, -296), (-66, -320)], PACK, 41)
    g += P([(10, -480 + b), (64, -480 + b), (70, -320), (58, -296), (16, -296)], PACK_S, 42)
    g += P([(-48, -380), (52, -380), (52, -364), (-48, -364)], PACK_S, 43)
    g += P([(-70, -496 + b), (-58, -496 + b), (-60, -300), (-72, -300)], STRAP, 44) + P([(58, -496 + b), (70, -496 + b), (72, -300), (60, -300)], STRAP, 45)
    # hood bunched at the nape, neck, head (hair, an ear, the jaw just visible)
    g += P([(-70, -512 + b), (70, -512 + b), (60, -478 + b), (-60, -478 + b)], HOOD_S, 51)
    g += P([(-22, -540 + b), (22, -540 + b), (24, -500 + b), (-24, -500 + b)], SKIN_S, 52)
    head = [(-44, -620 + b), (-30, -652 + b), (8, -662 + b), (40, -646 + b), (50, -606 + b), (44, -560 + b), (20, -536 + b), (-22, -536 + b), (-44, -566 + b)]
    g += P(head, SKIN, 53) + P([(40, -620 + b), (50, -606 + b), (44, -560 + b), (28, -546 + b), (34, -600 + b)], SKIN_S, 54)
    hair = [(-50, -600 + b), (-48, -640 + b), (-32, -666 + b), (-6, -680 + b), (24, -676 + b), (48, -656 + b), (56, -620 + b), (50, -584 + b), (36, -598 + b), (20, -580 + b), (0, -596 + b), (-20, -578 + b), (-36, -594 + b)]
    g += P(hair, HAIR, 55, 2.0) + P([(-50, -640 + b), (-46, -652 + b), (-34, -664 + b), (-36, -650 + b)], HOOD_R, 56, extra='opacity=".5"')
    g += P([(-50, -600 + b), (-60, -594 + b), (-58, -574 + b), (-46, -572 + b)], SKIN, 57)   # ear
    return f'<g transform="translate({x:.1f},{y:.1f}) scale({s:.3f})">{g}</g>'
