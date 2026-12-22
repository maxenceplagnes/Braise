class_name World extends Node3D
## Charge Port-Sauveur : façades, sols, mobilier urbain, relief, mer, collisions.
signal progress(p: float, txt: String)
const W := "res://assets/world/"
var city: Dictionary
var mats := {}
var props: Dictionary
var lamps: PackedFloat32Array
var hmap: PackedFloat32Array
var hmap_tex: ImageTexture
var env: Sky3
var TN: int; var TX: float; var TZ: float; var TS: float
var static_body: StaticBody3D
var trees: Array[Transform3D] = []
var tree_kind := PackedInt32Array()
var ground_tris: PackedVector3Array
const RANGE := {sill = 170, lintel = 200, shutter = 260, railing = 230, balcony = 330, loggia = 420, fin = 300, ac = 150, laundry = 170, sign = 420, awning = 320, chimney = 420, antenna = 160, hvac = 380, lamp_old = 380, lamp_mod = 520, bin = 150, bench = 160, bollards = 170, box = 170, meter = 120, tlight = 300, cafe = 170, parasol = 260, barrier = 190, tree_plane = 750, tree_palm = 750, tree_pine = 900, bush = 260, rock = 700, container = 1100, crane = 0, mast = 0, pontoon = 700, boat_a = 650, boat_b = 650, boat_c = 650, fountain = 500, rail = 420, railpost = 260}
const NOSHADOW := ["antenna", "laundry", "meter", "sill", "lintel", "fin", "ac"]
func sm(path: String, p := {}) -> ShaderMaterial:
	var m := ShaderMaterial.new(); m.shader = load("res://src/render/" + path + ".gdshader")
	for k in p: m.set_shader_parameter(k, p[k])
	return m
func setup_globals() -> void:
	RenderingServer.global_shader_parameter_set("g_mat_a", load("res://assets/baked/mat_a.res")); RenderingServer.global_shader_parameter_set("g_mat_n", load("res://assets/baked/mat_n.res"))
	var lm := ImageTexture.create_from_image(Image.create_from_data(1125, 650, false, Image.FORMAT_RGBH, FileAccess.get_file_as_bytes(W + "lampmap.bin"))); RenderingServer.global_shader_parameter_set("g_lampmap", lm); set_meta("lm", lm)
	mats = {facade = sm("facade"), ground = sm("ground"), terrain = sm("terrain"), props = sm("props"), tint = sm("props", {kind = 1}), shutter = sm("props", {kind = 2}), container = sm("props", {kind = 3}), cloth = sm("props", {kind = 4}), bark = sm("props", {kind = 5}), rock = sm("props", {kind = 6}), iron = sm("iron"), leaf = sm("leaf", {tex = load("res://assets/tex/leaf.png")}), lampglass = sm("emissive"), sign = sm("emissive", {kind = 1, tex = load("res://assets/tex/signs.png")}), window = sm("emissive", {kind = 2}), screen = sm("emissive", {kind = 3}), beacon = sm("emissive", {kind = 4}), pharelens = sm("emissive", {kind = 6}), awning = sm("emissive", {kind = 7}), pool = sm("emissive", {kind = 8}), tlight = sm("tlight")}
func height(x: float, z: float) -> float:
	var fx := clampf((x - TX) / TS - 0.5, 0, TN - 1.001); var fz := clampf((z - TZ) / TS - 0.5, 0, TN - 1.001); var ix := int(fx); var iz := int(fz); fx -= ix; fz -= iz; var o := iz * TN + ix
	return lerpf(lerpf(hmap[o], hmap[o + 1], fx), lerpf(hmap[o + TN], hmap[o + TN + 1], fx), fz)
func build() -> void:
	progress.emit(0.02, "Lecture du plan de la ville"); await get_tree().process_frame
	city = JSON.parse_string(FileAccess.get_file_as_string(W + "city.json")); setup_globals(); lamps = FileAccess.get_file_as_bytes(W + "lamps.bin").to_float32_array()
	TN = int(city.terrain[0]); TX = city.terrain[1]; TZ = city.terrain[2]; TS = city.terrain[3] / TN; hmap = FileAccess.get_file_as_bytes(W + "terrain.bin").to_float32_array()
	hmap_tex = ImageTexture.create_from_image(Image.create_from_data(TN, TN, false, Image.FORMAT_RF, hmap.to_byte_array()))
	static_body = StaticBody3D.new(); static_body.collision_layer = 1; static_body.collision_mask = 0; add_child(static_body)
	progress.emit(0.08, "Façades et chaussées"); await get_tree().process_frame; _shell(); await get_tree().process_frame
	progress.emit(0.30, "Relief et littoral"); await get_tree().process_frame; _terrain(); _ocean(); await get_tree().process_frame
	props = (load("res://assets/baked/props.res") as MeshLib).meshes
	for k in props:
		var m: ArrayMesh = props[k]
		for s in m.get_surface_count(): m.surface_set_material(s, mats[m.surface_get_material(s).resource_name] if m.surface_get_material(s) and mats.has(m.surface_get_material(s).resource_name) else mats[m.surface_get_name(s)])
	progress.emit(0.45, "Mobilier urbain et végétation"); await get_tree().process_frame; await _instances(); _landmarks()
	progress.emit(0.80, "Collisions"); await get_tree().process_frame; _colliders(); await get_tree().process_frame
func _shell() -> void:
	var b := FileAccess.get_file_as_bytes(W + "shell.bin"); var n: int = city.shell.size()
	for k in n:
		var o := int(city.shell[k][0]); var nv := int(city.shell[k][1]); var ni := int(city.shell[k][2]); if nv == 0: continue
		var f := b.slice(o, o + nv * 80).to_float32_array(); var idx := b.slice(o + nv * 80, o + nv * 80 + ni * 4).to_int32_array(); var p := PackedVector3Array(); var nn := PackedVector3Array(); var u := PackedVector2Array(); var u2 := PackedVector2Array(); var c := PackedColorArray(); var cu := PackedFloat32Array()
		p.resize(nv); nn.resize(nv); u.resize(nv); u2.resize(nv); c.resize(nv); cu.resize(nv * 4)
		for i in nv:
			var q := i * 20; p[i] = Vector3(f[q], f[q + 1], f[q + 2]); nn[i] = Vector3(f[q + 3], f[q + 4], f[q + 5]); u[i] = Vector2(f[q + 6], f[q + 7]); u2[i] = Vector2(f[q + 8], f[q + 9]); c[i] = Color(f[q + 10], f[q + 11], f[q + 12], f[q + 13]); cu[i * 4] = f[q + 14]; cu[i * 4 + 1] = f[q + 15]; cu[i * 4 + 2] = f[q + 16]; cu[i * 4 + 3] = f[q + 17]
		var arr := []; arr.resize(Mesh.ARRAY_MAX); arr[Mesh.ARRAY_VERTEX] = p; arr[Mesh.ARRAY_NORMAL] = nn; arr[Mesh.ARRAY_TEX_UV] = u; arr[Mesh.ARRAY_TEX_UV2] = u2; arr[Mesh.ARRAY_COLOR] = c; arr[Mesh.ARRAY_CUSTOM0] = cu; arr[Mesh.ARRAY_INDEX] = idx
		var m := ArrayMesh.new(); m.add_surface_from_arrays(Mesh.PRIMITIVE_TRIANGLES, arr, [], {}, Mesh.ARRAY_CUSTOM_RGBA_FLOAT << Mesh.ARRAY_FORMAT_CUSTOM0_SHIFT); var gr := k == n - 1; m.surface_set_material(0, mats.ground if gr else mats.facade)
		var mi := MeshInstance3D.new(); mi.mesh = m; add_child(mi)
		if gr: # collisions exactes des chaussées, trottoirs et bordures
			mi.cast_shadow = GeometryInstance3D.SHADOW_CASTING_SETTING_ON; ground_tris.resize(ni)
			for i in ni: ground_tris[i] = p[idx[i]]
			var sh := ConcavePolygonShape3D.new(); sh.backface_collision = true; sh.set_faces(ground_tris); var cs := CollisionShape3D.new(); cs.shape = sh; static_body.add_child(cs)
func _terrain() -> void:
	var lib: Dictionary = (load("res://assets/baked/terrain.res") as MeshLib).meshes
	for k in lib:
		var mi := MeshInstance3D.new(); mi.mesh = lib[k]; mi.material_override = mats.terrain; add_child(mi)
	var h := HeightMapShape3D.new(); h.map_width = TN; h.map_depth = TN; var d := hmap.duplicate(); for i in d.size(): d[i] /= TS
	h.map_data = d; var cs := CollisionShape3D.new(); cs.shape = h; cs.scale = Vector3.ONE * TS; cs.position = Vector3(TX + TN * TS * 0.5, 0, TZ + TN * TS * 0.5); static_body.add_child(cs)
func _ocean() -> void: # anneaux concentriques : dense près du littoral, léger au large
	var m := ArrayMesh.new(); var p := PackedVector3Array(); var nn := PackedVector3Array(); var idx := PackedInt32Array(); var xs := PackedFloat32Array(); var zs := PackedFloat32Array(); var x := -700.0
	while x < 1650.0: xs.append(x); x += 5.0
	var z := -40.0
	while z < 900.0: zs.append(z); z += 4.0 if z < 420 else 8.0
	xs.insert(0, -1500.0); xs.insert(0, -5000.0); xs.append(2600.0); xs.append(7000.0); zs.append(1400.0); zs.append(2600.0); zs.append(9000.0)
	for j in zs.size(): for i in xs.size(): p.append(Vector3(xs[i], -2.2, zs[j])); nn.append(Vector3.UP)
	var w := xs.size()
	for j in zs.size() - 1: for i in w - 1:
		if zs[j + 1] < 262.0 and (xs[i + 1] < -90.0 or xs[i] > 50.0) and xs[i] > -760.0 and xs[i + 1] < 560.0: continue
		var a := j * w + i; idx.append_array([a, a + 1, a + w, a + 1, a + w + 1, a + w])
	var arr := []; arr.resize(Mesh.ARRAY_MAX); arr[Mesh.ARRAY_VERTEX] = p; arr[Mesh.ARRAY_NORMAL] = nn; arr[Mesh.ARRAY_INDEX] = idx; m.add_surface_from_arrays(Mesh.PRIMITIVE_TRIANGLES, arr)
	mats.ocean = sm("ocean", {hmap = hmap_tex, hrect = Vector4(TX, TZ, TN * TS, TN * TS)}); m.surface_set_material(0, mats.ocean); var mi := MeshInstance3D.new(); mi.mesh = m; mi.cast_shadow = GeometryInstance3D.SHADOW_CASTING_SETTING_OFF; mi.extra_cull_margin = 5.0; add_child(mi)
func _instances() -> void:
	var b := FileAccess.get_file_as_bytes(W + "inst.bin").to_float32_array(); var cnt := 0; var nb: int = city.blocks.size()
	for e in city.inst:
		var mod: String = e[1]; if not props.has(mod): push_warning("module absent " + mod); continue
		var n := int(e[3]); var o := int(e[2]) / 4; var buf := b.slice(o, o + n * 20); var mm := MultiMesh.new(); mm.transform_format = MultiMesh.TRANSFORM_3D; mm.use_colors = true; mm.use_custom_data = true; mm.mesh = props[mod]; mm.instance_count = n; mm.buffer = buf
		var mi := MultiMeshInstance3D.new(); mi.multimesh = mm; var r: float = RANGE.get(mod, 400); if r > 0: mi.visibility_range_end = r * 1.0; mi.visibility_range_end_margin = 12.0
		if mod == "box": for k in n: mm.set_instance_color(k, Color(0.20, 0.27, 0.23))
		if mod in NOSHADOW: mi.cast_shadow = GeometryInstance3D.SHADOW_CASTING_SETTING_OFF
		mi.add_to_group("detail"); mi.set_meta("r", r); add_child(mi)
		if mod.begins_with("tree") or mod == "bush":
			for i in n: var q := i * 20; trees.append(Transform3D(Basis(Vector3(buf[q], buf[q + 4], buf[q + 8]), Vector3(buf[q + 1], buf[q + 5], buf[q + 9]), Vector3(buf[q + 2], buf[q + 6], buf[q + 10])), Vector3(buf[q + 3], buf[q + 7], buf[q + 11]))); tree_kind.append(["tree_plane", "tree_palm", "tree_pine", "bush"].find(mod))
		cnt += 1
		if cnt % 260 == 0: progress.emit(0.45 + 0.32 * cnt / city.inst.size(), "Mobilier urbain et végétation"); await get_tree().process_frame
func put(mod: String, t: Transform3D, col := Color.WHITE, cus := Color(0, 0, 0, 0), rng := 0.0) -> MultiMeshInstance3D:
	return puts(mod, [t], [col], [cus], rng)
func puts(mod: String, ts: Array, cols: Array, cus: Array, rng := 0.0) -> MultiMeshInstance3D:
	var mm := MultiMesh.new(); mm.transform_format = MultiMesh.TRANSFORM_3D; mm.use_colors = true; mm.use_custom_data = true; mm.mesh = props[mod]; mm.instance_count = ts.size()
	for i in ts.size(): mm.set_instance_transform(i, ts[i]); mm.set_instance_color(i, cols[i] if i < cols.size() else Color.WHITE); mm.set_instance_custom_data(i, cus[i] if i < cus.size() else Color(0, 0, 0, 0))
	var mi := MultiMeshInstance3D.new(); mi.multimesh = mm; if rng > 0: mi.visibility_range_end = rng
	add_child(mi); return mi
func _landmarks() -> void:
	var cells := {}
	for t in city.tlights:
		var k := Vector2i(int(t[0]) / 200, int(t[1]) / 200); if not cells.has(k): cells[k] = [[], []]
		cells[k][0].append(Transform3D(Basis(Vector3.UP, t[2]), Vector3(t[0], 0.15, t[1]))); cells[k][1].append(Color(fmod(t[3] * 7.0, 32.0), t[4], 0, 0))
	for k in cells: puts("tlight", cells[k][0], [], cells[k][1], 320.0)
	var stone := Color(0.86, 0.80, 0.70)
	put("phare", Transform3D(Basis(), Vector3(city.phare[0], city.phare[1], city.phare[2])), Color(0.92, 0.91, 0.88)); put("basilique", Transform3D(Basis(Vector3.UP, 0.4), Vector3(city.basilica[0], city.basilica[1], city.basilica[2])), stone)
	put("transbordeur", Transform3D(Basis(), Vector3(-20, 0, 260))); put("cargo", Transform3D(Basis(Vector3.UP, 0), Vector3(-330, -2.2, 312)))
func _colliders() -> void:
	var c := FileAccess.get_file_as_bytes(W + "colliders.bin").to_float32_array(); var bodies := {}; var sp := get_world_3d().space
	for i in range(0, c.size(), 7):
		var k := int(c[i]); if not bodies.has(k): var rb := PhysicsServer3D.body_create(); PhysicsServer3D.body_set_mode(rb, PhysicsServer3D.BODY_MODE_STATIC); PhysicsServer3D.body_set_collision_layer(rb, 1); PhysicsServer3D.body_set_collision_mask(rb, 0); bodies[k] = [rb, []]; PhysicsServer3D.body_attach_object_instance_id(rb, static_body.get_instance_id())
		var bx := BoxShape3D.new(); bx.size = Vector3(c[i + 4], c[i + 5], c[i + 6]); bodies[k][1].append(bx); PhysicsServer3D.body_add_shape(bodies[k][0], bx.get_rid(), Transform3D(Basis(), Vector3(c[i + 1], c[i + 2], c[i + 3])))
	for k in bodies: PhysicsServer3D.body_set_space(bodies[k][0], sp)
	set_meta("bodies", bodies)
func _exit_tree() -> void:
	if has_meta("bodies"): for k in get_meta("bodies"): PhysicsServer3D.free_rid(get_meta("bodies")[k][0])
