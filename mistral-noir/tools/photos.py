"""Remplace les matières procédurales par des photos Poly Haven (CC0), calées sur la même teinte moyenne.
Usage : photos.py <dossier de téléchargement hors dépôt>. Lancer textures.py avant : il fixe les teintes de référence."""
import sys, os, subprocess, numpy as np
from concurrent.futures import ThreadPoolExecutor
from PIL import Image; from scipy.ndimage import gaussian_filter
SRC = sys.argv[1]; OUT = os.path.join(os.path.dirname(os.path.abspath(__file__)), 'out', 'tex'); N = 2048; REF = os.path.join(SRC, 'ref'); os.makedirs(REF, exist_ok=True)
# indice, couche, photo, aplatissement des grandes taches, contraste, saturation gardée, relief, (rugosité min, max), teinte forcée (linéaire) ou None
L = [(0, 'asphalt', 'asphalt_04', .75, 1.5, .3, 1.0, (.72, .95), (.040, .040, .042)), (1, 'paving', 'concrete_pavement_02', .3, 1.1, .5, 1.0, (.62, .92), (.200, .190, .172)), (2, 'plaster', 'painted_plaster_wall', .5, 1.3, .6, 1.3, (.78, .96), None),
     (3, 'limestone', 'sandstone_blocks_08', .2, 1.25, .35, 1.2, (.72, .95), None), (4, 'concrete', 'brushed_concrete', .5, 1.0, .5, 1.0, (.68, .95), None), (5, 'cobble', 'cobblestone_floor_08', .4, 1.0, .5, 1.0, (.5, .92), (.105, .100, .095)),
     (6, 'rooftile', 'roof_09', .5, .62, .7, .8, (.7, .95), (.255, .108, .062)), (7, 'rock', 'rock_boulder_dry', .5, .95, .6, 1.0, (.75, .97), None), (8, 'scrub', 'dry_ground_rocks', .5, 1.1, .6, 1.0, (.85, .98), None),
     (9, 'sand', 'coast_sand_03', .6, .9, .5, .8, (.85, .98), None), (10, 'paintmetal', 'green_metal_rust', .6, .9, .0, 1.0, (.32, .75), None), (11, 'bark', 'bark_willow_02', .4, .9, .7, 1.0, (.85, .97), None)]
def dl(t):
    n, k, d = t; f = f'{SRC}/{n}_{k}.{d}'; u = f'https://dl.polyhaven.org/file/ph-assets/Textures/{d}/2k/{n}/{n}_{k}_2k.{d}'
    return 0 if os.path.exists(f) else subprocess.run(['curl', '-sSf', '-m', '80', '-o', f, u]).returncode
jobs = [(l[2], k, 'jpg') for l in L for k in ('diff', 'nor_gl', 'arm', 'disp')]
with ThreadPoolExecutor(8) as ex: r = list(ex.map(dl, jobs)); print('téléchargés', r.count(0), '/', len(r), [j for j, x in zip(jobs, r) if x])
lin = lambda c: np.where(c <= .04045, c / 12.92, ((c + .055) / 1.055) ** 2.4); srgb = lambda c: np.where(c <= .0031308, c * 12.92, 1.055 * np.clip(c, 0, None) ** (1 / 2.4) - .055)
def im(n, k, m='RGB'): return np.asarray(Image.open(f'{SRC}/{n}_{k}.jpg').convert(m).resize((N, N), Image.LANCZOS)).astype(np.float32) / 255
def one(l):
    i, name, ph, flat, con, sat, rel, (r0, r1), T0 = l; p = f'{OUT}/m{i:02d}_{name}'; ref = f'{REF}/m{i:02d}.npy'
    if not os.path.exists(ref): a = np.asarray(Image.open(p + '_a.png')).astype(np.float32) / 255; np.save(ref, lin(a[..., :3]).reshape(-1, 3).mean(0))
    T = np.array(T0 or np.load(ref)); c = lin(im(ph, 'diff')); y = c @ np.array([.2126, .7152, .0722], np.float32); hue = c / (y[..., None] + 1e-4)
    if name == 'paintmetal': # la peinture devient neutre, la rouille garde sa couleur
        rust = np.clip((c[..., 0] - c[..., 1] * 1.05) / .05, 0, 1); rust = gaussian_filter(rust, 1.2)
    lo = np.stack([gaussian_filter(y, N / 7, mode='wrap')], -1)[..., 0]; y2 = y / (lo / lo.mean()) ** flat; y2 = (y2 / y2.mean()) ** con; hm = hue.reshape(-1, 3).mean(0)
    h2 = 1 + (hue / hm - 1) * sat; out = y2[..., None] * h2; out *= T / out.reshape(-1, 3).mean(0)
    arm = im(ph, 'arm'); ro = arm[..., 1]; q0, q1 = np.percentile(ro, [2, 98]); ro = r0 + (r1 - r0) * np.clip((ro - q0) / max(q1 - q0, .02), 0, 1)
    if name == 'paintmetal': out = np.clip(out, 0, .92); out = out * (1 - rust[..., None]) + np.array([.16, .055, .02]) * rust[..., None]; ro = ro * (1 - rust) + .88 * rust
    nm = im(ph, 'nor_gl')[..., :2] * 2 - 1; nm = np.clip(nm * rel, -1, 1) * .5 + .5; h = im(ph, 'disp', 'L'); a, b = np.percentile(h, [.5, 99.5]); h = np.clip((h - a) / max(b - a, .01), 0, 1)
    A = np.dstack([srgb(np.clip(out, 0, 1)), ro]); B = np.dstack([nm, np.clip(arm[..., 0], .2, 1), h]); s = lambda x: Image.fromarray((np.clip(x, 0, 1) * 255 + .5).astype(np.uint8), 'RGBA')
    s(A).save(p + '_a.png', compress_level=4); s(B).save(p + '_n.png', compress_level=4); return i, name, ph, T.round(3).tolist()
if __name__ == '__main__':
    with ThreadPoolExecutor(3) as ex:
        for r in ex.map(one, [l for l in L if len(sys.argv) < 3 or str(l[0]) in sys.argv[2].split(',')]): print(*r, flush=True)
