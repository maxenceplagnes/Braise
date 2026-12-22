"""Voiture héroïne à partir de « Car Concept » (CC BY 4.0, Eric Chadwick / Darmstadt Graphics Group). Logos retirés, pièces regroupées, avant vers -Z.
usage : hero_car.py CarConcept.gltf sortie.glb"""
import bpy, sys, math
from mathutils import Matrix, Vector
src, out = sys.argv[1], sys.argv[2]; bpy.ops.wm.read_factory_settings(use_empty=True); bpy.ops.import_scene.gltf(filepath=src); A = [o for o in bpy.data.objects if o.type == 'MESH']
MAP = {'Paint 1': 'paint', 'Paint 2': 'carbone', 'Mechanical': 'meca', 'Glass': 'vitre', 'Interior 1': 'cuir', 'Interior 2': 'cuir', 'Interior 3': 'cuir2', 'Floormat': 'tapis', 'Hardware': 'alu', 'Dashboard': 'cadran', 'License': None, 'Signallight': 'cligno', 'Brakelight': 'stop', 'Headlight': 'phare', 'Mirror': 'miroir', 'Brake': 'frein', 'Disc': 'disque', 'Tireside': 'pneu', 'Tiretread': 'pneu', 'Rim2': 'jante', 'Rim1': 'jante2', 'Panel Sides': 'cuir'}
DROP = ('BodyWindshieldWipers', 'License Plate', 'InteriorSteeringEmblem', 'InteriorPedal', 'Engine')
def grp(o):
    n, p = o.name, o.parent.name if o.parent else ''
    if n.startswith(DROP) and n != 'BodyWindshieldWipersBase': return None
    if 'BrakePad' in n: return None
    if p == 'WheelFrontL': return 'roue'
    if p.startswith('Wheel') or n.startswith('Wheel'): return None
    if n.startswith('BodyDoorL') or p == 'BodyDoorLColor1': return 'porteG'
    if n.startswith('BodyDoorR') or p == 'BodyDoorRColor1': return 'porteD'
    if n == 'InteriorSteeringCylinder' or p == 'InteriorSteeringCylinder': return 'volant'
    return 'caisse'
bpy.context.view_layer.update(); PIV = {'porteG': bpy.data.objects['BodyDoorLColor1'].matrix_world.translation.copy(), 'porteD': bpy.data.objects['BodyDoorRColor1'].matrix_world.translation.copy(), 'volant': bpy.data.objects['InteriorSteeringCylinder'].matrix_world.translation.copy(), 'roue': bpy.data.objects['WheelFrontL'].matrix_world.translation.copy(), 'caisse': Vector((0, 0, 0))}
print('volant axes', bpy.data.objects['InteriorSteeringCylinder'].matrix_world.to_3x3().col[1], PIV); G = {}
R = Matrix.Rotation(math.pi, 4, 'Z')
for o in A:
    g = grp(o)
    if g is None: continue
    me = o.data; me.transform(R @ Matrix.Translation(-PIV[g]) @ o.matrix_world)
    if o.matrix_world.determinant() < 0: me.flip_normals()
    d = o.copy(); d.data = me; d.parent = None; d.matrix_world = Matrix.Identity(4); d.animation_data_clear()
    for i, m in enumerate(me.materials):
        b = next((v for k, v in MAP.items() if m and m.name.startswith(k)), 'noir'); me.materials[i] = bpy.data.materials.get('m_' + str(b)) or bpy.data.materials.new('m_' + str(b))
    if o.name.startswith('Wheel') and 'Rim' in o.name or len(me.polygons) > 9000:
        mod = d.modifiers.new('d', 'DECIMATE'); mod.ratio = .38 if 'Rim' in o.name else .62
    G.setdefault(g, []).append(d)
for o in list(bpy.data.objects): bpy.data.objects.remove(o)if o not in [x for v in G.values() for x in v] else None
col = bpy.context.scene.collection
for v in G.values():
    for o in v:
        if o.name not in col.objects: col.objects.link(o)
bpy.context.view_layer.update()
for g, L in G.items():
    for o in L:
        bpy.context.view_layer.objects.active = o
        for m in list(o.modifiers): bpy.ops.object.modifier_apply({'object': o} if False else {}, modifier=m.name) if False else None
    dg = bpy.context.evaluated_depsgraph_get()
    for o in L:
        if o.modifiers: me = bpy.data.meshes.new_from_object(o.evaluated_get(dg)); o.modifiers.clear(); o.data = me
        uv = o.data.uv_layers
        while len(uv) > 2: uv.remove(uv[-1])
        for q, u in enumerate(uv): u.name = 'uv%d' % q
        if len(uv) == 1: uv.new(name='uv1')
    bpy.ops.object.select_all(action='DESELECT')
    for o in L: o.select_set(True)
    bpy.context.view_layer.objects.active = L[0]; bpy.ops.object.join(); o = bpy.context.view_layer.objects.active; o.name = g; o.data.name = g; p = R @ PIV[g] if g != 'roue' else Vector((0, 0, 0)); o.location = p; print(g, len(o.data.polygons), [round(x, 3) for x in p], [m.name for m in o.data.materials])
bpy.ops.export_scene.gltf(filepath=out, export_format='GLB', export_materials='EXPORT', export_image_format='NONE', export_yup=True, export_apply=False)

# --- version simplifiée pour les rayons
import numpy as np, os
T, MT = [], []; dep = {'m_paint': 1, 'm_carbone': 5, 'm_vitre': 2, 'm_phare': 3, 'm_stop': 4, 'm_noir': 5, 'm_meca': 5}
for g in ('caisse', 'porteG', 'porteD'):
    o = bpy.data.objects[g]; me = o.data.copy(); keep = {i for i, m in enumerate(me.materials) if m.name in ('m_paint', 'm_carbone', 'm_vitre', 'm_phare', 'm_stop')}
    import bmesh
    bm = bmesh.new(); bm.from_mesh(me); bmesh.ops.delete(bm, geom=[f for f in bm.faces if f.material_index not in keep], context='FACES'); bmesh.ops.remove_doubles(bm, verts=bm.verts, dist=.012); bm.to_mesh(me); d = bpy.data.objects.new('rt_' + g, me); col.objects.link(d); d.location = o.location; m = d.modifiers.new('d', 'DECIMATE'); m.ratio = .035 if g == 'caisse' else .06; bpy.context.view_layer.update(); e = bpy.data.meshes.new_from_object(d.evaluated_get(bpy.context.evaluated_depsgraph_get())); e.calc_loop_triangles()
    for t in e.loop_triangles: T.append([[(d.location + e.vertices[v].co)[k] for k in range(3)] for v in t.vertices]); MT.append(dep.get(e.materials[t.material_index].name, 5))
T = np.array(T); T = np.stack([T[..., 0], T[..., 2], -T[..., 1]], -1).astype(np.float32); wh = []
for x, z in ((-.975, -1.486), (.975, -1.486), (-.98, 1.314), (.98, 1.314)):
    X = x + .12 * np.sign(x)
    for a in range(8): a0, a1 = a * math.pi / 4, (a + 1) * math.pi / 4; wh.append([(X, .384, z), (X, .384 + .38 * math.cos(a0), z + .38 * math.sin(a0)), (X, .384 + .38 * math.cos(a1), z + .38 * math.sin(a1))]); MT.append(5)
T = np.concatenate([T, np.array(wh, np.float32)]); D = os.path.dirname(out); T.tofile(D + '/heros_rt.bin'); np.array(MT, np.uint8).tofile(D + '/heros_rtm.bin'); print('RT', len(T), len(MT), T.reshape(-1, 3).min(0), T.reshape(-1, 3).max(0))
