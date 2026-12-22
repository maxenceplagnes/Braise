class_name CamRig extends Node3D
## Caméra : épaule, poursuite, capot, cinématique, photo.
var cam := Camera3D.new(); var yaw := 0.0; var pitch := -0.12; var mode := "pied"; var view := 0; var shake := 0.0; var dist := 3.4; var aim := 0.0; var fov := 68.0; var recoil := 0.0; var idle := 9.0; var pos_s := Vector3(); var lag := Vector3(); var vel_s := Vector3(); var cine := {}; var t := 0.0; var roll := 0.0; var free_v := Vector3(); var side := 1.0
func _ready() -> void:
	cam.near = 0.06; cam.far = 9000; cam.physics_interpolation_mode = Node.PHYSICS_INTERPOLATION_MODE_OFF; physics_interpolation_mode = Node.PHYSICS_INTERPOLATION_MODE_OFF; add_child(cam); cam.make_current(); process_priority = 500
func _input(e: InputEvent) -> void:
	if e is InputEventMouseMotion and Input.mouse_mode == Input.MOUSE_MODE_CAPTURED and mode != "cine": var s: float = 0.0021 * G.cfg.sens * lerpf(1.0, 0.55, aim); yaw -= e.relative.x * s; pitch = clampf(pitch - e.relative.y * s * (-1.0 if G.cfg.invert else 1.0), -1.25, 0.95); idle = 0.0
func dir() -> Vector3: return -Basis.from_euler(Vector3(pitch, yaw, 0)).z
func flat() -> Basis: return Basis(Vector3.UP, yaw)
func kick(f: float) -> void: shake = minf(1.2, shake + f * G.cfg.shake)
func at(p: Vector3, look: Vector3, f := 45.0, to := Vector3.INF, look2 := Vector3.INF, dur := 6.0) -> void: ## plan de cinéma, avec mouvement lent optionnel
	mode = "cine"; cine = {a = p, la = look, b = to if to != Vector3.INF else p, lb = look2 if look2 != Vector3.INF else look, d = dur, f = f, node = null}; t = 0.0
func follow(n: Node3D, off: Vector3, look_off: Vector3, f := 40.0, off2 := Vector3.INF, dur := 6.0) -> void: ## plan attaché à un acteur
	mode = "cine"; cine = {a = off, la = look_off, b = off2 if off2 != Vector3.INF else off, lb = look_off, d = dur, f = f, node = n}; t = 0.0
func track(n: Node3D) -> void: cine.hd = n; cine.h0 = n.h.bone_world("Head").origin; cine.dl = Vector3() ## le plan suit la tête de l'acteur
func release(y := INF) -> void: mode = "pied"; if y != INF: yaw = y; pitch = -0.1; idle = 0.0; pos_s = Vector3()
func _ray(a: Vector3, b: Vector3, ex: Array[RID], r := 0.22) -> Vector3:
	var sp := get_world_3d().direct_space_state; var q := PhysicsShapeQueryParameters3D.new(); var s := SphereShape3D.new(); s.radius = r; q.shape = s; q.transform = Transform3D(Basis(), a); q.motion = b - a; q.collision_mask = 1; q.exclude = ex; var k := sp.cast_motion(q); return a.lerp(b, k[0])
func _process(dt: float) -> void:
	var rdt := dt / maxf(Engine.time_scale, 0.05); t += dt; shake = move_toward(shake, 0.0, rdt * (1.2 + shake * 2.0)); recoil = lerpf(recoil, 0.0, 1.0 - exp(-rdt * 10.0)); idle += rdt; var tf := cam.global_transform; var want_fov: float = G.cfg.fov
	if mode == "photo": _photo(rdt); return
	if mode != "cine":
		var js := Vector2(Input.get_joy_axis(0, JOY_AXIS_RIGHT_X), Input.get_joy_axis(0, JOY_AXIS_RIGHT_Y)); if js.length() > 0.15: js *= js.length(); yaw -= js.x * rdt * 3.0 * G.cfg.sens * lerpf(1.0, 0.5, aim); pitch = clampf(pitch - js.y * rdt * 2.0 * G.cfg.sens * (-1.0 if G.cfg.invert else 1.0), -1.25, 0.95); idle = 0.0
	if mode == "cine":
		var k := smoothstep(0.0, 1.0, clampf(t / maxf(cine.d, 0.01), 0, 1)); var p: Vector3 = cine.a.lerp(cine.b, k); var l: Vector3 = cine.la.lerp(cine.lb, k)
		if cine.node != null:
			if not is_instance_valid(cine.node): return
			var gt: Transform3D = cine.node.get_global_transform_interpolated(); gt.basis = gt.basis.orthonormalized(); p = gt * p; l = gt * l
		if cine.has("hd") and is_instance_valid(cine.hd): var dl: Vector3 = cine.hd.h.bone_world("Head").origin - cine.h0; cine.dl = cine.dl.lerp(dl, 1.0 - exp(-rdt * (2.5 if dl.distance_to(cine.dl) < 0.25 else 9.0))); p += cine.dl; l += cine.dl
		var nz := Vector3(sin(t * 0.9), sin(t * 1.27 + 1.0), 0) * 0.006; tf = Transform3D(Basis(), p).looking_at(l + nz, Vector3.UP); want_fov = cine.f; cam.fov = want_fov; _apply(tf, rdt); return
	var pl: Player = G.player; if pl == null: return
	if pl.car:
		var c := pl.car; var ct := c.get_global_transform_interpolated(); var cp := ct * Vector3(0, c.info.H * 0.92 + 0.12, 0); var v := c.linear_velocity; aim = move_toward(aim, 1.0 if pl.aiming else 0.0, rdt * 6)
		if view == 2 and not pl.aiming: # vue capot
			var hp := ct * Vector3(0, c.info.H * 0.80, -0.55 if c.kind != "heros" else -0.35); tf = Transform3D(ct.basis.orthonormalized(), hp); want_fov = G.cfg.fov + 6 + clampf(c.speed * 0.22, 0, 14); cam.fov = lerpf(cam.fov, want_fov, 1.0 - exp(-rdt * 5)); _apply(tf, rdt); return
		var sp := v.length(); if idle > 1.4 and sp > 3 and not pl.aiming: # recentrage doux derrière la voiture
			var d := (v if c.fwd_speed > -2.0 else -v); var f := -ct.basis.z; d = (d.normalized() * 0.65 + f * 0.35); var ty := atan2(-d.x, -d.z); yaw = lerp_angle(yaw, ty, 1.0 - exp(-rdt * clampf(sp * 0.16, 0.6, 3.6))); pitch = lerpf(pitch, -0.16 if view == 0 else -0.12, 1.0 - exp(-rdt * 1.8))
		var L: float = c.info.L; var base := (4.9 if view == 0 else 7.2) + (L - 4.2) * 0.8; vel_s = vel_s.lerp(v, 1.0 - exp(-rdt * 2.6)); var pull := clampf((v - vel_s).dot(-ct.basis.z) * 0.05, -0.5, 1.1); var want := base + pull + sp * 0.012; if pl.aiming: want = 3.6
		var bd := Basis.from_euler(Vector3(pitch, yaw, 0)); var foc := cp + Vector3(0, 0.42, 0) + (bd.x * 0.9 if pl.aiming else Vector3()); var ex: Array[RID] = [c.get_rid()]; var e := _ray(foc, foc + bd.z * want, ex, 0.28); if e.y < G.world.height(e.x, e.z) + 0.3 and e.x > 530: e.y = G.world.height(e.x, e.z) + 0.3
		tf = Transform3D(bd, e); want_fov = lerpf(G.cfg.fov + clampf((sp - 8.0) * 0.42, 0, 22) + c.boost * 6.0, 48.0, aim); shake = maxf(shake, clampf((sp - 45.0) * 0.004, 0, 0.12)); roll = lerpf(roll, clampf(-c.angular_velocity.y * sp * 0.0016, -0.05, 0.05), 1.0 - exp(-rdt * 3)); tf.basis = tf.basis * Basis(Vector3.BACK, roll)
	else:
		aim = move_toward(aim, 1.0 if pl.aiming else 0.0, rdt * 6.5); var a := smoothstep(0, 1, aim); var hp := pl.get_global_transform_interpolated().origin + Vector3(0, lerpf(1.56, 1.52, a) - 0.42 * pl.crouch_k, 0); if pos_s == Vector3() or pos_s.distance_to(hp) > 4: pos_s = hp
		pos_s = Vector3(hp.x, lerpf(pos_s.y, hp.y, 1.0 - exp(-rdt * 14)), hp.z); var bd := Basis.from_euler(Vector3(pitch + recoil, yaw, 0)); var sh := bd.x * lerpf(0.42, 0.55, a) * side; var foc := _ray(pos_s, pos_s + sh, [], 0.18); var D := lerpf(2.9 if view == 0 else 4.4, 1.25, a) + pl.speed_k * 0.35; var e := _ray(foc, foc + bd.z * D, [], 0.18); tf = Transform3D(bd, e); want_fov = lerpf(G.cfg.fov + pl.speed_k * 6.0, 44.0 if pl.weapon != "fusil" else 32.0, a); roll = 0.0
	cam.fov = lerpf(cam.fov, want_fov, 1.0 - exp(-rdt * 8.0)); _apply(tf, rdt)
func _apply(tf: Transform3D, _d: float) -> void:
	if shake > 0.001: var s := shake * shake; var q := Time.get_ticks_msec() * 0.001; tf.origin += Vector3(sin(q * 71), sin(q * 83 + 1), sin(q * 67 + 2)) * 0.09 * s; tf.basis = tf.basis * Basis.from_euler(Vector3(sin(q * 59), sin(q * 47 + 3), sin(q * 53 + 5)) * 0.045 * s)
	cam.global_transform = tf; global_position = Vector3()
func _photo(d: float) -> void:
	var b := Basis.from_euler(Vector3(pitch, yaw, 0)); var i := Input.get_vector("gauche", "droite", "avancer", "reculer"); var v := (b.x * i.x + b.z * i.y + Vector3.UP * (Input.get_action_strength("sauter") - Input.get_action_strength("accroupir"))) * (12.0 if Input.is_action_pressed("courir") else 3.5); free_v = free_v.lerp(v, 1.0 - exp(-d * 5)); cam.global_transform = Transform3D(b, cam.global_position + free_v * d)
	if Input.is_action_just_released("arme_suiv"): cam.fov = clampf(cam.fov - 3, 12, 100)
	if Input.is_action_just_released("arme_prec"): cam.fov = clampf(cam.fov + 3, 12, 100)
