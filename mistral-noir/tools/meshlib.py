"""Mini-bibliothèque de maillages : chaque sommet = pos3 nor3 uv2 uv2b2 (rugosité, métal) couleur4"""
import numpy as np, math, json
def rotm(ax, a):
    c, s = math.cos(a), math.sin(a)
    return np.array({'x': [[1, 0, 0], [0, c, -s], [0, s, c]], 'y': [[c, 0, s], [0, 1, 0], [-s, 0, c]], 'z': [[c, -s, 0], [s, c, 0], [0, 0, 1]]}[ax], float)
class Mesh:
    def __init__(s): s.S = {}
    def surf(s, m): return s.S.setdefault(m, dict(p=[], n=[], uv=[], u2=[], c=[], i=[], k=0))
    def add(s, p, n, uv, idx, col=(1, 1, 1, 1), rm=(.6, 0), mat='props'):
        S = s.surf(mat); p = np.asarray(p, float).reshape(-1, 3); N = len(p); col = tuple(col) + (1,) * (4 - len(col))
        S['p'].append(p); S['n'].append(np.asarray(n, float).reshape(-1, 3)); S['uv'].append(np.asarray(uv, float).reshape(-1, 2))
        S['u2'].append(np.tile(np.asarray(rm, float), (N, 1)) if np.ndim(rm) == 1 else np.asarray(rm)); S['c'].append(np.tile(np.asarray(col, float), (N, 1)) if np.ndim(col) == 1 else np.asarray(col))
        S['i'].append(np.asarray(idx, int).reshape(-1) + S['k']); S['k'] += N; return s
    def quad(s, a, b, c, d, uv=((0, 0), (0, 1), (1, 1), (1, 0)), **k):   # sens horaire vu de face (Godot)
        a, b, c, d = map(np.array, (a, b, c, d)); n = np.cross(c - a, b - a).astype(float); L = np.linalg.norm(n); n = n / L if L > 0 else np.array([0, 1, 0])
        return s.add([a, b, c, d], [n] * 4, uv, [0, 1, 2, 0, 2, 3], **k)
    def box(s, c, d, ch=0.0, R=None, **k):
        """boîte centrée c, dimensions d, chanfrein ch"""
        c = np.array(c, float); h = np.array(d, float) / 2; ch = min(ch, h.min() * .95); P, N, U, I = [], [], [], []
        def face(pts, nor):
            b = len(P); nor = np.array(nor, float); nor /= np.linalg.norm(nor); cr = np.cross(pts[1] - pts[0], pts[2] - pts[0])
            if np.dot(cr, nor) > 0: pts = pts[::-1]
            ax = np.argmax(np.abs(nor)); o = [q for q in range(3) if q != ax]
            for q in pts: P.append(q); N.append(nor); U.append((q[o[0]] + .5, q[o[1]] + .5))
            for q in range(1, len(pts) - 1): I.extend([b, b + q, b + q + 1])
        for ax in range(3):
            o1, o2 = [q for q in range(3) if q != ax]
            for sg in (-1, 1):
                pts = []
                for (a, b) in ((-1, -1), (1, -1), (1, 1), (-1, 1)):
                    v = np.zeros(3); v[ax] = sg * h[ax]; v[o1] = a * (h[o1] - ch); v[o2] = b * (h[o2] - ch); pts.append(v)
                n = np.zeros(3); n[ax] = sg; face(pts, n)
        if ch > 0:
            for ax in range(3):
                o1, o2 = [q for q in range(3) if q != ax]
                for a in (-1, 1):
                    for b in (-1, 1):
                        pts = []
                        for (e, wh) in ((-1, 0), (1, 0), (1, 1), (-1, 1)):
                            v = np.zeros(3); v[ax] = e * (h[ax] - ch); v[o1] = a * (h[o1] - (ch if wh else 0)); v[o2] = b * (h[o2] - (0 if wh else ch)); pts.append(v)
                        n = np.zeros(3); n[o1] = a; n[o2] = b; face(pts, n)
            for a in (-1, 1):
                for b in (-1, 1):
                    for e in (-1, 1): face([np.array([a * h[0], b * (h[1] - ch), e * (h[2] - ch)]), np.array([a * (h[0] - ch), b * h[1], e * (h[2] - ch)]), np.array([a * (h[0] - ch), b * (h[1] - ch), e * h[2]])], (a, b, e))
        P = np.array(P); N = np.array(N)
        if R is not None: P = P @ np.asarray(R).T; N = N @ np.asarray(R).T
        return s.add(P + c, N, U, I, **k)
    def tube(s, path, rad, seg=8, cap=True, uvs=1.0, **k):
        path = np.array(path, float); n = len(path); rad = np.broadcast_to(np.asarray(rad, float), (n,)); P, N, U, I = [], [], [], []
        t0 = path[1] - path[0]; up = np.array([0, 0, 1.]) if abs(t0[1]) > .7 * np.linalg.norm(t0) else np.array([0, 1., 0]); L = 0
        for i in range(n):
            t = path[min(n - 1, i + 1)] - path[max(0, i - 1)]; t = t / (np.linalg.norm(t) + 1e-9); a = np.cross(up, t); a /= np.linalg.norm(a) + 1e-9; b = np.cross(t, a); up = b if abs(np.dot(b, up)) > .2 else up
            if i: L += np.linalg.norm(path[i] - path[i - 1])
            for j in range(seg + 1):
                an = 2 * math.pi * j / seg; d = a * math.cos(an) + b * math.sin(an); P.append(path[i] + d * rad[i]); N.append(d); U.append((j / seg, L * uvs))
        for i in range(n - 1):
            for j in range(seg): q = i * (seg + 1) + j; I += [q, q + seg + 1, q + 1, q + 1, q + seg + 1, q + seg + 2]
        s.add(P, N, U, I, **k)
        if cap:
            for i, sg in ((0, -1), (n - 1, 1)):
                t = (path[1] - path[0]) if i == 0 else (path[-1] - path[-2]); t = sg * t / np.linalg.norm(t); ring = P[i * (seg + 1):(i + 1) * (seg + 1) - 1]; m = len(ring)
                idx = []
                for q in range(1, m - 1): idx += [0, q, q + 1] if sg < 0 else [0, q + 1, q]
                s.add(ring, [t] * m, [(0, 0)] * m, idx, **k)
        return s
    def lathe(s, prof, seg=16, c=(0, 0, 0), sharp=False, **k):
        """profil [(rayon, y)] du bas vers le haut"""
        prof = np.array(prof, float); P, N, U, I = [], [], [], []; c = np.array(c, float)
        for a in range(len(prof) - 1):
            p, q = prof[a], prof[a + 1]; e = q - p; nn = np.array([e[1], -e[0]]); nn = nn / (np.linalg.norm(nn) + 1e-9)
            n0 = n1 = nn
            if not sharp:
                if a > 0: e0 = prof[a] - prof[a - 1]; m = np.array([e0[1], -e0[0]]); m /= np.linalg.norm(m) + 1e-9; n0 = nn if np.dot(m, nn) < .6 else (nn + m) / np.linalg.norm(nn + m)
                if a < len(prof) - 2: e1 = prof[a + 2] - prof[a + 1]; m = np.array([e1[1], -e1[0]]); m /= np.linalg.norm(m) + 1e-9; n1 = nn if np.dot(m, nn) < .6 else (nn + m) / np.linalg.norm(nn + m)
            b = len(P)
            for j in range(seg + 1):
                an = 2 * math.pi * j / seg; cx, sz = math.cos(an), math.sin(an)
                P += [c + (p[0] * cx, p[1], p[0] * sz), c + (q[0] * cx, q[1], q[0] * sz)]; N += [(n0[0] * cx, n0[1], n0[0] * sz), (n1[0] * cx, n1[1], n1[0] * sz)]; U += [(j / seg, p[1]), (j / seg, q[1])]
            for j in range(seg): q_ = b + j * 2; I += [q_, q_ + 2, q_ + 1, q_ + 1, q_ + 2, q_ + 3]
        return s.add(P, N, U, I, **k)
    def blob(s, c, r, sub=2, noise=0.0, seed=0, **k):
        import itertools
        t = (1 + 5 ** .5) / 2; V = [(-1, t, 0), (1, t, 0), (-1, -t, 0), (1, -t, 0), (0, -1, t), (0, 1, t), (0, -1, -t), (0, 1, -t), (t, 0, -1), (t, 0, 1), (-t, 0, -1), (-t, 0, 1)]; V = [np.array(v) / np.linalg.norm(v) for v in V]
        F = [(0, 11, 5), (0, 5, 1), (0, 1, 7), (0, 7, 10), (0, 10, 11), (1, 5, 9), (5, 11, 4), (11, 10, 2), (10, 7, 6), (7, 1, 8), (3, 9, 4), (3, 4, 2), (3, 2, 6), (3, 6, 8), (3, 8, 9), (4, 9, 5), (2, 4, 11), (6, 2, 10), (8, 6, 7), (9, 8, 1)]
        for _ in range(sub):
            mid = {}; G = []
            def m(a, b):
                key = (min(a, b), max(a, b))
                if key not in mid: v = V[a] + V[b]; V.append(v / np.linalg.norm(v)); mid[key] = len(V) - 1
                return mid[key]
            for a, b, d in F: ab, bc, ca = m(a, b), m(b, d), m(d, a); G += [(a, ab, ca), (b, bc, ab), (d, ca, bc), (ab, bc, ca)]
            F = G
        V = np.array(V); rs = np.random.RandomState(seed); D = np.ones(len(V))
        for q in range(7): w = rs.randn(3) * (1.5 + q * .8); D += noise * np.sin(V @ w + rs.rand() * 6) / (1 + q * .5)
        P = V * D[:, None] * np.broadcast_to(np.asarray(r, float), (3,)); N = np.zeros_like(P); F = np.array(F)
        fn = np.cross(P[F[:, 1]] - P[F[:, 0]], P[F[:, 2]] - P[F[:, 0]])
        for q in range(3): np.add.at(N, F[:, q], fn)
        N /= np.linalg.norm(N, axis=1, keepdims=True) + 1e-9
        if np.sum(N * V) < 0: N = -N
        F = F[:, ::-1] if np.sum(fn[0] * V[F[0, 0]]) > 0 else F
        return s.add(P + np.array(c, float), N, np.stack([V[:, 0], V[:, 1]], 1), F, **k)
    def xform(s, R=np.eye(3), t=(0, 0, 0), sc=1.0):
        for S in s.S.values(): S['p'] = [(p * sc) @ np.asarray(R).T + np.array(t) for p in S['p']]; S['n'] = [n @ np.asarray(R).T for n in S['n']]
        return s
    def merge(s, o):
        for m, S in o.S.items():
            T = s.surf(m)
            for q in range(len(S['p'])): pass
            off = T['k']
            for a in ('p', 'n', 'uv', 'u2', 'c'): T[a] += S[a]
            T['i'] += [i + off for i in S['i']]; T['k'] += S['k']
        return s
def save(meshes, path):
    """bin + json lisibles par src/tools/bake.gd"""
    blob = bytearray(); tab = {}
    for name, m in meshes.items():
        L = []
        for mat, S in m.S.items():
            a = np.hstack([np.vstack(S[k]) for k in ('p', 'n', 'uv', 'u2', 'c')]).astype(np.float32); i = np.concatenate(S['i']).astype(np.int32)
            L.append([mat, len(blob), len(a), len(i)]); blob += a.tobytes() + i.tobytes()
        tab[name] = L
    open(path + '.bin', 'wb').write(blob); json.dump(tab, open(path + '.json', 'w'))
    return {n: sum(l[3] for l in L) // 3 for n, L in tab.items()}
