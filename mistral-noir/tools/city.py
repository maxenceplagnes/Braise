"""Générateur de Port-Sauveur. Produit assets/world/{city.json, shell.bin, inst.bin, terrain.bin}.
Repère Godot : x est, y haut, z sud. Chaussée y=0, trottoir y=0.15, mer y=-2.2."""
import numpy as np, json, os, math, random
OUT = os.path.join(os.path.dirname(os.path.abspath(__file__)), '..', 'assets', 'world')
rnd = random.Random(1789)
SW = 3.6            # trottoir
SEA = -2.2
# (position, largeur chaussée, voies)
XS = [(-640, 14, 2), (-540, 12, 2), (-430, 14, 2), (-330, 22, 4), (-250, 12, 2), (-170, 12, 2), (-90, 13, 2), (-20, 24, 4), (50, 13, 2), (115, 12, 2), (180, 22, 4), (260, 12, 2), (345, 12, 2), (430, 12, 2), (520, 14, 2)]
ZS = [(-620, 14, 2), (-530, 12, 2), (-440, 14, 2), (-350, 22, 4), (-270, 12, 2), (-190, 14, 2), (-110, 12, 2), (-35, 22, 4), (40, 12, 2), (115, 12, 2), (190, 12, 2), (260, 24, 4)]
XN = ["Rue des Docks", "Rue de la Joliette", "Rue de l'Arsenal", "Boulevard de la République", "Rue des Accoules", "Rue du Panier", "Quai de Rive-Neuve", "La Canebière", "Quai des Belges", "Rue Paradis", "Avenue du Prado", "Rue Saint-Ferréol", "Rue des Oliviers", "Rue du Roucas", "Boulevard du Levant"]
ZN = ["Boulevard du Nord", "Rue Longue", "Rue de Lyon", "Boulevard Longchamp", "Rue Consolat", "Cours Julien", "Rue d'Aubagne", "Quai du Port", "Rue Sainte", "Rue des Catalans", "Rue du Pharo", "Corniche Kennedy"]
ZN[11] = "Corniche du Large"
STY = {  # hauteur étage, rez-de-chaussée, travée, fen. largeur, hauteur, allège
    0: (3.3, 4.3, 2.9, 1.25, 2.15, 0.45), 1: (2.8, 3.4, 3.6, 2.4, 1.5, 0.9), 2: (3.7, 5.2, 1.6, 1.5, 3.35, 0.2),
    3: (3.4, 4.6, 3.0, 2.86, 1.75, 0.95), 4: (6.0, 6.0, 6.0, 4.2, 1.3, 4.2), 5: (3.1, 4.0, 2.7, 1.1, 1.9, 0.65), 6: (3.0, 3.2, 3.6, 1.6, 1.5, 0.85)}
nx, nz = len(XS), len(ZS)
def edge_v(i, j):   # rue N-S x=i entre z=j et j+1
    x, z0, z1 = XS[i][0], ZS[j][0], ZS[j + 1][0]
    if x == -20 and z0 >= -35: return False
    if x in (-540, -430) and z0 >= -35: return False
    if x == -640 and z0 >= -35: return False
    if x == -540 and -350 <= z0 < -110: return False
    if x == 260 and z0 in (-190, -110): return False
    if x == 430 and z0 < -350: return False
    return True
def edge_h(i, j):   # rue E-O z=j entre x=i et i+1
    x0, x1, z = XS[i][0], XS[i + 1][0], ZS[j][0]
    if z in (40, 115, 190) and -90 <= x0 < 50: return False
    if z >= 40 and x0 < -330: return False
    if z == -110 and x0 in (180, 260): return False
    if z == -530 and x0 in (345, 430): return False
    if z == -270 and x0 in (-540,): return False
    return True
V = {(i, j) for i in range(nx) for j in range(nz - 1) if edge_v(i, j)}
H = {(i, j) for i in range(nx - 1) for j in range(nz) if edge_h(i, j)}
nodes, segs = {}, []
def node(i, j):
    if (i, j) not in nodes: nodes[(i, j)] = dict(id=len(nodes), x=XS[i][0], z=ZS[j][0], hx=XS[i][1] / 2, hz=ZS[j][1] / 2, y=0.0)
    return nodes[(i, j)]['id']
for (i, j) in sorted(V): segs.append(dict(a=node(i, j), b=node(i, j + 1), w=XS[i][1], lanes=XS[i][2], name=XN[i], kind='v'))
for (i, j) in sorted(H): segs.append(dict(a=node(i, j), b=node(i + 1, j), w=ZS[j][1], lanes=ZS[j][2], name=ZN[j], kind='h'))
bridge = [s for s in segs if s['kind'] == 'h' and s['name'] == ZN[11] and sorted([s['a'], s['b']]) in ([node(6, 11), node(7, 11)], [node(7, 11), node(8, 11)]) ]
# ---------- blocs = composantes de cellules non séparées par une rue ----------
par = {(i, j): (i, j) for i in range(nx - 1) for j in range(nz - 1)}
def find(c):
    while par[c] != c: c = par[c]
    return c
for i in range(nx - 1):
    for j in range(nz - 1):
        if i + 1 < nx - 1 and (i + 1, j) not in V: par[find((i + 1, j))] = find((i, j))
        if j + 1 < nz - 1 and (i, j + 1) not in H: par[find((i, j + 1))] = find((i, j))
cells = {}
for c in par: cells.setdefault(find(c), []).append(c)
blocks = []
for k, cs in sorted(cells.items()):
    i0, i1 = min(c[0] for c in cs), max(c[0] for c in cs) + 1; j0, j1 = min(c[1] for c in cs), max(c[1] for c in cs) + 1
    assert len(cs) == (i1 - i0) * (j1 - j0), (k, cs)
    blocks.append(dict(x0=XS[i0][0] + XS[i0][1] / 2, x1=XS[i1][0] - XS[i1][1] / 2, z0=ZS[j0][0] + ZS[j0][1] / 2, z1=ZS[j1][0] - ZS[j1][1] / 2, i0=i0, i1=i1, j0=j0, j1=j1))
# ---------- sorties ----------
class Shell:
    def __init__(s): s.v = []; s.n = []; s.uv = []; s.uv2 = []; s.c = []; s.k = []; s.idx = []
    def quad(s, p, n, uv, uv2, col, cus):
        b = len(s.v); s.v += p; s.n += [n] * 4; s.uv += uv; s.uv2 += [uv2] * 4; s.c += [col] * 4; s.k += [cus] * 4; s.idx += [b, b + 1, b + 2, b, b + 2, b + 3]
    def pack(s):
        if not s.v: return b'', 0, 0
        a = np.hstack([np.array(s.v, np.float32), np.array(s.n, np.float32), np.array(s.uv, np.float32), np.array(s.uv2, np.float32), np.array(s.c, np.float32), np.array(s.k, np.float32), np.zeros((len(s.v), 2), np.float32)])
        return a.tobytes() + np.array(s.idx, np.int32).tobytes(), len(s.v), len(s.idx)
inst = {}          # (bloc, module) -> liste de 20 floats
def put(b, mod, x, y, z, yaw=0.0, sx=1, sy=1, sz=1, col=(1, 1, 1, 1), cus=(0, 0, 0, 0)):
    c, s = math.cos(yaw), math.sin(yaw)
    inst.setdefault((b, mod), []).append([c * sx, 0, s * sz, x, 0, sy, 0, y, -s * sx, 0, c * sz, z, *col, *cus])
buildings, colliders, lamps, signs, cafes, parked, neons = [], [], [], [], [], [], []
PLASTER = [(0.86, 0.72, 0.52), (0.88, 0.62, 0.42), (0.90, 0.80, 0.62), (0.80, 0.52, 0.38), (0.92, 0.86, 0.74), (0.85, 0.66, 0.55), (0.78, 0.70, 0.58), (0.93, 0.76, 0.48), (0.74, 0.60, 0.50)]
STONE = [(0.84, 0.79, 0.69), (0.80, 0.75, 0.66), (0.87, 0.83, 0.75), (0.76, 0.71, 0.63)]
CONC = [(0.72, 0.71, 0.69), (0.78, 0.76, 0.72), (0.66, 0.66, 0.66), (0.82, 0.78, 0.70)]
SHUT = [(0.36, 0.45, 0.40), (0.42, 0.50, 0.56), (0.55, 0.30, 0.22), (0.62, 0.62, 0.58), (0.28, 0.38, 0.48), (0.50, 0.44, 0.34), (0.70, 0.68, 0.60)]
NSIGN = 48
def wall(sh, bi, p0, d, n, w, h, y0, style, tint, seed, flags, floors, shut=(0.5, 0.5, 0.5), mods=True, bid=0, shop=False):
    """p0 : coin gauche vu de l'extérieur ; d : direction ; n : normale. flags: 1=fenêtres 2=boutique 4=porte"""
    fh, gh, bay, ww, wh, sill = STY[style]
    nb = max(1, int(round(w / bay))); bw = w / nb
    x0, z0 = p0; x1, z1 = x0 + d[0] * w, z0 + d[1] * w
    cus = (seed, nb, flags, floors)
    sh.quad([(x0, y0, z0), (x0, y0 + h, z0), (x1, y0 + h, z1), (x1, y0, z1)], (n[0], 0, n[1]), [(0, 0), (0, h), (w, h), (w, 0)], (w, h), (*tint, style / 16.0), cus)
    if not mods or not (flags & 1): return
    yaw = math.atan2(n[0], n[1]); r = random.Random(int(seed * 1e6) + 7)
    def at(u, out): return x0 + d[0] * u + n[0] * out, z0 + d[1] * u + n[1] * out
    sc = (*shut, 1)
    for f in range(1, floors):
        yb = y0 + gh + (f - 1) * fh
        if style in (0, 5, 6):
            full = style == 0 and f in (1, floors - 1) and floors > 4
            if full:
                X, Z = at(w / 2, 0.0); put(bi, 'balcony', X, yb, Z, yaw, w - 0.7, 1, 1)
            for b in range(nb):
                u = (b + 0.5) * bw; X, Z = at(u, 0.0)
                if style in (5, 6) or (style == 0 and not full and r.random() < .55):
                    st = r.random()
                    if style != 0 or r.random() < .9: put(bi, 'shutter', X, yb + sill, Z, yaw, ww, wh, 1, sc, (0 if st < .82 else 1, r.random(), 0, 0))
                if style == 0 and not full: put(bi, 'railing', X, yb + sill, Z, yaw, ww + .1, 1, 1)
                elif style == 5 and r.random() < .13: put(bi, 'balcony', X, yb, Z, yaw, 1.9, 1, .8)
                if not full: put(bi, 'sill', X, yb + sill, Z, yaw, ww + .3, 1, 1)
                if style in (5, 0): put(bi, 'lintel', X, yb + sill + wh, Z, yaw, ww + .35, 1, 1, (*tint, 1))
                if style == 5 and r.random() < .10: X, Z = at(u + bw * .5, 0.0); put(bi, 'ac', X, yb + 1.7, Z, yaw)
                if style == 5 and r.random() < .07: put(bi, 'laundry', *(lambda q: (q[0], yb + sill - .1, q[1]))(at(u, .35)), yaw, 1, 1, 1, (1, 1, 1, 1), (r.random(), r.random(), 0, 0))
        elif style == 1:
            for b in range(nb):
                u = (b + 0.5) * bw; X, Z = at(u, 0.0)
                if (b + bid) % 3 != 2: put(bi, 'loggia', X, yb, Z, yaw, bw * .97, 1, 1, sc)
                if r.random() < .12: X, Z = at(u + bw * .42, 0.0); put(bi, 'ac', X, yb + 1.2, Z, yaw)
        elif style == 3 and f % 1 == 0:
            X, Z = at(w / 2, 0.0); put(bi, 'fin', X, yb + sill + wh + .1, Z, yaw, w, 1, 1)
    if shop:
        k = 0; u = 0.5
        while u < w - 3.2:
            sw = min(w - 1.0 - u, r.choice([4.2, 5.4, 6.6])); 
            if sw < 3.0: break
            X, Z = at(u + sw / 2, 0.0); sid = r.randrange(NSIGN)
            put(bi, 'sign', X, y0 + 3.15, Z, yaw, sw * .92, 1, 1, (1, 1, 1, 1), (sid, r.random(), 0, 0)); signs.append([X + n[0], y0 + 3.0, Z + n[1], sid])
            if r.random() < .5: put(bi, 'awning', X, y0 + 2.95, Z, yaw, sw * .92, 1, r.uniform(.9, 1.5), (*r.choice([(.55, .10, .08), (.10, .25, .20), (.12, .18, .34), (.75, .62, .40), (.65, .65, .62), (.35, .10, .15)]), 1), (r.random() < .5, 0, 0, 0))
            if r.random() < .22 and sid % 3 == 0: neons.append([X + n[0] * .5, y0 + 3.9, Z + n[1] * .5, r.random()])
            u += sw + .4; k += 1
def box_trim(sh, x0, z0, x1, z1, y0, y1, tint, seed):
    """corniche ou bandeau autour d'un rectangle"""
    c = (*tint, 15 / 16.0); k = (seed, 1, 0, 1)
    sh.quad([(x0, y0, z1), (x0, y1, z1), (x1, y1, z1), (x1, y0, z1)], (0, 0, 1), [(0, y0), (0, y1), (x1 - x0, y1), (x1 - x0, y0)], (x1 - x0, 1), c, k)
    sh.quad([(x1, y0, z0), (x1, y1, z0), (x0, y1, z0), (x0, y0, z0)], (0, 0, -1), [(0, y0), (0, y1), (x1 - x0, y1), (x1 - x0, y0)], (x1 - x0, 1), c, k)
    sh.quad([(x1, y0, z1), (x1, y1, z1), (x1, y1, z0), (x1, y0, z0)], (1, 0, 0), [(0, y0), (0, y1), (z1 - z0, y1), (z1 - z0, y0)], (z1 - z0, 1), c, k)
    sh.quad([(x0, y0, z0), (x0, y1, z0), (x0, y1, z1), (x0, y0, z1)], (-1, 0, 0), [(0, y0), (0, y1), (z1 - z0, y1), (z1 - z0, y0)], (z1 - z0, 1), c, k)
    sh.quad([(x0, y1, z1), (x0, y1, z0), (x1, y1, z0), (x1, y1, z1)], (0, 1, 0), [(x0, z1), (x0, z0), (x1, z0), (x1, z1)], (1, 1), c, k)
    sh.quad([(x0, y0, z0), (x0, y0, z1), (x1, y0, z1), (x1, y0, z0)], (0, -1, 0), [(x0, z0), (x0, z1), (x1, z1), (x1, z0)], (1, 1), c, k)
def roof(sh, bi, x0, z0, x1, z1, y, kind, tint, seed, r):
    if kind == 'tile':
        ov = .45; X0, X1, Z0, Z1 = x0 - ov, x1 + ov, z0 - ov, z1 + ov; col = (0.72, 0.40, 0.27, 14 / 16.0); k = (seed, 1, 0, 1)
        if X1 - X0 >= Z1 - Z0:
            m = (Z0 + Z1) / 2; hh = (Z1 - Z0) / 2 * .36; nl = math.hypot(hh, (Z1 - Z0) / 2)
            for (za, sg) in ((Z1, 1), (Z0, -1)):
                p = [(X0, y, za), (X0, y + hh, m), (X1, y + hh, m), (X1, y, za)]; uv = [(X0, 0), (X0, nl), (X1, nl), (X1, 0)]
                if sg < 0: p = [p[3], p[2], p[1], p[0]]; uv = [uv[3], uv[2], uv[1], uv[0]]
                sh.quad(p, (0, (Z1 - Z0) / 2 / nl, sg * hh / nl), uv, (1, 1), col, k)
            for xa, sg in ((x0, -1), (x1, 1)):
                p = [(xa, y, z0), (xa, y + hh * .95, m), (xa, y + hh * .95, m), (xa, y, z1)]
                if sg > 0: p = p[::-1]
                sh.quad(p, (sg, 0, 0), [(0, 0), (1, 1), (1, 1), (2, 0)], (1, 1), (*tint, 15 / 16.0), k)
        else:
            m = (X0 + X1) / 2; hh = (X1 - X0) / 2 * .36; nl = math.hypot(hh, (X1 - X0) / 2)
            for (xa, sg) in ((X1, 1), (X0, -1)):
                p = [(xa, y, Z1), (m, y + hh, Z1), (m, y + hh, Z0), (xa, y, Z0)]; uv = [(Z1, 0), (Z1, nl), (Z0, nl), (Z0, 0)]
                if sg < 0: p = p[::-1]; uv = uv[::-1]
                sh.quad(p, (sg * hh / nl, (X1 - X0) / 2 / nl, 0), uv, (1, 1), col, k)
            for za, sg in ((z0, -1), (z1, 1)):
                p = [(x1, y, za), (m, y + hh * .95, za), (m, y + hh * .95, za), (x0, y, za)]
                if sg > 0: p = p[::-1]
                sh.quad(p, (0, 0, sg), [(0, 0), (1, 1), (1, 1), (2, 0)], (1, 1), (*tint, 15 / 16.0), k)
        for _ in range(r.randint(1, 2)): put(bi, 'chimney', r.uniform(x0 + 1, x1 - 1), y + hh * .45, r.uniform(z0 + 2, z1 - 2), 0, 1, 1, 1, (*tint, 1))
        if r.random() < .6: put(bi, 'antenna', (x0 + x1) / 2 + r.uniform(-2, 2), y + hh * .8, (z0 + z1) / 2, r.uniform(0, 6))
    else:
        col = (0.55, 0.54, 0.52, 13 / 16.0); k = (seed, 1, 0, 1)
        sh.quad([(x0, y, z1), (x0, y, z0), (x1, y, z0), (x1, y, z1)], (0, 1, 0), [(x0, z1), (x0, z0), (x1, z0), (x1, z1)], (1, 1), col, k)
        t = .25; ph = .9
        for (a, b, c_, d) in ((x0, z0, x1, z0 + t), (x0, z1 - t, x1, z1), (x0, z0, x0 + t, z1), (x1 - t, z0, x1, z1)): box_trim(sh, a, b, c_, d, y, y + ph, tint, seed)
        A = (x1 - x0) * (z1 - z0)
        for _ in range(min(6, int(A / 110) + 1)): put(bi, 'hvac', r.uniform(x0 + 2.5, x1 - 2.5), y, r.uniform(z0 + 2.5, z1 - 2.5), r.choice([0, 1.5708]), r.uniform(.8, 1.4), r.uniform(.8, 1.3), 1)
        if r.random() < .5: put(bi, 'antenna', r.uniform(x0 + 2, x1 - 2), y, r.uniform(z0 + 2, z1 - 2), r.uniform(0, 6), 1.3, 1.6, 1.3)
def building(sh, bi, x0, z0, x1, z1, style, floors, r, front=(1, 1, 1, 1), shop=False, roofk=None, tint=None, y0=0.15, topfac=None):
    """front = exposition (sud, nord, est, ouest) : 2 rue, 1 fenêtres simples, 0 mur aveugle"""
    fh, gh = STY[style][:2]; h = gh + (floors - 1) * fh + (.35 if style != 2 else 1.2); seed = r.random(); bid = len(buildings)
    if tint is None: tint = r.choice(PLASTER if style in (5, 6) else STONE if style == 0 else CONC)
    if style == 2: tint = r.choice([(.10, .16, .20), (.16, .20, .24), (.08, .12, .18), (.20, .22, .22), (.12, .19, .19)])
    j = lambda v: max(0, min(1, v + r.uniform(-.03, .03))); tint = tuple(j(c) for c in tint); shut = r.choice(SHUT)
    W, D = x1 - x0, z1 - z0
    for q, (p0, d, n, w) in enumerate((((x0, z1), (1, 0), (0, 1), W), ((x1, z0), (-1, 0), (0, -1), W), ((x1, z1), (0, -1), (1, 0), D), ((x0, z0), (0, 1), (-1, 0), D))):
        fl = 0
        if front[q]: fl = 1 | (2 if (front[q] == 2 and shop) else 0) | (4 if front[q] == 2 else 0)
        wall(sh, bi, p0, d, n, w, h, y0, style, tint, (seed + q * .137) % 1, fl, floors, shut, front[q] > 0, bid, shop and front[q] == 2)
    if style in (0, 5):
        lt = tuple(min(1, c * 1.06 + .03) for c in tint)
        box_trim(sh, x0 - .16, z0 - .16, x1 + .16, z1 + .16, y0 + gh - .22, y0 + gh + .02, lt, seed)
        box_trim(sh, x0 - .38, z0 - .38, x1 + .38, z1 + .38, y0 + h - .45, y0 + h, lt, seed)
        if style == 0: box_trim(sh, x0 - .24, z0 - .24, x1 + .24, z1 + .24, y0 + h - .72, y0 + h - .45, lt, seed)
    roof(sh, bi, x0, z0, x1, z1, y0 + h, roofk or ('tile' if style in (5, 6) or (style == 0 and r.random() < .55) else 'flat'), tint, seed, r)
    buildings.append([x0, z0, x1, z1, y0 + h, style, *tint, seed, floors])
    colliders.append([bi, (x0 + x1) / 2, (y0 + h) / 2, (z0 + z1) / 2, W, y0 + h, D])
    return y0 + h
def split(L, r, lo=11, hi=19):
    out = []; rem = L
    while rem > hi: w = r.uniform(lo, min(hi, rem - lo) if rem - lo > lo else hi); out.append(w); rem -= w
    if rem < lo * .75 and out: out[-1] += rem
    else: out.append(rem)
    return out
def perimeter(sh, bi, b, r, style_f, floors_f, depth=12.5, shop_p=.8):
    x0, x1, z0, z1 = b['x0'] + SW, b['x1'] - SW, b['z0'] + SW, b['z1'] - SW; dx = min(depth, (x1 - x0) / 2 - .01); dz = min(depth, (z1 - z0) / 2 - .01)
    prev = 0
    for (za, zb, sth) in ((z1 - dz, z1, True), (z0, z0 + dz, False)):
        x = x0; L = split(x1 - x0, r)
        for q, w in enumerate(L):
            f = (2 if sth else 1, 1 if sth else 2, 2 if q == len(L) - 1 else 0, 2 if q == 0 else 0); st = style_f(r)
            building(sh, bi, x, za, x + w, zb, st, floors_f(r, st), r, f, r.random() < shop_p); x += w
    for (xa, xb, est) in ((x1 - dx, x1, True), (x0, x0 + dx, False)):
        z = z0 + dz; zz = z1 - dz
        if zz - z < 8: continue
        for w in split(zz - z, r):
            st = style_f(r); building(sh, bi, xa, z, xb, z + w, st, floors_f(r, st), r, (0, 0, 2 if est else 1, 1 if est else 2), r.random() < shop_p); z += w
    # cour
    cx, cz = (x0 + x1) / 2, (z0 + z1) / 2
    if x1 - x0 > 2 * dx + 9 and z1 - z0 > 2 * dz + 9:
        for _ in range(r.randint(1, 3)): put(bi, 'tree_plane', cx + r.uniform(-6, 6), .15, cz + r.uniform(-6, 6), r.uniform(0, 6), .7, .7, .7)
def district(b):
    cx, cz = (b['x0'] + b['x1']) / 2, (b['z0'] + b['z1']) / 2
    if b['x0'] > -90 and b['x1'] < 50 and b['z0'] > -35: return 'bassin'
    if cx < -330 and cz > -35: return 'docks'
    if cx < -330: return 'affaires'
    if 180 < cx < 345 and -190 < cz < -35: return 'parc'
    if -170 < cx < -90 and -190 < cz < -110: return 'place'
    if 115 < cx < 180 and -350 < cz < -270: return 'police'
    if cx > 260 and cz < -350: return 'cites'
    if cx > 260 and cz > -35: return 'villas'
    if cz > -35 and cx < -90: return 'panier'
    return 'centre'
shells, meta = [], []
for bi, b in enumerate(blocks):
    sh = Shell(); D = district(b); b['d'] = D; r = random.Random(bi * 7919 + 13)
    bx0, bx1, bz0, bz1 = b['x0'] + SW, b['x1'] - SW, b['z0'] + SW, b['z1'] - SW
    near_port = -190 < bx0 < 120 and bz1 > -130
    if D == 'centre':
        if near_port: perimeter(sh, bi, b, r, lambda r: r.choice([5, 5, 0]), lambda r, s: r.randint(4, 6))
        else: perimeter(sh, bi, b, r, lambda r: r.choice([0, 0, 0, 5]) if bx1 < 260 else r.choice([5, 1, 5, 0]), lambda r, s: r.randint(5, 7) if s == 0 else r.randint(4, 6))
    elif D == 'panier': perimeter(sh, bi, b, r, lambda r: 5, lambda r, s: r.randint(3, 6), 11, .55)
    elif D == 'villas':
        x = bx0 + 3
        while x < bx1 - 14:
            z = bz0 + 3
            while z < bz1 - 13:
                w, d = r.uniform(10, 14), r.uniform(9, 12); building(sh, bi, x, z, min(x + w, bx1 - 2), min(z + d, bz1 - 2), 6, r.randint(2, 3), r, (1, 1, 1, 1), tint=r.choice([(.92, .89, .82), (.90, .80, .64), (.86, .70, .54)]))
                for _ in range(3): put(bi, r.choice(['tree_pine', 'tree_palm', 'bush', 'bush']), x + r.uniform(-2, 16), .15, z + d + r.uniform(1.5, 5), r.uniform(0, 6), *([r.uniform(.6, .9)] * 3))
                z += d + 7
            x += 21
    elif D == 'affaires':
        # tours sur dalle
        w, d = bx1 - bx0, bz1 - bz0; nxs = max(1, int(w // 42)); nzs = max(1, int(d // 42))
        for a in range(nxs):
            for c in range(nzs):
                X0 = bx0 + a * w / nxs + 4; X1 = bx0 + (a + 1) * w / nxs - 4; Z0 = bz0 + c * d / nzs + 4; Z1 = bz0 + (c + 1) * d / nzs - 4
                hf = 1 - min(1, math.hypot((X0 + X1) / 2 + 440, (Z0 + Z1) / 2 + 300) / 300)
                fl = int(6 + 34 * hf ** 1.4 * r.uniform(.6, 1.15)); st = 2 if fl > 13 or r.random() < .45 else 3
                if fl > 16:
                    building(sh, bi, X0, Z0, X1, Z1, 3 if r.random() < .5 else 2, r.randint(2, 3), r, (2, 2, 2, 2), True, 'flat'); q = r.uniform(3, 6); yb = .15 + 5 + 2 * 3.6
                    building(sh, bi, X0 + q, Z0 + q, X1 - q, Z1 - q, 2, fl, r, (1, 1, 1, 1), False, 'flat')
                else: building(sh, bi, X0, Z0, X1, Z1, st, max(4, fl), r, (2, 2, 2, 2), r.random() < .6, 'flat')
        for x in np.arange(bx0 + 1, bx1, 13): 
            for z in (bz0 + .6, bz1 - .6): put(bi, 'tree_plane', x, .15, z, r.uniform(0, 6), .62, .62, .62)
    elif D == 'cites':
        z = bz0 + 8
        while z < bz1 - 16:
            building(sh, bi, bx0 + 6, z, bx1 - 6, z + 12, 1, r.randint(9, 14), r, (1, 1, 1, 1), False, 'flat', r.choice([(.80, .76, .68), (.74, .74, .72), (.82, .70, .58)])); z += 42
            for _ in range(10): put(bi, r.choice(['tree_pine', 'tree_plane', 'bush']), r.uniform(bx0, bx1), .15, z - r.uniform(6, 26), r.uniform(0, 6), *([r.uniform(.6, 1)] * 3))
    elif D == 'police':
        building(sh, bi, bx0 + 5, bz0 + 4, bx1 - 5, bz1 - 16, 3, 5, r, (2, 1, 1, 1), False, 'flat', (.70, .70, .72))
    elif D == 'docks':
        y = 0.0
        for q in range(4):       # hangars le long du quai du Port
            X0 = bx0 + 8 + q * 74; building(sh, bi, X0, bz0 + 8, X0 + 58, bz0 + 44, 4, 2, r, (2, 1, 1, 1), False, 'flat', r.choice([(.55, .30, .24), (.45, .50, .54), (.62, .58, .50), (.40, .36, .34)]), .02)
        for a in range(9):        # conteneurs
            for c in range(7):
                X = bx0 + 34 + a * 27; Z = bz0 + 78 + c * 21
                if a == 4 or r.random() < .10: continue
                for lx in range(2):
                    hgt = r.randint(1, 4)
                    for k in range(hgt):
                        for lz in range(2):
                            put(bi, 'container', X + lx * 12.6 - 6.3, .02 + k * 2.6, Z + lz * 2.6, r.choice([0, math.pi]), 1, 1, 1, (*r.choice([(.55, .12, .08), (.08, .22, .42), (.70, .36, .08), (.10, .34, .24), (.50, .50, .48), (.62, .58, .12), (.30, .32, .36), (.60, .60, .58)]), 1), (r.random(), r.random(), 0, 0))
                    colliders.append([bi, X + lx * 12.6 - 6.3, hgt * 1.3, Z + 1.3, 12.2, hgt * 2.6, 5.1])
        for q in range(3): put(bi, 'crane', bx0 + 60 + q * 88, .02, 268, 0)
        for q in range(3): colliders.append([bi, bx0 + 60 + q * 88 - 9, 6, 268, 1.6, 12, 16]); colliders.append([bi, bx0 + 60 + q * 88 + 9, 6, 268, 1.6, 12, 16])
        for a in range(5):
            for c in range(3): lamps.append([bx0 + 20 + a * 62, 18.0, bz0 + 62 + c * 74, 1]); put(bi, 'mast', bx0 + 20 + a * 62, 0, bz0 + 62 + c * 74)
    elif D == 'parc':
        for _ in range(90):
            x, z = r.uniform(bx0 + 2, bx1 - 2), r.uniform(bz0 + 2, bz1 - 2)
            if abs(x - (bx0 + bx1) / 2) < 7 or abs(z - (bz0 + bz1) / 2) < 7: continue
            put(bi, r.choice(['tree_plane', 'tree_plane', 'tree_pine', 'tree_palm', 'bush', 'bush']), x, .15, z, r.uniform(0, 6), *([r.uniform(.7, 1.15)] * 3))
        put(bi, 'fountain', (bx0 + bx1) / 2, .15, (bz0 + bz1) / 2)
        for q in range(12): put(bi, 'bench', bx0 + 12 + q * 11, .15, (bz0 + bz1) / 2 - 5, 0)
    elif D == 'place':
        cx, cz = (bx0 + bx1) / 2, (bz0 + bz1) / 2; put(bi, 'fountain', cx, .15, cz); cafes.append([cx, cz + 17, 0])
        building(sh, bi, bx0, bz0, bx1, bz0 + 12, 5, 5, r, (2, 2, 2, 2), True, 'tile')
        for a in range(6):
            for s_ in (-1, 1): put(bi, 'tree_plane', cx + (a - 2.5) * 9, .15, cz + 4 + s_ * 15, r.uniform(0, 6), .9, .9, .9)
    if D not in ('bassin', 'docks'): colliders.append([bi, (b['x0'] + b['x1']) / 2, .0, (b['z0'] + b['z1']) / 2, b['x1'] - b['x0'], .3, b['z1'] - b['z0']])
    shells.append(sh.pack())
# ---------- mobilier le long des rues ----------
NL = {n['id']: n for n in nodes.values()}
def near_block(x, z):
    for bi, b in enumerate(blocks):
        if b['x0'] - 1 <= x <= b['x1'] + 1 and b['z0'] - 1 <= z <= b['z1'] + 1: return bi
    return 0
deg = {}
for s in segs: deg[s['a']] = deg.get(s['a'], 0) + 1; deg[s['b']] = deg.get(s['b'], 0) + 1
for si, s in enumerate(segs):
    A, B = NL[s['a']], NL[s['b']]; hor = s['kind'] == 'h'; w = s['w']; r = random.Random(si * 31 + 5)
    a0 = (A['x'] + A['hx'] if hor else A['z'] + A['hz']); a1 = (B['x'] - B['hx'] if hor else B['z'] - B['hz']); L = a1 - a0
    s['p0'], s['p1'] = a0, a1; s['c'] = A['z'] if hor else A['x']; isb = s in bridge; s['bridge'] = isb
    for side in (-1, 1):
        off = s['c'] + side * (w / 2 + .55); yaw = (0 if side < 0 else math.pi) if hor else (math.pi / 2 if side < 0 else -math.pi / 2)
        P = lambda t, o=off: (t, o) if hor else (o, t)
        blk = near_block(*P((a0 + a1) / 2, s['c'] + side * (w / 2 + 2)))
        dd = blocks[blk]['d']; water = dd == 'bassin'
        n = max(1, int(round(L / 27)))
        for q in range(n):
            t = a0 + (q + (.25 if side < 0 else .75)) * L / n; x, z = P(t); kind = 0 if dd not in ('affaires', 'docks', 'cites') else 1
            put(blk, 'lamp_old' if kind == 0 else 'lamp_mod', x, .15 if not isb else 0, z, yaw); lamps.append([x + math.sin(yaw) * (.0 if kind == 0 else 1.7), 5.2 if kind == 0 else 8.4, z + math.cos(yaw) * (.0 if kind == 0 else 1.7), 0 if kind == 0 else 2])
            colliders.append([blk, x, 2, z, .22, 4, .22])
        if s['lanes'] == 4 and not isb:
            sp = 'tree_palm' if (hor and s['c'] in (260, -35)) else 'tree_plane'
            for q in range(int(L / 11)):
                t = a0 + 5 + q * 11
                if min(abs(t - (a0 + (k + (.25 if side < 0 else .75)) * L / n)) for k in range(n)) < 2: continue
                x, z = P(t, s['c'] + side * (w / 2 + 1.1)); put(blk, sp, x, .15, z, r.uniform(0, 6), *([r.uniform(.8, 1.05)] * 3)); colliders.append([blk, x, 2, z, .4, 4, .4])
        for q in range(int(L / 24)):
            t = r.uniform(a0 + 4, a1 - 4); x, z = P(t, s['c'] + side * (w / 2 + .9)); it = r.choice(['bin', 'bench', 'bollards', 'bin', 'box', 'meter'])
            put(blk, it, x, .15, z, yaw)
        # voitures garées
        if s['lanes'] == 2 and w >= 12 and not isb and not water:
            t = a0 + 9
            while t < a1 - 9:
                if r.random() < .62: x, z = P(t, s['c'] + side * (w / 2 - 1.12)); parked.append([x, z, (math.pi / 2 if side < 0 else -math.pi / 2) if hor else (math.pi if side < 0 else 0), r.random()])
                t += r.uniform(5.6, 7.0)
        # cafés
        if dd in ('centre', 'panier') and r.random() < (.75 if s['name'] in (XN[6], XN[8], ZN[7]) else .10): cafes.append([*P((a0 + a1) / 2 + r.uniform(-10, 10), s['c'] + side * (w / 2 + 1.9)), yaw])
for c in cafes:
    bi = near_block(c[0], c[1]); r = random.Random(int(c[0] * 13 + c[1]))
    for a in range(5):
        x, z = c[0] + math.cos(c[2]) * (a - 2) * 2.3, c[1] - math.sin(c[2]) * (a - 2) * 2.3
        put(bi, 'cafe', x, .15, z, c[2] + r.uniform(-.3, .3)); 
        if a % 2 == 0: put(bi, 'parasol', x, .15, z, 0, 1, 1, 1, (*r.choice([(.75, .18, .12), (.85, .80, .68), (.15, .30, .25)]), 1))
# feux tricolores
tl = []
for n in nodes.values():
    arms = [s for s in segs if n['id'] in (s['a'], s['b'])]
    if len(arms) >= 3 and sum(s['lanes'] == 4 for s in arms) >= 1:
        n['light'] = 1
        for s in arms:
            o = NL[s['b'] if s['a'] == n['id'] else s['a']]; dx, dz = np.sign(o['x'] - n['x']), np.sign(o['z'] - n['z'])
            x = n['x'] + dx * (n['hx'] + 1.0) + dz * (s['w'] / 2 + .8); z = n['z'] + dz * (n['hz'] + 1.0) - dx * (s['w'] / 2 + .8)
            tl.append([x, z, math.atan2(dx, dz), n['id'], int(s['kind'] == 'h')])
    else: n['light'] = 0
# ---------- Vieux-Port : bateaux ----------
bb = [i for i, b in enumerate(blocks) if b['d'] == 'bassin'][0]; r = random.Random(77)
for side in (-1, 1):
    for q in range(21):
        z = -8 + q * 11.2; x = -20 + side * (52 - r.uniform(0, 1.5)); put(bb, 'pontoon', -20 + side * 57, SEA + .55, z + 5.6, 0)
        put(bb, r.choice(['boat_a', 'boat_b', 'boat_b', 'boat_c']), x, SEA, z, side * math.pi / 2 + (math.pi if r.random() < .3 else 0), *([r.uniform(.85, 1.15)] * 3), (*r.choice([(.90, .90, .88), (.88, .88, .86), (.90, .89, .85), (.05, .09, .17), (.80, .77, .68), (.34, .05, .04)]), 1), (r.random(), 0, 0, 0))
    for q in range(8): put(bb, r.choice(['boat_a', 'boat_c']), -20 + side * r.uniform(14, 30), SEA, 10 + q * 27, r.uniform(0, 6), *([r.uniform(.8, 1)] * 3), (*r.choice([(.90, .90, .88), (.90, .89, .86), (.05, .09, .17)]), 1), (r.random(), 0, 0, 0))
# ---------- relief, corniche et phare ----------
def catmull(P, step=6.0):
    P = np.array(P, float); out = []
    for i in range(len(P) - 1):
        p0, p1, p2, p3 = P[max(0, i - 1)], P[i], P[i + 1], P[min(len(P) - 1, i + 2)]; n = max(2, int(np.linalg.norm(p2 - p1) / step))
        for t in np.linspace(0, 1, n, endpoint=False): out.append(.5 * ((2 * p1) + (-p0 + p2) * t + (2 * p0 - 5 * p1 + 4 * p2 - p3) * t * t + (-p0 + 3 * p1 - 3 * p2 + p3) * t ** 3))
    out.append(P[-1]); return np.array(out)
corn = catmull([(520, 0, 260), (560, 0, 262), (640, 2, 285), (720, 6, 330), (800, 11, 345), (880, 17, 318), (950, 23, 345), (1030, 29, 410), (1120, 35, 430), (1200, 40, 395), (1280, 44, 425), (1360, 47, 480), (1430, 48, 500)])
crete = catmull([(1430, 48, 500), (1470, 49, 460), (1450, 52, 380), (1390, 58, 300), (1300, 66, 240), (1240, 74, 150), (1150, 80, 80), (1060, 82, 10), (980, 76, -70), (900, 66, -120), (820, 52, -190), (740, 36, -260), (660, 20, -310), (590, 6, -345), (550, 0, -350), (520, 0, -350)])
roadpts = np.vstack([corn, crete])
TN = 384; TX0, TZ0, TS = -1500.0, -1900.0, 4000.0
gx = TX0 + (np.arange(TN) + .5) * TS / TN; gz = TZ0 + (np.arange(TN) + .5) * TS / TN; GX, GZ = np.meshgrid(gx, gz)
def vnoise(x, z, seed):
    rs = np.random.RandomState(seed); T = rs.rand(256, 256); xi = np.floor(x).astype(int); zi = np.floor(z).astype(int); fx = x - xi; fz = z - zi; fx = fx * fx * (3 - 2 * fx); fz = fz * fz * (3 - 2 * fz)
    g = lambda a, b: T[(zi + b) & 255, (xi + a) & 255]
    return (g(0, 0) * (1 - fx) + g(1, 0) * fx) * (1 - fz) + (g(0, 1) * (1 - fx) + g(1, 1) * fx) * fz
def fbm(x, z, f, o, seed, ridge=False):
    a, s, t = 1, 0, 0
    for k in range(o):
        v = vnoise(x * f, z * f, seed + k); v = 1 - abs(2 * v - 1) if ridge else v; s += a * v; t += a; a *= .5; f *= 2.03
    return s / t
def ss(a, b, x): t = np.clip((x - a) / (b - a), 0, 1); return t * t * (3 - 2 * t)
def height(X, Z):
    coast = 262 + 0 * X
    ce = np.interp(X, [-1500, -700, -640, 520, 600, 720, 800, 880, 950, 1030, 1120, 1200, 1280, 1360, 1440, 1500, 1560, 1700, 2500], [250, 262, 276, 276, 285, 352, 372, 342, 372, 440, 462, 424, 455, 512, 545, 520, 420, 150, -100])
    ce = ce + (fbm(X, Z * 0 + 3, .02, 3, 5) - .5) * 26 * ss(560, 700, X)
    dc = ce - Z       # >0 = terre
    north = ss(-640, -1250, Z); east = ss(560, 900, X); west = ss(-690, -1100, X)
    ridge = fbm(X, Z, .0022, 6, 11, True); soft = fbm(X, Z, .006, 4, 31)
    hN = north * (60 + 330 * ridge ** 1.6); hE = east * (26 + 120 * ridge ** 1.3 * ss(0, 260, dc) + 26 * soft); hW = west * (15 + 160 * ridge ** 1.5) * ss(0, 200, dc)
    h = np.maximum(np.maximum(hN, hE), hW) * ss(-3, 46, dc) + 4 * (soft - .5) * ss(530, 620, X)
    city = (1 - ss(526, 566, X)) * ss(-694, -648, X) * ss(-690, -628, Z); h = h * (1 - city) - .35 * city
    sea = SEA - 1.5 - 14 * ss(0, 90, -dc) + 3 * (soft - .5); h = np.where(dc < 0, np.minimum(sea, h), h); edge = ss(0, 7, dc); h = np.where(dc < 0, sea, h * edge + (SEA - 1.5) * (1 - edge))
    return h
Hm = height(GX, GZ)
# bassin et quai du port
Hm[(GX > -88) & (GX < 48) & (GZ > -22)] = -9; Hm[(GX < -330) & (GX > -660) & (GZ > 285)] = -12
# aplanir sous la route
def carve(H, pts, half=9.0, fall=26.0):
    d2 = np.full(H.shape, 1e9); hy = np.zeros(H.shape)
    for p in pts:
        d = (GX - p[0]) ** 2 + (GZ - p[2]) ** 2; m = d < d2; d2[m] = d[m]; hy[m] = p[1]
    d = np.sqrt(d2); k = 1 - ss(half, fall, d); return H * (1 - k) + (hy - .45) * k
Hm = carve(Hm, roadpts); cap = np.sqrt((GX - 1462) ** 2 + (GZ - 520) ** 2); k = 1 - ss(20, 46, cap); Hm = Hm * (1 - k) + 47.6 * k
bas = np.array([690., -30.]); kk = 1 - ss(26, 70, np.sqrt((GX - bas[0]) ** 2 + (GZ - bas[1]) ** 2)); bh = 96.0; Hm = Hm * (1 - kk) + bh * kk
# déblai : la grille fait 10,4 m, donc chaque nœud d'une maille touchée par la chaussée passe sous elle
def deblai(H, pts, demi=5.2, marge=.45):
    S = np.vstack([pts[:-1] + (pts[1:] - pts[:-1]) * t for t in np.linspace(0, 1, 5)[:-1]]); T = np.vstack([pts[1:] - pts[:-1]] * 4); T = T / np.maximum(np.hypot(T[:, 0], T[:, 2]), 1e-6)[:, None]; ok = np.hypot(T[:, 0], T[:, 2]) > .5
    for o in np.linspace(-demi, demi, 7):
        x, z = S[ok, 0] - T[ok, 2] * o, S[ok, 2] + T[ok, 0] * o; ix, iz = ((x - TX0) / TS * TN - .5).astype(int), ((z - TZ0) / TS * TN - .5).astype(int)
        for i, j in ((0, 0), (1, 0), (0, 1), (1, 1)): np.minimum.at(H, (iz + j, ix + i), S[ok, 1] - marge)
    pres = np.full(H.shape, 1e9)
    for q in pts: pres = np.minimum(pres, (GX - q[0]) ** 2 + (GZ - q[2]) ** 2)
    pres = pres < 75 ** 2 # talus : jamais plus de 50 degrés au-dessus de la route
    for _ in range(9):
        v = H.copy(); v[1:] = np.minimum(v[1:], H[:-1] + 12); v[:-1] = np.minimum(v[:-1], H[1:] + 12); v[:, 1:] = np.minimum(v[:, 1:], H[:, :-1] + 12); v[:, :-1] = np.minimum(v[:, :-1], H[:, 1:] + 12); H = np.where(pres, v, H)
    return H
Hm = deblai(Hm, np.array(crete, float)[12:])
# îles
for (ix, iz, ir, ih) in ((-420, 1250, 210, 46), (260, 1560, 260, 64), (900, 1350, 120, 28)):
    d = np.sqrt(((GX - ix) / 1.7) ** 2 + (GZ - iz) ** 2); m = ss(ir, ir * .2, d); Hm = np.maximum(Hm, SEA - 2 + m * (ih * (.55 + .8 * fbm(GX, GZ, .008, 5, 51, True))))
def hsample(x, z):
    fx = (x - TX0) / TS * TN - .5; fz = (z - TZ0) / TS * TN - .5; ix, iz = int(fx), int(fz); a, c = fx - ix, fz - iz
    return float((Hm[iz, ix] * (1 - a) + Hm[iz, ix + 1] * a) * (1 - c) + (Hm[iz + 1, ix] * (1 - a) + Hm[iz + 1, ix + 1] * a) * c)
# végétation du relief + villas
veg = []; r = random.Random(99); NBV = len(blocks)
for _ in range(9000):
    x, z = r.uniform(530, 1650), r.uniform(-700, 540); h = hsample(x, z)
    if h < 1.5: continue
    if np.min((roadpts[:, 0] - x) ** 2 + (roadpts[:, 2] - z) ** 2) < 120: continue
    if (x - bas[0]) ** 2 + (z - bas[1]) ** 2 < 1000 or (x - 1462) ** 2 + (z - 520) ** 2 < 500: continue
    sl = abs(hsample(x + 5, z) - h) + abs(hsample(x, z + 5) - h)
    if sl > 5.5: continue
    veg.append((r.choice(['tree_pine', 'tree_pine', 'bush', 'bush', 'bush']) if r.random() > .3 else 'rock', x, h - .2, z, r.uniform(0, 6), r.uniform(.7, 1.35)))
for (m, x, y, z, a, s) in veg: put(NBV + int((x - 530) // 190) + 6 * int((z + 700) // 210), m, x, y, z, a, s, s, s)
nchunk = NBV + 6 * 6
villas = []; vs = Shell(); r = random.Random(5)
for q in range(9, len(corn) - 14, 7):
    p, t = corn[q], corn[q + 1] - corn[q - 1]; t = t / np.hypot(t[0], t[2]); n = np.array([t[2], 0, -t[0]])
    x, z = p[0] + n[0] * 22, p[2] + n[2] * 22; h = min(hsample(x, z), hsample(x + 6, z), hsample(x, z + 6), hsample(x - 6, z))
    if r.random() < .8 and abs(h - p[1]) < 14: building(vs, NBV, x - 6, z - 5, x + 6, z + 5, 6, r.randint(2, 3), r, (1, 1, 1, 1), tint=(.92, .89, .82), y0=h)
shells.append(vs.pack())
# route : lampadaires et glissières
for q in range(4, len(roadpts) - 4, 5):
    p, t = roadpts[q], roadpts[q + 1] - roadpts[q - 1]; L = np.hypot(t[0], t[2]); 
    if L < 1e-3: continue
    t = t / L; n = (-t[2], t[0]); 
    if q < len(corn): x, z = p[0] - n[0] * 5.6, p[2] - n[1] * 5.6; yw = math.atan2(n[0], n[1]); put(NBV, 'lamp_mod', x, p[1], z, yw); lamps.append([x + n[0] * 1.7, p[1] + 8.2, z + n[1] * 1.7, 2]); colliders.append([NBV, x, p[1] + 2, z, .25, 4, .25])

# ---------- sol : chaussées, trottoirs, quais, routes de relief ----------
G = Shell(); GQ = []
def gq(p, n, uv, uv2, col, cus): G.quad(p, n, uv, uv2, col, cus)
RO, IN, SI, CU, YA, QW, PR = 0, 1, 2, 3, 4, 5, 6       # route, carrefour, trottoir, bordure, béton, mur de quai, promenade
def flat(x0, z0, x1, z1, y, st, cus=(0, 0, 0, 0)): gq([(x0, y, z1), (x0, y, z0), (x1, y, z0), (x1, y, z1)], (0, 1, 0), [(x0, z1), (x0, z0), (x1, z0), (x1, z1)], (x1 - x0, z1 - z0), (1, 1, 1, st / 16.), cus)
def vert(x0, z0, x1, z1, y0, y1, st):   # mur ; extérieur à gauche de la marche p0->p1 vu de dessus
    L = math.hypot(x1 - x0, z1 - z0); n = ((z1 - z0) / L * -1, 0, (x1 - x0) / L); gq([(x0, y0, z0), (x0, y1, z0), (x1, y1, z1), (x1, y0, z1)], n, [(0, y0), (0, y1), (L, y1), (L, y0)], (L, y1 - y0), (1, 1, 1, st / 16.), (0, 0, 0, 0))
def tri_fan(c, ring, y, st):
    for q in range(0, len(ring) - 1, 2):
        a, b, d = ring[q], ring[q + 1], ring[min(q + 2, len(ring) - 1)]
        gq([(c[0], y, c[1]), (a[0], y, a[1]), (b[0], y, b[1]), (d[0], y, d[1])], (0, 1, 0), [c, a, b, d], (1, 1), (1, 1, 1, st / 16.), (0, 0, 0, 0))
def slab(x0, z0, x1, z1, y, st, rad=4.0, base=0.0):
    ring = []
    for (cx, cz, a0) in ((x1 - rad, z1 - rad, 0), (x0 + rad, z1 - rad, 90), (x0 + rad, z0 + rad, 180), (x1 - rad, z0 + rad, 270)):
        for q in range(7): a = math.radians(a0 + q * 15); ring.append((cx + rad * math.cos(a), cz + rad * math.sin(a)))
    ring.append(ring[0]); tri_fan(((x0 + x1) / 2, (z0 + z1) / 2), ring, y, st)
    for q in range(len(ring) - 1): vert(*ring[q + 1], *ring[q], base, y, CU)
for si, s in enumerate(segs):
    A, B = NL[s['a']], NL[s['b']]; hor = s['kind'] == 'h'; h = s['w'] / 2; L = s['p1'] - s['p0']; cw = (1 if deg[s['a']] > 2 else 0) + (2 if deg[s['b']] > 2 else 0); cus = (s['lanes'], cw, si * .37 % 1, 0); c = s['c']; a0, a1 = s['p0'], s['p1']; col = (1, 1, 1, RO / 16.)
    if hor: gq([(a0, 0, c + h), (a0, 0, c - h), (a1, 0, c - h), (a1, 0, c + h)], (0, 1, 0), [(h, 0), (-h, 0), (-h, L), (h, L)], (s['w'], L), col, cus)
    else: gq([(c - h, 0, a1), (c - h, 0, a0), (c + h, 0, a0), (c + h, 0, a1)], (0, 1, 0), [(h, L), (h, 0), (-h, 0), (-h, L)], (s['w'], L), col, cus)
for n in nodes.values(): flat(n['x'] - n['hx'], n['z'] - n['hz'], n['x'] + n['hx'], n['z'] + n['hz'], 0, IN)
for b in blocks:
    if b['d'] in ('bassin', 'docks'): continue
    slab(b['x0'], b['z0'], b['x1'], b['z1'], .15, SI)
    for (cx, cz) in ((b['x0'], b['z0']), (b['x1'] - 4.2, b['z0']), (b['x1'] - 4.2, b['z1'] - 4.2), (b['x0'], b['z1'] - 4.2)): flat(cx, cz, cx + 4.2, cz + 4.2, 0, IN)
# quais du Vieux-Port, promenade, terminal
PX0, PX1, PZ0 = -83.5, 43.5, -24.0
flat(PX0, PZ0, PX0 + 6, 248, .12, PR); flat(PX1 - 6, PZ0, PX1, 248, .12, PR); flat(PX0 + 6, PZ0, PX1 - 6, PZ0 + 9, .12, PR)
vert(PX0 + 6, 248, PX0 + 6, PZ0 + 9, -8, .12, QW); vert(PX0 + 6, PZ0 + 9, PX1 - 6, PZ0 + 9, -8, .12, QW); vert(PX1 - 6, PZ0 + 9, PX1 - 6, 248, -8, .12, QW)
for (a, b_) in ((PX0, PZ0), ): vert(PX0, PZ0, PX0, 248, 0, .12, CU); vert(PX1, 248, PX1, PZ0, 0, .12, CU); vert(PX1, PZ0, PX0, PZ0, 0, .12, CU)
for (xa, xb) in ((-343, PX0), (PX1, 529)):
    flat(xa, 272, xb, 284, .15, PR); vert(xb, 272, xa, 272, 0, .15, CU); vert(xa, 284, xb, 284, -8, .15, QW)
vert(PX0, 284, PX0, 272, -8, .15, QW); vert(PX1, 272, PX1, 284, -8, .15, QW)
flat(PX0, 272, PX1, 275.6, .15, SI); flat(PX0, 244.4, PX1, 248, .15, SI); vert(PX1, 272, PX0, 272, 0, .15, CU); vert(PX0, 248, PX1, 248, 0, .15, CU); vert(PX0, 275.6, PX1, 275.6, -1.3, .15, QW); vert(PX1, 244.4, PX0, 244.4, -1.3, .15, QW)
flat(-664, -24, -341, 290, .02, YA); vert(-664, 290, -341, 290, -10, .02, QW); vert(-341, 290, -341, 284, -10, .02, QW); vert(-664, -24, -664, 290, -10, .02, QW); flat(-700, -660, 560, -627, -.02, YA)
# routes de relief
relief = []
def ribbon(pts, w=9.0):
    h = w / 2; along = 0
    for q in range(len(pts) - 1):
        p, r_ = np.array(pts[q]), np.array(pts[q + 1]); t0 = np.array(pts[min(q + 1, len(pts) - 1)]) - np.array(pts[max(q - 1, 0)]); t1 = np.array(pts[min(q + 2, len(pts) - 1)]) - np.array(pts[q])
        n0 = np.array([-t0[2], 0, t0[0]]) / (np.hypot(t0[0], t0[2]) + 1e-6); n1 = np.array([-t1[2], 0, t1[0]]) / (np.hypot(t1[0], t1[2]) + 1e-6); L = float(np.linalg.norm(r_ - p)); up = np.array([0, .04, 0])
        for (a, b_, st) in ((-h, h, RO), (-h - 1.6, -h, YA), (h, h + 1.6, YA)):
            P = [tuple(p + n0 * b_ + up), tuple(p + n0 * a + up), tuple(r_ + n1 * a + up), tuple(r_ + n1 * b_ + up)]; nn = np.cross(np.array(P[2]) - np.array(P[0]), np.array(P[1]) - np.array(P[0])); nn /= np.linalg.norm(nn)
            gq(P, tuple(nn), [(b_, along), (a, along), (a, along + L), (b_, along + L)], (w, 5000), (1, 1, 1, st / 16.), (2, 0, .5, 1)); relief.append(P)
        along += L
ribbon(corn.tolist()); ribbon(crete.tolist())
sea_side = []
for q in range(3, len(corn) - 3):
    p, r_ = corn[q], corn[q + 1]; t = r_ - p; L = np.linalg.norm(t); t /= L; n = np.array([-t[2], 0, t[0]]); m_ = (p + r_) / 2 + n * 5.2; yw = math.atan2(-n[0], -n[2]); put(NBV, 'rail', m_[0], m_[1], m_[2], yw, L * 1.03); put(NBV, 'railpost', *(p + n * 5.3), yw); sea_side.append([m_[0], m_[1] + .4, m_[2], yw, L])
for q in range(2, len(crete) - 2):
    p, r_ = crete[q], crete[q + 1]; t = r_ - p; L = np.linalg.norm(t); t /= L; n = np.array([-t[2], 0, t[0]]); o = n if hsample(*(p + n * 14)[[0, 2]]) < hsample(*(p - n * 14)[[0, 2]]) else -n; m_ = (p + r_) / 2 + o * 5.2; yw = math.atan2(-o[0], -o[2]); put(NBV, 'rail', m_[0], m_[1], m_[2], yw, L * 1.03); sea_side.append([m_[0], m_[1] + .4, m_[2], yw, L])
# enrochements du bord de mer
r = random.Random(41)
for q in range(330): x = r.choice([r.uniform(-340, -90), r.uniform(50, 560), r.uniform(50, 560)]); put(NBV, 'rock', x, SEA - .3 + r.uniform(-.4, .5), 285.5 + r.uniform(0, 5.5), r.uniform(0, 6), *([r.uniform(.9, 1.7)] * 3))
for x in list(range(-335, -92, 9)) + list(range(52, 522, 9)): put(NBV, 'barrier', x + 4.5, .15, 283.6, 0, 4.0, 1, 1)
for x in range(-320, 520, 46):
    if -95 < x < 55: continue
    put(NBV, 'bench', x, .15, 280, 0); put(NBV, 'tree_palm', x + 20, .15, 279, x, .95, .95, .95)
shells.append(G.pack())
# ---------- données RT : quadrilatères statiques ----------
def rtquads():
    out = []; pos = []
    for (d, nv, ni), kind in zip(shells, [0] * (len(shells) - 1) + [1]):
        if not nv: continue
        a = np.frombuffer(d[:nv * 80], np.float32).reshape(-1, 4, 20); P = a[:, :, :3]; N_ = a[:, 0, 3:6]; UV = a[:, :, 6:8]; W2 = a[:, 0, 8:10]; Cc = a[:, 0, 10:14]; K = a[:, 0, 14:18]
        # base affine uv : u = dot(P-p0,U)+u0
        e1, e2 = P[:, 1] - P[:, 0], P[:, 3] - P[:, 0]; d1, d2 = UV[:, 1] - UV[:, 0], UV[:, 3] - UV[:, 0]; l1 = (e1 ** 2).sum(1, keepdims=True) + 1e-9; l2 = (e2 ** 2).sum(1, keepdims=True) + 1e-9
        U = e1 * d1[:, :1] / l1 + e2 * d2[:, :1] / l2; Vv = e1 * d1[:, 1:] / l1 + e2 * d2[:, 1:] / l2; ku = UV[:, 0, 0] - (P[:, 0] * U).sum(1); kv = UV[:, 0, 1] - (P[:, 0] * Vv).sum(1)
        out.append(np.hstack([U, ku[:, None], Vv, kv[:, None], N_, (np.round(Cc[:, 3:] * 16) + 32 * kind), Cc[:, :3], K[:, :1], K[:, 1:4], W2[:, :1]]).astype(np.float32)); pos.append(P)
    return np.vstack(out), np.vstack(pos)
os.makedirs(OUT, exist_ok=True)
Q, QP = rtquads(); Q.tofile(OUT + '/rt_quads.bin'); QP.astype(np.float32).tofile(OUT + '/rt_pos.bin'); print('quads RT', len(Q))
blob = b''; smeta = []
for (d, nv, ni) in shells: smeta.append([len(blob), nv, ni]); blob += d
open(OUT + '/shell.bin', 'wb').write(blob)
iblob = b''; imeta = []
for (b, m), L in sorted(inst.items()): a = np.array(L, np.float32); imeta.append([b, m, len(iblob), len(L)]); iblob += a.tobytes()
open(OUT + '/inst.bin', 'wb').write(iblob)
Hm.astype(np.float32).tofile(OUT + '/terrain.bin')
np.array(lamps, np.float32).tofile(OUT + '/lamps.bin'); np.array(buildings, np.float32).tofile(OUT + '/buildings.bin'); np.array(colliders, np.float32).tofile(OUT + '/colliders.bin'); np.array(parked, np.float32).tofile(OUT + '/parked.bin')
R = lambda o: json.loads(json.dumps(o, default=float), parse_float=lambda s: round(float(s), 3))
json.dump(R(dict(blocks=blocks, nodes=sorted(nodes.values(), key=lambda n: n['id']), segs=segs, shell=smeta, inst=imeta, tlights=tl, cafes=cafes, neons=neons, terrain=[TN, TX0, TZ0, TS], corniche=corn.tolist(), crete=crete.tolist(), rails=sea_side, basilica=[690, bh, -30], phare=[1470, 47.6, 526], counts=dict(lamps=len(lamps), buildings=len(buildings), colliders=len(colliders), parked=len(parked)))), open(OUT + '/city.json', 'w'))
print('blocs', len(blocks), 'bâtiments', len(buildings), 'segments', len(segs), 'lampadaires', len(lamps), 'colliders', len(colliders), 'garées', len(parked), 'instances', sum(len(v) for v in inst.values()), 'tris', sum(s[2] for s in smeta) // 3, 'shell Mo', len(blob) / 1e6, 'inst Mo', len(iblob) / 1e6)
from collections import Counter; c = Counter()
for (b, m), L in inst.items(): c[m] += len(L)
print(c)
