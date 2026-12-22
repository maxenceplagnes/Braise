class_name Fx extends Node3D
## Particules et décalques réutilisables.
var pool := {}; var holes: Array[Decal] = []; var hi := 0; var skids: MeshInstance3D; var tr_mm := MultiMesh.new(); var tr := []; var lights: Array[OmniLight3D] = []; var li := 0; var soft: Texture2D; var spark_tex: Texture2D
var sk_v := PackedVector3Array(); var sk_n := 0; const SKM := 1400; var sk_mm := MultiMesh.new(); var sk_i := 0; var sk_last := {}; var rain: GPUParticles3D; var splash: GPUParticles3D
func _ready() -> void:
	physics_interpolation_mode = Node.PHYSICS_INTERPOLATION_MODE_OFF; soft = _tex(false); var pf0: Texture2D = load("res://assets/tex/bouffee.png"); spark_tex = _tex(true)
	pool.fumee = _mk(10, 26, 1.6, pf0, Color(0.72, 0.72, 0.74, 0.30), 0.5, 2.6, 0.6, Vector3(0, 0.5, 0), 0.5, false); pool.poussiere = _mk(10, 14, 0.9, soft, Color(0.55, 0.50, 0.43, 0.42), 0.25, 1.1, 1.2, Vector3(0, 0.2, 0), 1.0, true); pool.etincelle = _mk(12, 18, 0.55, spark_tex, Color(4.5, 2.8, 1.0, 1.0), 0.035, 0.02, 6.5, Vector3(0, -9, 0), 1.0, true, true); pool.sang = _mk(10, 16, 0.5, soft, Color(0.20, 0.004, 0.004, 0.85), 0.05, 0.14, 2.6, Vector3(0, -7, 0), 1.0, true); pool.feu = _mk(6, 40, 0.8, pf0, Color(2.2, 0.75, 0.16, 0.8), 0.6, 1.2, 1.3, Vector3(0, 3.0, 0), 0.0, false, true); pool.noire = _mk(6, 34, 3.2, pf0, Color(0.05, 0.048, 0.046, 0.8), 0.9, 3.8, 1.4, Vector3(0.3, 2.2, 0), 0.0, false); pool.boum = _mk(4, 44, 1.0, pf0, Color(1.7, 0.62, 0.13, 0.75), 1.0, 4.2, 9.0, Vector3(0, 2.0, 0), 1.0, true, true); pool.debris = _mk(8, 26, 1.6, spark_tex, Color(0.05, 0.05, 0.055, 1.0), 0.09, 0.09, 7.0, Vector3(0, -9.8, 0), 1.0, true); pool.verre = _mk(6, 30, 0.9, spark_tex, Color(0.75, 0.85, 0.9, 0.9), 0.04, 0.04, 3.5, Vector3(0, -9.8, 0), 1.0, true); pool.eau = _mk(5, 40, 1.1, soft, Color(0.85, 0.9, 0.95, 0.5), 0.3, 1.0, 5.0, Vector3(0, -9.8, 0), 1.0, true)
	var q := QuadMesh.new(); q.size = Vector2(1, 1); var m := ShaderMaterial.new(); m.shader = Shader.new(); m.shader.code = "shader_type spatial; render_mode unshaded, blend_add, cull_disabled, depth_draw_never, shadows_disabled; void vertex(){ vec3 a = (MODEL_MATRIX * vec4(0,0,0.5,1)).xyz, b = (MODEL_MATRIX * vec4(0,0,-0.5,1)).xyz; vec3 d = normalize(b - a); vec3 s = normalize(cross(d, CAMERA_POSITION_WORLD - (a + b) * 0.5)); vec3 w = mix(a, b, UV.y) + s * (UV.x - 0.5) * 0.035; POSITION = PROJECTION_MATRIX * VIEW_MATRIX * vec4(w, 1.0); } void fragment(){ ALBEDO = vec3(1.0, 0.72, 0.36) * 5.0; ALPHA = COLOR.a * (1.0 - abs(UV.x - 0.5) * 2.0); }"; q.material = m; tr_mm.transform_format = MultiMesh.TRANSFORM_3D; tr_mm.use_colors = true; tr_mm.mesh = q; tr_mm.instance_count = 48; var ti := MultiMeshInstance3D.new(); ti.multimesh = tr_mm; ti.custom_aabb = AABB(Vector3(-3000, -100, -3000), Vector3(6000, 600, 6000)); ti.cast_shadow = GeometryInstance3D.SHADOW_CASTING_SETTING_OFF; add_child(ti); for i in 48: tr_mm.set_instance_color(i, Color(1, 1, 1, 0)); tr_mm.set_instance_transform(i, Transform3D(Basis.from_scale(Vector3.ONE * 0.001), Vector3(0, -50, 0))); tr.append(0.0)
	for i in 5: var l := OmniLight3D.new(); l.omni_range = 9; l.light_energy = 0; l.visible = false; l.light_color = Color(1, 0.7, 0.4); add_child(l); lights.append(l)
	for i in 60: var d := Decal.new(); d.size = Vector3(0.13, 0.25, 0.13); d.texture_albedo = _hole(); d.visible = false; d.distance_fade_enabled = true; d.distance_fade_begin = 30; d.distance_fade_length = 10; add_child(d); holes.append(d)
	var sq := QuadMesh.new(); sq.size = Vector2(1, 1); sq.orientation = PlaneMesh.FACE_Y; var sm := StandardMaterial3D.new(); sm.albedo_color = Color(0.012, 0.012, 0.013, 1); sm.vertex_color_use_as_albedo = true; sm.transparency = BaseMaterial3D.TRANSPARENCY_ALPHA; sm.roughness = 0.75; sm.render_priority = -1; sm.shading_mode = BaseMaterial3D.SHADING_MODE_PER_PIXEL; sq.material = sm; sk_mm.transform_format = MultiMesh.TRANSFORM_3D; sk_mm.use_colors = true; sk_mm.mesh = sq; sk_mm.instance_count = SKM; for i in SKM: sk_mm.set_instance_transform(i, Transform3D(Basis.from_scale(Vector3.ONE * 0.001), Vector3(0, -50, 0)))
	skids = MeshInstance3D.new(); var si := MultiMeshInstance3D.new(); si.multimesh = sk_mm; si.cast_shadow = GeometryInstance3D.SHADOW_CASTING_SETTING_OFF; si.custom_aabb = AABB(Vector3(-3000, -100, -3000), Vector3(6000, 600, 6000)); add_child(si); _rain()
func _tex(hard: bool) -> Texture2D: var g := GradientTexture2D.new(); g.width = 64; g.height = 64; g.fill = GradientTexture2D.FILL_RADIAL; g.fill_from = Vector2(0.5, 0.5); g.fill_to = Vector2(1.0, 0.5); var gr := Gradient.new(); gr.offsets = PackedFloat32Array([0.0, 0.5, 1.0] if hard else [0.0, 0.45, 1.0]); gr.colors = PackedColorArray([Color(1, 1, 1, 1), Color(1, 1, 1, 0.9 if hard else 0.38), Color(1, 1, 1, 0)]); g.gradient = gr; return g
static var _ht: Texture2D
func _hole() -> Texture2D:
	if _ht == null: var g := GradientTexture2D.new(); g.width = 32; g.height = 32; g.fill = GradientTexture2D.FILL_RADIAL; g.fill_from = Vector2(0.5, 0.5); g.fill_to = Vector2(1.0, 0.5); var gr := Gradient.new(); gr.offsets = PackedFloat32Array([0.0, 0.3, 0.45, 1.0]); gr.colors = PackedColorArray([Color(0.01, 0.01, 0.01, 1), Color(0.03, 0.03, 0.03, 1), Color(0.45, 0.42, 0.38, 0.7), Color(0.5, 0.47, 0.42, 0)]); g.gradient = gr; _ht = g
	return _ht
func _mk(n: int, amount: int, life: float, tex: Texture2D, col: Color, s0: float, s1: float, vel: float, grav: Vector3, expl: float, one: bool, glow := false) -> Array:
	var A := []; var pm := ParticleProcessMaterial.new(); pm.direction = Vector3(0, 0, -1) if one else Vector3.UP; pm.spread = 55 if one else 28; pm.initial_velocity_min = vel * 0.35; pm.initial_velocity_max = vel; pm.gravity = grav; pm.damping_min = 0.6; pm.damping_max = 1.6; pm.scale_min = 0.7; pm.scale_max = 1.3; pm.angle_min = 0; pm.angle_max = 360; var c := Curve.new(); c.add_point(Vector2(0, s0 / maxf(s0, s1))); c.add_point(Vector2(1, s1 / maxf(s0, s1))); var ct := CurveTexture.new(); ct.curve = c; pm.scale_curve = ct; var gr := Gradient.new(); gr.colors = PackedColorArray([Color(1, 1, 1, 0.0 if not one else 1.0), Color(1, 1, 1, 1), Color(1, 1, 1, 0)]); gr.offsets = PackedFloat32Array([0, 0.12, 1]); var gt := GradientTexture1D.new(); gt.gradient = gr; pm.color_ramp = gt; pm.emission_shape = ParticleProcessMaterial.EMISSION_SHAPE_SPHERE; pm.emission_sphere_radius = s0 * 0.5
	var q := QuadMesh.new(); q.size = Vector2.ONE * maxf(s0, s1); var m := StandardMaterial3D.new(); m.albedo_texture = tex; m.albedo_color = col; m.transparency = BaseMaterial3D.TRANSPARENCY_ALPHA; m.vertex_color_use_as_albedo = true; m.billboard_mode = BaseMaterial3D.BILLBOARD_PARTICLES; m.billboard_keep_scale = true; m.proximity_fade_enabled = not one; m.proximity_fade_distance = 0.6
	if glow: m.shading_mode = BaseMaterial3D.SHADING_MODE_UNSHADED; m.blend_mode = BaseMaterial3D.BLEND_MODE_ADD
	else: m.shading_mode = BaseMaterial3D.SHADING_MODE_PER_VERTEX if false else BaseMaterial3D.SHADING_MODE_PER_PIXEL; m.roughness = 1.0; m.metallic_specular = 0.0
	q.material = m
	for i in n: var p := GPUParticles3D.new(); p.amount = amount; p.lifetime = life; p.one_shot = one; p.explosiveness = expl; p.process_material = pm; p.draw_pass_1 = q; p.emitting = false; p.local_coords = false; p.cast_shadow = GeometryInstance3D.SHADOW_CASTING_SETTING_OFF; p.visibility_aabb = AABB(Vector3(-8, -4, -8), Vector3(16, 14, 16)); add_child(p); A.append(p)
	A.append(0); return A
func burst(k: String, p: Vector3, d := Vector3.UP, ratio := 1.0) -> void:
	var A: Array = pool[k]; var i: int = A[-1]; A[-1] = (i + 1) % (A.size() - 1); var n: GPUParticles3D = A[i]; n.global_transform = Transform3D(Basis.looking_at(d.normalized() if d.length() > 0.01 else Vector3.UP, Vector3.UP if absf(d.normalized().y) < 0.95 else Vector3.RIGHT), p); n.amount_ratio = ratio; n.restart()
func _flash(p: Vector3, e: float, r: float, dur: float, col := Color(1, 0.7, 0.4)) -> void:
	var l := lights[li]; li = (li + 1) % lights.size(); l.position = p; l.omni_range = r; l.light_color = col; l.light_energy = e; l.visible = true; var tw := create_tween(); tw.tween_property(l, "light_energy", 0.0, dur); tw.tween_callback(func() -> void: l.visible = false)
func muzzle(p: Vector3, d: Vector3, w: String) -> void: _flash(p + d * 0.2, 3.0 if w != "pompe" else 5.0, 8.0, 0.06); burst("etincelle", p, d, 0.3)
func tracer(a: Vector3, b: Vector3) -> void:
	if a.distance_to(b) < 3.0: return
	var i := 0; for k in tr.size(): if tr[k] < tr[i]: i = k
	var d := b - a; var L := d.length(); var m := a + d * 0.5; tr_mm.set_instance_transform(i, Transform3D(Basis.looking_at(d / L, Vector3.UP if absf(d.y / L) < 0.98 else Vector3.RIGHT).scaled_local(Vector3(1, 1, L)), m)); tr[i] = 1.0
func spark(p: Vector3, n: Vector3, _c := 6) -> void: burst("etincelle", p, n, 0.6)
func blood(p: Vector3, d: Vector3) -> void: burst("sang", p, -d + Vector3.UP * 0.3)
func hole(p: Vector3, n: Vector3) -> void:
	burst("poussiere", p, n, 0.6); var d := holes[hi]; hi = (hi + 1) % holes.size(); d.visible = true; d.global_transform = Transform3D(Basis(Rigger.arc(Vector3.UP, n)), p)
func crash(p: Vector3, f: float, v: Vector3) -> void:
	burst("etincelle", p, v + Vector3.UP * 2, clampf(f * 1.6, 0.2, 1)); if f > 0.3: burst("debris", p, Vector3.UP + v * 0.1); burst("verre", p, Vector3.UP + v * 0.1)
	if f > 0.2: burst("poussiere", p, Vector3.UP)
func explosion(p: Vector3, who: Node = null) -> void:
	burst("boum", p); burst("debris", p); burst("noire", p); _flash(p + Vector3.UP, 45, 42, 0.7); Snd.at("explosion", p, 4.0); Combat.blast(p, 9.0, 90.0, who); if who is Car: var n := fire(who, 14.0)
func fire(on: Node3D, dur := 7.0) -> Node3D:
	var h := Node3D.new(); on.add_child(h); h.position = Vector3(0, 0.75, -1.2 if on is Car else 0.0); for k in ["feu", "noire"]: var src: GPUParticles3D = pool[k][0]; var p := src.duplicate() as GPUParticles3D; p.emitting = true; h.add_child(p)
	var l := OmniLight3D.new(); l.light_color = Color(1, 0.5, 0.18); l.omni_range = 11; l.light_energy = 5; h.add_child(l); var t := get_tree().create_timer(dur); t.timeout.connect(func() -> void: if is_instance_valid(h): h.queue_free())
	return h
var _sm := {}
func tyre(c: Car, dt: float) -> void: ## fumée et traces de pneus
	for i in 4:
		var k := c.get_instance_id() * 4 + i; var s := c.slip[i]
		if s < 0.32 or c.comp[i] <= 0.0 or c.speed < 1.5: sk_last.erase(k); continue
		var p := c.contact[i]; var wet := G.sky.wet
		if sk_last.has(k):
			var a: Vector3 = sk_last[k]; var L := a.distance_to(p); if L < 0.28: continue
			if L < 2.5: var d := (p - a) / L; sk_mm.set_instance_transform(sk_i, Transform3D(Basis(d.cross(Vector3.UP).normalized() * 0.21, Vector3.UP, -d * (L * 1.06)), (a + p) * 0.5 + Vector3(0, 0.012 + 0.0005 * (sk_i % 8), 0))); sk_mm.set_instance_color(sk_i, Color(1, 1, 1, clampf(s * 0.62, 0, 0.62) * (1.0 - wet * 0.8))); sk_i = (sk_i + 1) % SKM
		sk_last[k] = p; _sm[k] = _sm.get(k, 0.0) + dt * s * 9.0; if _sm[k] > 1.0 and s > 0.45: _sm[k] = 0.0; puff(p + Vector3.UP * 0.15, c.linear_velocity * 0.25, wet)
var pf: GPUParticles3D
func puff(p: Vector3, v: Vector3, wet: float) -> void:
	if pf == null: pf = pool.fumee[0].duplicate(); pf.amount = 260; pf.lifetime = 1.5; pf.emitting = false; pf.visibility_aabb = AABB(Vector3(-4000, -200, -4000), Vector3(8000, 900, 8000)); add_child(pf); pf.position = Vector3()
	pf.emit_particle(Transform3D(Basis(), p), v + Vector3(randf_range(-0.6, 0.6), 0.7, randf_range(-0.6, 0.6)), Color(1, 1, 1, 0.8 * (1.0 - wet * 0.4)), Color(), GPUParticles3D.EMIT_FLAG_POSITION | GPUParticles3D.EMIT_FLAG_VELOCITY | GPUParticles3D.EMIT_FLAG_COLOR)
func _rain() -> void:
	rain = GPUParticles3D.new(); rain.amount = 6000; rain.lifetime = 0.75; rain.preprocess = 0.5; rain.visibility_aabb = AABB(Vector3(-20, -16, -20), Vector3(40, 32, 40)); var pm := ParticleProcessMaterial.new(); pm.emission_shape = ParticleProcessMaterial.EMISSION_SHAPE_BOX; pm.emission_box_extents = Vector3(15, 1, 15); pm.direction = Vector3(0.16, -1, 0.05); pm.spread = 1.5; pm.initial_velocity_min = 17; pm.initial_velocity_max = 21; pm.gravity = Vector3(0, -4, 0); rain.process_material = pm; var q := QuadMesh.new(); q.size = Vector2(0.007, 0.55); var m := StandardMaterial3D.new(); m.shading_mode = BaseMaterial3D.SHADING_MODE_PER_VERTEX; m.transparency = BaseMaterial3D.TRANSPARENCY_ALPHA; m.albedo_color = Color(0.75, 0.82, 0.92, 0.20); m.distance_fade_mode = BaseMaterial3D.DISTANCE_FADE_PIXEL_ALPHA; m.distance_fade_min_distance = 0.9; m.distance_fade_max_distance = 5.5; m.billboard_mode = BaseMaterial3D.BILLBOARD_FIXED_Y; m.backlight_enabled = true; m.backlight = Color(0.5, 0.5, 0.5); q.material = m; rain.draw_pass_1 = q; rain.cast_shadow = GeometryInstance3D.SHADOW_CASTING_SETTING_OFF; rain.emitting = false; rain.local_coords = false; add_child(rain)
func _process(dt: float) -> void:
	for i in tr.size(): if tr[i] > 0.0: tr[i] -= dt * 11.0; tr_mm.set_instance_color(i, Color(1, 1, 1, maxf(0.0, tr[i])))
	if G.cam and G.sky: var c: Vector3 = G.cam.cam.global_position; rain.global_position = c + Vector3(0, 8.5, 0) - G.cam.cam.global_basis.z * 5.0; rain.emitting = G.sky.rain > 0.04; rain.amount_ratio = clampf(G.sky.rain, 0.05, 1.0)
	for c in get_tree().get_nodes_in_group("autos"): if not c.rail and c.speed > 1.5: tyre(c, dt)
