class_name RTScene extends Node
## Lancer de rayons matériel : structures d'accélération, éclairage indirect et reflets débruités.
const MAXI := 640
const D := "res://src/render/rt/"
var ok := false; var fail := ""; var enabled := true
var rd: RenderingDevice; var world: World; var sky: Sky3; var cam: Camera3D
var providers: Array = []                      # objets avec rt_fill(rt)
var inst_list: Array = []; var obb_list: Array = []   # remplis à chaque image
var geo := {}                                  # nom -> [tris, mats, base, blas]
var order: Array[String] = []
var q_scale := 2; var q_hist := 24.0; var q_atrous := 4; var q_reuse := true
var fx: RTEffect; var fx2: RTEffect; var compositor := Compositor.new()
static func available() -> bool:
	var r := RenderingServer.get_rendering_device(); return r != null and r.has_feature(RenderingDevice.SUPPORTS_RAY_QUERY)
func add_geo(name: String, tris: PackedVector3Array, mats: PackedInt32Array) -> void: geo[name] = [tris, mats, 0, RID()]; order.append(name)
func setup(w: World, s: Sky3, c: Camera3D) -> void:
	world = w; sky = s; cam = c; process_priority = 1000; rd = RenderingServer.get_rendering_device()
	if not available(): fail = "Ray tracing matériel indisponible (Vulkan ray query requis)."; return
	_land(); _limb(); CarVisual.rt_register(self); fx = RTEffect.new(); fx.sc = self; fx.role = 0; fx.effect_callback_type = CompositorEffect.EFFECT_CALLBACK_TYPE_PRE_OPAQUE; fx.needs_normal_roughness = true; fx2 = RTEffect.new(); fx2.sc = self; fx2.role = 1; fx2.effect_callback_type = CompositorEffect.EFFECT_CALLBACK_TYPE_PRE_TRANSPARENT
	fx.main = fx; fx2.main = fx; compositor.compositor_effects = [fx, fx2]; sky.we.compositor = compositor; ok = true
func activate(on: bool) -> void:
	enabled = on and ok; if fx: fx.enabled = enabled; fx2.enabled = enabled
	if not enabled: RenderingServer.global_shader_parameter_set("g_rt_on", 0.0)
static func box_tris(a: Vector3, b: Vector3) -> PackedVector3Array:
	var v: Array[Vector3] = []; for i in 8: v.append(Vector3(b.x if i & 1 else a.x, b.y if i & 2 else a.y, b.z if i & 4 else a.z))
	var o := PackedVector3Array(); for i in [0, 1, 3, 0, 3, 2, 4, 7, 5, 4, 6, 7, 0, 4, 5, 0, 5, 1, 2, 3, 7, 2, 7, 6, 0, 2, 6, 0, 6, 4, 1, 5, 7, 1, 7, 3]: o.append(v[i])
	return o
func _limb() -> void: var m := PackedInt32Array(); m.resize(12); m.fill(6); add_geo("membre", box_tris(Vector3(-0.5, -0.5, -0.5), Vector3(0.5, 0.5, 0.5)), m)
func _land() -> void: # relief simplifié, mer, arbres, monuments
	var t := PackedVector3Array(); var m := PackedInt32Array(); var st := 3; var n := world.TN
	var P := func(i: int, j: int) -> Vector3: return Vector3(world.TX + (i + 0.5) * world.TS, world.hmap[j * n + i], world.TZ + (j + 0.5) * world.TS)
	for j in range(0, n - st, st): for i in range(0, n - st, st):
		var a: Vector3 = P.call(i, j); if a.x > -660 and a.x < 500 and a.z > -630 and a.z < 240: continue
		var b: Vector3 = P.call(i + st, j); var c: Vector3 = P.call(i, j + st); var d: Vector3 = P.call(i + st, j + st); if maxf(maxf(a.y, b.y), maxf(c.y, d.y)) < -4.0: continue
		t.append_array([a, b, c, b, d, c]); m.append_array([7, 7])
	for r in [[-6000.0, 262.0, 8000.0, 9000.0], [-84.0, -26.0, 44.0, 262.0], [520.0, -400.0, 8000.0, 262.0]]:
		var y := -2.25; t.append_array([Vector3(r[0], y, r[1]), Vector3(r[2], y, r[1]), Vector3(r[0], y, r[3]), Vector3(r[2], y, r[1]), Vector3(r[2], y, r[3]), Vector3(r[0], y, r[3])]); m.append_array([8, 8])
	var bb: Array[AABB] = []
	for k in ["tree_plane", "tree_palm", "tree_pine", "bush"]:
		var me: ArrayMesh = world.props[k]; var s := me.get_surface_count() - 1; var vs: PackedVector3Array = me.surface_get_arrays(s)[Mesh.ARRAY_VERTEX]; var bx := AABB(vs[0], Vector3.ZERO); for v in vs: bx = bx.expand(v)
		bb.append(bx)
	var ph := 1.618; var iv: Array[Vector3] = []; for v in [[-1, ph, 0], [1, ph, 0], [-1, -ph, 0], [1, -ph, 0], [0, -1, ph], [0, 1, ph], [0, -1, -ph], [0, 1, -ph], [ph, 0, -1], [ph, 0, 1], [-ph, 0, -1], [-ph, 0, 1]]: iv.append(Vector3(v[0], v[1], v[2]).normalized())
	var ix := [0, 11, 5, 0, 5, 1, 0, 1, 7, 0, 7, 10, 0, 10, 11, 1, 5, 9, 5, 11, 4, 11, 10, 2, 10, 7, 6, 7, 1, 8, 3, 9, 4, 3, 4, 2, 3, 2, 6, 3, 6, 8, 3, 8, 9, 4, 9, 5, 2, 4, 11, 6, 2, 10, 8, 6, 7, 9, 8, 1]
	for i in world.trees.size():
		var tr := world.trees[i]; var k := world.tree_kind[i]; var bx := bb[k]; var c := bx.get_center(); var h := bx.size * (0.40 if k != 1 else 0.33); if k == 1: h.y = 0.7; c.y = bx.end.y - 0.9
		for q in ix: t.append(tr * (c + iv[q] * h))
		for q in 20: m.append(9)
		if k != 3:
			var tk := box_tris(Vector3(-0.16, 0, -0.16), Vector3(0.16, bx.position.y + 1.0 if k != 1 else c.y, 0.16)); for v in tk: t.append(tr * v)
			for q in 12: m.append(10)
	for r in [[Vector3(-425, -2, 297), Vector3(-235, 10, 327)], [Vector3(-60, 48, 256), Vector3(20, 52, 264)]]: t.append_array(box_tris(r[0], r[1])); for q in 12: m.append(5)
	print("RT décor : ", m.size(), " triangles, arbres ", world.trees.size()); add_geo("land", t, m)
func inst(g: String, t: Transform3D, col: Color, head := 0.0, tail := 0.0, mask := 0x02) -> void: inst_list.append([g, t, col, head, tail, mask])
func obb(t: Transform3D, prev: Transform3D, mask: int) -> void: # t : repère de la boîte unité ; prev : même repère à l'image précédente
	obb_list.append([t.affine_inverse(), prev * t.affine_inverse(), mask, t.origin.distance_squared_to(cam.global_position)])
func _process(_dt: float) -> void:
	if not enabled: return
	inst_list = []; obb_list = []
	for p in providers: if is_instance_valid(p): p.rt_fill(self)
	if obb_list.size() > 24: obb_list.sort_custom(func(a: Array, b: Array) -> bool: return a[3] < b[3]); obb_list.resize(24)
	fx.push(inst_list, obb_list, sky.sun_dir, sky.sun_col, sky.par, sky.night, sky.wet, sky.off)
func _exit_tree() -> void:
	RenderingServer.global_shader_parameter_set("g_rt_on", 0.0); if sky and sky.we: sky.we.compositor = null
	if fx: fx.enabled = false; fx2.enabled = false
