"""Convertit un avatar Microsoft Rocketbox (MIT) en GLB prêt pour le jeu.
usage: build_character.py <dossier avatar> <nom> <sortie.glb> <taille texture> <main 0/1>"""
import bpy, sys, os, glob, json, math
from mathutils import Matrix
import numpy as np
from PIL import Image
src, name, out, size, main = sys.argv[1], sys.argv[2], sys.argv[3], int(sys.argv[4]), int(sys.argv[5])
KEEP = ['AA_VI_%02d' % i for i in range(1, 15)] + ['AK_09', 'AK_10', 'AK_03', 'AK_01', 'AK_02', 'AK_04', 'AK_05', 'AK_44', 'AK_45', 'AK_30', 'AK_31', 'AK_19', 'AK_20', 'AK_21', 'AK_22', 'AK_25', 'AK_50', 'AK_51', 'AK_11', 'AK_12', 'AK_13', 'AK_14', 'AK_15', 'AK_16']
KEEP_PED = ['AK_09', 'AK_10', 'AK_25']
bpy.ops.wm.read_factory_settings(use_empty=True)
bpy.ops.import_scene.fbx(filepath=glob.glob(src + '/Export/*_facial.fbx')[0])
arm = [o for o in bpy.data.objects if o.type == 'ARMATURE'][0]
meshes = [o for o in bpy.data.objects if o.type == 'MESH']
arm.animation_data_clear()
for pb in arm.pose.bones: pb.matrix_basis = Matrix()
for a in list(bpy.data.actions): bpy.data.actions.remove(a)
keep = KEEP if main else KEEP_PED
for m in meshes:
    m.animation_data_clear()
    if m.data.shape_keys:
        m.data.shape_keys.animation_data_clear()
        for k in list(m.data.shape_keys.key_blocks):
            k.value = 0
            if k.name != 'Basis' and not any(k.name.startswith(p) for p in keep): m.shape_key_remove(k)
bpy.context.view_layer.update()
bpy.ops.object.select_all(action='DESELECT')
for o in [arm] + meshes: o.select_set(True)
bpy.context.view_layer.objects.active = arm
bpy.ops.object.transform_apply(location=True, rotation=True, scale=True)
tex = {os.path.basename(f)[:-4].split('_', 1)[1]: f for f in glob.glob(src + '/Textures/*.tga')}
def load(key, mode):
    c = [f for k, f in tex.items() if k == key]
    return Image.open(c[0]).convert(mode) if c else None
outdir = os.path.dirname(out); os.makedirs(outdir, exist_ok=True)
for part in ('body', 'head'):
    col = load(part + '_color', 'RGB'); nor = load(part + '_normal', 'RGB'); spe = load(part + '_specular', 'L')
    if col is None: print('MISSING', part, tex.keys()); continue
    s = size if main or part == 'body' else size
    col.resize((s, s), Image.LANCZOS).save(f'{outdir}/{name}_{part}_c.jpg', quality=90)
    if nor is not None: nor.resize((s, s), Image.LANCZOS).save(f'{outdir}/{name}_{part}_n.jpg', quality=90)
    if spe is not None: spe.resize((s // 2, s // 2), Image.LANCZOS).save(f'{outdir}/{name}_{part}_s.jpg', quality=88)
op = load('opacity_color', 'RGBA')
if op is not None: op.resize((size, size), Image.LANCZOS).save(f'{outdir}/{name}_opacity.webp', quality=88)
for mt in bpy.data.materials:
    n = mt.name.split('_', 1)[1] if '_' in mt.name else mt.name
    mt.name = 'M_' + n
    mt.use_nodes = True; mt.node_tree.nodes.clear()
for im in list(bpy.data.images): bpy.data.images.remove(im)
for o in list(bpy.data.objects):
    if o not in [arm] + meshes: bpy.data.objects.remove(o)
pel = arm.data.bones['Bip01 Pelvis'].head_local
hd = arm.data.bones['Bip01 Head'].head_local
meshes[0].name = 'Body'; arm.name = 'Rig'
bpy.ops.object.select_all(action='SELECT')
bpy.ops.export_scene.gltf(filepath=out, export_format='GLB', use_selection=True, export_animations=False, export_morph=True, export_morph_normal=bool(main), export_morph_tangent=False, export_skins=True, export_materials='EXPORT', export_image_format='NONE', export_tangents=False, export_yup=True, export_all_influences=False, export_def_bones=False)
json.dump({'pelvis': pel.z, 'head': hd.z, 'verts': len(meshes[0].data.vertices)}, open(out.replace('.glb', '.json'), 'w'))
print('OK', name, 'pelvis', round(pel.z, 3), 'head', round(hd.z, 3), 'v', len(meshes[0].data.vertices), 'keys', len(meshes[0].data.shape_keys.key_blocks))
