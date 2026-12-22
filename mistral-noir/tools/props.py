import numpy as np, math, random, os
from meshlib import Mesh, save, rotm
M = {}
IRON = (.045, .05, .05); STONE = (.72, .67, .58); CONC = (.55, .54, .52); STEEL = (.42, .43, .45); GAL = (.55, .57, .58); WOOD = (.34, .21, .12); RUB = (.03, .03, .03)
def new(n): M[n] = Mesh(); return M[n]
# --- façade ---
new('sill').box((0, -.02, .07), (1, .07, .18), .012, col=(.78, .74, .66), rm=(.8, 0))
new('lintel').box((0, .09, .035), (1, .18, .07), .012, col=(1, 1, 1), rm=(.85, 0), mat='tint')
m = new('shutter')
for sg in (-1, 1):
    b = len(m.S.get('shutter', dict(p=[]))['p']); m.box((sg * .76, .5, .045), (.5, 1.0, .045), 0, col=(1, 1, 1), rm=(.55, 0), mat='shutter')
m = new('railing'); m.quad((-.5, 0, .11), (-.5, .92, .11), (.5, .92, .11), (.5, 0, .11), mat='iron'); m.box((0, .93, .11), (1, .035, .05), 0, col=IRON, rm=(.45, .8)); m.box((0, .06, .11), (1, .03, .03), 0, col=IRON, rm=(.45, .8))
m = new('balcony'); m.box((0, -.09, .42), (1, .18, .86), .02, col=(.74, .69, .60), rm=(.85, 0))
m.quad((-.5, 0, .80), (-.5, .95, .80), (.5, .95, .80), (.5, 0, .80), mat='iron'); m.box((0, .97, .80), (1, .04, .06), 0, col=IRON, rm=(.45, .8))
for sg in (-1, 1):
    m.quad((sg * .5, 0, 0), (sg * .5, .95, 0), (sg * .5, .95, .8), (sg * .5, 0, .8), mat='iron'); m.box((sg * .5, .97, .4), (.004, .04, .8), 0, col=IRON, rm=(.45, .8))
for q in (-.35, 0, .35): m.box((q, -.26, .22), (.012, .22, .42), 0, col=(.70, .65, .56), rm=(.85, 0))
m = new('loggia'); m.box((0, -.08, .6), (1, .16, 1.2), 0, col=(.68, .66, .62), rm=(.85, 0)); m.box((0, .5, 1.16), (1, 1.0, .08), 0, col=(1, 1, 1), rm=(.7, 0), mat='tint')
for sg in (-1, 1): m.box((sg * .497, .5, .58), (.006, 1.0, 1.16), 0, col=(1, 1, 1), rm=(.7, 0), mat='tint')
m.box((0, 1.05, 1.16), (1, .04, .1), 0, col=GAL, rm=(.35, .9))
new('fin').box((0, 0, .28), (1, .06, .56), 0, col=GAL, rm=(.35, .8))
m = new('ac'); m.box((0, .3, .24), (.85, .6, .34), .02, col=(.80, .80, .77), rm=(.5, 0)); m.lathe([(.22, 0), (.23, .02), (.0, .02)], 14, col=(.10, .10, .10), rm=(.6, 0)); 
P = m.S['props']; P['p'][-1] = P['p'][-1] @ rotm('x', math.pi / 2).T + np.array([.14, .3, .411]); P['n'][-1] = P['n'][-1] @ rotm('x', math.pi / 2).T
for sg in (-1, 1): m.box((sg * .3, -.02, .2), (.04, .04, .42), 0, col=STEEL, rm=(.5, .8))
m = new('laundry'); m.tube([(-.9, 0, .1), (.9, 0, .1)], .008, 4, False, col=(.8, .8, .8)); r = random.Random(3)
for q, c in enumerate([(.82, .80, .76), (.55, .12, .10), (.18, .28, .45), (.85, .70, .30), (.75, .76, .80)]):
    x = -.7 + q * .34; w, h = r.uniform(.2, .3), r.uniform(.4, .75); m.quad((x, -h, .11), (x, 0, .1), (x + w, 0, .1), (x + w, -h, .11), col=c, rm=(.95, 0), mat='cloth')
m = new('sign'); m.box((0, .3, .05), (1, .62, .10), 0, col=(.06, .06, .065), rm=(.4, 0)); m.quad((-.495, 0, .105), (-.495, .6, .105), (.495, .6, .105), (.495, 0, .105), uv=((0, 1), (0, 0), (1, 0), (1, 1)), mat='sign')
m = new('awning'); m.quad((-.5, 0, 1.0), (-.5, .45, 0), (.5, .45, 0), (.5, 0, 1.0), mat='awning', rm=(.9, 0)); m.quad((-.5, -.18, 1.0), (-.5, 0, 1.0), (.5, 0, 1.0), (.5, -.18, 1.0), mat='awning', rm=(.9, 0))
for sg in (-1, 1): m.tube([(sg * .49, .02, .02), (sg * .49, 0, 1)], .012, 5, col=STEEL, rm=(.4, .9))
# --- toits ---
m = new('chimney'); m.box((0, .6, 0), (.55, 1.5, 1.1), .03, col=(1, 1, 1), rm=(.9, 0), mat='tint')
for q in (-.3, 0, .3): m.lathe([(.12, 1.35), (.10, 1.7), (.13, 1.72)], 10, (0, 0, q), col=(.62, .33, .22), rm=(.85, 0))
m = new('antenna'); m.tube([(0, 0, 0), (0, 2.6, 0)], .025, 5, col=GAL, rm=(.4, .9)); m.tube([(-.6, 2.4, 0), (.6, 2.4, 0)], .012, 4, col=GAL, rm=(.4, .9))
for q in range(6): m.tube([(-.5 + q * .2, 2.4, -.3), (-.5 + q * .2, 2.4, .3)], .007, 4, False, col=GAL, rm=(.4, .9))
m = new('hvac'); m.box((0, .75, 0), (2.4, 1.3, 1.6), .03, col=(.62, .64, .64), rm=(.45, .5))
for sg in (-1, 1): m.lathe([(.52, 1.4), (.55, 1.55), (.50, 1.55), (.48, 1.44), (0, 1.44)], 18, (sg * .6, 0, 0), sharp=True, col=(.20, .21, .21), rm=(.6, .4))
for q in range(7): m.box((0, .25 + q * .15, .805), (2.1, .03, .04), 0, col=(.28, .29, .29), rm=(.5, .5))
m.box((0, .05, 0), (2.0, .1, 1.2), 0, col=(.2, .2, .2)); m.tube([(1.2, .5, .3), (1.8, .5, .3), (1.8, .05, .3)], .12, 8, col=GAL, rm=(.35, .9))
# --- rue ---
m = new('lamp_old'); m.lathe([(.22, 0), (.22, .12), (.15, .18), (.13, .55), (.10, .62), (.075, .8), (.055, 3.9), (.08, 4.0), (.05, 4.1), (.05, 4.55), (.10, 4.62), (.17, 4.66)], 12, col=IRON, rm=(.42, .7))
m.lathe([(.13, 4.66), (.21, 5.15)], 6, sharp=True, col=(1.0, .80, .52), rm=(.2, 0), mat='lampglass'); m.lathe([(.26, 5.15), (.24, 5.2), (.06, 5.42), (.02, 5.6)], 6, sharp=True, col=IRON, rm=(.42, .7)); m.tube([(-.35, 4.35, 0), (.35, 4.35, 0)], .018, 6, col=IRON, rm=(.4, .7))
m = new('lamp_mod'); m.lathe([(.17, 0), (.16, .5), (.10, .55), (.06, 8.2)], 10, col=(.20, .21, .23), rm=(.4, .7)); m.tube([(0, 8.0, 0), (0, 8.45, .25), (0, 8.6, .9), (0, 8.6, 1.5)], [.055, .05, .045, .04], 8, col=(.20, .21, .23), rm=(.4, .7)); m.box((0, 8.58, 1.75), (.30, .10, .75), .02, col=(.20, .21, .23), rm=(.4, .7)); m.quad((-.12, 8.525, 1.45), (.12, 8.525, 1.45), (.12, 8.525, 2.05), (-.12, 8.525, 2.05), col=(1.0, .86, .66), mat='lampglass')
m = new('bin'); m.lathe([(.24, .12), (.27, .95), (.29, .97), (.29, 1.0), (.23, 1.0), (.22, .9), (0, .9)], 14, sharp=True, col=(.09, .15, .13), rm=(.45, .3)); m.tube([(0, 0, 0), (0, .15, 0)], .05, 8, col=IRON)
m = new('bench')
for q in range(4): m.box((0, .46, .02 + q * .115), (1.8, .035, .095), .008, col=WOOD, rm=(.65, 0))
for q in range(3): m.box((0, .62 + q * .12, -.06 - q * .02), (1.8, .095, .03), .008, col=WOOD, rm=(.65, 0))
for sg in (-1, 1): m.tube([(sg * .75, 0, .38), (sg * .75, .44, .36), (sg * .75, .44, 0), (sg * .75, .95, -.12)], .022, 6, col=IRON, rm=(.45, .7)); m.tube([(sg * .75, 0, -.1), (sg * .75, .44, 0)], .022, 6, col=IRON, rm=(.45, .7))
m = new('bollards')
for q in (-1.4, 0, 1.4): m.lathe([(.07, 0), (.06, .75), (.075, .78), (.06, .86), (.0, .9)], 10, (q, 0, 0), col=(.10, .10, .11), rm=(.4, .7))
m = new('box'); m.box((0, .65, 0), (.9, 1.3, .42), .02, col=(.36, .40, .37), rm=(.6, .2)); m.box((0, .65, .213), (.02, 1.2, .01), 0, col=(.05, .05, .05))
m = new('meter'); m.box((0, .7, 0), (.24, 1.4, .18), .03, col=(.13, .16, .20), rm=(.4, .4)); m.quad((-.08, 1.05, .092), (-.08, 1.25, .092), (.08, 1.25, .092), (.08, 1.05, .092), col=(.25, .55, .75), mat='screen')
m = new('tlight'); m.lathe([(.12, 0), (.10, .4), (.055, .45), (.05, 3.4)], 10, col=(.10, .11, .11), rm=(.45, .6)); m.box((0, 2.95, .12), (.30, .92, .20), .03, col=(.04, .04, .04), rm=(.5, 0))
for q in range(3): m.lathe([(0, 0), (.095, 0)], 16, (0, 0, 0), col=(q / 3 + .01, 0, 0, 1), mat='tlight'); S = m.S['tlight']; S['p'][-1] = S['p'][-1] @ rotm('x', -math.pi / 2).T * np.array([1, 1, -1]) + np.array([0, 3.24 - q * .29, .225]); S['n'][-1] = np.tile([0, 0, 1.], (len(S['n'][-1]), 1))
m = new('cafe'); m.lathe([(.22, 0), (.20, .03), (.03, .05), (.025, .70), (.34, .72), (.34, .745), (0, .745)], 18, sharp=True, col=(.30, .30, .31), rm=(.3, .8))
for sg in (-1, 1):
    z = sg * .72; c = (.50, .32, .16); m.box((0, .45, z), (.42, .03, .42), .01, col=c, rm=(.6, 0)); m.box((0, .80, z + sg * .20), (.40, .34, .03), .01, col=c, rm=(.6, 0), R=None)
    for a in (-1, 1): m.tube([(a * .19, 0, z - sg * .2), (a * .19, .45, z - sg * .18)], .012, 5, col=IRON); m.tube([(a * .19, 0, z + sg * .24), (a * .19, .45, z + sg * .2), (a * .19, .97, z + sg * .22)], .012, 5, col=IRON)
m = new('parasol'); m.tube([(0, 0, 0), (0, 2.5, 0)], .025, 8, col=(.8, .78, .72), rm=(.5, .2)); m.lathe([(1.45, 2.05), (.7, 2.38), (0, 2.6)], 8, sharp=True, mat='awning', col=(1, 1, 1), rm=(.9, 0)); m.lathe([(0, 2.58), (.7, 2.36), (1.45, 2.03)], 8, sharp=True, mat='awning', col=(1, 1, 1), rm=(.9, 0)); m.lathe([(.25, 0), (.25, .08), (0, .08)], 12, sharp=True, col=CONC)
m = new('barrier'); m.tube([(-1.1, 0, 0), (-1.1, 1.0, 0), (1.1, 1.0, 0), (1.1, 0, 0)], .02, 6, col=GAL, rm=(.35, .9)); m.tube([(-1.1, .2, 0), (1.1, .2, 0)], .015, 6, col=GAL, rm=(.35, .9))
for q in range(12): m.tube([(-1 + q * .18, .2, 0), (-1 + q * .18, 1, 0)], .008, 4, False, col=GAL, rm=(.35, .9))
# --- végétation ---
def leaf_cards(m, c, rad, n, size, tile, r, up=.3, flat=1.0, col=(1, 1, 1)):
    """cartes de feuillage orientées vers l'extérieur ; tile = (u0,v0,u1,v1)"""
    for _ in range(n):
        d = np.array([r.gauss(0, 1), r.gauss(0, 1) * flat, r.gauss(0, 1)]); d /= np.linalg.norm(d) + 1e-6; rr = rad * r.uniform(.55, 1) ** .6 if np.ndim(rad) == 0 else 1
        p = np.array(c) + d * np.asarray(rad) * r.uniform(.45, 1.0); s = size * r.uniform(.7, 1.3)
        n_ = d + np.array([r.uniform(-.7, .7), r.uniform(-.2, .7) + up, r.uniform(-.7, .7)]); n_ /= np.linalg.norm(n_); a = np.cross(n_, [r.uniform(-1, 1), r.uniform(-1, 1), r.uniform(-1, 1)]); a /= np.linalg.norm(a) + 1e-6; b = np.cross(n_, a)
        q = [p - a * s - b * s, p - a * s + b * s, p + a * s + b * s, p + a * s - b * s]; u0, v0, u1, v1 = tile; sh = .55 + .45 * max(0, min(1, (np.linalg.norm((p - np.array(c)) / np.asarray(rad)))))
        N = d * .75 + np.array([0, .45, 0]); N /= np.linalg.norm(N); t = r.uniform(.8, 1.15)
        m.add(q, [N] * 4, [(u0, v1), (u0, v0), (u1, v0), (u1, v1)], [0, 1, 2, 0, 2, 3], col=(col[0] * sh * t, col[1] * sh * t, col[2] * sh, r.random()), rm=(.6, 0), mat='leaf')
T = [(0, 0, .5, .5), (.5, 0, 1, .5), (0, .5, .5, 1), (.5, .5, 1, 1)]   # platane, palme, pin, buisson
r = random.Random(4); m = new('tree_plane'); BK = (.46, .42, .34)
m.tube([(0, -.1, 0), (.03, 1.4, .02), (-.04, 2.9, .05), (.02, 3.6, 0)], [.24, .18, .16, .15], 10, uvs=.5, col=BK, rm=(.9, 0), mat='bark')
for q in range(7):
    a = q * 2.399 + r.random(); L = r.uniform(1.8, 3.0); e = np.array([math.cos(a) * L, r.uniform(1.7, 3.4), math.sin(a) * L]); o = np.array([.02, 3.2 + q * .06, 0]); mid = o + e * .5 + np.array([0, .35, 0]); m.tube([o, mid, o + e], [.09, .06, .03], 6, uvs=.5, col=BK, rm=(.9, 0), mat='bark')
    leaf_cards(m, o + e * .95, (1.5, 1.15, 1.5), 52, .55, T[0], r)
leaf_cards(m, (0, 6.6, 0), (1.9, 1.3, 1.9), 90, .58, T[0], r)
m = new('tree_palm'); r = random.Random(8); pts = [(.12 * math.sin(q * .5), q * .9, .05 * q) for q in range(9)]
m.tube(pts, [.26, .20, .18, .17, .17, .165, .16, .16, .19], 10, uvs=1.2, col=(.40, .33, .25), rm=(.95, 0), mat='bark'); top = np.array(pts[-1])
for q in range(30):
    a = q * 2.399; el = 1.15 - (q / 30) * 1.75; L = r.uniform(2.5, 3.1); d = np.array([math.cos(a), 0, math.sin(a)]); prev = top + d * .1; w = .42; side = np.array([-d[2], 0, d[0]]); P, N, U, I = [], [], [], []
    for k in range(7):
        t = k / 6; an = el - t * t * 1.7; p = top + d * (L * t * math.cos(el * .6) * (1 - .12 * t)) + np.array([0, L * (math.sin(el) * t - .55 * t * t), 0]); ww = w * (.35 + 1.0 * math.sin(math.pi * min(1, t * .9 + .08))); dr = np.array([0, -.35 * ww, 0]); u0, v0, u1, v1 = T[1]
        P += [p - side * ww + dr, p, p + side * ww + dr]; nn = np.array([-d[0] * math.sin(el - t), 1, -d[2] * math.sin(el - t)]); nn /= np.linalg.norm(nn); N += [nn] * 3; vv = v1 + (v0 - v1) * t; U += [(u0, vv), ((u0 + u1) / 2, vv), (u1, vv)]
        if k: b = (k - 1) * 3; I += [b, b + 3, b + 1, b + 1, b + 3, b + 4, b + 1, b + 4, b + 2, b + 2, b + 4, b + 5]
    g = r.uniform(.75, 1.1) * (1 if el > -.2 else .8); m.add(P, N, U, I, col=(g * (1 if el > -.3 else 1.35), g, g * .8, r.random()), rm=(.5, 0), mat='leaf')
m = new('tree_pine'); r = random.Random(12); m.tube([(0, -.3, 0), (.15, 2.2, .1), (.05, 4.6, .3), (.3, 6.4, .2)], [.24, .19, .15, .10], 8, uvs=.5, col=(.33, .22, .16), rm=(.95, 0), mat='bark')
for q in range(9):
    a = q * 2.399; L = r.uniform(1.4, 2.7); o = np.array([.15, 4.6 + q * .2, .25]); e = np.array([math.cos(a) * L, r.uniform(.7, 1.5), math.sin(a) * L]); m.tube([o, o + e * .55 + (0, .1, 0), o + e], [.06, .04, .02], 5, uvs=.5, col=(.33, .22, .16), rm=(.95, 0), mat='bark'); leaf_cards(m, o + e, (1.15, .5, 1.15), 30, .55, T[2], r, .8)
leaf_cards(m, (.3, 7.0, .2), (1.6, .6, 1.6), 46, .6, T[2], r, .8)
m = new('bush'); r = random.Random(15); leaf_cards(m, (0, .45, 0), (.85, .6, .85), 46, .38, T[3], r)
m = new('rock'); m.blob((0, .1, 0), (1.3, .8, 1.0), 2, .16, 4, col=(.70, .67, .60), rm=(.9, 0), mat='rock')
# --- port ---
m = new('container'); L, H, W = 12.19, 2.59, 2.44
m.box((0, H / 2, 0), (L - .1, H - .1, W - .1), 0, col=(1, 1, 1), rm=(.55, .3), mat='container')
for a in (-1, 1):
    for b in (-1, 1): m.box((a * (L / 2 - .08), H / 2, b * (W / 2 - .08)), (.16, H, .16), 0, col=(.75, .75, .75), rm=(.55, .3), mat='tint'); 
    for h in (.08, H - .06): m.box((0, h, a * (W / 2 - .06)), (L, .14, .12), 0, col=(.75, .75, .75), rm=(.55, .3), mat='tint')
for q in range(4): m.tube([(L / 2 + .0, .2, -.85 + q * .55), (L / 2 + .0, H - .2, -.85 + q * .55)], .025, 5, col=GAL, rm=(.35, .9))
m = new('crane'); Y = (.74, .30, .05); C = dict(col=Y, rm=(.45, .3))
for a in (-9, 9):
    for z in (-7.5, 7.5): m.box((a, 17, z), (1.1, 34, 1.1), .06, **C); m.box((a, .8, z), (3.4, 1.6, 1.4), .1, col=(.12, .12, .13), rm=(.5, .5))
    m.box((a, 12, 0), (.9, 1.4, 15), .05, **C); m.box((a, 33.5, 0), (1.0, 1.6, 15), .05, **C); m.box((a, 22, 0), (.5, .5, 25), 0, R=rotm('x', .95), **C)
for z in (-7.5, 7.5): m.box((0, 33.5, z), (18, 1.6, 1.0), .05, **C); m.box((0, 12, z), (18, 1.2, .8), .05, **C)
for x in (-2.6, 2.6): m.box((x, 36, 14), (.9, 1.8, 74), .05, **C)
for q in range(19): m.box((0, 36.6, -21 + q * 3.9), (5.2, .3, .3), 0, **C)
for x in (-2.6, 2.6): m.tube([(x, 50, 6), (x, 37, 46)], .16, 6, **C); m.tube([(x, 50, 6), (x, 37, -20)], .16, 6, **C); m.box((x, 43, 6), (.8, 14, .8), .04, **C)
m.box((0, 34.0, 22), (3, 2.4, 3), .1, col=(.75, .78, .78), rm=(.3, .2)); m.box((0, 38.5, -14), (6, 4, 9), .1, col=(.72, .72, .70), rm=(.5, .2)); m.box((0, 24, 22), (12.4, .5, 2.5), .05, col=(.6, .55, .1), rm=(.5, .3))
for x in (-1, 1):
    for z in (21.4, 22.6): m.tube([(x * 1.4, 33, z), (x * 4, 24.2, z)], .03, 4, False, col=(.05, .05, .05))
for q in range(5): m.box((-9.8, 6 + q * 6, 7.5), (.25, .25, .25), 0, col=(1, .75, .45), mat='lampglass')
m = new('mast'); m.lathe([(.35, 0), (.33, 1), (.22, 1.1), (.13, 18)], 12, col=GAL, rm=(.4, .8))
for q in range(4): R = rotm('y', q * math.pi / 2 + .4); m.box(R @ (0, 18, .55), (.7, .5, .3), .02, R=R @ rotm('x', .5), col=(.18, .18, .19), rm=(.5, .5)); c = R @ np.array([0, 17.92, .71]); a = R @ np.array([.3, 0, 0]); b = R @ rotm('x', .5) @ np.array([0, .2, 0]); m.quad(c - a - b, c - a + b, c + a + b, c + a - b, col=(1, .93, .8), mat='lampglass')
new('pontoon').box((0, 0, 0), (9, .25, 2.2), .02, col=(.42, .34, .26), rm=(.85, 0), mat='props')
def hull(m, L, W, H, col, mat='tint', bow=.55, stern=.72, dr=.35, n=16):
    P, N, U, I = [], [], [], []; k = 9
    for i in range(n + 1):
        t = i / n; x = (t - .45) * L; w = W / 2 * (min(1, (1 - t) / bow) ** .55 if t > 1 - bow else 1) * (stern + (1 - stern) * min(1, t * 3)); top = H * (1 + .35 * max(0, t - .5) ** 1.5 * 2)
        for j in range(k): a = j / (k - 1); y = -dr + (top + dr) * a; ww = w * (.0 + 1.0 * math.sin(min(1, a * 1.25 + .05) * math.pi / 2)); P.append((x + (t ** 4) * .4 * a, y, ww))
    P = np.array(P); 
    for sg in (1, -1):
        Q = P * np.array([1, 1, sg]); idx = []
        for i in range(n):
            for j in range(k - 1): q = i * k + j; f = [q, q + 1, q + k, q + k, q + 1, q + k + 1]; idx += f if sg > 0 else f[::-1]
        NN = np.zeros_like(Q); F = np.array(idx).reshape(-1, 3); fn = -np.cross(Q[F[:, 1]] - Q[F[:, 0]], Q[F[:, 2]] - Q[F[:, 0]])
        for q in range(3): np.add.at(NN, F[:, q], fn)
        NN /= np.linalg.norm(NN, axis=1, keepdims=True) + 1e-9; m.add(Q, NN, Q[:, [0, 1]], idx, col=col, rm=(.25, 0), mat=mat)
    T = P[k - 1::k]; dk = np.vstack([T * (1, 1, .96), T * (1, 1, -.96)]) - (0, .12, 0); idx = []
    for i in range(n): idx += [i, i + n + 1, i + 1, i + 1, i + n + 1, i + n + 2]
    m.add(dk, [(0, 1, 0)] * len(dk), dk[:, [0, 2]], idx, col=(.62, .48, .32), rm=(.6, 0), mat='props'); return T
m = new('boat_a'); T = hull(m, 10.5, 3.2, 1.15, (1, 1, 1)); m.box((-.6, 1.35, 0), (3.8, .55, 1.7), .15, col=(.92, .92, .90), rm=(.25, 0)); m.box((-.6, 1.42, 0), (3.0, .22, 1.74), .02, col=(.03, .04, .05), rm=(.08, 0)); m.tube([(.9, 1, 0), (.9, 14, 0)], [.09, .06], 8, col=(.85, .86, .87), rm=(.3, .8)); m.tube([(.9, 2.1, 0), (-3.9, 2.2, 0)], .07, 8, col=(.85, .86, .87), rm=(.3, .8)); m.tube([(.75, 2.35, 0), (-3.7, 2.42, 0)], .17, 8, col=(.10, .18, .34), rm=(.9, 0))
for p in ((5.6, 1.3, 0), (-4.6, 1.1, 0), (.7, 1.1, 1.45), (.7, 1.1, -1.45)): m.tube([p, (.9, 13.6 if p[2] == 0 else 9.5, 0)], .012, 4, False, col=(.6, .6, .6), rm=(.3, 1))
m = new('boat_b'); hull(m, 6.4, 2.3, .85, (1, 1, 1)); m.box((-.5, 1.35, 0), (1.5, 1.4, 1.3), .08, col=(.90, .89, .84), rm=(.4, 0)); m.box((-.5, 1.62, 0), (1.54, .5, 1.34), 0, col=(.03, .04, .05), rm=(.08, 0)); m.tube([(-2.2, .8, 0), (-2.2, 2.6, 0)], .03, 6, col=WOOD); m.tube([(1.2, .8, 0), (1.4, 2.4, 0)], .03, 6, col=WOOD)
for q in range(5): m.box((-1.9 + q * .1, .85, -.6 + q * .3), (.5, .18, .3), .02, col=(.55, .25, .10) if q % 2 else (.10, .30, .45), rm=(.8, 0))
m = new('boat_c'); hull(m, 14, 4.2, 1.9, (1, 1, 1), stern=.92); m.box((-1.2, 2.6, 0), (7.4, 1.3, 3.2), .25, col=(.93, .93, .92), rm=(.2, 0)); m.box((-1.1, 2.75, 0), (7.0, .62, 3.26), .05, col=(.02, .03, .04), rm=(.05, 0)); m.box((-2.2, 3.7, 0), (4.4, .9, 2.6), .25, col=(.93, .93, .92), rm=(.2, 0)); m.box((-1.7, 3.8, 0), (3.6, .45, 2.66), .05, col=(.02, .03, .04), rm=(.05, 0)); m.tube([(-3.2, 4.1, 0), (-3.7, 5.6, 0)], .05, 6, col=(.9, .9, .9))
m = new('fountain'); m.lathe([(3.6, 0), (3.6, .55), (3.75, .6), (3.75, .7), (3.35, .7), (3.3, .2), (0, .2)], 40, sharp=True, col=STONE, rm=(.7, 0)); m.lathe([(.55, .2), (.45, .5), (.25, 1.2), (.35, 1.6), (1.35, 1.95), (1.4, 2.05), (1.2, 2.0), (.3, 1.8), (.2, 2.4), (.28, 2.7), (.6, 2.85), (.62, 2.95), (.1, 2.85), (.12, 3.4), (0, 3.5)], 28, col=STONE, rm=(.7, 0)); m.lathe([(3.33, .5), (0, .5)], 40, col=(.08, .16, .18), rm=(.03, 0), mat='pool')
# --- monuments ---
m = new('phare'); W_ = (.90, .88, .83); m.lathe([(5.2, 0), (5.2, 1.0), (4.6, 1.2), (3.6, 1.6), (2.4, 24), (2.6, 24.4), (3.5, 25.2), (3.6, 25.6), (3.6, 25.8), (0, 25.8)], 40, col=W_, rm=(.8, 0), mat='tint'); m.lathe([(1.7, 25.8), (1.7, 26.8), (1.8, 26.9)], 24, sharp=True, col=(.55, .08, .06), rm=(.4, 0)); m.lathe([(1.65, 26.9), (1.65, 29.4)], 12, sharp=True, col=(1, .95, .8), mat='pharelens'); m.lathe([(2.0, 29.4), (1.9, 29.6), (.5, 30.9), (.15, 31.1), (.1, 32.6)], 24, col=(.45, .07, .05), rm=(.35, .3))
for q in range(28): a = q * 2 * math.pi / 28; m.tube([(3.4 * math.cos(a), 25.8, 3.4 * math.sin(a)), (3.4 * math.cos(a), 26.9, 3.4 * math.sin(a))], .02, 4, False, col=IRON)
m.lathe([(3.43, 26.88), (3.43, 26.94)], 28, col=IRON); m.box((0, 1.6, -4.4), (1.3, 2.4, .5), .03, col=(.12, .20, .25)); m.box((9.5, 2.2, 0), (9, 4.4, 7), .05, col=W_, rm=(.85, 0), mat='tint'); m.box((9.5, 4.55, 0), (9.8, .35, 7.8), .05, col=(.60, .32, .22), rm=(.85, 0))
for q in range(3): m.box((6.8 + q * 2.7, 2.4, -3.53), (1.0, 1.3, .06), 0, col=(1, .75, .42), mat='window')
m = new('basilique'); A = (.86, .82, .74); B = (.42, .47, .42); TK = dict(rm=(.8, 0), mat='tint')
m.box((0, 5, 0), (34, 10, 20), .2, col=(.74, .69, .60), **TK); m.box((0, 14, 0), (28, 9, 13), .1, col=A, **TK)
for q in range(6): m.box((0, 10.6 + q * 1.5, 0), (28.08, .45, 13.08), 0, col=B, **TK)
m.lathe([(5, 18), (5, 22), (5.3, 22.2), (5.1, 24), (4.0, 27), (2.2, 28.8), (0, 29.5)], 32, (6, 0, 0), col=A, **TK); m.box((-13, 20, 0), (8, 34, 8), .1, col=A, **TK)
for q in range(12): m.box((-13, 8 + q * 2.4, 0), (8.08, .6, 8.08), 0, col=B, **TK)
m.box((-13, 37.6, 0), (9, 1, 9), .1, col=A, **TK); m.lathe([(3.2, 38), (3.0, 43), (3.3, 43.3), (2.6, 44.6), (1.5, 45.2), (1.5, 46.2)], 16, (-13, 0, 0), col=A, **TK)
m.lathe([(1.3, 46), (1.5, 47), (1.05, 50), (.85, 52), (1.0, 53.2), (.45, 54), (.5, 54.9), (.3, 55.5), (0, 55.7)], 18, (-13, 0, 0), col=(1.0, .72, .22), rm=(.22, 1))
for s_ in (-1, 1):
    for q in range(6): m.box((-6 + q * 3.6, 14.2, s_ * 6.55), (1.1, 4.4, .06), 0, col=(1, .72, .38), mat='window')
# pont transbordeur : pylônes treillis + tablier haut + pont bas
m = new('transbordeur'); K = dict(col=(.22, .30, .33), rm=(.5, .6)); r_ = .22
for x in (-70, 70):
    for a, b in ((-3, -9), (3, -9), (-3, 9), (3, 9)): m.tube([(x + a * 1.6, 0, b), (x + a * .7, 52, b * .8), (x + a * .25, 82, b * .6)], [.5, .4, .25], 6, **K)
    for q in range(14):
        y0, y1 = q * 5.6, (q + 1) * 5.6; f = lambda y: (1 - .56 * min(1, y / 52) - .28 * max(0, (y - 52) / 30), 1 - .2 * min(1, y / 52) - .2 * max(0, (y - 52) / 30)); (u0, v0), (u1, v1) = f(y0), f(y1)
        if y0 < 7: continue
        for sz in (-1, 1): m.tube([(x - 4.8 * u0, y0, sz * 9 * v0), (x + 4.8 * u1, y1, sz * 9 * v1)], .1, 4, False, **K); m.tube([(x + 4.8 * u0, y0, sz * 9 * v0), (x - 4.8 * u1, y1, sz * 9 * v1)], .1, 4, False, **K)
        for sx in (-1, 1): m.tube([(x + sx * 4.8 * u0, y0, -9 * v0), (x + sx * 4.8 * u1, y1, 9 * v1)], .1, 4, False, **K); m.tube([(x + sx * 4.8 * u0, y0, 9 * v0), (x + sx * 4.8 * u1, y1, -9 * v1)], .1, 4, False, **K)
    for q in range(3): m.box((x, 30 + q * 26, 0), (.5, .5, .5), 0, col=(1, .08, .05), mat='beacon')
for sz in (-6, 6):
    for y in (50, 55): m.tube([(-110, y, sz), (110, y, sz)], .28, 6, **K)
    for q in range(44): x = -110 + q * 5; m.tube([(x, 50, sz), (x + 2.5, 55, sz), (x + 5, 50, sz)], .1, 4, False, **K)
for q in range(45): m.box((-110 + q * 5, 50, 0), (.25, .25, 12), 0, **K)
for sz in (-6, 6):
    for q in range(1, 9): m.tube([(-70, 82, sz * .75), (-70 + q * 8.2, 55, sz)], .06, 4, False, **K); m.tube([(70, 82, sz * .75), (70 - q * 8.2, 55, sz)], .06, 4, False, **K); m.tube([(-70, 82, sz * .75), (-70 - q * 5, 55, sz)], .06, 4, False, **K); m.tube([(70, 82, sz * .75), (70 + q * 5, 55, sz)], .06, 4, False, **K)
# cargo
m = new('cargo'); hull(m, 190, 30, 13, (.10, .13, .18), 'tint', .22, .95, 7, 40); m.box((-72, 27, 0), (12, 28, 26), .3, col=(.88, .88, .85), rm=(.4, .1), mat='tint'); m.box((-72, 42, 0), (9, 3, 32), .2, col=(.88, .88, .85), rm=(.4, .1), mat='tint')
for q in range(7): m.box((-65.9, 17 + q * 3.4, 0), (.1, 1.2, 22), 0, col=(1, .85, .6), mat='window')
m.box((-80, 36, 0), (6, 16, 7), .4, col=(.55, .12, .08), rm=(.5, .2)); r = random.Random(21); PAL = [(.55, .12, .08), (.08, .22, .42), (.70, .36, .08), (.10, .34, .24), (.50, .50, .48), (.62, .58, .12), (.30, .32, .36)]
for a in range(10):
    for c in range(10):
        for h in range(r.randint(2, 6)): m.box((-56 + a * 13, 14.6 + h * 2.6, -12 + c * 2.62), (12.1, 2.55, 2.5), 0, col=r.choice(PAL), rm=(.55, .3), mat='tint')
# barque de garde-corps corniche
m = new('rail'); m.box((0, .62, 0), (1, .30, .07), .01, col=GAL, rm=(.4, .8)); m.box((0, .62, .04), (1, .06, .03), 0, col=GAL, rm=(.4, .8))
new('railpost').box((0, .3, -.08), (.12, .75, .10), 0, col=GAL, rm=(.5, .7))
if __name__ == '__main__':
    t = save(M, os.path.join(os.path.dirname(os.path.abspath(__file__)), 'out', 'props', 'props')); print(len(t), t)
