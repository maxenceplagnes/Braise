"""Rassemble les .npz d'animation : boucle propre, dérive horizontale retirée, vitesse mesurée."""
import numpy as np, glob, os, json
O = os.path.join(os.path.dirname(os.path.abspath(__file__)), 'out'); blob = bytearray(); clips = {}; BN = None
face = ['Eye', 'Jaw', 'Lip', 'Tongue', 'Mouth', 'Masseter', 'Caninus', 'Cheek', 'brow', 'MNose']
for f in sorted(glob.glob('/opt/anim/*.npz')):
    z = np.load(f); nm = os.path.basename(f)[:-4]; b = [str(x) for x in z['bones']]; keep = [i for i, x in enumerate(b) if not any(k in x for k in face)]; bn = [b[i] for i in keep]
    if BN is None: BN = bn
    if bn != BN: print('os différents', nm, len(bn)); m = {x: i for i, x in enumerate(b)}; keep = [m[x] for x in BN] if all(x in m for x in BN) else None
    if keep is None: continue
    q = z['q'][:, keep].astype(np.float32); p = z['p'].copy(); kind = str(z['kind']); fps = float(z['fps']); n = len(q); loco = kind == 'xy' and ('walk' in nm or 'run' in nm); sp = 0.0
    if loco: d = (p[-1] - p[0]); sp = float(np.hypot(d[0], d[2]) / ((n - 1) / fps)); t = np.linspace(0, 1, n)[:, None]; p[:, [0, 2]] -= d[[0, 2]] * t; p[:, [0, 2]] -= p[:, [0, 2]].mean(0)
    else: p[:, [0, 2]] -= p[0, [0, 2]]
    loop = not any(k in nm for k in ('sit_down', 'stand_up', 'crouch_in', 'crouch_out', 'knock', 'take_picture'))
    if loop and not loco:       # fondu de fin vers le début
        w = min(18, n // 5)
        for k in range(w): a = (k + 1) / w; a = a * a * (3 - 2 * a); i = n - w + k; qq = q[i] * (1 - a) + q[0] * a * np.sign((q[i] * q[0]).sum(-1, keepdims=True)); q[i] = qq / np.linalg.norm(qq, axis=-1, keepdims=True); p[i] = p[i] * (1 - a) + p[0] * a
    if n > 420: q, p = q[::2], p[::2]; fps /= 2; n = len(q)
    clips[nm] = dict(n=n, fps=fps, loop=loop, speed=round(sp, 3), q=len(blob), p=0); blob += q.astype(np.float16).tobytes(); clips[nm]['p'] = len(blob); blob += p.astype(np.float32).tobytes()
    while len(blob) % 4: blob += b'\0'
open(O + '/anims.bin', 'wb').write(blob); json.dump(dict(bones=BN, clips=clips), open(O + '/anims.json', 'w')); print(len(clips), 'clips', len(blob) / 1e6, 'Mo', len(BN), 'os'); print({k: v['speed'] for k, v in clips.items() if v['speed']})
