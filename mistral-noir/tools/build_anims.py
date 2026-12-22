"""Échantillonne les animations Rocketbox (MIT) en espace local d'os -> .npz compact."""
import bpy, sys, os, json
from mathutils import Matrix
import numpy as np
C = Matrix(((1, 0, 0), (0, 0, 1), (0, -1, 0)))
outdir = sys.argv[1]
for path in sys.argv[2:]:
    nm = os.path.basename(path).replace('.max.fbx', '').replace(' ', '_')
    kind = 'xy' if 'motextr_xy/' in path else ('xyz' if 'xyz' in path else 'static')
    bpy.ops.wm.read_factory_settings(use_empty=True)
    bpy.ops.import_scene.fbx(filepath=path)
    arm = [o for o in bpy.data.objects if o.type == 'ARMATURE'][0]
    hel = bpy.data.objects.get('MotionExtractionHelper')
    sc = bpy.context.scene; act = arm.animation_data.action
    f0, f1 = [int(round(x)) for x in act.frame_range]
    bones = [b.name for b in arm.data.bones]
    par = [bones.index(b.parent.name) if b.parent else -1 for b in arm.data.bones]
    n = f1 - f0 + 1
    Q = np.zeros((n, len(bones), 4), np.float32); P = np.zeros((n, 3), np.float32); H = np.zeros((n, 3), np.float32)
    for i in range(n):
        sc.frame_set(f0 + i)
        W = [(arm.matrix_world @ pb.matrix) for pb in arm.pose.bones]
        R = [w.to_3x3().normalized() for w in W]
        for j, p in enumerate(par):
            r = (R[p].inverted() @ R[j]) if p >= 0 else (C @ R[j])
            q = r.to_quaternion()
            if i and np.dot(Q[i - 1, j], (q.x, q.y, q.z, q.w)) < 0: q = -q
            Q[i, j] = (q.x, q.y, q.z, q.w)
        t = C @ W[0].to_translation(); P[i] = t
        if hel: H[i] = C @ hel.matrix_world.to_translation()
    np.savez_compressed(f'{outdir}/{nm}.npz', q=Q.astype(np.float16), p=P, h=H, bones=np.array(bones), fps=sc.render.fps, kind=kind)
    print('OK', nm, n, 'fps', sc.render.fps, 'pelvis0', P[0].round(3), 'pelvis1', P[-1].round(3), 'helper', H[0].round(3), H[-1].round(3), flush=True)
