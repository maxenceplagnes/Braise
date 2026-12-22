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
    elif shop and k < 11: # trois commerces distincts : bar, prêt-à-porter, boulangerie
        cyl = lambda c, rr, h, m, r2=None: (bpy.ops.mesh.primitive_cone_add(vertices=20, radius1=rr, radius2=rr if r2 is None else r2, depth=h, location=c), bpy.context.object.data.materials.append(m), bpy.ops.object.shade_smooth())
        glow = mat((1, .82, .55), .5, 14); gold = mat((.62, .42, .14), .25)
        for q in range(3): cyl((-1.2 + q * 1.2, 2.0, H - .55), .16, .22, dark, .05); cyl((-1.2 + q * 1.2, 2.0, H - .67), .10, .04, glow); lamp((-1.2 + q * 1.2, 2.0, H - .75), 50, .25); box((-1.2 + q * 1.2, 2.0, H - .22), (.012, .012, .45), dark, bev=0)
        if k == 8:
            box((0, D - .75, .55), (3.4, .55, 1.1), wood); box((0, D - .75, 1.12), (3.5, .65, .05), mat((.10, .09, .08), .15))
            box((0, D - .06, 1.7), (3.4, .04, 1.3), mat((.05, .06, .06), .1))
            for h in range(3):
                box((0, D - .2, 1.25 + h * .42), (3.3, .24, .03), wood)
                for q in range(22): c = r.choice([(.05, .16, .05), (.25, .10, .02), (.45, .36, .12), (.30, .03, .03), (.5, .55, .5)]); x = -1.55 + q * .148; cyl((x, D - .2, 1.37 + h * .42), .035, .2, mat(c, .12)); cyl((x, D - .2, 1.51 + h * .42), .014, .1, mat(c, .12))
            for q in range(5): x = -1.4 + q * .7; cyl((x, D - 1.35, .75), .17, .06, mat((.35, .07, .05), .5)); cyl((x, D - 1.35, .37), .02, .74, dark); cyl((x, D - 1.35, .02), .17, .03, dark)
            for x, y in ((-1.15, 1.2), (1.1, 1.0), (.1, 1.9)):
                cyl((x, y, .74), .36, .03, mat((.75, .73, .70), .25)); cyl((x, y, .37), .03, .74, dark); cyl((x, y, .02), .22, .03, dark); cyl((x + .1, y, .82), .03, .12, mat((.7, .75, .8), .05))
                for sx in (-1, 1): box((x + sx * .55, y, .45), (.36, .36, .03), wood); box((x + sx * .72, y, .70), (.03, .34, .5), wood); [box((x + sx * .55 + u * .15, y + v * .15, .22), (.025, .025, .45), dark, bev=0) for u in (-1, 1) for v in (-1, 1)]
        elif k == 9:
            pal = [(.60, .57, .50), (.10, .12, .18), (.42, .10, .09), (.22, .26, .20), (.72, .70, .66), (.05, .05, .055), (.35, .24, .16)]
            for sx in (-1, 1):
                box((sx * (W / 2 - .35), 2.4, 1.72), (.03, 3.0, .03), gold); box((sx * (W / 2 - .2), 2.4, 2.1), (.4, 3.2, .04), wood)
                for q in range(24): box((sx * (W / 2 - .35), 1.0 + q * .12, 1.2 + r.uniform(-.06, .06)), (.42, .055, .95), mat(r.choice(pal), .9), 0, .02)
                for q in range(6): box((sx * (W / 2 - .22), 1.1 + q * .52, 2.24), (.3, .34, .22), mat(r.choice(pal), .9), 0, .04)
            box((0, 2.9, .42), (1.5, .8, .84), wood); [box((-.5 + q * .34, 2.9, .9), (.28, .36, .12), mat(r.choice(pal), .9), 0, .03) for q in range(4)]
            box((0, D - .06, 1.35), (1.5, .03, 2.2), mat((.6, .65, .68), .03)); box((0, D - .05, 1.35), (1.62, .02, 2.32), gold)
            for x in (-1.0, .95):
                m = mat((.82, .80, .77), .4); d = mat(r.choice(pal), .85); cyl((x, .75, .03), .2, .03, dark); cyl((x, .75, .62), .17, .75, d, .13); cyl((x, .75, 1.18), .14, .42, d, .19); cyl((x, .75, 1.46), .045, .12, m); bpy.ops.mesh.primitive_uv_sphere_add(radius=.105, location=(x, .75, 1.6)); bpy.context.object.scale = (.85, .95, 1.2); bpy.context.object.data.materials.append(m)
        else:
            tile = mat((.78, .80, .78), .15); box((0, D - .04, 1.1), (W, .04, 2.2), tile, bev=0); crust = [(.50, .27, .09), (.62, .38, .15), (.38, .19, .06)]
            box((0, 2.7, .45), (3.2, .8, .9), mat((.82, .80, .74), .4)); box((0, 2.32, .45), (3.1, .03, .7), wood); box((0, 2.95, 1.30), (3.2, .5, .03), mat((.62, .66, .66), .05))
            for q in range(15): box((-1.45 + q * .205, 2.62, .98), (.15, .30, .09), mat(r.choice(crust + [(.75, .55, .35), (.45, .06, .08)]), .7), r.uniform(-.3, .3), .04)
            for h in range(3):
                box((0, D - .28, 1.15 + h * .48), (3.2, .42, .03), wood)
                for q in range(16 if h else 22): 
                    if h: bpy.ops.mesh.primitive_uv_sphere_add(radius=.12, location=(-1.45 + q * .19, D - .3, 1.25 + h * .48)); bpy.context.object.scale = (1, 1.15, .62); bpy.context.object.data.materials.append(mat(r.choice(crust), .85))
                    else: box((-1.5 + q * .14, D - .3, 1.45), (.07, .08, .62), mat(r.choice(crust), .85), r.uniform(-.1, .1), .03)
            for sx in (-1, 1): box((sx * 1.55, 1.2, .325), (.6, .6, .65), wood); [box((sx * 1.55 + r.uniform(-.18, .18), 1.2 + r.uniform(-.18, .18), .72), (.14, .14, .13), mat(r.choice([(.6, .12, .05), (.65, .5, .08), (.25, .38, .08)]), .5), 0, .05) for _ in range(9)]
            box((-.9, D - .5, 2.72), (1.3, .03, .4), mat((.03, .035, .03), .9))
    elif shop:
        for q in range(3): box((-1.2 + q * 1.2, 2.2, H - .02), (.5, .5, .03), mat((1, .9, .75), .5, 14), bev=0); lamp((-1.2 + q * 1.2, 2.2, H - .12), 55, .4)
        for s in (-1, 1):
            for h in range(4):
                box((s * (W / 2 - .2), 2.3, .45 + h * .55), (.38, 3.4, .04), wood)
                for q in range(11): c = [r.uniform(.1, .9) for _ in range(3)]; c = [x * .75 + .08 for x in c]; hh = r.uniform(.15, .38); box((s * (W / 2 - .22), .8 + q * .3, .47 + h * .55 + hh / 2), (.2, r.uniform(.12, .24), hh), mat(c, .5), bev=.01)
        for h in range(4):
            box((0, D - .2, .5 + h * .6), (2.8, .36, .04), wood)
            for q in range(9): c = [r.uniform(.1, .9) for _ in range(3)]; hh = r.uniform(.2, .4); box((-1.25 + q * .31, D - .22, .52 + h * .6 + hh / 2), (r.uniform(.12, .25), .2, hh), mat(c, .5), bev=.01)
        box((.2, 2.6, .5), (1.6, .6, 1.0), wood); box((.2, 2.6, 1.02), (1.7, .7, .04), wh); box((-.2, 2.6, 1.2), (.35, .3, .3), dark)
        box((0, 1.1, .38), (1.5, .8, .76), wood); [box((-.6 + q * .2, 1.1 + (q % 2) * .2, .80), (.15, .22, .05 + .03 * (q % 3)), mat([r.uniform(.1, .7) for _ in range(3)], .6), r.uniform(-.2, .2), .01) for q in range(7)]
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
