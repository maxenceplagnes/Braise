class_name CarVisual extends Node3D
## Apparence d'une voiture : caisse, roues, feux, déformations, RT.
var kind := "compacte"; var body := Node3D.new(); var painted: Array[GeometryInstance3D] = []; var wheels: Array[Node3D] = []; var paint := Color.WHITE; var misc := Vector4(); var hits: Array[Vector4] = []; var lights := Vector4(); var spots: Array[SpotLight3D] = []; var info: Dictionary; var wheel_r := 0.33
func setup(k: String, col: Color, metal := 0.5, livery := 0) -> CarVisual:
	CarLib.load_all(); kind = k; info = CarLib.info[k]; wheel_r = info.wr; add_child(body); paint = Color(col.r, col.g, col.b, metal); misc = Vector4(randi() % 16, randf() * (0.05 if k == "heros" else 0.35), livery, 0)
	if k == "heros": _hero(); apply(); return self
	var mi := MeshInstance3D.new(); mi.mesh = CarLib.meshes[k]; body.add_child(mi); painted.append(mi)
	if livery == 1: var g := MeshInstance3D.new(); g.mesh = CarLib.meshes.gyro; g.position = Vector3(0, info.H - 0.02, 0.15); body.add_child(g); painted.append(g)
	if livery == 2: var g := MeshInstance3D.new(); g.mesh = CarLib.meshes.taxi; g.position = Vector3(0, info.H - 0.02, 0.1); body.add_child(g); painted.append(g)
	var wp := CarLib.wheel_pos(k)
	for i in 4:
		var h := Node3D.new(); h.position = wp[i]; add_child(h); var w := MeshInstance3D.new(); w.mesh = CarLib.meshes["roue%d" % int(info.rim)]; w.scale = Vector3.ONE * (info.wr / [0.315, 0.35, 0.35, 0.345][int(info.rim)]); if i % 2 == 1: w.rotation.y = PI
		h.add_child(w); wheels.append(h); w.visibility_range_end = 220
	apply(); return self
var doors := []; var steer: Node3D; var steer_axis := Vector3.FORWARD
func _hero() -> void:
	var g: Node3D = CarLib.hero_scene.instantiate(); body.add_child(g); var wheel_mesh: Mesh
	for n in g.find_children("*", "MeshInstance3D", true, false):
		var mi := n as MeshInstance3D
		for s in mi.mesh.get_surface_count(): var m := mi.mesh.surface_get_material(s); if m and CarLib.mats.has(m.resource_name): mi.set_surface_override_material(s, CarLib.mats[m.resource_name])
		if mi.name == "roue":
			var wp := CarLib.wheel_pos("heros")
			for i in 4:
				var h := Node3D.new(); h.position = wp[i]; add_child(h); var w := MeshInstance3D.new(); w.mesh = mi.mesh; for s in mi.mesh.get_surface_count(): w.set_surface_override_material(s, mi.get_surface_override_material(s))
				if i % 2 == 1: w.rotation.y = PI
				h.add_child(w); wheels.append(h)
			mi.queue_free(); continue
		painted.append(mi); if mi.name == "volant": steer = mi
		if String(mi.name).begins_with("porte"): doors.append(mi)
func apply() -> void:
	for p in painted: p.set_instance_shader_parameter("paint", paint); p.set_instance_shader_parameter("lights", lights); p.set_instance_shader_parameter("misc", misc)
func set_lights(head: float, brake: float, left := 0.0, right := 0.0, gyro := 0.0) -> void:
	var v := Vector4(head, brake, left, right); if v == lights and gyro == misc.w: return
	lights = v; misc.w = gyro; apply()
	for s in spots: s.visible = head > 0.5
func add_headlights(shadow := false) -> void: # réservé aux véhicules proches du joueur
	if spots.size(): return
	for sx in [-0.6, 0.6]:
		var s := SpotLight3D.new(); s.position = Vector3(sx, 0.66, -info.L / 2.0 - 0.02); s.rotation_degrees = Vector3(-4.0, sx * -3.0, 0); s.spot_range = 55; s.spot_angle = 34; s.spot_angle_attenuation = 1.6; s.spot_attenuation = 1.35; s.light_energy = 13.0; s.light_color = Color(1.0, 0.95, 0.86); s.shadow_enabled = shadow and sx > 0; s.light_volumetric_fog_energy = 1.2; s.visible = lights.x > 0.5; body.add_child(s); spots.append(s)
func hit(local: Vector3, force: float) -> void:
	var f := clampf(force, 0.0, 1.0); if f < 0.08: return
	for i in hits.size():
		if Vector3(hits[i].x, hits[i].y, hits[i].z).distance_to(local) < 0.7: hits[i].w = minf(1.0, hits[i].w + f * 0.5); _hits(); return
	if hits.size() < 5: hits.append(Vector4(local.x, local.y, local.z, f))
	else: hits[randi() % 5] = Vector4(local.x, local.y, local.z, f)
	_hits()
func _hits() -> void: for i in hits.size(): for p in painted: p.set_instance_shader_parameter("hit%d" % i, hits[i])
func repair() -> void: hits.clear(); for i in 5: for p in painted: p.set_instance_shader_parameter("hit%d" % i, Vector4())
func rt_box() -> Transform3D: return global_transform_i() * Transform3D(Basis.from_scale(Vector3(info.W * 0.5 + 0.55, info.H * 0.5 + 0.15, info.L * 0.5 + 0.2)), Vector3(0, info.H * 0.5, 0))
func global_transform_i() -> Transform3D: return body.get_global_transform_interpolated() if is_inside_tree() else transform
static func rt_register(rt: RTScene) -> void:
	CarLib.load_all(); var t := FileAccess.get_file_as_bytes("res://assets/cars/rt_tris.bin").to_vector3_array(); var m := FileAccess.get_file_as_bytes("res://assets/cars/rt_mats.bin")
	rt.add_geo("heros", FileAccess.get_file_as_bytes("res://assets/cars/heros_rt.bin").to_vector3_array(), PackedInt32Array(Array(FileAccess.get_file_as_bytes("res://assets/cars/heros_rtm.bin"))))
	for k in CarLib.info:
		if k == "heros": continue
		var o := int(CarLib.info[k].rt[0]); var n := int(CarLib.info[k].rt[1]); var mm := PackedInt32Array(); mm.resize(n); for i in n: mm[i] = m[o + i]
		rt.add_geo(k, t.slice(o * 3, (o + n) * 3), mm)
