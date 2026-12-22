"""Textures de base procédurales (remplaçables par des photos), feuillages, enseignes, bruits."""
import numpy as np, os, random, math
from PIL import Image, ImageDraw, ImageFont, ImageFilter
OUT = os.path.join(os.path.dirname(os.path.abspath(__file__)), 'out', 'tex'); N = 1024
yy, xx = np.mgrid[0:N, 0:N] / N
def noise(beta, lo=1, hi=512, seed=0, ax=1.0):
    r = np.random.RandomState(seed); f = np.fft.fft2(r.randn(N, N)); k = np.fft.fftfreq(N) * N; kx, ky = np.meshgrid(k * ax, k); K = np.hypot(kx, ky); K[0, 0] = 1; f *= K ** (-beta) * (K >= lo) * (K <= hi); f[0, 0] = 0; a = np.fft.ifft2(f).real; return a / a.std()
def n01(a, w=2.5): return np.clip(a / w * .5 + .5, 0, 1)
def cells(n, seed, jit=.9):
    r = np.random.RandomState(seed); P = (np.stack(np.meshgrid(np.arange(n), np.arange(n)), -1).reshape(-1, 2) + .5 + (r.rand(n * n, 2) - .5) * jit) / n; from scipy.spatial import cKDTree
    Q = np.concatenate([P + (i, j) for i in (-1, 0, 1) for j in (-1, 0, 1)]); d, i = cKDTree(Q).query(np.stack([xx, yy], -1).reshape(-1, 2), k=2); return d[:, 0].reshape(N, N) * n, d[:, 1].reshape(N, N) * n, (i[:, 0] % (n * n)).reshape(N, N)
def bricks(nx, ny, gap, off=.5, seed=0, jit=0):
    v = yy * ny; row = np.floor(v).astype(int); u = xx * nx + off * (row % 2); col = np.floor(u).astype(int) % nx; fu, fv = u % 1, v % 1; d = np.minimum(np.minimum(fu, 1 - fu) / nx, np.minimum(fv, 1 - fv) / ny); e = np.clip((d - gap) / gap, 0, 1); idv = np.random.RandomState(seed).rand(ny, nx)[row % ny, col]; return e, idv
def save(i, name, alb, rough, h, bump, ao=None):
    alb = np.clip(alb, 0, 1); gx = (np.roll(h, -1, 1) - np.roll(h, 1, 1)) * bump; gy = (np.roll(h, -1, 0) - np.roll(h, 1, 0)) * bump; nz = 1 / np.sqrt(gx ** 2 + gy ** 2 + 1); nm = np.stack([-gx * nz * .5 + .5, gy * nz * .5 + .5], -1)
    hh = (h - h.min()) / (h.max() - h.min() + 1e-9); blur = np.asarray(Image.fromarray((hh * 255).astype(np.uint8)).filter(ImageFilter.GaussianBlur(9))) / 255.; ao = np.clip(1 - (blur - hh) * 2.2, .3, 1) if ao is None else ao
    A = np.dstack([alb, np.clip(rough, 0, 1)]); B = np.dstack([nm, ao, hh]); Image.fromarray((A * 255).astype(np.uint8), 'RGBA').save(f'{OUT}/m{i:02d}_{name}_a.png'); Image.fromarray((B * 255).astype(np.uint8), 'RGBA').save(f'{OUT}/m{i:02d}_{name}_n.png'); print(i, name, flush=True)
C = lambda c: np.array(c)[None, None, :] * np.ones((N, N, 1)); mix = lambda a, b, t: a * (1 - t[..., None]) + b * t[..., None]
os.makedirs(OUT, exist_ok=True)
g = noise(.15, 60, 400, 1); lo = noise(1.6, 1, 40, 2); d1, d2, cid = cells(110, 3); st = np.clip(1 - d1 * 1.6, 0, 1); cr = np.random.RandomState(9).rand(110 * 110)[cid]
a = C((.105, .105, .110)) * (.78 + .34 * cr + .08 * lo)[..., None]; a = mix(a, C((.23, .22, .21)), (st * (cr > .82)) * .8); save(0, 'asphalt', a, .86 - .12 * st + .03 * lo, st * .6 + .1 * g, 1.4)
e, idv = bricks(5, 5, .004, 0, 4); a = C((.46, .45, .43)) * (.80 + .28 * idv + .05 * lo + .035 * g)[..., None]; a = mix(a * .42, a, e); save(1, 'paving', a, .82 - .1 * idv, e * 1.2 + .06 * g + .1 * idv, 2.2)
f = noise(1.1, 3, 300, 6); a = C((.80, .80, .80)) * (.93 + .035 * lo + .02 * f)[..., None]; save(2, 'plaster', a, .88 + .02 * f, f * .25 + .12 * noise(.4, 60, 400, 7), 1.3)
e, idv = bricks(4, 8, .003, .5, 8); p = noise(.9, 6, 400, 9); a = C((.80, .80, .80)) * (.86 + .16 * idv + .04 * lo + .035 * p)[..., None]; a = mix(a * .62, a, e); save(3, 'limestone', a, .86 + .03 * p, e * .9 + .18 * p + .15 * idv, 1.8)
p = noise(.8, 8, 500, 11); hole = np.clip(noise(.3, 40, 200, 12) - 2.4, 0, 1); a = C((.60, .59, .57)) * (.93 + .06 * lo + .03 * p)[..., None]; a = mix(a, C((.22, .21, .2)), hole); save(4, 'concrete', a, .80 + .05 * lo, p * .12 - hole, 1.5)
d1, d2, cid = cells(16, 13, .55); e = np.clip((d2 - d1) * 3.2, 0, 1); cr = np.random.RandomState(14).rand(256)[cid]; a = C((.34, .33, .33)) * (.72 + .5 * cr + .05 * g)[..., None]; a = mix(C((.10, .095, .085)), a, e); save(5, 'cobble', a, .85 - .35 * e, np.sqrt(e) * 2.6 + .1 * g, 2.4)
v = yy * 6; row = np.floor(v).astype(int); u = xx * 8; col = np.floor(u).astype(int) % 8; idv = np.random.RandomState(15).rand(6, 8)[row % 6, col]; prof = np.abs(np.sin(u * np.pi)); h = prof * 1.5 + (1 - (v % 1)) * .7; a = C((.66, .36, .23)) * (.70 + .5 * idv + .08 * lo + .04 * g)[..., None] * (.45 + .55 * np.clip(prof * 1.8, 0, 1))[..., None] * (.6 + .4 * np.clip((v % 1) * 8, 0, 1))[..., None]; save(6, 'rooftile', a, .84 + .04 * g, h * 5, 1.6)
r1 = noise(1.7, 2, 400, 17); r2 = noise(1.2, 8, 500, 18, .35); d1, d2, cid = cells(9, 19); e = np.clip((d2 - d1) * 2, 0, 1); h = r1 * 1.2 + r2 * .7 + e * 1.4; a = C((.70, .67, .60)) * (.80 + .10 * r1 + .05 * r2)[..., None]; a = mix(a * .55, a, np.clip(e * 2 + .3, 0, 1)); save(7, 'rock', a, .9 + .03 * r2, h * 3.4, 1.7)
g1 = noise(.7, 10, 500, 20); m = n01(noise(1.4, 2, 90, 21), 1.6); a = mix(C((.33, .28, .18)), C((.20, .23, .10)), m) * (.82 + .2 * n01(g1))[..., None]; save(8, 'scrub', a, .95 + 0 * g1, g1 * .9 + m * 2, 1.6)
g1 = noise(.35, 60, 500, 22); a = C((.62, .54, .41)) * (.90 + .05 * lo + .05 * g1)[..., None]; save(9, 'sand', a, .93 + 0 * g1, g1 * .5 + noise(1.5, 3, 40, 23) * .8, 1.3)
sc_ = np.clip(noise(1.0, 4, 500, 24) - 1.5, 0, 1); a = mix(C((.80, .80, .80)) * (.96 + .03 * lo)[..., None], C((.30, .17, .10)), np.clip(sc_ * 1.6, 0, 1)); save(10, 'paintmetal', a, .42 + .45 * np.clip(sc_ * 2, 0, 1) + .04 * lo, -sc_ * .8, 1.2)
b1 = noise(1.0, 4, 400, 25, .22); d1, d2, cid = cells(12, 26); a = C((.62, .60, .55)) * (.72 + .22 * n01(b1))[..., None]; save(11, 'bark', a, .93 + 0 * b1, b1 * 1.5, 2.0)
# bruits partagés
q = np.dstack([n01(noise(1.4, 2, 60, 31)), n01(noise(1.0, 6, 200, 32)), n01(noise(1.8, 1, 24, 33)), n01(noise(.2, 100, 500, 34))]); Image.fromarray((q * 255).astype(np.uint8), 'RGBA').save(f'{OUT}/noise.png')
w = sum(noise(1.6, 3 * 2 ** k, 40 * 2 ** k, 40 + k) * .5 ** k for k in range(3)); gx = np.roll(w, -1, 1) - np.roll(w, 1, 1); gy = np.roll(w, -1, 0) - np.roll(w, 1, 0); sc = 5; nz = 1 / np.sqrt((gx * sc) ** 2 + (gy * sc) ** 2 + 1); Image.fromarray((np.dstack([-gx * sc * nz * .5 + .5, gy * sc * nz * .5 + .5, nz]) * 255).clip(0, 255).astype(np.uint8)).save(f'{OUT}/water_n.png')
# feuillages 2x2
S = 2048; im = Image.new('RGBA', (S, S), (60, 80, 30, 0)); R = random.Random(5); H = S // 2
def leaf(d, x, y, a, L, W, col, kind=0):
    c, s = math.cos(a), math.sin(a); pts = []
    if kind == 0:      # platane lobé
        for k in range(26): t = k / 26 * 2 * math.pi; rr = L * (.42 + .30 * abs(math.cos(t * 2.5)) ** .7) * (1 if abs(t - math.pi) > .25 else .5); pts.append((x + math.cos(t + a) * rr, y + math.sin(t + a) * rr))
    else:
        for k in range(17): t = k / 16; w = W * math.sin(math.pi * t ** .8); pts.append((x + c * L * t - s * w, y + s * L * t + c * w))
        for k in range(17): t = 1 - k / 16; w = -W * math.sin(math.pi * t ** .8); pts.append((x + c * L * t - s * w, y + s * L * t + c * w))
    d.polygon(pts, fill=col)
    if kind == 0:
        for q in (-.9, 0, .9): d.line([(x - c * L * .4, y - s * L * .4), (x + math.cos(a + q) * L * .6, y + math.sin(a + q) * L * .6)], fill=tuple(int(v * 1.25) for v in col[:3]) + (255,), width=3)
def cg(b, v=.25): q = R.uniform(1 - v, 1 + v); return (int(b[0] * q), int(b[1] * q), int(b[2] * q), 255)
def tile(ix, iy, fn): t = Image.new('RGBA', (H, H), (0, 0, 0, 0)); fn(ImageDraw.Draw(t)); im.paste(t, (ix * H, iy * H))
def f_plane(d):
    for _ in range(70):
        a = R.uniform(0, 6.28); rr = H * .36 * math.sqrt(R.random()); leaf(d, H / 2 + math.cos(a) * rr, H / 2 + math.sin(a) * rr, R.uniform(0, 6.28), R.uniform(95, 150), 0, cg((74, 100, 38)), 0)
def f_palm(d):
    d.line([(H / 2, H), (H / 2, 20)], fill=(120, 122, 70, 255), width=22)
    for k in range(58):
        y = H - 20 - k * (H - 60) / 58; L = H * .47 * math.sin(math.pi * min(1, .12 + k / 58 * .92)) + 30
        for sg in (-1, 1): leaf(d, H / 2, y, -math.pi / 2 + sg * (1.15 - k / 58 * .55), L, 9, cg((78, 104, 46), .18), 1)
def f_pine(d):
    for _ in range(26):
        x, y = H / 2 + R.gauss(0, H * .17), H / 2 + R.gauss(0, H * .17); 
        for k in range(46): a = R.uniform(0, 6.28); L = R.uniform(70, 130); d.line([(x, y), (x + math.cos(a) * L, y + math.sin(a) * L)], fill=cg((58, 82, 40), .3), width=5)
def f_bush(d):
    for _ in range(330):
        a = R.uniform(0, 6.28); rr = H * .40 * math.sqrt(R.random()); leaf(d, H / 2 + math.cos(a) * rr, H / 2 + math.sin(a) * rr, R.uniform(0, 6.28), R.uniform(45, 85), 13, cg((82, 98, 52)), 1)
tile(0, 0, f_plane); tile(1, 0, f_palm); tile(0, 1, f_pine); tile(1, 1, f_bush)
arr = np.asarray(im).astype(float); al = arr[..., 3:] / 255; bl = np.asarray(Image.fromarray((arr[..., :3] * al).clip(0, 255).astype(np.uint8)).filter(ImageFilter.GaussianBlur(24))).astype(float); ba = np.asarray(Image.fromarray((al[..., 0] * 255).astype(np.uint8)).filter(ImageFilter.GaussianBlur(24))).astype(float)[..., None] / 255 + 1e-3
arr[..., :3] = arr[..., :3] * al + np.clip(bl / ba, 0, 255) * (1 - al); Image.fromarray(arr.astype(np.uint8), 'RGBA').resize((1024, 1024), Image.LANCZOS).save(f'{OUT}/leaf.png'); print('leaf')
# enseignes
F = lambda n, s: ImageFont.truetype(f'/opt/fonts/{n}.ttf', s)
names = [("BOULANGERIE", 'playfair-display-700'), ("Pâtisserie Mireille", 'lobster-400'), ("PHARMACIE", 'josefin-sans-600'), ("TABAC · PRESSE", 'oswald-600'), ("Le Grand Large", 'pacifico-400'), ("BAR DES AMIS", 'bebas-neue-400'), ("LIBRAIRIE DU PORT", 'cinzel-700'), ("Poissonnerie Vidal", 'lobster-400'), ("COIFFURE", 'josefin-sans-600'), ("Chez Nono", 'pacifico-400'), ("ÉPICERIE DE NUIT", 'archivo-black-400'), ("LAVERIE 24/7", 'righteous-400'), ("Brasserie du Quai", 'abril-fatface-400'), ("OPTIQUE LUMIÈRE", 'josefin-sans-600'), ("SAVONNERIE", 'cinzel-700'), ("La Bouillabaisse", 'lobster-400'), ("GARAGE CENTRAL", 'bebas-neue-400'), ("BIJOUTERIE ORSINI", 'cinzel-700'), ("KEBAB ISTANBUL", 'archivo-black-400'), ("Pizza Napoli", 'pacifico-400'), ("ASSURANCES DU SUD", 'oswald-600'), ("HÔTEL BEAUSÉJOUR", 'playfair-display-700'), ("CASINO ROYAL", 'righteous-400'), ("Le Mistral", 'pacifico-400'), ("CORDONNERIE", 'oswald-600'), ("Primeur Soleil", 'lobster-400'), ("PRESSING EXPRESS", 'archivo-black-400'), ("CAVE À VINS", 'abril-fatface-400'), ("VÉLOS · MOTOS", 'bebas-neue-400'), ("Fleurs d'Azur", 'lobster-400'), ("CINÉMA REX", 'righteous-400'), ("AGENCE DU PHARE", 'josefin-sans-600'), ("BOUCHERIE", 'playfair-display-700'), ("Crêperie Marine", 'pacifico-400'), ("TATTOO", 'bebas-neue-400'), ("DISQUAIRE", 'righteous-400'), ("BANQUE DU LITTORAL", 'cinzel-700'), ("Le Petit Pointu", 'lobster-400'), ("TÉLÉPHONIE", 'archivo-black-400'), ("QUINCAILLERIE", 'oswald-600'), ("Glacier Mistou", 'pacifico-400'), ("CLUB NOCTURNE", 'righteous-400'), ("MAROQUINERIE", 'abril-fatface-400'), ("AUTO-ÉCOLE", 'bebas-neue-400'), ("SNACK LA PLAGE", 'archivo-black-400'), ("Torréfaction", 'lobster-400'), ("NAVETTES MARITIMES", 'oswald-600'), ("ANTIQUITÉS", 'cinzel-700')]
bgs = [(28, 60, 48), (120, 24, 22), (18, 32, 62), (232, 224, 205), (30, 28, 28), (176, 120, 40), (240, 238, 232), (66, 30, 44), (24, 84, 96), (200, 60, 34)]
A = Image.new('RGBA', (4096, 2048)); R = random.Random(11); cw, chh = 1024, 2048 // 12
for i, (t, f) in enumerate(names):
    bg = R.choice(bgs); neon = i % 3 == 0; fg = (250, 244, 228) if sum(bg) < 420 else R.choice([(30, 28, 30), (130, 20, 20), (14, 44, 70)]); 
    if neon: bg = (16, 15, 18); fg = R.choice([(255, 70, 90), (80, 220, 255), (255, 190, 80), (120, 255, 170), (255, 120, 230)])
    c = Image.new('RGBA', (cw, chh), bg + (0,)); d = ImageDraw.Draw(c); s = 112
    while d.textlength(t, font=F(f, s)) > cw - 90: s -= 4
    if neon: g_ = Image.new('RGBA', (cw, chh), fg + (0,)); ImageDraw.Draw(g_).text((cw / 2, chh / 2), t, font=F(f, s), fill=fg + (255,), anchor='mm'); g2 = g_.filter(ImageFilter.GaussianBlur(9)); ga = np.asarray(g2).astype(float); ca = np.asarray(c).astype(float); k = (ga[..., 3:] / 255) * .55; ca[..., :3] = ca[..., :3] * (1 - k) + np.array(fg) * k; ca[..., 3] = ga[..., 3] * .55; c = Image.fromarray(ca.astype(np.uint8), 'RGBA'); d = ImageDraw.Draw(c); d.text((cw / 2, chh / 2), t, font=F(f, s), fill=tuple(int(v * .5 + 127) for v in fg) + (255,), anchor='mm')
    else: d.rectangle((8, 8, cw - 9, chh - 9), outline=fg + (60,), width=3); d.text((cw / 2, chh / 2), t, font=F(f, s), fill=fg + (190,), anchor='mm')
    A.paste(c, ((i % 4) * cw, (i // 4) * chh))
A.save(f'{OUT}/signs.png'); print('signs', len(names))
