"""Carrosseries : loft paramétrique + atlas de masques (projections côté / dessus / avant / arrière)."""
import numpy as np, math, json, os, sys, random
from PIL import Image, ImageDraw, ImageFont, ImageFilter
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__))); from meshlib import Mesh, save, rotm
R0 = os.path.dirname(os.path.abspath(__file__)); TEX = R0 + '/../assets/cars'; os.makedirs(TEX, exist_ok=True); os.makedirs(R0 + '/out/cars', exist_ok=True)
SZ = 5.4; PX = 2048; K = PX / SZ     # échelle commune des projections (px/m)
# rectangles de l'atlas (px) : côté, dessus (demi), avant, arrière
Y_SIDE, Y_TOP, Y_FR = 0, 850, 1270
def uv_side(z, y): return (z / SZ + .5, (Y_SIDE + 840 - y * K) / PX)
def uv_top(z, x): return (z / SZ + .5, (Y_TOP + 8 + abs(x) * K) / PX)
def uv_front(x, y): return ((430 + x * K) / PX, (Y_FR + 770 - y * K) / PX)
def uv_rear(x, y): return ((1450 + x * K) / PX, (Y_FR + 770 - y * K) / PX)
def interp(pts, z):
    """Hermite monotone sur points de contrôle [(z,v)]"""
    P = np.array(sorted(pts), float); x, y = P[:, 0], P[:, 1]; z = np.clip(z, x[0], x[-1]); i = np.clip(np.searchsorted(x, z) - 1, 0, len(x) - 2); h = np.diff(x); d = np.diff(y) / h; m = np.zeros(len(x)); m[0], m[-1] = d[0], d[-1]
    for k in range(1, len(x) - 1): m[k] = 0 if d[k - 1] * d[k] <= 0 else 2 * d[k - 1] * d[k] / (d[k - 1] + d[k])
    t = (z - x[i]) / h[i]; return y[i] * (2 * t ** 3 - 3 * t ** 2 + 1) + m[i] * h[i] * (t ** 3 - 2 * t ** 2 + t) + y[i + 1] * (3 * t ** 2 - 2 * t ** 3) + m[i + 1] * h[i] * (t ** 3 - t ** 2)
# --- définition des modèles : z vers l'avant, m
T = {
 'compacte': dict(L=4.02, W=.885, H=1.45, wb=2.54, fo=.78, wr=.315, gc=.17, top=[(-1.95, 1.02), (-1.86, 1.10), (-1.52, 1.40), (-.9, 1.45), (-.1, 1.45), (.32, 1.38), (1.10, .98), (1.55, .88), (1.92, .76)], belt=[(-1.95, .98), (-1.2, .96), (.3, .90), (1.1, .86), (1.92, .70)], roof=.56, doors=[(-.42, .66)], pillars=[-1.10, -.42, .62], face='compacte', rim=0),
 'berline': dict(L=4.72, W=.92, H=1.44, wb=2.84, fo=.86, wr=.335, gc=.16, top=[(-2.3, .98), (-2.12, 1.07), (-1.62, 1.10), (-1.0, 1.38), (-.45, 1.44), (.15, 1.43), (.45, 1.36), (1.22, 1.00), (1.8, .90), (2.27, .74)], belt=[(-2.3, .94), (-1.5, .98), (.3, .93), (1.2, .89), (2.27, .68)], roof=.57, doors=[(-.95, .06), (.06, 1.02)], pillars=[-1.02, .06, .80], face='berline', rim=1),
 'suv': dict(L=4.58, W=.945, H=1.67, wb=2.70, fo=.88, wr=.365, gc=.23, top=[(-2.22, 1.15), (-2.12, 1.28), (-1.86, 1.60), (-1.1, 1.67), (.05, 1.66), (.38, 1.58), (1.10, 1.16), (1.65, 1.06), (2.2, .90)], belt=[(-2.22, 1.10), (-1.2, 1.10), (.3, 1.05), (1.1, 1.02), (2.2, .84)], roof=.60, doors=[(-.88, .02), (.02, .95)], pillars=[-1.0, .02, .78], face='suv', rim=1),
 'fourgon': dict(L=5.3, W=1.0, H=2.12, wb=3.25, fo=.90, wr=.35, gc=.20, top=[(-2.62, 1.98), (-2.56, 2.08), (-2.2, 2.12), (.95, 2.12), (1.35, 1.98), (1.95, 1.28), (2.25, 1.12), (2.58, .92)], belt=[(-2.62, 1.24), (.6, 1.24), (1.5, 1.16), (1.95, 1.08), (2.58, .86)], roof=.82, doors=[(-1.0, .55), (.55, 1.55)], pillars=[.55, 1.30], face='fourgon', rim=2, van=True),
 'coupe': dict(L=4.46, W=.955, H=1.29, wb=2.58, fo=.98, wr=.345, gc=.125, top=[(-2.18, .90), (-2.02, .99), (-1.5, 1.04), (-.55, 1.25), (-.05, 1.29), (.25, 1.27), (1.05, .93), (1.6, .82), (2.15, .62)], belt=[(-2.18, .84), (-1.4, .92), (-.3, .86), (1.0, .82), (2.15, .56)], roof=.52, doors=[(-.5, .82)], pillars=[-.62, .55], face='coupe', rim=3),
}
KS = [0, .55, 1]     # raffinement
def section(sp, z, arch=True):
    """demi-section (x>=0) du plancher au toit : 11 points + drapeau habitacle"""
    L = sp['L']; f = z / (L / 2); W = sp['W']; b = float(interp(sp['belt'], z)); t = float(interp(sp['top'], z)); w = W * (1 - .055 * max(0, (f - .35) / .65) ** 2.2 - .050 * max(0, (-f - .40) / .60) ** 2.4); t = max(t, b + .012); cab = np.clip((t - b - .10) / .22, 0, 1)
    ylo = sp['gc'] + .05 * max(0, abs(f) - .72) / .28; zf, zr = L / 2 - sp['fo'], L / 2 - sp['fo'] - sp['wb']; ya = ylo
    if arch:
        for zw in (zf, zr):
            Ra = sp['wr'] + .062; q = Ra * Ra - (z - zw) ** 2
            if q > 0: ya = max(ya, sp['wr'] + math.sqrt(q))
    ch = ylo + (b - ylo) * .66; ch2 = max(ch, ya + .03 + (b - ya) * .18); mid = max(ylo + (b - ylo) * .34, ya + (b - ya) * .09); lo = max(ylo + .05, ya + .004)
    r = sp['roof'] * (1 - .08 * max(0, -z / (L / 2)) - .03 * max(0, z / L)); rx = r * cab + (w * .86) * (1 - cab); cr = .045 * cab + .028 * (1 - cab); yr = t - cr; g0 = (w - .045) * cab + (w * .955) * (1 - cab); y0 = b + .008 + .0 * cab; y0 = min(y0, yr - .001)
    side = [(0, ya), (w - .16, ya), (w - .035, ya), (w - .012, lo), (w + .000, mid), (w * 1.0 + .004, ch2), (w - .018, b)]
    g = lambda s: (g0 + (rx - g0) * s + .028 * cab * math.sin(math.pi * s), y0 + (yr - y0) * s)
    return side + [g(.04), g(.36), g(.70), g(1)] + [(rx * .72, t - cr * .50), (rx * .36, t - cr * .12), (0, t)], cab
def stations(sp):
    L = sp['L']; zf, zr = L / 2 - sp['fo'], L / 2 - sp['fo'] - sp['wb']; Ra = sp['wr'] + .062; Z = set(np.round(np.linspace(-L / 2 + .16, L / 2 - .19, 34), 3))
    for zw in (zf, zr):
        e = math.sqrt(max(.001, Ra * Ra - (sp['wr'] - sp['gc']) ** 2)); Z = {z for z in Z if abs(z - zw) > e + .02}; Z |= {round(zw + e * math.sin(a), 4) for a in np.linspace(-math.pi / 2, math.pi / 2, 13)} | {round(zw - e - .015, 4), round(zw + e + .015, 4)}
    for (z, v) in sp['top']:
        if -L / 2 + .2 < z < L / 2 - .22: Z.add(round(z, 3))
    Z = sorted(Z); o = [Z[0]]
    for z in Z[1:]:
        if z - o[-1] > .012: o.append(z)
    return o
def body(sp, coarse=False):
    Zs = stations(sp) if not coarse else list(np.linspace(-sp['L'] / 2 + .16, sp['L'] / 2 - .19, 12)); S = [section(sp, z, not coarse) for z in Zs]; P = np.array([[(x, y, z) for x, y in s[0]] for z, s in zip(Zs, S)]); cab = np.array([s[1] for s in S]); rings = []
    # calottes avant et arrière en super-ellipse
    def cap(ring, z0, D, n):
        yc = ring[2:, 1].min() * .55 + ring[:, 1].max() * .45; out = []
        for q in range(1, n + 1):
            a = math.pi / 2 * (q / n); e = .30; c = max(0, math.cos(a)) ** e; s_ = math.sin(a) ** .55; R = ring.copy(); R[:, 0] *= c; R[:, 1] = yc + (R[:, 1] - yc) * (c if q < n else 0); R[:, 2] = z0 + D * s_; out.append(R)
        return out
    n = 3 if coarse else 9; fr = cap(P[-1], Zs[-1], .19, n); rr = cap(P[0], Zs[0], -.16, n)
    G = np.array(rr[::-1] + list(P) + fr); nr = len(rr); nS = len(G); nk = G.shape[1]
    # normales lissées par différences, avec arête vive au vitrage
    dz = np.gradient(G, axis=0); dk = np.gradient(G, axis=1); N = np.cross(dz, dk); ln = np.linalg.norm(N, axis=2, keepdims=True); N = np.where(ln > 1e-9, N / np.maximum(ln, 1e-9), 0); N[-1] = (0, 0, 1); N[0] = (0, 0, -1)
    if N[nS // 2, 5, 0] < 0: N = -N; N[-1] = (0, 0, 1); N[0] = (0, 0, -1)
    N[nr:nr + len(P), 0] = (0, -1, 0); N[nr:nr + len(P), 1] = (0, -1, 0)
    for R_ in (range(nr), range(nr + len(P), nS)):
        for i_ in R_: N[i_, 0] = N[i_, 1] = N[i_, 2]
    return G, N, nr, len(P), cab
def emit(M, sp, mat='carbody'):
    G, N, nr, nm, cab = body(sp); nS, nk = G.shape[:2]
    groups = {}
    for i in range(nS - 1):
        for k in range(nk - 1):
            front = i >= nr + nm - 1; rear = i < nr
            if front: g = 'f' if (k < 9 and i > nr + nm + 0) else ('s' if k < 6 else 't')
            elif rear: g = 'r' if (k < 9 and i < nr - 2) else ('s' if k < 6 else 't')
            else: c = (cab[max(0, i - nr)] + cab[min(nm - 1, i - nr + 1)]) / 2; g = 's' if (k < 6 or (k < 10 and c > .02 and G[i, 9, 1] - G[i, 6, 1] > .02)) else 't'
            if front and k >= 9 and i > nr + nm + 2: g = 'f'
            if rear and k >= 9 and i < nr - 3: g = 'r'
            groups.setdefault(g, []).append((i, k))
    for g, F in groups.items():
        for sx in (1, -1):
            ids = {}; P, Nn, U, I = [], [], [], []
            def v(i, k):
                if (i, k) not in ids:
                    ids[(i, k)] = len(P); x, y, z = G[i, k]; n = N[i, k]; P.append((x * sx, y, z)); Nn.append((n[0] * sx, n[1], n[2])); U.append(uv_side(z, y) if g == 's' else uv_top(z, x) if g == 't' else uv_front(x * sx, y) if g == 'f' else uv_rear(x * sx, y))
                return ids[(i, k)]
            for (i, k) in F:
                a, b, c, d = v(i, k), v(i, k + 1), v(i + 1, k + 1), v(i + 1, k)
                pa = np.array([P[a], P[b], P[c], P[d]]); nn = np.array([Nn[a], Nn[b], Nn[c], Nn[d]]).sum(0); q = [a, b, c, a, c, d]
                cr = np.cross(pa[1] - pa[0], pa[2] - pa[0]) + np.cross(pa[2] - pa[0], pa[3] - pa[0])
                if np.dot(cr, nn) > 0: q = [a, c, b, a, d, c]
                for t in (q[:3], q[3:]):
                    if len({tuple(np.round(P[w], 5)) for w in t}) == 3: I += t
            M.add(P, Nn, U, I, mat=mat, rm=(.05, 0))
# ---------- atlas ----------
class Art:
    def __init__(s, sp):
        s.sp = sp; s.n = PX; s.cov = Image.new('L', (PX, PX), 0); s.rough = Image.new('L', (PX, PX), 14); s.met = Image.new('L', (PX, PX), 0); s.h = Image.new('L', (PX, PX), 255); s.col = Image.new('RGB', (PX, PX), (128, 128, 128)); s.em = Image.new('L', (PX, PX), 0)
        s.D = {k: ImageDraw.Draw(getattr(s, k)) for k in ('cov', 'rough', 'met', 'h', 'col', 'em')}
    def P(s, v, pts):
        o = []
        for a, b in pts: q = uv_side(a, b) if v == 's' else uv_top(a, b) if v == 't' else uv_front(a, b) if v == 'f' else uv_rear(a, b); o.append((q[0] * PX, q[1] * PX))
        return o
    def poly(s, v, pts, col, rough=.4, met=0, em=0, cov=255):
        q = s.P(v, pts); s.D['cov'].polygon(q, fill=cov); s.D['col'].polygon(q, fill=tuple(int(c * 255) for c in col)); s.D['rough'].polygon(q, fill=int(rough * 255)); s.D['met'].polygon(q, fill=int(met * 255)); s.D['em'].polygon(q, fill=int(em * 255))
    def rr(s, v, x0, y0, x1, y1, r, col, **k):
        q = s.P(v, [(x0, y0), (x1, y1)]); a = (min(q[0][0], q[1][0]), min(q[0][1], q[1][1]), max(q[0][0], q[1][0]), max(q[0][1], q[1][1])); R = r * K; em = k.get('em', 0)
        s.D['cov'].rounded_rectangle(a, R, fill=k.get('cov', 255)); s.D['col'].rounded_rectangle(a, R, fill=tuple(int(c * 255) for c in col)); s.D['rough'].rounded_rectangle(a, R, fill=int(k.get('rough', .4) * 255)); s.D['met'].rounded_rectangle(a, R, fill=int(k.get('met', 0) * 255)); s.D['em'].rounded_rectangle(a, R, fill=int(em * 255))
    def seam(s, v, pts, w=.0055, d=60): q = s.P(v, pts); s.D['h'].line(q, fill=d, width=max(2, int(w * K)), joint='curve')
    def ell(s, v, x, y, r, col, **k): s.rr(v, x - r, y - r, x + r, y + r, r, col, **k)
    def out(s, name):
        m = Image.merge('RGBA', (s.cov.filter(ImageFilter.GaussianBlur(.6)), s.rough, s.met, s.h.filter(ImageFilter.GaussianBlur(1.0)))); m.save('%s/%s_m.png' % (TEX, name)); c = s.col.copy(); c.putalpha(s.em); c.save('%s/%s_c.png' % (TEX, name))
GLASS = dict(rough=.02, met=0); BK = (.03, .03, .033); GL = (.012, .014, .016)
def atlas(name, sp):
    A = Art(sp); L = sp['L']; H = L / 2; zf, zr = H - sp['fo'], H - sp['fo'] - sp['wb']; belt = lambda z: float(interp(sp['belt'], z)); top = lambda z: float(interp(sp['top'], z)); van = sp.get('van')
    # bas de caisse, passages de roue
    zz = np.linspace(-H, H, 120); low = [(z, sp['gc'] + .085 + (.07 if name in ('suv',) else 0)) for z in zz]; A.poly('s', [(-H, 0)] + low + [(H, 0)], BK, .62)
    if name in ('suv', 'fourgon'):
        for zw in (zf, zr): A.ell('s', zw, sp['wr'], sp['wr'] + .062 + .055, BK, rough=.65)
    else:
        for zw in (zf, zr): A.ell('s', zw, sp['wr'], sp['wr'] + .062 + .010, BK, rough=.6)
    # vitres latérales
    def gl(z0, z1, a=0.0):
        z0 = max(z0, -H + .3); zs = np.linspace(z0, z1, 40); up = [(z, max(belt(z) + .030, top(z) - .045 - .052)) for z in zs]; dn = [(z, belt(z) + .030) for z in zs]
        ok = [i for i in range(len(zs)) if up[i][1] - dn[i][1] > .035]
        if len(ok) < 2: return
        i0, i1 = ok[0], ok[-1] + 1; ring = up[i0:i1] + dn[i0:i1][::-1]; big = [(z + (.013 if z > (z0 + z1) / 2 else -.013), y + (.014 if q < (i1 - i0) else -.014)) for q, (z, y) in enumerate(ring)]; A.poly('s', big, (.02, .02, .022), .22); A.poly('s', ring, GL, **GLASS)
    ps = sp['pillars']; zs_top = [z for z, v in sp['top']]; wsf = max(z for z in np.linspace(0, H, 200) if top(z) - belt(z) > .10)
    edges = [ps[0] if van else -H + .3] + (ps[1:] if van else ps) + [wsf + .3]
    if van: gl(ps[0] + .03, 1.30 - .02); gl(1.34, wsf + .2)
    else:
        for a, b in zip(edges[:-1], edges[1:]): gl(a + .035, b - .035)
    # pare-brise, lunette, toit
    r = sp['roof']; zt = [z for z in np.linspace(-H, H, 400)]; tm = max(v for _, v in sp['top']); front_base = min(z for z in zt if z > 0 and top(z) - belt(z) < .13); front_top = max(z for z in zt if top(z) > tm - .055 * (2.2 if van else 1)); w = lambda z: float(np.interp(z, [front_top, front_base], [r - .045, sp['W'] * .80])); A.poly('t', [(front_top + .02, 0), (front_top + .02, w(front_top) + .012)] + [(z, w(z) + .012) for z in np.linspace(front_top, front_base, 12)] + [(front_base + .03, 0)], (.02, .02, .022), .25); A.poly('t', [(front_top + .05, 0)] + [(z, w(z) - .012) for z in np.linspace(front_top + .05, front_base - .02, 12)] + [(front_base + .005, 0)], GL, **GLASS)
    A.seam('t', [(front_base - .01, .06), (front_base - .05, .42)], .012, 110); A.seam('t', [(front_base - .01, .5), (front_base - .06, .70)], .012, 110)
    if not van:
        rt = min(z for z in zt if top(z) > tm - .05); rb = [z for z in zt if z < rt and top(z) - belt(z) < .13]; rb = max(rb) if rb else -H + .10; rb = max(rb, -H + .10); wr = lambda z: float(np.interp(z, [rb, rt], [sp['W'] * .74, r - .06])); A.poly('t', [(rt - .02, 0)] + [(z, wr(z) + .01) for z in np.linspace(rt - .02, rb, 12)] + [(rb, 0)], (.02, .02, .022), .25); A.poly('t', [(rt - .045, 0)] + [(z, wr(z) - .012) for z in np.linspace(rt - .045, rb + .02, 12)] + [(rb + .02, 0)], GL, **GLASS)
        if name in ('berline', 'suv', 'coupe'): A.poly('t', [(front_top - .12, 0), (front_top - .12, r - .14), (rt + .22, r - .16), (rt + .22, 0)], (.014, .015, .017), .03)
        if name == 'suv': A.poly('t', [(front_top - .15, r - .07), (front_top - .15, r - .03), (rt + .1, r - .05), (rt + .1, r - .09)], (.55, .55, .56), .3, .9)
    # capot, malle
    A.seam('t', [(front_base + .06, 0), (front_base + .06, sp['W'] * .78), (H - .30, sp['W'] * .72)]); A.seam('t', [(H - .20, 0), (H - .22, .45), (H - .30, sp['W'] * .72)]); A.seam('t', [(front_base + .15, .30), (H - .35, .22)], .02, 215)
    if name in ('berline', 'coupe'): A.seam('t', [(rb - .05, 0), (rb - .05, sp['W'] * .76), (-H + .08, sp['W'] * .78)])
    # portes, poignées, custode, trappe
    for (a, b) in sp['doors']:
        yb = sp['gc'] + .10; hi = lambda z: max(top(z) - .05, belt(z))
        for z in (a, b):
            zz_ = z; A.seam('s', [(zz_, yb + .02), (zz_ + (0 if z == a and z > zr + .5 else 0), belt(zz_)), (zz_ - .02, hi(zz_ - .02))])
        A.seam('s', [(a, yb + .02), (b, yb + .02)]); hz = a + .16 if not (van and a < 0) else b - .16; A.seam('s', [(hz - .10, belt(hz) - .115), (hz + .10, belt(hz) - .115)], .045, 175); A.rr('s', hz - .095, belt(hz) - .125, hz + .095, belt(hz) - .095, .014, (.5, .5, .5), cov=0, rough=.06)
        A.D['h'].line(A.P('s', [(hz - .095, belt(hz) - .128), (hz + .095, belt(hz) - .128)]), fill=20, width=4)
    if van: A.seam('s', [(-1.0, belt(0) - .08), (-2.4, belt(0) - .08)], .02, 120)
    A.seam('s', [(zr + .62, belt(zr) - .16), (zr + .62, belt(zr) - .30), (zr + .47, belt(zr) - .30), (zr + .47, belt(zr) - .16), (zr + .62, belt(zr) - .16)], .004, 110)
    A.seam('s', [(H - .52, belt(H - .5) - .02), (H - .50, sp['gc'] + .35)], .005, 90); A.seam('s', [(-H + .42, belt(-H + .4) - .12), (-H + .44, sp['gc'] + .30)], .005, 90)
    cl = [(z, belt(z) - .20 - .03 * math.sin((z + H) / L * math.pi)) for z in np.linspace(-H + .5, H - .7, 40)]; A.seam('s', cl, .02, 205)
    # --- avant ---
    W = sp['W']; yb = float(interp(sp['belt'], H - .2)); gc = sp['gc']; f = sp['face']; hy = yb - .085
    def plate(v, y): A.rr(v, -.26, y - .055, .26, y + .055, .01, (.80, .80, .78), rough=.35, em=.02)
    A.poly('f', [(-1, 0), (-1, gc + .10), (1, gc + .10), (1, 0)], BK, .6)
    def mesh_grille(x0, y0, x1, y1, r, kind=0):
        A.rr('f', x0, y0, x1, y1, r, (.012, .012, .013), rough=.35)
        n = 7
        if kind == 0:
            for q in range(1, n): y = y0 + (y1 - y0) * q / n; A.rr('f', x0 + .02, y - .004, x1 - .02, y + .004, .003, (.10, .10, .105), rough=.25, met=.5)
        elif kind == 1:
            for q in range(1, 22): x = x0 + (x1 - x0) * q / 22; A.rr('f', x - .005, y0 + .012, x + .005, y1 - .012, .003, (.45, .45, .46), rough=.18, met=1)
        else:
            m = .035; q = 0
            for i in range(int((x1 - x0) / m)):
                for j in range(int((y1 - y0) / m)): A.ell('f', x0 + m * (i + .5 + .5 * (j & 1)), y0 + m * (j + .5), .010, (.0, .0, .0), rough=.9); A.D['h'].ellipse([*(np.array(A.P('f', [(x0 + m * (i + .5 + .5 * (j & 1)), y0 + m * (j + .5))])[0]) - 4), *(np.array(A.P('f', [(x0 + m * (i + .5 + .5 * (j & 1)), y0 + m * (j + .5))])[0]) + 4)], fill=90)
    def head(v, side, pts, inner):
        A.poly(v, [(x * side if v == 'f' else x, y) for x, y in pts], (.05, .052, .056), .04)
        for (x, y, rr_, e) in inner: A.ell(v, x * side if v == 'f' else x, y, rr_ * 1.22, (.42, .43, .45), rough=.12, met=1); A.ell(v, x * side if v == 'f' else x, y, rr_, (.85, .88, .92), rough=.05, em=e)
    sx = W * .955
    if f == 'compacte': mesh_grille(-.50, gc + .17, .50, gc + .33, .05, 2); A.rr('f', -.55, hy - .02, .55, hy + .012, .012, BK, rough=.2); hp = [(.46, hy + .055), (.50, hy - .045), (.80, hy - .035), (.99, hy + .10), (.99, hy + .16)]; inn = [(.60, hy + .005, .030, .25), (.70, hy + .02, .030, .25), (.80, hy + .035, .026, .25)]
    elif f == 'berline': mesh_grille(-.40, hy - .16, .40, hy + .035, .06, 1); A.rr('f', -.72, gc + .13, .72, gc + .22, .03, (.012, .012, .013), rough=.4); hp = [(.45, hy + .05), (.47, hy - .05), (.78, hy - .055), (.99, hy + .06), (.99, hy + .12)]; inn = [(.58, hy - .003, .032, .25), (.71, hy + .002, .032, .25)]
    elif f == 'suv': mesh_grille(-.44, hy - .24, .44, hy + .02, .05, 0); A.rr('f', -.80, gc + .10, .80, gc + .24, .03, BK, rough=.6); hp = [(.46, hy + .035), (.47, hy - .03), (.82, hy - .035), (.99, hy + .05), (.99, hy + .09)]; inn = [(.56, hy + .002, .022, .25), (.64, hy + .002, .022, .25), (.72, hy + .004, .022, .25)]; [A.rr('f', s_ * .70 - .09, gc + .30, s_ * .70 + .09, gc + .42, .02, (.7, .72, .75), rough=.08, em=.12) for s_ in (-1, 1)]
    elif f == 'fourgon': mesh_grille(-.55, hy - .20, .55, hy - .02, .03, 0); A.rr('f', -.98, gc + .05, .98, gc + .32, .03, BK, rough=.7); hp = [(.60, hy - .02), (.60, hy - .22), (.99, hy - .20), (.99, hy + .16), (.86, hy + .14)]; inn = [(.74, hy - .11, .065, .25)]
    else: mesh_grille(-.62, gc + .06, .62, gc + .20, .04, 2); [mesh_grille(s_ * .74 - .13, gc + .10, s_ * .74 + .13, gc + .30, .04, 2) for s_ in (-1, 1)]; hp = [(.44, hy - .02), (.50, hy - .07), (.86, hy - .01), (.99, hy + .08), (.99, hy + .13)]; inn = [(.60, hy - .022, .020, .25), (.69, hy - .008, .020, .25), (.78, hy + .010, .020, .25)]
    for s_ in (-1, 1):
        head('f', s_, hp, inn); d = [(x * s_, y) for x, y in hp[1:4]]; q = A.P('f', d); A.D['cov'].line(q, fill=255, width=9); A.D['col'].line(q, fill=(235, 242, 255), width=9); A.D['em'].line(q, fill=250, width=9)
    A.poly('s', [(H - .36, hy + .13), (H - .30, hy + .03), (H, hy + .01), (H, hy + .16)], (.05, .052, .056), .04); A.rr('s', H - .30, hy + .06, H - .12, hy + .085, .01, (.95, .5, .1), rough=.05, em=.75)
    plate('f', gc + (.42 if f in ('berline',) else .25 if f != 'coupe' else .25) if f != 'berline' else gc + .28); A.seam('f', [(-W, hy - .14), (-.5, hy - .14)], .005, 100) if f != 'berline' else None; A.ell('f', 0, hy + (.02 if f != 'berline' else -.06), .042, (.62, .62, .63), rough=.12, met=1)
    # --- arrière ---
    yb = float(interp(sp['belt'], -H + .2)); ty = yb - .13; A.poly('r', [(-1, 0), (-1, gc + .14), (1, gc + .14), (1, 0)], BK, .6)
    def tail(pts, em=.5):
        for s_ in (-1, 1): A.poly('r', [(x * s_, y) for x, y in pts], (.20, .006, .006), .05, em=.40)
    if f == 'compacte': tail([(.52, ty + .07), (.55, ty - .06), (.99, ty - .02), (.99, ty + .12)]); py = gc + .52
    elif f == 'berline': tail([(.40, ty + .055), (.42, ty - .035), (.99, ty - .04), (.99, ty + .07)]); A.rr('r', -.42, ty + .012, .42, ty + .028, .006, (.5, .02, .02), rough=.06, em=.5); py = gc + .46
    elif f == 'suv': tail([(.50, ty + .05), (.50, ty - .03), (.99, ty - .05), (.99, ty + .10)]); A.rr('r', -.95, ty + .005, .95, ty + .025, .006, (.5, .02, .02), rough=.06, em=.5); py = gc + .56
    elif f == 'fourgon': [A.rr('r', s_ * .92 - .06, yb - .35, s_ * .92 + .06, yb + .02, .02, (.20, .006, .006), rough=.05, em=.40) for s_ in (-1, 1)]; py = gc + .40; A.seam('r', [(0, gc + .2), (0, 2.0)], .008); A.rr('r', -.86, 1.30, -.05, 1.86, .05, GL, **GLASS); A.rr('r', .05, 1.30, .86, 1.86, .05, GL, **GLASS)
    else: A.rr('r', -.90, ty - .02, .90, ty + .035, .02, (.10, .005, .005), rough=.05, em=.40); A.rr('r', -.88, ty + .002, .88, ty + .014, .004, (.6, .02, .02), rough=.06, em=.5); py = gc + .38
    for s_ in (-1, 1): A.rr('r', s_ * .74 - .07, ty - .075 if f != 'fourgon' else yb - .46, s_ * .74 + .07, ty - .050 if f != 'fourgon' else yb - .40, .008, (.95, .5, .1), rough=.05, em=.75)
    plate('r', py); A.seam('r', [(-W * .95, gc + .33), (W * .95, gc + .33)], .006, 90); A.seam('r', [(-.62, gc + .33), (-.66, yb + .1)], .006) if f in ('compacte', 'suv') else None; A.seam('r', [(.62, gc + .33), (.66, yb + .1)], .006) if f in ('compacte', 'suv') else None
    A.poly('s', [(-H + .34, ty + .09), (-H + .30, ty + .0), (-H, ty - .04), (-H, ty + .10)], (.20, .006, .006), .05, em=.40) if f != 'fourgon' else None
    A.ell('r', 0, yb - .05 if f != 'fourgon' else 1.15, .04, (.62, .62, .63), rough=.12, met=1); [A.rr('r', s_ * .62 - .05, gc + .02, s_ * .62 + .05, gc + .07, .02, (.5, .5, .5), rough=.2, met=1) for s_ in ((-1, 1) if f in ('coupe', 'berline', 'suv') else (1,))]
    A.D['h'].rectangle(A.P('f', [(-.0, 0)])[0] * 2, fill=255); return A
def parts(M, sp, name):
    H = sp['L'] / 2; W = sp['W']; belt = lambda z: float(interp(sp['belt'], z)); top = lambda z: float(interp(sp['top'], z)); zm = max(z for z in np.linspace(0, H, 200) if top(z) - belt(z) > .20) - .05
    for s in (-1, 1): # rétroviseurs, dessous
        M.box((s * (W + .095), belt(zm) + .085, zm), (.18, .125, .085), .035, mat='carpaint', rm=(.06, 0)); M.box((s * (W + .095), belt(zm) + .085, zm - .046), (.15, .10, .01), .004, col=(.6, .62, .65), rm=(.02, 1)); M.box((s * (W + .01), belt(zm) + .045, zm + .01), (.10, .03, .05), .008, col=(.02, .02, .02))
    pf = sp['gc'] + (.28 if name == 'berline' else .25); pr_ = sp['gc'] + dict(compacte=.52, berline=.46, suv=.56, fourgon=.40, coupe=.38)[name]
    M.quad((.26, pf - .055, H + .010), (.26, pf + .055, H + .010), (-.26, pf + .055, H + .010), (-.26, pf - .055, H + .010), uv=((0, 1), (0, 0), (1, 0), (1, 1)), mat='plate'); M.quad((-.26, pr_ - .055, -H - .004), (-.26, pr_ + .055, -H - .004), (.26, pr_ + .055, -H - .004), (.26, pr_ - .055, -H - .004), uv=((0, 1), (0, 0), (1, 0), (1, 1)), mat='plate')
    zf, zr = H - sp['fo'], H - sp['fo'] - sp['wb']; M.box((0, sp['gc'] + .02, 0), (W * 1.5, .10, sp['L'] - .5), .02, col=(.015, .015, .016), rm=(.9, 0))
    for zw in (zf, zr): M.tube([(-W + .12, sp['wr'], zw), (W - .12, sp['wr'], zw)], sp['wr'] + .055, 16, col=(.008, .008, .008), rm=(.95, 0))
    if name == 'coupe': M.box((0, top(-1.95) + .085, -2.02), (1.42, .018, .20), .006, mat='carpaint', rm=(.06, 0)); [M.box((s * .52, top(-1.95) + .02, -1.99), (.02, .13, .10), .004, col=(.02, .02, .02)) for s in (-1, 1)]
    if name in ('compacte', 'suv'): M.box((0, top(-H + .36) + .012, -H + .33), (1.05, .022, .17), .008, mat='carpaint', rm=(.06, 0))
    if name in ('compacte', 'berline', 'suv'): M.box((0, max(v for _, v in sp['top']) + .03, -.75), (.03, .06, .13), .012, mat='carpaint', rm=(.06, 0))
def wheel(M, r, w, kind, name):
    m = M[name] = Mesh(); prof = [(r - .10, -w / 2 + .01), (r - .02, -w / 2), (r - .004, -w / 2 + .012), (r, -w / 2 + .03), (r, w / 2 - .03), (r - .004, w / 2 - .012), (r - .02, w / 2), (r - .10, w / 2 - .01)]; P, N, U, I = [], [], [], []; seg = 28; n = len(prof); pr = np.array(prof); tg = np.gradient(pr, axis=0); nn = np.stack([tg[:, 1], -tg[:, 0]], 1); nn /= np.linalg.norm(nn, axis=1, keepdims=True)
    for a in range(seg + 1):
        c, s = math.cos(a / seg * 2 * math.pi), math.sin(a / seg * 2 * math.pi)
        for q in range(n): P.append((pr[q, 1], pr[q, 0] * c, pr[q, 0] * s)); N.append((nn[q, 1], nn[q, 0] * c, nn[q, 0] * s)); U.append((a / seg * 12, q / (n - 1)))
    for a in range(seg):
        for q in range(n - 1): i = a * n + q; I += [i, i + 1, i + n, i + 1, i + n + 1, i + n]
    P = np.array(P); tr = np.array(I).reshape(-1, 3); cr = np.cross(P[tr[:, 1]] - P[tr[:, 0]], P[tr[:, 2]] - P[tr[:, 0]]); fl = (cr * np.array(N)[tr[:, 0]]).sum(1) > 0; tr[fl] = tr[fl][:, [0, 2, 1]]; m.add(P, N, U, tr.ravel(), col=(.022, .022, .023), rm=(.85, 0), mat='tyre')
    rr = r - .095; c0 = [(.62, .63, .64), (.55, .56, .58), (.40, .41, .42), (.045, .046, .05)][kind]; rm = (.22, .95) if kind < 3 else (.25, .7); xo = w / 2 - .035
    m.tube([(-w / 2 + .03, 0, 0), (w / 2 - .012, 0, 0)], rr, 28, cap=False, col=tuple(x * .5 for x in c0), rm=rm); m.tube([(w / 2 - .02, 0, 0), (w / 2 - .006, 0, 0)], rr + .012, 28, cap=False, col=c0, rm=rm)
    m.tube([(-.04, 0, 0), (-.02, 0, 0)], rr * .93, 20, col=(.02, .02, .02), rm=(.9, 0)); m.tube([(.0, 0, 0), (.018, 0, 0)], rr * .80, 24, col=(.33, .33, .34), rm=(.3, 1)); m.box((.012, rr * .55, -rr * .45), (.05, .09, .15), .015, col=((.03, .03, .03) if kind != 3 else (.65, .03, .02)), rm=(.4, 0))
    ns = [5, 10, 6, 7][kind]
    for q in range(ns):
        a = q / ns * 2 * math.pi; R = rotm('x', a); ww = [.075, .030, .11, .036][kind]
        if kind == 3:
            for d in (-.13, .13): m.box((xo - .012, rr * .5 * math.cos(d), rr * .5 * math.sin(d) * .9), (.03, rr * .98, ww * .62), .006, R=R @ rotm('x', d * .8), col=c0, rm=rm)
        else: c = R @ np.array([0, rr * .53, 0]); m.box((xo - .012, c[1], c[2]), (.032, rr * .98, ww), .008, R=R, col=c0, rm=rm)
    m.tube([(xo - .03, 0, 0), (xo + .012, 0, 0)], .055, 14, col=c0, rm=rm)
def main():
    M = {}; info = {}; rt = []; rtm = []
    for name, sp in T.items():
        m = M[name] = Mesh(); emit(m, sp); parts(m, sp, name); A = atlas(name, sp); A.out(name); H = sp['L'] / 2
        G, N, nr, nm, cab = body(sp, True); cov = np.asarray(A.cov); em = np.asarray(A.em); col = np.asarray(A.col); t0 = len(rtm); nS, nk = G.shape[:2]
        for i in range(nS - 1):
            for k in range(nk - 1):
                for sx in (1, -1):
                    q = [G[i, k], G[i, k + 1], G[i + 1, k + 1], G[i + 1, k]]; c = sum(q) / 4; fr = i >= nr + nm - 1; re = i < nr; u = uv_front(c[0], c[1]) if fr and k < 11 else uv_rear(c[0], c[1]) if re and k < 11 else (uv_side(c[2], c[1]) if k < 10 else uv_top(c[2], c[0])); x_, y_ = min(PX - 1, int(u[0] * PX)), min(PX - 1, max(0, int(u[1] * PX))); mt = 1
                    if cov[y_, x_] > 128: mt = 2 if em[y_, x_] < 30 else (3 if em[y_, x_] < 80 or em[y_, x_] > 240 else 4)
                    if k < 2: mt = 5
                    for tri in ((0, 1, 2), (0, 2, 3)):
                        p = [np.array([q[w][0] * sx, q[w][1], q[w][2]]) for w in tri]
                        if np.linalg.norm(np.cross(p[1] - p[0], p[2] - p[0])) > 1e-6: rt.append(np.array(p) * (-1, 1, -1)); rtm.append(mt)
        for zw in (H - sp['fo'], H - sp['fo'] - sp['wb']):  # roues simplifiées
            for sx in (-1, 1):
                for a in range(8):
                    a0, a1 = a * math.pi / 4, (a + 1) * math.pi / 4; X = sx * (sp['W'] - .02); r = sp['wr']; rt.append(np.array([(X, r, zw), (X, r + r * math.cos(a0), zw + r * math.sin(a0)), (X, r + r * math.cos(a1), zw + r * math.sin(a1))]) * (-1, 1, -1)); rtm.append(5)
        info[name] = dict(L=sp['L'], W=sp['W'], H=sp['H'], wb=sp['wb'], fo=sp['fo'], wr=sp['wr'], gc=sp['gc'], rt=[t0, len(rtm) - t0], rim=sp['rim'], tx=sp['W'] - .115)
    for k, (r, w) in enumerate([(.315, .20), (.35, .23), (.35, .22), (.345, .26)]): wheel(M, r, w, k, 'roue%d' % k)
    g = M['gyro'] = Mesh(); g.box((0, .06, 0), (1.05, .09, .26), .03, col=(.02, .02, .025), rm=(.2, 0)); g.box((-.33, .075, 0), (.36, .10, .24), .03, col=(0, 0, 1), rm=(.05, 0), mat='gyro'); g.box((.33, .075, 0), (.36, .10, .24), .03, col=(0, 1, 1), rm=(.05, 0), mat='gyro')
    g = M['taxi'] = Mesh(); g.box((0, .08, 0), (.46, .13, .15), .03, col=(.9, .88, .80), rm=(.3, 0), mat='taxisign')
    for m in M.values(): # l'avant passe vers -Z
        for s in m.S.values(): s['p'] = [p * (-1, 1, -1) for p in s['p']]; s['n'] = [p * (-1, 1, -1) for p in s['n']]
    t = save(M, R0 + '/out/cars/cars'); print(t); np.array(rt, np.float32).tofile(TEX + '/rt_tris.bin'); np.array(rtm, np.uint8).tofile(TEX + '/rt_mats.bin'); json.dump(info, open(TEX + '/cars.json', 'w')); print(info, len(rtm))
main()
