"""Rend 16 pièces dans Cycles -> atlas 4x4 pour l'interior mapping (vue depuis la fenêtre)."""
import bpy, math, random, sys, numpy as np
from PIL import Image
OUT = sys.argv[1]; idx = [int(a) for a in sys.argv[2].split(',')]; RES = 512; W, H, D = 4.0, 3.0, 4.6; CAM = 3.2
def mat(c, rough=.6, em=0):
    m = bpy.data.materials.new('m'); m.use_nodes = True; b = m.node_tree.nodes['Principled BSDF']; b.inputs['Base Color'].default_value = (*c, 1); b.inputs['Roughness'].default_value = rough
    if em: b.inputs['Emission Color'].default_value = (*c, 1); b.inputs['Emission Strength'].default_value = em
    return m
def box(c, d, m, rot=0, bev=.02):
    bpy.ops.mesh.primitive_cube_add(size=1, location=c, rotation=(0, 0, rot)); o = bpy.context.object; o.scale = d; o.data.materials.append(m)
    if bev: bpy.ops.object.transform_apply(location=False, rotation=False, scale=True); b = o.modifiers.new('b', 'BEVEL'); b.width = min(bev, min(d) * .4); b.segments = 2
    return o
for k in idx:
    r = random.Random(k * 17 + 3); bpy.ops.wm.read_factory_settings(use_empty=True); sc = bpy.context.scene
    sc.render.engine = 'CYCLES'; sc.cycles.device = 'CPU'; sc.cycles.samples = 48; sc.cycles.use_denoising = True; sc.render.resolution_x = sc.render.resolution_y = RES; sc.view_settings.view_transform = 'Standard'
    shop, office = 8 <= k < 12, k >= 12
    wall = mat(r.choice([(.75, .68, .55), (.60, .66, .62), (.80, .77, .70), (.62, .45, .35), (.42, .50, .56), (.78, .60, .50)]) if not office else (.75, .76, .77), .9); fl = mat(r.choice([(.36, .22, .12), (.45, .30, .18), (.25, .17, .11)]) if not office else (.22, .23, .25), .4); wh = mat((.85, .84, .8), .8)
    box((0, D / 2, -.05), (W, D, .1), fl, bev=0); box((0, D / 2, H + .05), (W, D, .1), wh, bev=0); box((0, D + .05, H / 2), (W, .1, H), wall, bev=0); box((-W / 2 - .05, D / 2, H / 2), (.1, D, H), wall, bev=0); box((W / 2 + .05, D / 2, H / 2), (.1, D, H), wall, bev=0)
    box((0, D - .02, .06), (W, .04, .12), wh, bev=0)
    wood = mat(r.choice([(.30, .17, .09), (.48, .32, .18), (.12, .08, .06)]), .45); fab = mat(r.choice([(.12, .22, .32), (.45, .12, .10), (.35, .36, .30), (.55, .42, .22), (.18, .30, .22)]), .95); dark = mat((.03, .03, .035), .3)
    warm = (1.0, .70, .40) if not office else (.92, .96, 1.0)
    def lamp(p, e, s=.3): 
        bpy.ops.object.light_add(type='AREA', location=p); l = bpy.context.object.data; l.energy = e; l.size = s; l.color = warm
    if office:
        for q in (-1, 1): box((q * .9, 2.2, H - .01), (.6, 1.8, .03), mat((.95, .98, 1), .5, 9), bev=0); lamp((q * .9, 2.2, H - .1), 45, .8)
        for q in range(3):
            x = -1.3 + q * 1.3; y = 1.6 + (q % 2) * 1.4; box((x, y, .74), (1.15, .7, .04), mat((.7, .68, .63))); box((x, y + .2, 1.05), (.55, .04, .34), dark); box((x, y + .178, 1.05), (.5, .01, .3), mat((.35, .55, .9), .5, 2.2), bev=0); box((x, y - .65, .5), (.45, .45, .5), fab, .3, .08)
        for q in range(4): box((-1.6 + q * .55, D - .22, .95), (.5, .4, 1.9), mat((.55, .56, .57), .5))
        box((1.4, D - .05, 1.6), (.9, .03, .6), mat(r.choice([(.8, .3, .1), (.1, .4, .6)])))
    elif shop:
        for q in range(3): box((-1.2 + q * 1.2, 2.2, H - .02), (.5, .5, .03), mat((1, .9, .75), .5, 14), bev=0); lamp((-1.2 + q * 1.2, 2.2, H - .12), 55, .4)
        for s in (-1, 1):
            for h in range(4):
                box((s * (W / 2 - .2), 2.3, .45 + h * .55), (.38, 3.4, .04), wood)
                for q in range(11): c = [r.uniform(.1, .9) for _ in range(3)]; hh = r.uniform(.15, .38); box((s * (W / 2 - .22), .8 + q * .3, .47 + h * .55 + hh / 2), (.2, r.uniform(.12, .24), hh), mat(c, .5), bev=.01)
        for h in range(4):
            box((0, D - .2, .5 + h * .6), (2.8, .36, .04), wood)
            for q in range(9): c = [r.uniform(.1, .9) for _ in range(3)]; hh = r.uniform(.2, .4); box((-1.25 + q * .31, D - .22, .52 + h * .6 + hh / 2), (r.uniform(.12, .25), .2, hh), mat(c, .5), bev=.01)
        box((.2, 2.6, .5), (1.6, .6, 1.0), wood); box((.2, 2.6, 1.02), (1.7, .7, .04), wh); box((-.2, 2.6, 1.2), (.35, .3, .3), dark)
        for q in range(4): box((-1.1 + q * .7, .5, .45 + r.uniform(0, .25)), (.4, .4, .9), mat([r.uniform(.2, .8) for _ in range(3)], .6), r.uniform(-.4, .4), .04)
    else:
        x = r.choice([-1, 1]); box((x * .5, D - .55, .28), (1.9, .85, .35), fab, 0, .08); box((x * .5, D - .2, .65), (1.9, .25, .6), fab, 0, .1)
        for q in (-1, 1): box((x * .5 + q * .95, D - .55, .45), (.2, .85, .55), fab, 0, .08)
        box((x * .4, D - 1.7, .38), (1.0, .6, .05), wood); box((-x * 1.55, 2.4, 1.0), (.4, 1.4, 2.0), wood)
        for h in range(4):
            for q in range(10): box((-x * 1.36, 1.85 + q * .12, .35 + h * .5), (.1, .07, r.uniform(.2, .32)), mat([r.uniform(.05, .7) for _ in range(3)]), bev=0)
        for q in range(2): box((-.7 + q * 1.3, D - .03, 1.75), (r.uniform(.5, .9), .04, r.uniform(.4, .7)), dark); box((-.7 + q * 1.3, D - .055, 1.75), (.42, .02, .34), mat([r.uniform(.2, .8) for _ in range(3)]))
        lx = x * 1.65; box((lx, D - .4, .75), (.05, .05, 1.5), dark, bev=0); bpy.ops.mesh.primitive_cone_add(radius1=.26, radius2=.16, depth=.34, location=(lx, D - .4, 1.6)); bpy.context.object.data.materials.append(mat((1, .72, .42), .8, 7)); lamp((lx * .9, D - .5, 1.45), 32, .3)
        bpy.ops.mesh.primitive_uv_sphere_add(radius=.18, location=(0, 2.0, 2.45)); bpy.context.object.data.materials.append(mat((1, .8, .55), .5, 12)); lamp((0, 2.0, 2.2), 48, .35); box((0, 2, 2.8), (.01, .01, .5), dark, bev=0)
        cur = mat(r.choice([(.7, .65, .55), (.4, .12, .10), (.2, .3, .35)]), .95)
        for s in (-1, 1):
            for q in range(4): box((s * (W / 2 - .12 - q * .13), .12 + (q % 2) * .06, 1.45), (.13, .1, 2.8), cur, 0, .05)
    cam = bpy.data.cameras.new('c'); co = bpy.data.objects.new('c', cam); sc.collection.objects.link(co); sc.camera = co; co.location = (0, -CAM, H / 2); co.rotation_euler = (math.pi / 2, 0, 0); cam.sensor_width = 36; cam.sensor_fit = 'HORIZONTAL'; cam.angle = 2 * math.atan(W / 2 / CAM); cam.clip_start = CAM - .02
    sc.render.pixel_aspect_x = W / H if W < H else 1; sc.render.pixel_aspect_y = 1 if W < H else W / H; sc.render.pixel_aspect_x, sc.render.pixel_aspect_y = (4 / 3, 1.0) 
    sc.render.filepath = f'{OUT}/room{k:02d}.png'; sc.render.image_settings.file_format = 'PNG'; bpy.ops.render.render(write_still=True); print('room', k, flush=True)
