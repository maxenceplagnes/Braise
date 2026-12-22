class_name Human extends Node3D
## Personnage animé : locomotion mélangée, actions, visage, regard, armes, ragdoll. Avant = -Z.
static var lib: AnimationLibrary; static var meta: Dictionary; static var mats := {}; static var avgs := {}
var model := ""; var female := false; var root: Node3D; var skel: Skeleton3D; var mesh: MeshInstance3D; var rig: Rigger; var ap: AnimationPlayer; var tree: AnimationTree
var speed := 0.0; var bs := {}; var act_on := 0.0; var act_t := 0.0; var act_loop := false; var act_name := ""; var act_slot := 0; var blink_t := 2.0
var mouth: Array = []; var mouth_t := -1.0; var speaking := false; var smile := 0.0; var brow := 0.0
var gun_node: MeshInstance3D; var gun_kind := ""; var prop_node: Node3D; var dead := false; var sim: PhysicalBoneSimulator3D; var top := Color.GRAY; var lod_skip := 0; var acc := 0.0; var sitting := false; var style := "neutral"
static func load_lib() -> void:
	if lib == null: lib = load("res://assets/baked/anims.res"); meta = JSON.parse_string(FileAccess.get_file_as_string("res://assets/baked/anims_meta.json"))
static func get_mats(m: String) -> Array:
	if mats.has(m): return mats[m]
	var A := []; var sh: Shader = load("res://src/render/human.gdshader")
	for i in 3:
		var t := ShaderMaterial.new(); t.shader = sh; var p: String = "res://assets/chars/%s_%s" % [m, ["body", "head", "head"][i]]; t.set_shader_parameter("kind", i); t.set_shader_parameter("tn", load(p + "_n.jpg")); t.set_shader_parameter("ts", load(p + "_s.jpg"))
		t.set_shader_parameter("tc", load("res://assets/chars/%s_opacity.webp" % m) if i == 2 and ResourceLoader.exists("res://assets/chars/%s_opacity.webp" % m) else load(p + "_c.jpg")); A.append(t)
	mats[m] = A; return A
func setup(m: String) -> Human:
	load_lib(); model = m; var scn: PackedScene = load("res://assets/chars/%s.glb" % m); root = scn.instantiate(); root.rotation.y = PI; add_child(root); skel = root.find_children("*", "Skeleton3D", true, false)[0]; mesh = root.find_children("*", "MeshInstance3D", true, false)[0]; female = m.begins_with("pf") or m in ["ines", "roussel"]
	skel.name = "Skeleton"; skel.unique_name_in_owner = true; var A := get_mats(m)
	for s in mesh.mesh.get_surface_count(): mesh.set_surface_override_material(s, A[["M_body", "M_head", "M_opacity"].find(mesh.mesh.surface_get_material(s).resource_name if mesh.mesh.surface_get_material(s) else mesh.mesh.surface_get_name(s))])
	for i in mesh.mesh.get_blend_shape_count(): bs[String(mesh.mesh.get_blend_shape_name(i))] = i
	if not avgs.has(m):
		avgs[m] = Color(0.12, 0.12, 0.13); var im: Image = (load("res://assets/chars/%s_body_c.jpg" % m) as Texture2D).get_image()
		if im:
			if im.is_compressed(): im.decompress()
			im.resize(4, 4, Image.INTERPOLATE_LANCZOS); var c := Color(0, 0, 0)
			for y in 4: for x in 4: c += im.get_pixel(x, y) / 16.0
			avgs[m] = c.srgb_to_linear()
	top = avgs[m]; mesh.extra_cull_margin = 0.6; mesh.visibility_range_end = 190.0
	rig = Rigger.new(); rig.sk = skel; rig.done = _pose; skel.add_child(rig); _tree(); return self
func a(n: String) -> StringName: return StringName(("f_" if female else "m_") + n)
func has_a(n: String) -> bool: return lib.has_animation(a(n))
func _anim(n: String) -> AnimationNodeAnimation: var x := AnimationNodeAnimation.new(); x.animation = a(n); return x
func _tree() -> void:
	ap = AnimationPlayer.new(); ap.add_animation_library("", lib); root.add_child(ap); ap.root_node = NodePath(".."); ap.owner = root
	var t := AnimationNodeBlendTree.new(); var sp := AnimationNodeBlendSpace1D.new(); sp.min_space = 0; sp.max_space = 7; sp.sync = true
	var W := "walk_neutral"; var R := "run_neutral"; var F := "run_fast_01"
	if style == "cool": W = "walk_cool_01"
	elif style == "slow": W = "walk_stroll_01"
	for p in [["idle_neutral_01", 0.0], [W, 0.0], [R, 0.0], [F, 0.0]]: var v: float = meta[String(a(p[0]))][0]; sp.add_blend_point(_anim(p[0]), v, -1, StringName(p[0]))
	t.add_node(&"loco", sp); t.add_node(&"ts", AnimationNodeTimeScale.new()); t.connect_node(&"ts", 0, &"loco"); var last := &"ts"
	for i in 2: var n := StringName("act%d" % i); var bl := StringName("mix%d" % i); var tsn := StringName("ats%d" % i); t.add_node(n, _anim("idle_neutral_02")); t.add_node(tsn, AnimationNodeTimeScale.new()); t.add_node(StringName("seek%d" % i), AnimationNodeTimeSeek.new()); t.connect_node(StringName("seek%d" % i), 0, n); t.connect_node(tsn, 0, StringName("seek%d" % i)); t.add_node(bl, AnimationNodeBlend2.new()); t.connect_node(bl, 0, last); t.connect_node(bl, 1, tsn); last = bl
	var up := AnimationNodeBlend2.new(); up.filter_enabled = true
	for i in skel.get_bone_count(): var bn := skel.get_bone_name(i); if ["Spine1", "Spine2", "Neck", "Head", "Clavicle", "Arm", "arm", "Hand", "Finger"].any(func(q: String) -> bool: return bn.contains(q)): up.set_filter_path(NodePath("%Skeleton:" + bn), true)
	t.add_node(&"upa", _anim("idle_neutral_02")); t.add_node(&"up", up); t.connect_node(&"up", 0, last); t.connect_node(&"up", 1, &"upa"); t.connect_node(&"output", 0, &"up")
	tree = AnimationTree.new(); tree.tree_root = t; tree.anim_player = NodePath("../" + ap.name) if false else NodePath(""); root.add_child(tree); tree.anim_player = tree.get_path_to(ap); tree.active = true; tree.callback_mode_process = AnimationMixer.ANIMATION_CALLBACK_MODE_PROCESS_MANUAL; tree.set("parameters/loco/blend_position", 0.0); tree.set("parameters/ts/scale", 1.0)
var _mix := [0.0, 0.0]; var _up := 0.0; var _up_t := 0.0
func act(n: String, loop := true, ts := 1.0, start := 0.0) -> void: ## action corps entier, fondu enchaîné
	if not has_a(n): n = _near(n)
	if act_name == n and act_loop and loop: return
	act_slot = 1 - act_slot; var t: AnimationNodeBlendTree = tree.tree_root; (t.get_node(StringName("act%d" % act_slot)) as AnimationNodeAnimation).animation = a(n); tree.set("parameters/seek%d/seek_request" % act_slot, start); tree.set("parameters/ats%d/scale" % act_slot, ts); act_name = n; act_loop = loop; act_t = 9e9 if loop else (meta[String(a(n))][1] - start) / ts
	if _mix[act_slot] < 0.05 or act_slot == 1: _mix[act_slot] = 0.0
func _near(n: String) -> String: ## geste le plus proche quand le clip n'existe pas pour ce corps
	var b := n.rstrip("0123456789_"); for i in range(1, 6): if has_a("%s_0%d" % [b, i]): return "%s_0%d" % [b, i]
	for f in ["gestic_talk_neutral_01", "gestic_talk_neutral_02"] if n.begins_with("gestic_talk") else ["idle_neutral_01", "idle_neutral_02"]: if has_a(f): return f
	return "idle_neutral_01"
func stop_act() -> void: act_name = ""; act_t = 0.0; act_loop = false
func upper(n: String) -> void: ## action du haut du corps, "" pour arrêter
	if n == "": _up_t = 0.0; return
	((tree.tree_root as AnimationNodeBlendTree).get_node(&"upa") as AnimationNodeAnimation).animation = a(n); _up_t = 1.0
func tick(dt: float) -> void:
	if dead: return
	var asp := absf(speed); tree.set("parameters/loco/blend_position", clampf(asp, 0, 5.8)); tree.set("parameters/ts/scale", (1.0 if asp < 5.8 else asp / 5.8) * (1.0 if speed >= 0 else -1.0))
	if act_name != "" and not act_loop: act_t -= dt; if act_t < 0.22: stop_act()
	var on := act_name != ""; var f := dt * 4.5
	if act_slot == 1:
		_mix[1] = move_toward(_mix[1], 1.0 if on else 0.0, f)
		if _mix[1] >= 0.999 or not on: _mix[0] = move_toward(_mix[0], 0.0, f)
	else: _mix[0] = 1.0 if on and _mix[1] > 0.05 else move_toward(_mix[0], 1.0 if on else 0.0, f); _mix[1] = move_toward(_mix[1], 0.0, f)
	tree.set("parameters/mix0/blend_amount", smoothstep(0, 1, _mix[0])); tree.set("parameters/mix1/blend_amount", smoothstep(0, 1, _mix[1])); _up = move_toward(_up, _up_t, dt * 5.0); tree.set("parameters/up/blend_amount", smoothstep(0, 1, _up)); tree.advance(dt); _face(dt)
func _process(dt: float) -> void:
	if dead: return
	acc += dt; var c := get_viewport().get_camera_3d(); var d := 10.0 if c == null else c.global_position.distance_to(global_position); var step := 0.0 if d < 28 else (0.033 if d < 60 else (0.08 if d < 120 else 0.3)); if acc < step: return
	tick(minf(acc, 0.35)); acc = 0.0
func _pose() -> void:
	if sitting: root.position = -(global_transform.affine_inverse() * (skel.global_transform * skel.get_bone_global_pose(0).origin) - root.position)
	if gun_node: gun_node.transform = _gun_xf()
	if prop_node: var h := skel.get_bone_global_pose(rig.b(prop_bone)); prop_node.transform = Transform3D(h.basis.orthonormalized(), h.origin) * prop_off
var prop_bone := "L Hand"; var prop_off := Transform3D()
func prop(kind: String, bone := "L Hand", off := Transform3D()) -> void:
	if prop_node: prop_node.queue_free(); prop_node = null
	if kind != "": prop_bone = bone; prop_off = off; var m := MeshInstance3D.new(); m.mesh = item_mesh(kind); root.add_child(m); prop_node = m
func _gun_xf() -> Transform3D: # l'arme vit sous root ; suit la main hors visée
	if rig.aim > 0.55: return rig.gun
	var h := skel.get_bone_global_pose(rig.b("R Hand")); var bb := h.basis.orthonormalized(); var held := Transform3D(Basis(-bb.y, bb.z, -bb.x), h.origin + bb.x * 0.085 + bb.y * 0.035)
	return held
func give(kind: String) -> void:
	if gun_kind == kind: return
	gun_kind = kind; if gun_node: gun_node.queue_free(); gun_node = null
	rig.long_gun = kind in ["pompe", "fusil", "smg"]
	if kind != "": gun_node = MeshInstance3D.new(); gun_node.mesh = item_mesh(kind); root.add_child(gun_node)
static func item_mesh(kind: String) -> Mesh:
	var m: ArrayMesh = (load("res://assets/baked/props.res") as MeshLib).meshes[kind]
	for s in m.get_surface_count(): if m.surface_get_material(s) is StandardMaterial3D or m.surface_get_material(s) == null: var pm := ShaderMaterial.new(); pm.shader = load("res://src/render/props.gdshader"); m.surface_set_material(s, pm)
	return m
func bone_world(n: String) -> Transform3D: return skel.global_transform * skel.get_bone_global_pose(rig.b(n))
func muzzle() -> Vector3: return gun_node.global_transform * Vector3(0, 0.06, {"pistolet": -0.17, "smg": -0.38, "pompe": -0.63, "fusil": -0.6}.get(gun_kind, -0.2)) if gun_node else bone_world("R Hand").origin
# --- visage ---
func shape(n: String, v: float) -> void: if bs.has(n): mesh.set_blend_shape_value(bs[n], v)
func speak(track: Array) -> void: mouth = track; mouth_t = 0.0; speaking = true ## track : [[t, visème 0-14, force], …]
func hush() -> void: speaking = false
const VIS := ["", "AA_VI_01", "AA_VI_02", "AA_VI_03", "AA_VI_04", "AA_VI_05", "AA_VI_06", "AA_VI_07", "AA_VI_08", "AA_VI_09", "AA_VI_10", "AA_VI_11", "AA_VI_12", "AA_VI_13", "AA_VI_14"]
var _vis: Array = []; var _vw := PackedFloat32Array()
func _face(dt: float) -> void:
	blink_t -= dt; if blink_t < -0.16: blink_t = randf_range(1.6, 5.5)
	var bl := 0.0 if blink_t > 0 else sin(clampf(-blink_t / 0.16, 0, 1) * PI); shape("AK_09_EyeBlinkLeft", bl); shape("AK_10_EyeBlinkRight", bl)
	if bs.size() < 6: return
	if _vis.is_empty():
		_vis.resize(15); _vw.resize(15); for k in bs: if String(k).begins_with("AA_VI_"): _vis[int(String(k).substr(6, 2))] = bs[k]
	var tg := PackedFloat32Array(); tg.resize(15)
	if speaking:
		mouth_t += dt; var i := 0; while i < mouth.size() and float(mouth[i][0]) <= mouth_t: i += 1
		if i >= mouth.size(): speaking = false
		elif i > 0: tg[int(mouth[i - 1][1])] = mouth[i - 1][2]; var u := clampf(1.0 - (float(mouth[i][0]) - mouth_t) / 0.07, 0, 1); tg[int(mouth[i][1])] = maxf(tg[int(mouth[i][1])], u * float(mouth[i][2]))
	for i in range(1, 15): _vw[i] = lerpf(_vw[i], tg[i], 1.0 - exp(-dt * 22.0)); if _vis[i] != null: mesh.set_blend_shape_value(_vis[i], _vw[i])
# --- ragdoll ---
const RAG := [["Pelvis", "Spine1", 0.13, 12], ["Spine1", "Neck", 0.15, 20], ["Head", "", 0.11, 5], ["L UpperArm", "L Forearm", 0.05, 2.5], ["L Forearm", "L Hand", 0.045, 2], ["R UpperArm", "R Forearm", 0.05, 2.5], ["R Forearm", "R Hand", 0.045, 2], ["L Thigh", "L Calf", 0.075, 8], ["L Calf", "L Foot", 0.06, 5], ["R Thigh", "R Calf", 0.075, 8], ["R Calf", "R Foot", 0.06, 5]]
var bodies: Array[PhysicalBone3D] = []
func ragdoll(vel: Vector3, impulse := Vector3.ZERO, at := Vector3.ZERO) -> void:
	if dead: return
	dead = true; tree.active = false; rig.active = false; if gun_node: gun_node.queue_free(); gun_node = null
	sim = PhysicalBoneSimulator3D.new(); skel.add_child(sim)
	for r in RAG:
		var i := rig.b(r[0]); if i < 0: continue
		var g := skel.get_bone_global_pose(i); var e := g.origin + g.basis.x.normalized() * 0.16 if r[1] == "" else skel.get_bone_global_pose(rig.b(r[1])).origin; var L := maxf(g.origin.distance_to(e), 0.1); var dir := (e - g.origin).normalized(); var pb := PhysicalBone3D.new(); pb.bone_name = Rigger.P + r[0]; pb.mass = r[3]; pb.collision_layer = 8; pb.collision_mask = 1 | 2; pb.friction = 0.9; pb.linear_damp = 0.15; pb.angular_damp = 1.6
		var cb := Basis(Rigger.arc(Vector3.UP, dir)); var cs := CollisionShape3D.new(); var cap := CapsuleShape3D.new(); cap.radius = minf(r[2], L * 0.49 + 0.02); cap.height = maxf(L, cap.radius * 2.05); cs.shape = cap; cs.transform = Transform3D(g.basis.orthonormalized().inverse() * cb, g.basis.orthonormalized().inverse() * (dir * L * 0.5)); pb.add_child(cs)
		if r[0] != "Pelvis":
			pb.joint_type = PhysicalBone3D.JOINT_TYPE_CONE; pb.set("joint_constraints/swing_span", {"Head": 35.0, "Spine1": 25.0}.get(r[0], 55.0 if not String(r[0]).contains("Calf") and not String(r[0]).contains("Forearm") else 70.0)); pb.set("joint_constraints/twist_span", 20.0)
		sim.add_child(pb); bodies.append(pb)
	sim.physical_bones_start_simulation()
	for pb in bodies: PhysicsServer3D.body_set_state(pb.get_rid(), PhysicsServer3D.BODY_STATE_LINEAR_VELOCITY, vel)
	if impulse != Vector3.ZERO:
		var best: PhysicalBone3D = bodies[1]; for pb in bodies: if pb.global_position.distance_to(at) < best.global_position.distance_to(at): best = pb
		best.apply_central_impulse(impulse); bodies[0].apply_central_impulse(impulse * 0.5)
	get_tree().create_timer(9.0).timeout.connect(func() -> void: for pb in bodies: if is_instance_valid(pb): PhysicsServer3D.body_set_mode(pb.get_rid(), PhysicsServer3D.BODY_MODE_KINEMATIC))
# --- rayons : silhouettes en boîtes ---
const LIMBS := [["Pelvis", "Spine1", 0.30, 0.20], ["Spine1", "Neck", 0.36, 0.21], ["Head", "", 0.17, 0.20], ["L UpperArm", "L Forearm", 0.09, 0.09], ["L Forearm", "L Hand", 0.08, 0.08], ["R UpperArm", "R Forearm", 0.09, 0.09], ["R Forearm", "R Hand", 0.08, 0.08], ["L Thigh", "L Calf", 0.15, 0.15], ["L Calf", "L Foot", 0.11, 0.11], ["R Thigh", "R Calf", 0.15, 0.15], ["R Calf", "R Foot", 0.11, 0.11]]
var _prev := Transform3D()
func rt_fill(rt: RTScene) -> void:
	if not is_inside_tree() or not is_visible_in_tree(): return
	var gt := skel.get_global_transform_interpolated()
	for l in LIMBS:
		var p := gt * skel.get_bone_global_pose(rig.b(l[0])).origin; var q := p + Vector3(0, 0.2, 0) if l[1] == "" else gt * skel.get_bone_global_pose(rig.b(l[1])).origin; var d := q - p; var L := d.length(); if L < 0.02: continue
		var y := d / L; var x := gt.basis.x.slide(y).normalized(); var z := x.cross(y); rt.inst("membre", Transform3D(Basis(x * l[2], y * (L + 0.05), z * l[3]), (p + q) * 0.5), Color(0.42, 0.27, 0.20) if l[1] == "" else top, 0, 0, 2)
	var pel := gt * skel.get_bone_global_pose(0).origin; var bx := Transform3D(Basis.from_scale(Vector3(1.0, 1.15, 1.0)), Vector3(pel.x, pel.y + 0.05, pel.z)); rt.obb(bx, _prev if _prev != Transform3D() and _prev.origin.distance_to(bx.origin) < 2.0 else bx, 2); _prev = bx
