"""Atlas des pièces, carte d'éclairement des lampadaires, bruit bleu. usage: bake_world.py <dossier rooms>"""
import numpy as np, sys, os
from PIL import Image
R = os.path.join(os.path.dirname(os.path.abspath(__file__)), '..', 'assets'); rooms = sys.argv[1] if len(sys.argv) > 1 else None
if rooms:
    A = Image.new('RGB', (2048, 2048))
    for i in range(16): A.paste(Image.open('%s/room%02d.png' % (rooms, i)).convert('RGB').resize((512, 512)), ((i % 4) * 512, (i // 4) * 512))
    A.save(R + '/tex/rooms.png')
L = np.fromfile(R + '/world/lamps.bin', 'f4').reshape(-1, 4); X0, Z0, W, H = -700., -700., 2250., 1300.; w, h = 1125, 650; M = np.zeros((h, w, 3), np.float32); COL = np.array([[1, .60, .30], [1, .74, .46], [1, .85, .68]]); EN = [17., 90., 26.]
for x, y, z, k in L:
    k = int(k); r = 60 if k != 1 else 110; cx, cz = (x - X0) / 2 - .5, (z - Z0) / 2 - .5; a0, a1, b0, b1 = max(0, int(cx - r / 2)), min(w, int(cx + r / 2) + 1), max(0, int(cz - r / 2)), min(h, int(cz + r / 2) + 1)
    if a0 >= a1 or b0 >= b1: continue
    gx, gz = np.meshgrid(np.arange(a0, a1), np.arange(b0, b1)); hh = 5.2 if k == 0 else (17.5 if k == 1 else 8.); d2 = ((gx - cx) ** 2 + (gz - cz) ** 2) * 4; e = EN[k] * hh / (d2 + hh * hh) ** 1.5 * np.clip(1 - d2 / r ** 2, 0, 1) ** 2; M[b0:b1, a0:a1] += e[..., None] * COL[k]
np.clip(M, 0, 8).astype(np.float16).tofile(R + '/world/lampmap.bin'); print('lampmap', M.max(), M.mean(), np.percentile(M[..., 0], [50, 90, 99]))
S = 128; rs = np.random.RandomState(3); k = np.fft.fftfreq(S); K = np.hypot(k[:, None], k[None]); F = 1 - np.exp(-(K / .22) ** 2); ch = []
for c in range(4):
    a = rs.rand(S, S)
    for it in range(40): a = np.fft.ifft2(np.fft.fft2(a - .5) * F).real; a = (np.argsort(np.argsort(a.ravel())).reshape(S, S) + .5) / S / S
    ch.append(a)
Image.fromarray((np.stack(ch, -1) * 256).astype(np.uint8), 'RGBA').save(R + '/tex/bn.png')
